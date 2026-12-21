# Lead creation flow in-process (ASGI) with notify_lead explicitly MOCKED: persistence, duplicates, email failure, rate limits, template safety
import asyncio
import hashlib
import uuid
from datetime import datetime, timezone

import httpx
import pytest
from fastapi import HTTPException

import server
import emailer
from email_guard import _assert_safe_email
from models import Lead

LOOP = asyncio.new_event_loop()
CREATED_REQUEST_IDS = []
EMAILS_USED = []
RUN = uuid.uuid4().hex[:8]


def run(coro):
    return LOOP.run_until_complete(coro)


def lead_body(email=None, **over):
    email = email or f"qa-mock-{RUN}-{uuid.uuid4().hex[:6]}@example.com"
    EMAILS_USED.append(email)
    body = {"request_id": str(uuid.uuid4()), "name": "TEST_QA mock", "company": "TEST_QA mocked email", "phone": "+7 900 111-22-33",
            "email": email, "business_type": "cafe", "comment": "TEST_ комментарий", "product": "udon", "consent": True}
    body.update(over)
    CREATED_REQUEST_IDS.append(body["request_id"])
    return body


async def post(body):
    transport = httpx.ASGITransport(app=server.app, client=(f"203.0.113.{int(RUN[:2], 16)}", 1234))
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        return await c.post("/api/leads", json=body)


@pytest.fixture(scope="module", autouse=True)
def cleanup():
    yield
    async def _clean():
        await server.db.leads.delete_many({"request_id": {"$in": CREATED_REQUEST_IDS}})
        now = int(datetime.now(timezone.utc).timestamp())
        keys = []
        for key, sec in [(f"ip:203.0.113.{int(RUN[:2], 16)}", 600)] + [(f"email:{e.lower()}", 60) for e in EMAILS_USED]:
            for w in (now // sec, now // sec - 1):
                keys.append(hashlib.sha256(f"{key}:{w}".encode()).hexdigest())
        await server.db.rate_buckets.delete_many({"key": {"$in": keys}})
    run(_clean())


class TestLeadFlowMocked:
    def test_create_persist_and_duplicate(self, monkeypatch):
        calls = []
        async def fake(lead):
            calls.append(lead.id)
            return "mock-provider-id"
        monkeypatch.setattr(server, "notify_lead", fake)
        body = lead_body()
        r = run(post(body))
        assert r.status_code == 201 and r.json() == {"accepted": True}
        doc = run(server.db.leads.find_one({"request_id": body["request_id"]}))
        assert doc["notification_status"] == "accepted" and doc["notification_id"] == "mock-provider-id"
        assert doc["status"] == "new" and doc["product"] == "udon" and doc["comment"] == "TEST_ комментарий"
        assert doc["created_at"].tzinfo is not None
        assert "website" not in doc
        r2 = run(post(body))
        assert r2.status_code == 201 and r2.json().get("duplicate") is True
        assert len(calls) == 1
        assert run(server.db.leads.count_documents({"request_id": body["request_id"]})) == 1

    def test_email_failure_preserves_lead(self, monkeypatch):
        async def boom(lead):
            raise HTTPException(502, "Failed to send email")
        monkeypatch.setattr(server, "notify_lead", boom)
        body = lead_body()
        r = run(post(body))
        assert r.status_code == 201
        doc = run(server.db.leads.find_one({"request_id": body["request_id"]}))
        assert doc is not None and doc["notification_status"] == "failed" and doc["notification_id"] is None

    def test_email_rate_limit(self, monkeypatch):
        async def fake(lead):
            return "mock"
        monkeypatch.setattr(server, "notify_lead", fake)
        email = f"qa-rl-{RUN}@example.com"
        assert run(post(lead_body(email=email))).status_code == 201
        assert run(post(lead_body(email=email.upper()))).status_code == 429

    def test_ip_rate_limit(self, monkeypatch):
        async def fake(lead):
            return "mock"
        monkeypatch.setattr(server, "notify_lead", fake)
        # 4 requests already counted for this fake client IP in this module (3 accepted + 1 rejected by email limit)
        codes = [run(post(lead_body())).status_code for _ in range(2)]
        assert codes == [201, 429], codes


class TestEmailTemplate:
    def test_template_safe_escaped_and_fixed_recipient(self, monkeypatch):
        captured = {}
        async def fake_send(**kw):
            captured.update(kw)
            return "id"
        monkeypatch.setattr(emailer, "send_email", fake_send)
        lead = Lead(request_id="x", name="<script>alert(1)</script>", company="TEST_<b>Co</b>", phone="+7 900", email="a@b.co",
                    business_type="shop", comment="SECRET COMMENT", product=None, consent=True)
        run(emailer.notify_lead(lead))
        html = captured["html"]
        assert "<script>" not in html and "&lt;script&gt;" in html
        assert "SECRET COMMENT" not in html
        assert "<form" not in html and "<input" not in html
        assert "Ramen Dealers" in html
        assert len(captured["to"]) == 1 and captured["to"][0] == emailer.os.environ["OWNER_EMAIL"]
        _assert_safe_email(captured["subject"], html)
