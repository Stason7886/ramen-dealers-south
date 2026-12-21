# Shared fixtures: public base URL, Clerk dev test identities (admin/member), Mongo access for QA-only records
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import pytest
import requests
from pymongo import MongoClient

sys.path.insert(0, "/app/backend")


def _env_from_file(path, name):
    if os.path.exists(path):
        for line in open(path):
            if line.startswith(name + "="):
                return line.split("=", 1)[1].strip().strip('"')
    return None


def secret(name):
    """Read a value from the environment or backend/.env inside the script. Never print it."""
    return os.environ.get(name) or _env_from_file("/app/backend/.env", name)


BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or _env_from_file("/app/frontend/.env", "REACT_APP_BACKEND_URL")).rstrip("/")
ADMIN_EMAIL = "qa-admin+clerk_test@example.com"
MEMBER_EMAIL = "qa-member+clerk_test@example.com"
TEST_PASSWORD = "Ramen-QA-pass-2026!"


def bapi(path, body=None, method="POST"):
    sk = secret("CLERK_SECRET_KEY")
    if not sk:
        pytest.skip("CLERK_SECRET_KEY not set")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request("https://api.clerk.com/v1" + path, data=data, method=method,
                                 headers={"Authorization": "Bearer " + sk, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))


def ensure_clerk_user(email, first_name):
    found = bapi("/users?" + urllib.parse.urlencode({"email_address": email}), method="GET")
    if found:
        return found[0]
    return bapi("/users", {"email_address": [email], "password": TEST_PASSWORD, "skip_password_checks": True, "first_name": first_name, "last_name": "TEST"})


def session_token(user_id):
    session = bapi("/sessions", {"user_id": user_id})
    return bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"]


@pytest.fixture(scope="session")
def mongo():
    client = MongoClient(secret("MONGO_URL"), tz_aware=True)
    yield client[secret("DB_NAME")]
    client.close()


@pytest.fixture(scope="session")
def admin_user():
    return ensure_clerk_user(ADMIN_EMAIL, "QA Admin")


@pytest.fixture(scope="session")
def member_user():
    return ensure_clerk_user(MEMBER_EMAIL, "QA Member")


def set_role(mongo, user_id, role):
    # Ensure doc exists by calling /me first (handled by caller), then force role for QA identity only
    mongo.users.update_one({"user_id": user_id, "env": "preview"}, {"$set": {"role": role}})


@pytest.fixture(scope="session")
def admin_token(admin_user, mongo):
    tok = session_token(admin_user["id"])
    requests.get(f"{BASE_URL}/api/me", headers={"Authorization": f"Bearer {tok}"}, timeout=20)
    set_role(mongo, admin_user["id"], "admin")
    return tok


@pytest.fixture(scope="session")
def member_token(member_user, mongo):
    tok = session_token(member_user["id"])
    requests.get(f"{BASE_URL}/api/me", headers={"Authorization": f"Bearer {tok}"}, timeout=20)
    set_role(mongo, member_user["id"], "member")
    return tok


def auth(tok):
    return {"Authorization": f"Bearer {tok}"}
