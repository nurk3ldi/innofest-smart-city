from datetime import datetime, timedelta, timezone
from html import escape

LOCAL_TZ = timezone(timedelta(hours=5))

BTN_REPORT = "📷 Шағым жіберу"
BTN_MY = "📋 Менің шағымдарым"
BTN_LOCATION = "📍 Орнымды жіберу"
BTN_SKIP = "Өткізіп жіберу"
BTN_CANCEL = "❌ Болдырмау"
BTN_RETRY = "🔁 Қайта жіберу"

START = (
    "Сәлем! Мен <b>Snappo</b> ботымын 👋\n\n"
    "Қаладағы мәселені (шұңқыр, жанбай тұрған шам, қоқыс, су ағуы т.б.) суретке түсіріп жіберіңіз — "
    "ЖИ мәселенің түрін, қауіптілігін және жауапты мекемені өзі анықтайды. "
    "Шағымыңыз қала картасында пайда болады, ал мәртебесі өзгерген сайын мен сізге хабарлаймын.\n\n"
    "Бастау үшін «📷 Шағым жіберу» батырмасын басыңыз."
)

HELP = (
    "<b>Қалай пайдалану керек</b>\n"
    "1. «📷 Шағым жіберу» — 1–5 фото жіберіңіз.\n"
    "2. Орныңызды жіберіңіз (📍 батырмасы немесе 📎 → Геолокация).\n"
    "3. Қысқаша сипаттама жазыңыз немесе өткізіп жіберіңіз.\n\n"
    "«📋 Менің шағымдарым» — жіберген шағымдарыңыздың мәртебесі.\n"
    "/cancel — ағымдағы шағымды болдырмау."
)

GENERIC_ERROR = "Қазір жіберу мүмкін болмады, кейінірек қайталаңыз."
CANCELLED = "Болдырылмады. Басты мәзір 👇"
ASK_PHOTOS = "Мәселенің суретін жіберіңіз (1–5 фото, альбом ретінде де болады)."
PHOTOS_ONLY = "Тек фото жіберіңіз 📷 (видео мен файл қабылданбайды)."
PHOTO_AS_FILE = "Суретті файл ретінде емес, фото ретінде жіберіңіз 📷"
ASK_LOCATION = "Енді мәселе орналасқан жерді жіберіңіз 👇\n«📍 Орнымды жіберу» батырмасын басыңыз немесе 📎 → Геолокация."
LOCATION_ONLY = "Орынды жіберу міндетті. «📍 Орнымды жіберу» батырмасын басыңыз немесе 📎 → Геолокация арқылы жіберіңіз."
ASK_TEXT = "Мәселені қысқаша сипаттаңыз (міндетті емес) немесе «Өткізіп жіберу» батырмасын басыңыз."
TEXT_ONLY = "Мәтін жазыңыз немесе «Өткізіп жіберу» батырмасын басыңыз."
TEXT_TOO_LONG = "Мәтін тым ұзын (ең көбі 2000 таңба). Қысқартып жіберіңіз."
ANALYZING = "⏳ ЖИ талдап жатыр… Бұл 5–45 секунд алуы мүмкін."
RETRY_HINT = "Деректеріңіз сақталды. «🔁 Қайта жіберу» батырмасын басыңыз немесе болдырмаңыз."
NO_PENDING = "Жіберілетін шағым жоқ. «📷 Шағым жіберу» батырмасын басыңыз."
MY_EMPTY = "Сізде әзірге шағым жоқ 🙂\nҚаладағы мәселені көрсеңіз, «📷 Шағым жіберу» батырмасын басыңыз."
MY_ERROR = "Шағымдарды қазір алу мүмкін болмады, кейінірек қайталаңыз."
UNKNOWN = "Түсінбедім 🤔 Төмендегі батырмаларды пайдаланыңыз немесе /help."


def photos_received(count: int, dropped: int) -> str:
    text = f"✅ {count} фото қабылданды."
    if dropped:
        text += f"\nЕң көбі 5 фото — артығы ({dropped}) ескерілмеді."
    return text


def fmt_date(value: str | None) -> str:
    if not value:
        return "—"
    try:
        moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return value
    if moment.tzinfo:
        moment = moment.astimezone(LOCAL_TZ)
    return moment.strftime("%d.%m.%Y")


def _org_name(issue: dict) -> str | None:
    org = issue.get("organization") or issue.get("suggested_organization")
    return org.get("name") if org else None


def submit_result(result: dict) -> str:
    issue = result.get("issue") or {}
    title = escape(issue.get("title") or "Шағым")
    lines: list[str] = []

    if result.get("merged"):
        lines.append("🔁 <b>Бұл мәселе бұрын тіркелген</b> — сіздің шағымыңыз оған қосылды.")
        lines.append(f"\n<b>{title}</b>")
        people = (issue.get("reports_count") or 0) + (issue.get("confirmations_count") or 0)
        lines.append(f"👥 {people} адам растады")
        if issue.get("status_label"):
            lines.append(f"Мәртебе: {escape(issue['status_label'])}")
    else:
        lines.append("✅ <b>Шағым қабылданды!</b>")
        lines.append(f"\n<b>{title}</b>")
        if issue.get("category_label"):
            lines.append(f"Санат: {escape(issue['category_label'])}")
        if issue.get("severity_label"):
            lines.append(f"Қауіптілігі: {escape(issue['severity_label'])}")
        org = _org_name(issue)
        if org:
            lines.append(f"Мекеме: {escape(org)}")
        if issue.get("status_label"):
            lines.append(f"Мәртебе: {escape(issue['status_label'])}")

    if issue.get("warranty_case"):
        warranty = issue.get("warranty") or {}
        contractor = warranty.get("contractor") or issue.get("contractor")
        until = warranty.get("warranty_until") or issue.get("warranty_until")
        block = ["\n⚠️ <b>Кепілдік жағдайы</b>", "Бұл жер бұрын жөнделген және әлі кепілдік мерзімінде."]
        if contractor:
            block.append(f"Мердігер: {escape(contractor)}")
        if warranty.get("fixed_at"):
            block.append(f"Жөнделген күні: {fmt_date(warranty['fixed_at'])}")
        if until:
            block.append(f"Кепілдік мерзімі: {fmt_date(until)} дейін")
        block.append("Жөндеу мердігердің есебінен қайта жасалуы тиіс.")
        lines.extend(block)

    if result.get("ai_available") is False:
        lines.append("\nℹ️ ЖИ қазір қолжетімсіз — шағымыңызды модератор қолмен қарайды.")

    lines.append("\nМәртебе өзгергенде сізге хабарлаймын 🔔")
    return "\n".join(lines)


def my_issues(issues: list[dict]) -> str:
    items = sorted(issues, key=lambda i: i.get("created_at") or "", reverse=True)[:10]
    lines = ["<b>Менің шағымдарым</b>"]
    for n, issue in enumerate(items, 1):
        title = escape(issue.get("title") or "Шағым")
        status = escape(issue.get("status_label") or "")
        lines.append(f"\n{n}. <b>{title}</b>\n{status} · {fmt_date(issue.get('created_at'))}")
    if len(issues) > len(items):
        lines.append(f"\n…және тағы {len(issues) - len(items)}")
    return "\n".join(lines)


def notification(item: dict) -> str:
    return f"🔔 {escape(item.get('message') or '')}"
