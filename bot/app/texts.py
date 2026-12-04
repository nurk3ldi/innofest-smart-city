from datetime import datetime, timedelta, timezone
from html import escape

LOCAL_TZ = timezone(timedelta(hours=5))

BTN_REPORT = "📷 Шағым жіберу"
BTN_MY = "📋 Менің шағымдарым"
BTN_LOCATION = "📍 Орнымды жіберу"
BTN_SKIP = "Өткізіп жіберу"
BTN_CANCEL = "❌ Болдырмау"
BTN_RETRY = "🔁 Қайта жіберу"
BTN_PHOTOS = "🖼 Фотолар"
BTN_ADDRESS = "✍️ Мекенжайды жазу"
BTN_FB_YES = "✅ Иә, шешілді"
BTN_FB_NO = "❌ Жоқ, шешілмеді"

CITY_CENTER = (44.8528, 65.5089)

DESCRIPTION = (
    "Snappo — Қызылорданың азаматтық аудит сервисі.\n\n"
    "Қаладағы мәселені (шұңқыр, жанбай тұрған шам, қоқыс, су ағуы) суретке түсіріп жіберіңіз — "
    "ЖИ мәселенің түрін, қауіптілігін және жауапты мекемені өзі анықтайды, ресми шағым жазады. "
    "Бұрын жөнделген жер кепілдік мерзімінде қайта бұзылса, Snappo мердігердің есебінен қайта жөндеуді талап етеді.\n\n"
    "Тіркелу қажет емес. «Бастау» батырмасын басыңыз."
)
SHORT_DESCRIPTION = "Қаладағы мәселені суретке түсіріңіз — ЖИ кімге жіберу керегін өзі біледі. Snappo · Қызылорда"
BTN_REFRESH = "🔄 Жаңарту"
BTN_BACK = "⬅️ Тізімге"

STATUS_ICONS = {"new": "🆕", "assigned": "📨", "in_progress": "🛠", "resolved": "✅", "rejected": "⛔"}
ACTORS = {"citizen": "Азамат", "ai": "ЖИ", "moderator": "Модератор", "organization": "Мекеме"}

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
ASK_LOCATION = "Енді мәселе орналасқан жерді жіберіңіз 👇\n«📍 Орнымды жіберу» батырмасын басыңыз немесе 📎 → Геолокация.\nКомпьютерден болса — «✍️ Мекенжайды жазу»."
LOCATION_ONLY = "Орынды жіберу міндетті. «📍 Орнымды жіберу» батырмасын басыңыз, 📎 → Геолокация арқылы жіберіңіз немесе «✍️ Мекенжайды жазу» батырмасын басыңыз."
ASK_TEXT = "Мәселені қысқаша сипаттаңыз (міндетті емес) немесе «Өткізіп жіберу» батырмасын басыңыз."
TEXT_ONLY = "Мәтін жазыңыз немесе «Өткізіп жіберу» батырмасын басыңыз."
TEXT_TOO_LONG = "Мәтін тым ұзын (ең көбі 2000 таңба). Қысқартып жіберіңіз."
ANALYZING = "⏳ ЖИ талдап жатыр… Бұл 5–45 секунд алуы мүмкін."
RETRY_HINT = "Деректеріңіз сақталды. «🔁 Қайта жіберу» батырмасын басыңыз немесе болдырмаңыз."
NO_PENDING = "Жіберілетін шағым жоқ. «📷 Шағым жіберу» батырмасын басыңыз."
MY_EMPTY = "Сізде әзірге шағым жоқ 🙂\nҚаладағы мәселені көрсеңіз, «📷 Шағым жіберу» батырмасын басыңыз."
MY_ERROR = "Шағымдарды қазір алу мүмкін болмады, кейінірек қайталаңыз."
ASK_ADDRESS = "Мекенжайды жазыңыз: көше, үй нөмірі немесе бағдар (мысалы: «Әйтеке би к-сі 12, мектеп алдында»)."
ADDRESS_INVALID = "Мекенжай 3–300 таңба болуы керек. Қайта жазыңыз."
FB_CONFIRMED = "Рахмет! Мәселенің шешілгенін растадыңыз ✅"
FB_ASK_COMMENT = "Не дұрыс емес? Қысқаша жазыңыз (міндетті емес) немесе «Өткізіп жіберу» батырмасын басыңыз."
FB_COMMENT_TOO_LONG = "Мәтін тым ұзын (ең көбі 1000 таңба). Қысқартып жіберіңіз."
FB_DISPUTED = "🔁 Шағым қайта ашылды. Мекеме қайта қарайды, мәртебе өзгергенде хабарлаймын."
FB_ERROR = "Жауапты қазір жіберу мүмкін болмады, кейінірек қайталаңыз."
ISSUE_ERROR = "Шағымды қазір ашу мүмкін болмады, кейінірек қайталаңыз."
PHOTOS_ERROR = "Фотоларды қазір жүктеу мүмкін болмады."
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


def status_icon(status: str | None) -> str:
    return STATUS_ICONS.get(status or "", "•")


