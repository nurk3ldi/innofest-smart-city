from html import escape as html_escape
import logging

import httpx

from app.config import settings

log = logging.getLogger(__name__)


def configured() -> bool:
    if settings.email_provider == "apps_script":
        return bool(settings.email_api_key and settings.email_webhook_url)
    return bool(settings.email_api_key and settings.email_from)


async def send(to: str, subject: str, html: str, text: str) -> bool:
    if not configured():
        return False
    if settings.email_provider == "apps_script":
        url = settings.email_webhook_url
        headers = {}
        body = {
            "secret": settings.email_api_key,
            "to": to,
            "subject": subject,
            "html": html,
            "text": text,
            "name": settings.email_from_name,
        }
    elif settings.email_provider == "resend":
        url = "https://api.resend.com/emails"
        headers = {"Authorization": f"Bearer {settings.email_api_key}"}
        body = {
            "from": f"{settings.email_from_name} <{settings.email_from}>",
            "to": [to],
            "subject": subject,
            "html": html,
            "text": text,
        }
    else:
        url = "https://api.brevo.com/v3/smtp/email"
        headers = {"api-key": settings.email_api_key, "accept": "application/json"}
        body = {
            "sender": {"name": settings.email_from_name, "email": settings.email_from},
            "to": [{"email": to}],
            "subject": subject,
            "htmlContent": html,
            "textContent": text,
        }
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
            response = await client.post(url, json=body, headers=headers)
    except httpx.HTTPError as error:
        log.warning("Email send failed: %s", type(error).__name__)
        return False
    if response.status_code >= 400:
        log.warning("Email provider %s returned %s", settings.email_provider, response.status_code)
        return False
    if settings.email_provider == "apps_script" and '"ok":true' not in response.text.replace(" ", ""):
        log.warning("Apps Script mailer refused the request")
        return False
    return True


def reset_message(name: str, code: str, minutes: int) -> tuple[str, str, str]:
    subject = f"Snappo: құпиясөзді қалпына келтіру коды {code}"
    greeting = f"Сәлеметсіз бе{', ' + name if name else ''}!"
    safe_greeting = html_escape(greeting)
    text = (
        f"{greeting}\n\nҚұпиясөзді қалпына келтіру коды: {code}\n"
        f"Код {minutes} минут жарамды.\n\nБұл сұрауды сіз жібермесеңіз, хатты елемеңіз."
    )
    html = f"""<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f3f3ef;font-family:Montserrat,Arial,sans-serif;color:#141315">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:440px;background:#ffffff;border-radius:24px;padding:32px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:22px;font-weight:700;padding-bottom:20px">Snappo</td></tr>
<tr><td style="font-size:15px;line-height:1.5;padding-bottom:16px">{safe_greeting}<br>Құпиясөзді қалпына келтіру коды:</td></tr>
<tr><td style="font-size:34px;font-weight:700;letter-spacing:8px;padding:16px 0;text-align:center;background:#f3f3ef;border-radius:16px">{code}</td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#66665f;padding-top:16px">Код {minutes} минут жарамды. Бұл сұрауды сіз жібермесеңіз, хатты елемеңіз.</td></tr>
</table></td></tr></table></body></html>"""
    return subject, html, text
