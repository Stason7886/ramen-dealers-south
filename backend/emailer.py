import logging
import os
from html import escape
import httpx
from fastapi import HTTPException
try:
    from backend.email_guard import _assert_safe_email
except ModuleNotFoundError:
    from email_guard import _assert_safe_email

logger = logging.getLogger(__name__)
BILLING_CODES = ("insufficient_credits", "integration_disabled", "daily_limit_reached")


async def send_email(*, to: list[str], subject: str, html: str, idempotency_key: str) -> str:
    _assert_safe_email(subject, html)
    key = os.environ.get("EMERGENT_EMAIL_KEY")
    if not key:
        raise HTTPException(503, "Email is not configured yet")
    payload = {"to": to, "subject": subject, "html": html, "from_name": os.environ["EMAIL_FROM_NAME"], "idempotency_key": idempotency_key}
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(f"{os.environ['INTEGRATION_PROXY_URL'].rstrip('/')}/api/v1/email/send", headers={"X-Email-Key": key}, json=payload)
    if resp.status_code == 202:
        return resp.json().get("id", "")
    try:
        err = resp.json()
    except ValueError:
        err = {}
    if err.get("code") in BILLING_CODES:
        logger.warning("Email paused: %s", err.get("code"))
        raise HTTPException(503, "Email is temporarily unavailable")
    logger.warning("Email provider returned status %s", resp.status_code)
    raise HTTPException(502, "Failed to send email")


async def notify_lead(lead):
    fields = [("Имя", lead.name), ("Компания", lead.company), ("Телефон", lead.phone), ("Email", lead.email)]
    business = {"restaurant": "Ресторан", "cafe": "Кафе", "shop": "Магазин", "distributor": "Дистрибьютор", "other": "Другое"}
    products = {"ramen": "Рамен", "udon": "Удон", "soba": "Соба", "egg": "Яичная лапша"}
    fields += [("Тип бизнеса", business[lead.business_type]), ("Продукт", products.get(lead.product, "Не выбран"))]
    rows = "".join(f'<tr><td style="padding:8px;color:#777">{label}</td><td style="padding:8px">{escape(value)}</td></tr>' for label, value in fields)
    # Free-form comments stay in the private dashboard, not in outgoing messages.
    html = f'<table role="presentation" style="width:100%;font-family:Arial,sans-serif"><tr><td style="padding:24px"><h1>Новая заявка</h1><table>{rows}</table><p>Комментарий и статус заявки доступны в панели администратора.</p><p style="font-size:12px;color:#777">Ramen Dealers · Уведомление о заявке с сайта</p></td></tr></table>'
    return await send_email(to=[os.environ["OWNER_EMAIL"]], subject="Ramen Dealers — новая заявка", html=html, idempotency_key=f"lead-{lead.id}")
