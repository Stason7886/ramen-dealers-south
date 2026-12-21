# Authorization matrix + admin lead management + Users/roles API against the public preview URL (QA records only)
import uuid
from datetime import datetime, timezone, timedelta

import pytest
import requests
from bson import ObjectId

from conftest import BASE_URL, auth


def qa_lead_doc(i, status="new"):
    now = datetime.now(timezone.utc) - timedelta(seconds=i)
    return {"_id": ObjectId(), "request_id": str(uuid.uuid4()), "name": f"TEST_QA Matrix {i}", "company": f"TEST_QAMATRIX Co {i}",
            "phone": f"+7 900 000-00-{i:02d}", "email": f"qa-matrix-{i}@example.com", "business_type": "shop", "comment": f"TEST comment {i}",
            "product": "soba", "consent": True, "status": status, "created_at": now, "updated_at": now,
            "notification_status": "failed" if i == 0 else "accepted", "notification_id": None if i == 0 else f"mock-{i}"}


@pytest.fixture(scope="module")
def qa_leads(mongo):
    docs = [qa_lead_doc(i) for i in range(3)]
    mongo.leads.insert_many(docs)
    yield [str(d["_id"]) for d in docs]
    mongo.leads.delete_many({"_id": {"$in": [d["_id"] for d in docs]}})


class TestAuthMatrix:
    def test_no_token_401(self, qa_leads):
        lid = qa_leads[0]
        for method, path, body in [("GET", "/api/leads", None), ("PATCH", f"/api/leads/{lid}", {"status": "closed"}), ("GET", "/api/users", None),
                                   ("PATCH", "/api/users/x/role", {"role": "admin"}), ("GET", "/api/me", None)]:
            r = requests.request(method, BASE_URL + path, json=body, timeout=20)
            assert r.status_code == 401, (method, path, r.status_code)

    def test_bad_token_401(self):
        r = requests.get(f"{BASE_URL}/api/leads", headers={"Authorization": "Bearer abc.def.ghi"}, timeout=20)
        assert r.status_code == 401

    def test_member_403(self, member_token, member_user, qa_leads):
        h = auth(member_token)
        assert requests.get(f"{BASE_URL}/api/me", headers=h, timeout=20).json()["role"] == "member"
        for method, path, body in [("GET", "/api/leads", None), ("PATCH", f"/api/leads/{qa_leads[0]}", {"status": "closed"}),
                                   ("GET", "/api/users", None), ("PATCH", f"/api/users/{member_user['id']}/role", {"role": "admin"})]:
            r = requests.request(method, BASE_URL + path, json=body, headers=h, timeout=20)
            assert r.status_code == 403, (method, path, r.status_code)

    def test_admin_allowed(self, admin_token):
        h = auth(admin_token)
        assert requests.get(f"{BASE_URL}/api/me", headers=h, timeout=20).json()["role"] == "admin"
        assert requests.get(f"{BASE_URL}/api/leads", headers=h, timeout=20).status_code == 200
        assert requests.get(f"{BASE_URL}/api/users", headers=h, timeout=20).status_code == 200


class TestAdminLeads:
    def test_list_search_filter_pagination(self, admin_token, qa_leads):
        h = auth(admin_token)
        d = requests.get(f"{BASE_URL}/api/leads", params={"search": "TEST_QAMATRIX"}, headers=h, timeout=20).json()
        assert d["total"] == 3 and {i["id"] for i in d["items"]} == set(qa_leads)
        item = d["items"][0]
        for k in ["phone", "email", "comment", "notification_status", "status", "created_at", "id"]:
            assert k in item
        assert "_id" not in item
        assert requests.get(f"{BASE_URL}/api/leads", params={"search": "qa-matrix-1@"}, headers=h, timeout=20).json()["total"] == 1
        assert requests.get(f"{BASE_URL}/api/leads", params={"search": "000-00-02"}, headers=h, timeout=20).json()["total"] == 1
        assert requests.get(f"{BASE_URL}/api/leads", params={"search": ".*"}, headers=h, timeout=20).json()["total"] == 0
        p1 = requests.get(f"{BASE_URL}/api/leads", params={"search": "TEST_QAMATRIX", "limit": 2, "page": 1}, headers=h, timeout=20).json()
        p2 = requests.get(f"{BASE_URL}/api/leads", params={"search": "TEST_QAMATRIX", "limit": 2, "page": 2}, headers=h, timeout=20).json()
        assert len(p1["items"]) == 2 and len(p2["items"]) == 1
        assert p1["items"][0]["created_at"] >= p1["items"][1]["created_at"]
        for bad in [{"limit": 0}, {"limit": 101}, {"page": 0}, {"status": "bogus"}, {"search": "x" * 161}]:
            assert requests.get(f"{BASE_URL}/api/leads", params=bad, headers=h, timeout=20).status_code == 422, bad

    def test_status_patch_persists_and_counts(self, admin_token, qa_leads):
        h = auth(admin_token)
        before = requests.get(f"{BASE_URL}/api/leads", headers=h, timeout=20).json()["counts"]
        r = requests.patch(f"{BASE_URL}/api/leads/{qa_leads[1]}", json={"status": "in_progress"}, headers=h, timeout=20)
        assert r.status_code == 200 and r.json()["status"] == "in_progress"
        after = requests.get(f"{BASE_URL}/api/leads", params={"status": "in_progress", "search": "TEST_QAMATRIX"}, headers=h, timeout=20).json()
        assert [i["id"] for i in after["items"]] == [qa_leads[1]]
        assert after["counts"]["in_progress"] == before["in_progress"] + 1 and after["counts"]["new"] == before["new"] - 1
        assert requests.patch(f"{BASE_URL}/api/leads/{qa_leads[1]}", json={"status": "done"}, headers=h, timeout=20).status_code == 422
        assert requests.patch(f"{BASE_URL}/api/leads/{qa_leads[1]}", json={"status": "closed", "name": "x"}, headers=h, timeout=20).status_code == 422
        assert requests.patch(f"{BASE_URL}/api/leads/notanid", json={"status": "closed"}, headers=h, timeout=20).status_code == 404
        assert requests.patch(f"{BASE_URL}/api/leads/{ObjectId()}", json={"status": "closed"}, headers=h, timeout=20).status_code == 404


