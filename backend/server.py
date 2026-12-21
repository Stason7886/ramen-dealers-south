import hashlib
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from typing import Literal
from bson import ObjectId
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request
from pymongo import IndexModel, ReturnDocument
from pymongo.errors import DuplicateKeyError
from starlette.middleware.cors import CORSMiddleware
try:
    from backend.database import client, db
    from backend.models import Lead, LeadIn, RateBucket, StatusIn
    from backend.clerk_auth import clerk_router
    from backend.authorization import router as auth_router, require_admin
    from backend.catalog import PRODUCTS
    from backend.emailer import notify_lead
except ModuleNotFoundError:
    from database import client, db
    from models import Lead, LeadIn, RateBucket, StatusIn
    from clerk_auth import clerk_router
    from authorization import router as auth_router, require_admin
    from catalog import PRODUCTS
    from emailer import notify_lead

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
app = FastAPI(title="Ramen Dealers South")
api = APIRouter(prefix="/api")


@app.on_event("startup")
async def ensure_indexes():
    indexes = {
        "leads": [IndexModel([("request_id", 1)], unique=True), IndexModel([("created_at", -1)]), IndexModel([("status", 1), ("created_at", -1)])],
        "users": [IndexModel([("user_id", 1), ("env", 1)], unique=True), IndexModel([("env", 1), ("role", 1)])],
        "rate_buckets": [IndexModel([("key", 1)], unique=True), IndexModel([("expires_at", 1)], expireAfterSeconds=0)],
    }
    for collection, specs in indexes.items():
        await db[collection].create_indexes(specs)


@app.on_event("shutdown")
async def close_database():
    client.close()


@api.get("/")
async def health():
    await db.command("ping")
    return {"status": "ok", "name": "Ramen Dealers South"}


@api.get("/products")
async def products():
    return {"products": PRODUCTS, "illustrative": True}


async def rate_limit(key: str, limit: int, seconds: int):
    now = datetime.now(timezone.utc)
    window = int(now.timestamp()) // seconds
    bucket_key = hashlib.sha256(f"{key}:{window}".encode()).hexdigest()
    bucket = RateBucket(key=bucket_key, expires_at=now + timedelta(seconds=seconds * 2))
    insert = bucket.to_mongo()
    insert.pop("count")
    try:
        doc = await db.rate_buckets.find_one_and_update({"key": bucket_key}, {"$setOnInsert": insert, "$inc": {"count": 1}}, upsert=True, return_document=ReturnDocument.AFTER)
    except DuplicateKeyError:
        doc = await db.rate_buckets.find_one_and_update({"key": bucket_key}, {"$inc": {"count": 1}}, return_document=ReturnDocument.AFTER)
    if RateBucket.from_mongo(doc).count > limit:
        raise HTTPException(429, "Слишком много заявок. Пожалуйста, повторите чуть позже.")


@api.post("/leads", status_code=201)
async def create_lead(body: LeadIn, request: Request):
    if body.website:
        raise HTTPException(422, "Не удалось отправить заявку")
    request_id = str(body.request_id)
    if await db.leads.find_one({"request_id": request_id}, {"_id": 1}):
        return {"accepted": True, "duplicate": True}
    ip = request.client.host if request.client else "unknown"
    await rate_limit(f"ip:{ip}", 5, 600)
    await rate_limit(f"email:{str(body.email).lower()}", 1, 60)
    lead = Lead(**body.model_dump(exclude={"website", "request_id"}), request_id=request_id)
    try:
        await db.leads.insert_one(lead.to_mongo())
    except DuplicateKeyError:
        return {"accepted": True, "duplicate": True}
    try:
        provider_id = await notify_lead(lead)
        await db.leads.update_one({"_id": ObjectId(lead.id)}, {"$set": {"notification_status": "accepted", "notification_id": provider_id}})
    except Exception as exc:
        logger.warning("Lead notification failed id=%s type=%s", lead.id, type(exc).__name__)
        await db.leads.update_one({"_id": ObjectId(lead.id)}, {"$set": {"notification_status": "failed"}})
    return {"accepted": True}


@api.get("/leads")
async def list_leads(status: Literal["new", "in_progress", "closed"] | None = None, search: str = Query("", max_length=160), page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100), admin=Depends(require_admin("leads:list"))):
    query = {}
    if status:
        query["status"] = status
    if search.strip():
        regex = {"$regex": re.escape(search.strip()), "$options": "i"}
        query["$or"] = [{field: regex} for field in ["name", "company", "email", "phone"]]
    docs = await db.leads.find(query).sort("created_at", -1).skip((page - 1) * limit).limit(limit).to_list(limit)
    counts = {key: await db.leads.count_documents({"status": key}) for key in ["new", "in_progress", "closed"]}
    return {"items": [Lead.from_mongo(doc).model_dump() for doc in docs], "total": await db.leads.count_documents(query), "page": page, "limit": limit, "counts": counts}


@api.patch("/leads/{lead_id}")
async def update_lead(lead_id: str, body: StatusIn, admin=Depends(require_admin("leads:update"))):
    if not ObjectId.is_valid(lead_id):
        raise HTTPException(404, "Заявка не найдена")
    doc = await db.leads.find_one_and_update({"_id": ObjectId(lead_id)}, {"$set": {"status": body.status, "updated_at": datetime.now(timezone.utc)}}, return_document=ReturnDocument.AFTER)
    if doc is None:
        raise HTTPException(404, "Заявка не найдена")
    return Lead.from_mongo(doc).model_dump()


app.include_router(api)
app.include_router(clerk_router)
app.include_router(auth_router)
app.add_middleware(CORSMiddleware, allow_origins=os.environ['CORS_ORIGINS'].split(','), allow_credentials=True, allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])
