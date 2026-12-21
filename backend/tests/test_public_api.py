# Public API: health, catalog, Clerk config, lead input validation (no lead gets created here -> no emails sent)
import uuid
import requests
from conftest import BASE_URL


def valid_lead(**over):
    body = {"request_id": str(uuid.uuid4()), "name": "TEST_QA", "company": "TEST_QA Company", "phone": "+7 (900) 123-45-67",
            "email": "qa-validation@example.com", "business_type": "restaurant", "comment": "", "product": "ramen", "consent": True}
    body.update(over)
    return body


class TestPublic:
    def test_health(self):
        r = requests.get(f"{BASE_URL}/api/", timeout=15)
        assert r.status_code == 200 and r.json()["status"] == "ok"

    def test_products(self):
        r = requests.get(f"{BASE_URL}/api/products", timeout=15)
        data = r.json()
        assert r.status_code == 200 and data["illustrative"] is True
        assert [p["id"] for p in data["products"]] == ["ramen", "udon", "soba", "egg"]
        cats = {p["id"]: p["category"] for p in data["products"]}
        assert cats["ramen"] == cats["udon"] == "Пшеничная лапша" and cats["soba"] == "Гречневая лапша" and cats["egg"] == "Яичная лапша"

    # Pricing fields shown in hover/press overlay
    def test_products_pricing(self):
        data = requests.get(f"{BASE_URL}/api/products", timeout=15).json()
        for p in data["products"]:
            assert p["price"] == 350 and p["unit"] == "1 кг"
            assert p["wholesale_price"] == 300 and p["wholesale_from"] == "от 50 кг"


    def test_clerk_config_only_publishable(self):
        r = requests.get(f"{BASE_URL}/api/clerk/config", timeout=15)
        data = r.json()
        assert data["enabled"] is True and data["publishable_key"].startswith("pk_test_")
        assert set(data) == {"enabled", "publishable_key", "proxy_url"}
        assert "sk_" not in r.text


class TestLeadValidation:
    """All cases must be rejected with 422 BEFORE rate limiting/insert/email."""

    def _post(self, body):
        return requests.post(f"{BASE_URL}/api/leads", json=body, timeout=15)

    def test_missing_required(self):
        for field in ["name", "company", "phone", "email", "business_type", "consent", "request_id"]:
            body = valid_lead()
            body.pop(field)
            assert self._post(body).status_code == 422, field

    def test_invalid_values(self):
        cases = [
            {"phone": "abc1234567"}, {"phone": "12345"}, {"phone": "+1234567890123456"}, {"email": "not-an-email"},
            {"business_type": "bank"}, {"product": "pasta"}, {"consent": False}, {"consent": "yes"}, {"name": "A"},
            {"name": "x" * 101}, {"company": "y" * 161}, {"comment": "z" * 2001}, {"request_id": "not-uuid"},
            {"phone": "1" * 31},
        ]
        for over in cases:
            assert self._post(valid_lead(**over)).status_code == 422, over

    def test_unknown_and_privileged_fields_rejected(self):
        for over in [{"to": "evil@example.com"}, {"subject": "x"}, {"html": "<b>x</b>"}, {"status": "closed"},
                     {"notification_status": "accepted"}, {"role": "admin"}, {"_id": "x"}]:
            assert self._post(valid_lead(**over)).status_code == 422, over

    def test_honeypot_rejected(self):
        assert self._post(valid_lead(website="http://spam.example")).status_code == 422