class TestRoles:
    def test_users_list_env_isolation_and_unknown_role(self, admin_token, member_user, mongo):
        h = auth(admin_token)
        foreign = {"_id": ObjectId(), "user_id": "TEST_foreign_env_user", "email": "TEST_foreign@example.com", "name": "TEST", "role": "admin", "env": "other"}
        mongo.users.insert_one(foreign)
        mongo.users.update_one({"user_id": member_user["id"], "env": "preview"}, {"$set": {"role": "superuser"}})
        try:
            d = requests.get(f"{BASE_URL}/api/users", headers=h, timeout=20).json()
            assert d["roles"] == ["admin", "member"]
            ids = {u["user_id"]: u for u in d["users"]}
            assert "TEST_foreign_env_user" not in ids
            assert ids[member_user["id"]]["role"] == "member"
            assert requests.patch(f"{BASE_URL}/api/users/TEST_foreign_env_user/role", json={"role": "member"}, headers=h, timeout=20).status_code == 404
            # foreign admin must not count -> demoting the only preview admin is still 409
            admin_id = [u for u in d["users"] if u["role"] == "admin"]
            if len(admin_id) == 1:
                r = requests.patch(f"{BASE_URL}/api/users/{admin_id[0]['user_id']}/role", json={"role": "member"}, headers=h, timeout=20)
                assert r.status_code == 409
        finally:
            mongo.users.delete_one({"_id": foreign["_id"]})
            mongo.users.update_one({"user_id": member_user["id"], "env": "preview"}, {"$set": {"role": "member"}})

    def test_role_body_injection_and_invalid_role(self, admin_token, member_token, member_user):
        r = requests.patch(f"{BASE_URL}/api/users/{member_user['id']}/role", json={"role": "admin"}, headers=auth(member_token), timeout=20)
        assert r.status_code == 403
        r = requests.patch(f"{BASE_URL}/api/users/{member_user['id']}/role", json={"role": "owner"}, headers=auth(admin_token), timeout=20)
        assert r.status_code in (400, 403, 422)
        r = requests.patch(f"{BASE_URL}/api/users/{member_user['id']}/role", json={"role": "member", "env": "other"}, headers=auth(admin_token), timeout=20)
        assert r.status_code == 422

    def test_promote_demote_takes_effect_next_call(self, admin_token, member_token, member_user, admin_user, mongo):
        ha, hm = auth(admin_token), auth(member_token)
        try:
            r = requests.patch(f"{BASE_URL}/api/users/{member_user['id']}/role", json={"role": "admin"}, headers=ha, timeout=20)
            assert r.status_code == 200 and r.json()["role"] == "admin"
            assert requests.get(f"{BASE_URL}/api/leads", headers=hm, timeout=20).status_code == 200
            users = {u["user_id"]: u["role"] for u in requests.get(f"{BASE_URL}/api/users", headers=ha, timeout=20).json()["users"]}
            assert users[member_user["id"]] == "admin"
            r = requests.patch(f"{BASE_URL}/api/users/{member_user['id']}/role", json={"role": "member"}, headers=ha, timeout=20)
            assert r.status_code == 200
            assert requests.get(f"{BASE_URL}/api/leads", headers=hm, timeout=20).status_code == 403
            # DB demotion of admin applies on next call
            mongo.users.update_one({"user_id": admin_user["id"], "env": "preview"}, {"$set": {"role": "member"}})
            assert requests.get(f"{BASE_URL}/api/leads", headers=ha, timeout=20).status_code == 403
        finally:
            mongo.users.update_one({"user_id": admin_user["id"], "env": "preview"}, {"$set": {"role": "admin"}})
            mongo.users.update_one({"user_id": member_user["id"], "env": "preview"}, {"$set": {"role": "member"}})
        assert requests.get(f"{BASE_URL}/api/leads", headers=ha, timeout=20).status_code == 200
