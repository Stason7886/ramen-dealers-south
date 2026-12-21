import logging
import os
import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from pymongo.errors import DuplicateKeyError
from starlette.concurrency import run_in_threadpool
try:
    from backend.database import db
    from backend.clerk_auth import require_user, CLERK_BACKEND_API
    from backend.models import Member
except ModuleNotFoundError:
    from database import db
    from clerk_auth import require_user, CLERK_BACKEND_API
    from models import Member

router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
ROLES = ["admin", "member"]
DEFAULT_ROLE = "member"
ENV = "live" if os.environ.get("CLERK_PUBLISHABLE_KEY", "").startswith("pk_live_") else "preview"
IN_ENV = {"env": ENV}


def identity(user_id):
    response = requests.get(f"{CLERK_BACKEND_API}/users/{user_id}", headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "emergent-app"}, timeout=10)
    response.raise_for_status()
    user = response.json()
    admins = {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}
    emails = user["email_addresses"]
    is_admin = any(e["email_address"].lower() in admins and (e.get("verification") or {}).get("status") == "verified" for e in emails)
    primary = next((e["email_address"] for e in emails if e["id"] == user.get("primary_email_address_id")), "")
    name = " ".join(filter(None, [user.get("first_name"), user.get("last_name")]))
    return primary, name, "admin" if is_admin else DEFAULT_ROLE


async def current_member(user=Depends(require_user)) -> Member:
    doc = await db.users.find_one({"user_id": user["user_id"], **IN_ENV})
    if doc is None:
        try:
            email, name, role = await run_in_threadpool(identity, user["user_id"])
        except requests.RequestException:
            raise HTTPException(503, "Не удалось проверить доступ. Попробуйте ещё раз.")
        member = Member(user_id=user["user_id"], email=email, name=name, role=role, env=ENV)
        try:
            await db.users.insert_one(member.to_mongo())
        except DuplicateKeyError:
            doc = await db.users.find_one({"user_id": user["user_id"], **IN_ENV})
            member = Member.from_mongo(doc)
    else:
        member = Member.from_mongo(doc)
    if member.role not in ROLES:
        member.role = DEFAULT_ROLE
    return member


def authorize(member: Member, action: str):
    allowed = member.role == "admin" and action in {"leads:list", "leads:update", "users:list", "users:update"}
    logger.info("Authorization user=%s action=%s allowed=%s", member.user_id, action, allowed)
    if not allowed:
        raise HTTPException(403, "Доступ только для администратора")


def require_admin(action):
    async def check(member=Depends(current_member)):
        authorize(member, action)
        return member
    return check


@router.get("/me")
async def me(member=Depends(current_member)):
    return member.model_dump(exclude={"id"})


@router.get("/users")
async def users(admin=Depends(require_admin("users:list"))):
    docs = await db.users.find(IN_ENV).sort("_id", -1).to_list(1000)
    people = []
    for doc in docs:
        person = Member.from_mongo(doc)
        person.role = person.role if person.role in ROLES else DEFAULT_ROLE
        people.append(person.model_dump())
    return {"roles": ROLES, "users": people}


class RoleIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: str


@router.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, admin=Depends(require_admin("users:update"))):
    if body.role not in ROLES:
        raise HTTPException(403, "Недопустимая роль")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV})
    if target is None:
        raise HTTPException(404, "Пользователь не найден")
    member = Member.from_mongo(target)
    if member.role == "admin" and body.role != "admin" and await db.users.count_documents({"role": "admin", **IN_ENV}) <= 1:
        raise HTTPException(409, "Нужно оставить хотя бы одного администратора")
    await db.users.update_one({"user_id": user_id, **IN_ENV}, {"$set": {"role": body.role}})
    return {"user_id": user_id, "role": body.role}