def fmt_datetime(value: str | None) -> str:
    if not value:
        return "—"
    try:
        moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return value
    if moment.tzinfo:
        moment = moment.astimezone(LOCAL_TZ)
    return moment.strftime("%d.%m.%Y %H:%M")


def recent_issues(issues: list[dict]) -> list[dict]:
    return sorted(issues, key=lambda i: i.get("created_at") or "", reverse=True)[:10]


def my_issues(issues: list[dict]) -> str:
    items = recent_issues(issues)
    lines = ["<b>Менің шағымдарым</b>", ""]
    for issue in items:
        title = escape(issue.get("title") or "Шағым")
        status = escape(issue.get("status_label") or "")
        lines.append(f"{status_icon(issue.get('status'))} <b>{title}</b>\n{status} · {fmt_date(issue.get('created_at'))}")
    if len(issues) > len(items):
        lines.append(f"…және тағы {len(issues) - len(items)}")
    lines.append("\nТолық ақпарат үшін шағымды таңдаңыз 👇")
    return "\n".join(lines)


def issue_detail(issue: dict) -> str:
    title = escape(issue.get("title") or "Шағым")
    lines = [f"{status_icon(issue.get('status'))} <b>{title}</b>", f"№{issue.get('id')} · {fmt_datetime(issue.get('created_at'))}", ""]
    lines.append(f"Мәртебе: <b>{escape(issue.get('status_label') or '')}</b>")
    if issue.get("category_label"):
        lines.append(f"Санат: {escape(issue['category_label'])}")
    if issue.get("severity_label"):
        lines.append(f"Қауіптілігі: {escape(issue['severity_label'])}")
    org = issue.get("organization")
    if org:
        lines.append(f"Мекеме: {escape(org.get('name') or '')}")
    elif issue.get("suggested_organization"):
        lines.append(f"Мекеме (ЖИ ұсынысы): {escape(issue['suggested_organization'].get('name') or '')}")
    if issue.get("address"):
        lines.append(f"Мекенжай: {escape(issue['address'])}")
    people = (issue.get("reports_count") or 0) + (issue.get("confirmations_count") or 0)
    if people > 1:
        lines.append(f"👥 {people} адам растады")

    if issue.get("summary") and issue.get("summary") != issue.get("title"):
        lines.append(f"\n<i>{escape(issue['summary'])}</i>")

    if issue.get("status") == "rejected" and issue.get("rejection_reason"):
        lines.append(f"\n⛔ Қабылданбау себебі: {escape(issue['rejection_reason'])}")

    if issue.get("status") == "resolved":
        block = ["\n✅ <b>Шешілді</b>" + (f" · {fmt_date(issue.get('resolved_at'))}" if issue.get("resolved_at") else "")]
        if issue.get("resolution_note"):
            block.append(f"Мекеме: {escape(issue['resolution_note'])}")
        if issue.get("fix_verified") is True:
            block.append("ЖИ тексерісі: жөндеу расталды ✔️")
        elif issue.get("fix_verified") is False:
            block.append("ЖИ тексерісі: жөндеу расталмады ✖️")
        if issue.get("fix_comment"):
            block.append(f"<i>{escape(issue['fix_comment'])}</i>")
        if issue.get("contractor"):
            block.append(f"Мердігер: {escape(issue['contractor'])}")
        if issue.get("warranty_until"):
            block.append(f"Кепілдік: {fmt_date(issue['warranty_until'])} дейін")
        if issue.get("citizen_feedback") == "confirmed":
            block.append("Тұрғын растады ✔️")
        else:
            block.append("\nМәселе расымен шешілді ме? Төменде жауап беріңіз 👇")
        lines.extend(block)

    if issue.get("warranty_case"):
        warranty = issue.get("warranty") or {}
        block = ["\n⚠️ <b>Кепілдік жағдайы</b>", "Бұл жер бұрын жөнделген және әлі кепілдік мерзімінде."]
        if warranty.get("contractor"):
            block.append(f"Мердігер: {escape(warranty['contractor'])}")
        if warranty.get("fixed_at"):
            block.append(f"Жөнделген күні: {fmt_date(warranty['fixed_at'])}")
        if warranty.get("warranty_until"):
            block.append(f"Кепілдік мерзімі: {fmt_date(warranty['warranty_until'])} дейін")
        block.append("Жөндеу мердігердің есебінен қайта жасалуы тиіс.")
        lines.extend(block)

    events = (issue.get("events") or [])[-12:]
    if events:
        lines.append("\n<b>Тарихы</b>")
        for event in events:
            actor = ACTORS.get(event.get("actor") or "", "")
            line = f"{status_icon(event.get('status'))} {fmt_datetime(event.get('created_at'))} — {escape(event.get('status_label') or '')}"
            if actor:
                line += f" ({actor})"
            if event.get("note"):
                line += f"\n    {escape(event['note'])}"
            lines.append(line)

    return "\n".join(lines)


def notification(item: dict) -> str:
    return f"🔔 {escape(item.get('message') or '')}"
