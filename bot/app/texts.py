from datetime import datetime, timedelta, timezone
from html import escape

LOCAL_TZ = timezone(timedelta(hours=5))
CITY_CENTER = (44.8528, 65.5089)

LANGS = ("kk", "ru", "en")
DEFAULT_LANG = "kk"
LANG_NAMES = {"kk": "🇰🇿 Қазақша", "ru": "🇷🇺 Русский", "en": "🇬🇧 English"}

CHOOSE_LANG = "Тілді таңдаңыз 👇\nВыберите язык 👇\nChoose your language 👇"

DESCRIPTION = (
    "🇰🇿 Қаладағы мәселені суретке түсіріңіз: ЖИ түрін, қауіптілігін және жауапты мекемені анықтайды. "
    "Кепілдіктегі жөндеу қайта бұзылса — мердігерден қайта жөндеуді талап етеді.\n\n"
    "🇷🇺 Сфотографируйте проблему в городе: ИИ определит тип, опасность и ответственную службу. "
    "Ремонт сломался по гарантии — потребует переделать за счёт подрядчика.\n\n"
    "🇬🇧 Snap a city problem: AI detects its type, severity and the responsible service. "
    "A repair broke under warranty — it demands a redo at the contractor's cost."
)
SHORT_DESCRIPTION = "Суретке түсір — ЖИ шешеді · Сфотографируй — ИИ решит · Snap it — AI handles the rest"

COMMANDS = {
    "kk": {"start": "Бастау", "report": "Шағым жіберу", "my": "Менің шағымдарым", "language": "Тілді ауыстыру", "help": "Көмек", "cancel": "Болдырмау"},
    "ru": {"start": "Начать", "report": "Отправить жалобу", "my": "Мои жалобы", "language": "Сменить язык", "help": "Помощь", "cancel": "Отменить"},
    "en": {"start": "Start", "report": "Send a report", "my": "My reports", "language": "Change language", "help": "Help", "cancel": "Cancel"},
}

STATUS_ICONS = {"new": "🆕", "assigned": "📨", "in_progress": "🛠", "resolved": "✅", "rejected": "⛔"}

LABELS = {
    "status": {
        "kk": {"new": "Жаңа", "assigned": "Мекемеге жіберілді", "in_progress": "Жұмыста", "resolved": "Шешілді", "rejected": "Қабылданбады"},
        "ru": {"new": "Новая", "assigned": "Передана в службу", "in_progress": "В работе", "resolved": "Решена", "rejected": "Отклонена"},
        "en": {"new": "New", "assigned": "Sent to the service", "in_progress": "In progress", "resolved": "Resolved", "rejected": "Rejected"},
    },
    "category": {
        "kk": {"road": "Жол және тротуар", "lighting": "Көше жарығы", "waste": "Қоқыс және тазалық", "water": "Су және кәріз", "heating": "Жылу", "greenery": "Көгалдандыру", "transport": "Көлік және бағдаршам", "hazard": "Қауіпті объект", "other": "Басқа"},
        "ru": {"road": "Дороги и тротуары", "lighting": "Уличное освещение", "waste": "Мусор и чистота", "water": "Вода и канализация", "heating": "Отопление", "greenery": "Озеленение", "transport": "Транспорт и светофоры", "hazard": "Опасный объект", "other": "Другое"},
        "en": {"road": "Roads and sidewalks", "lighting": "Street lighting", "waste": "Waste and cleanliness", "water": "Water and sewage", "heating": "Heating", "greenery": "Greenery", "transport": "Transport and traffic lights", "hazard": "Hazard", "other": "Other"},
    },
    "severity": {
        "kk": {"low": "Төмен", "medium": "Орташа", "high": "Жоғары"},
        "ru": {"low": "Низкая", "medium": "Средняя", "high": "Высокая"},
        "en": {"low": "Low", "medium": "Medium", "high": "High"},
    },
    "actor": {
        "kk": {"citizen": "Азамат", "ai": "ЖИ", "moderator": "Модератор", "organization": "Мекеме"},
        "ru": {"citizen": "Житель", "ai": "ИИ", "moderator": "Модератор", "organization": "Служба"},
        "en": {"citizen": "Citizen", "ai": "AI", "moderator": "Moderator", "organization": "Service"},
    },
}

S: dict[str, dict[str, str]] = {
    "btn_report": {"kk": "📷 Шағым жіберу", "ru": "📷 Отправить жалобу", "en": "📷 Send a report"},
    "btn_my": {"kk": "📋 Менің шағымдарым", "ru": "📋 Мои жалобы", "en": "📋 My reports"},
    "btn_location": {"kk": "📍 Орнымды жіберу", "ru": "📍 Отправить геолокацию", "en": "📍 Send my location"},
    "btn_address": {"kk": "✍️ Мекенжайды жазу", "ru": "✍️ Ввести адрес", "en": "✍️ Type an address"},
    "btn_skip": {"kk": "Өткізіп жіберу", "ru": "Пропустить", "en": "Skip"},
    "btn_cancel": {"kk": "❌ Болдырмау", "ru": "❌ Отменить", "en": "❌ Cancel"},
    "btn_retry": {"kk": "🔁 Қайта жіберу", "ru": "🔁 Отправить снова", "en": "🔁 Try again"},
    "btn_photos": {"kk": "🖼 Фотолар", "ru": "🖼 Фото", "en": "🖼 Photos"},
    "btn_refresh": {"kk": "🔄 Жаңарту", "ru": "🔄 Обновить", "en": "🔄 Refresh"},
    "btn_back": {"kk": "⬅️ Тізімге", "ru": "⬅️ К списку", "en": "⬅️ Back to list"},
    "btn_fb_yes": {"kk": "✅ Иә, шешілді", "ru": "✅ Да, решено", "en": "✅ Yes, fixed"},
    "btn_fb_no": {"kk": "❌ Жоқ, шешілмеді", "ru": "❌ Нет, не решено", "en": "❌ No, not fixed"},
    "lang_set": {"kk": "Тіл: Қазақша ✅", "ru": "Язык: Русский ✅", "en": "Language: English ✅"},
    "start": {
        "kk": "Сәлем! Мен <b>Snappo</b> ботымын 👋\n\n"
        "Қаладағы мәселені (шұңқыр, жанбай тұрған шам, қоқыс, су ағуы т.б.) суретке түсіріп жіберіңіз — "
        "ЖИ мәселенің түрін, қауіптілігін және жауапты мекемені өзі анықтайды. "
        "Шағымыңыз қала картасында пайда болады, ал мәртебесі өзгерген сайын мен сізге хабарлаймын.\n\n"
        "Бастау үшін «📷 Шағым жіберу» батырмасын басыңыз.",
        "ru": "Привет! Я бот <b>Snappo</b> 👋\n\n"
        "Сфотографируйте проблему в городе (яма, неработающий фонарь, мусор, протечка и т.д.) — "
        "ИИ сам определит тип, опасность и ответственную службу. "
        "Жалоба появится на карте города, а при каждом изменении статуса я вам сообщу.\n\n"
        "Чтобы начать, нажмите «📷 Отправить жалобу».",
        "en": "Hi! I'm the <b>Snappo</b> bot 👋\n\n"
        "Take a photo of a city problem (pothole, broken street light, garbage, water leak, etc.) — "
        "AI will detect its type, severity and the responsible service. "
        "Your report appears on the city map, and I'll notify you whenever its status changes.\n\n"
        "Tap «📷 Send a report» to begin.",
    },
    "help": {
        "kk": "<b>Қалай пайдалану керек</b>\n"
        "1. «📷 Шағым жіберу» — 1–5 фото жіберіңіз.\n"
        "2. Орныңызды жіберіңіз (📍 батырмасы немесе 📎 → Геолокация) не мекенжайды жазыңыз.\n"
        "3. Қысқаша сипаттама жазыңыз немесе өткізіп жіберіңіз.\n\n"
        "«📋 Менің шағымдарым» — шағымдарыңыздың мәртебесі мен тарихы.\n"
        "/language — тілді ауыстыру\n/cancel — ағымдағы шағымды болдырмау.",
        "ru": "<b>Как пользоваться</b>\n"
        "1. «📷 Отправить жалобу» — пришлите 1–5 фото.\n"
        "2. Отправьте геолокацию (кнопка 📍 или 📎 → Геолокация) или введите адрес.\n"
        "3. Добавьте короткое описание или пропустите.\n\n"
        "«📋 Мои жалобы» — статус и история ваших жалоб.\n"
        "/language — сменить язык\n/cancel — отменить текущую жалобу.",
        "en": "<b>How to use</b>\n"
        "1. «📷 Send a report» — send 1–5 photos.\n"
        "2. Share your location (📍 button or 📎 → Location) or type an address.\n"
        "3. Add a short description or skip.\n\n"
        "«📋 My reports» — status and history of your reports.\n"
        "/language — change language\n/cancel — cancel the current report.",
    },
    "generic_error": {
        "kk": "Қазір жіберу мүмкін болмады, кейінірек қайталаңыз.",
        "ru": "Сейчас не удалось отправить, попробуйте позже.",
        "en": "Couldn't send right now, please try again later.",
    },
    "cancelled": {"kk": "Болдырылмады. Басты мәзір 👇", "ru": "Отменено. Главное меню 👇", "en": "Cancelled. Main menu 👇"},
    "ask_photos": {
        "kk": "Мәселенің суретін жіберіңіз (1–5 фото, альбом ретінде де болады).",
        "ru": "Пришлите фото проблемы (1–5 фото, можно альбомом).",
        "en": "Send a photo of the problem (1–5 photos, an album works too).",
    },
    "photos_only": {
        "kk": "Тек фото жіберіңіз 📷 (видео мен файл қабылданбайды).",
        "ru": "Пришлите только фото 📷 (видео и файлы не принимаются).",
        "en": "Please send photos only 📷 (videos and files are not accepted).",
    },
    "photo_as_file": {
        "kk": "Суретті файл ретінде емес, фото ретінде жіберіңіз 📷",
        "ru": "Отправьте снимок как фото, а не как файл 📷",
        "en": "Send the picture as a photo, not as a file 📷",
    },
    "photos_received": {"kk": "✅ {count} фото қабылданды.", "ru": "✅ Принято фото: {count}.", "en": "✅ {count} photo(s) received."},
    "photos_dropped": {
        "kk": "Ең көбі 5 фото — артығы ({dropped}) ескерілмеді.",
        "ru": "Не больше 5 фото — лишние ({dropped}) пропущены.",
        "en": "5 photos max — {dropped} extra ignored.",
    },
    "ask_location": {
        "kk": "Енді мәселе орналасқан жерді жіберіңіз 👇\n«📍 Орнымды жіберу» батырмасын басыңыз немесе 📎 → Геолокация.\nКомпьютерден болса — «✍️ Мекенжайды жазу».",
        "ru": "Теперь отправьте место проблемы 👇\nНажмите «📍 Отправить геолокацию» или 📎 → Геолокация.\nС компьютера — «✍️ Ввести адрес».",
        "en": "Now send the location of the problem 👇\nTap «📍 Send my location» or 📎 → Location.\nOn a computer — «✍️ Type an address».",
    },
    "location_only": {
        "kk": "Орынды жіберу міндетті. «📍 Орнымды жіберу» батырмасын басыңыз, 📎 → Геолокация арқылы жіберіңіз немесе «✍️ Мекенжайды жазу» батырмасын басыңыз.",
        "ru": "Место обязательно. Нажмите «📍 Отправить геолокацию», отправьте через 📎 → Геолокация или нажмите «✍️ Ввести адрес».",
        "en": "Location is required. Tap «📍 Send my location», send it via 📎 → Location, or tap «✍️ Type an address».",
    },
    "ask_address": {
        "kk": "Мекенжайды жазыңыз: көше, үй нөмірі немесе бағдар (мысалы: «Абай к-сі 12, мектеп алдында»).",
        "ru": "Введите адрес: улица, дом или ориентир (например: «ул. Абая 12, у школы»).",
        "en": "Type the address: street, building or a landmark (e.g. «12 Abai St, near the school»).",
    },
    "address_invalid": {
        "kk": "Мекенжай 3–300 таңба болуы керек. Қайта жазыңыз.",
        "ru": "Адрес должен быть от 3 до 300 символов. Попробуйте ещё раз.",
        "en": "The address must be 3–300 characters. Please try again.",
    },
    "ask_text": {
        "kk": "Мәселені қысқаша сипаттаңыз (міндетті емес) немесе «Өткізіп жіберу» батырмасын басыңыз.",
        "ru": "Кратко опишите проблему (необязательно) или нажмите «Пропустить».",
        "en": "Briefly describe the problem (optional) or tap «Skip».",
    },
    "text_only": {
        "kk": "Мәтін жазыңыз немесе «Өткізіп жіберу» батырмасын басыңыз.",
        "ru": "Напишите текст или нажмите «Пропустить».",
        "en": "Type a text or tap «Skip».",
    },
    "text_too_long": {
        "kk": "Мәтін тым ұзын (ең көбі {limit} таңба). Қысқартып жіберіңіз.",
        "ru": "Текст слишком длинный (не больше {limit} символов). Сократите его.",
        "en": "The text is too long ({limit} characters max). Please shorten it.",
    },
    "analyzing": {
        "kk": "⏳ ЖИ талдап жатыр… Бұл 5–45 секунд алуы мүмкін.",
        "ru": "⏳ ИИ анализирует… Это может занять 5–45 секунд.",
        "en": "⏳ AI is analysing… This can take 5–45 seconds.",
    },
    "retry_hint": {
        "kk": "Деректеріңіз сақталды. «🔁 Қайта жіберу» батырмасын басыңыз немесе болдырмаңыз.",
        "ru": "Данные сохранены. Нажмите «🔁 Отправить снова» или отмените.",
        "en": "Your data is saved. Tap «🔁 Try again» or cancel.",
    },
    "no_pending": {
        "kk": "Жіберілетін шағым жоқ. «📷 Шағым жіберу» батырмасын басыңыз.",
        "ru": "Нет жалобы для отправки. Нажмите «📷 Отправить жалобу».",
        "en": "There's no report to send. Tap «📷 Send a report».",
    },
    "unknown": {
        "kk": "Түсінбедім 🤔 Төмендегі батырмаларды пайдаланыңыз немесе /help.",
        "ru": "Не понял 🤔 Используйте кнопки ниже или /help.",
        "en": "I didn't get that 🤔 Use the buttons below or /help.",
    },
    "accepted": {"kk": "✅ <b>Шағым қабылданды!</b>", "ru": "✅ <b>Жалоба принята!</b>", "en": "✅ <b>Report received!</b>"},
    "merged": {
        "kk": "🔁 <b>Бұл мәселе бұрын тіркелген</b> — сіздің шағымыңыз оған қосылды.",
        "ru": "🔁 <b>Эта проблема уже зарегистрирована</b> — ваша жалоба добавлена к ней.",
        "en": "🔁 <b>This problem was already reported</b> — your report was added to it.",
    },
    "people": {"kk": "👥 {n} адам растады", "ru": "👥 Подтвердили: {n}", "en": "👥 Confirmed by {n} people"},
    "f_status": {"kk": "Мәртебе", "ru": "Статус", "en": "Status"},
    "f_category": {"kk": "Санат", "ru": "Категория", "en": "Category"},
    "f_severity": {"kk": "Қауіптілігі", "ru": "Опасность", "en": "Severity"},
    "f_org": {"kk": "Мекеме", "ru": "Служба", "en": "Service"},
    "f_org_ai": {"kk": "Мекеме (ЖИ ұсынысы)", "ru": "Служба (предложение ИИ)", "en": "Service (AI suggestion)"},
    "f_address": {"kk": "Мекенжай", "ru": "Адрес", "en": "Address"},
    "f_contractor": {"kk": "Мердігер", "ru": "Подрядчик", "en": "Contractor"},
    "warranty_title": {"kk": "⚠️ <b>Кепілдік жағдайы</b>", "ru": "⚠️ <b>Гарантийный случай</b>", "en": "⚠️ <b>Warranty case</b>"},
    "warranty_body": {
        "kk": "Бұл жер бұрын жөнделген және әлі кепілдік мерзімінде.",
        "ru": "Это место уже ремонтировали, и гарантийный срок ещё не истёк.",
        "en": "This spot was repaired before and is still under warranty.",
    },
    "warranty_fixed": {"kk": "Жөнделген күні: {date}", "ru": "Дата ремонта: {date}", "en": "Repaired on: {date}"},
    "warranty_until": {"kk": "Кепілдік мерзімі: {date} дейін", "ru": "Гарантия до: {date}", "en": "Warranty until: {date}"},
    "warranty_redo": {
        "kk": "Жөндеу мердігердің есебінен қайта жасалуы тиіс.",
        "ru": "Ремонт должен быть переделан за счёт подрядчика.",
        "en": "The repair must be redone at the contractor's cost.",
    },
    "ai_unavailable": {
        "kk": "ℹ️ ЖИ қазір қолжетімсіз — шағымыңызды модератор қолмен қарайды.",
        "ru": "ℹ️ ИИ сейчас недоступен — жалобу вручную рассмотрит модератор.",
        "en": "ℹ️ AI is unavailable right now — a moderator will review your report manually.",
    },
    "will_notify": {
        "kk": "Мәртебе өзгергенде сізге хабарлаймын 🔔",
        "ru": "Сообщу, когда статус изменится 🔔",
        "en": "I'll notify you when the status changes 🔔",
    },
    "server_text_note": {
        "kk": "",
        "ru": "\n<i>Название и описание формирует сервер на казахском языке.</i>",
        "en": "\n<i>The title and description are generated by the server in Kazakh.</i>",
    },
    "my_title": {"kk": "<b>Менің шағымдарым</b>", "ru": "<b>Мои жалобы</b>", "en": "<b>My reports</b>"},
    "my_more": {"kk": "…және тағы {n}", "ru": "…и ещё {n}", "en": "…and {n} more"},
    "my_pick": {
        "kk": "Толық ақпарат үшін шағымды таңдаңыз 👇",
        "ru": "Выберите жалобу, чтобы увидеть подробности 👇",
        "en": "Pick a report to see the details 👇",
    },
    "my_empty": {
        "kk": "Сізде әзірге шағым жоқ 🙂\nҚаладағы мәселені көрсеңіз, «📷 Шағым жіберу» батырмасын басыңыз.",
        "ru": "У вас пока нет жалоб 🙂\nУвидите проблему в городе — нажмите «📷 Отправить жалобу».",
        "en": "You have no reports yet 🙂\nSpot a problem in the city? Tap «📷 Send a report».",
    },
    "my_error": {
        "kk": "Шағымдарды қазір алу мүмкін болмады, кейінірек қайталаңыз.",
        "ru": "Сейчас не удалось загрузить жалобы, попробуйте позже.",
        "en": "Couldn't load your reports right now, please try again later.",
    },
    "issue_error": {
        "kk": "Шағымды қазір ашу мүмкін болмады, кейінірек қайталаңыз.",
        "ru": "Сейчас не удалось открыть жалобу, попробуйте позже.",
        "en": "Couldn't open the report right now, please try again later.",
    },
    "photos_error": {
        "kk": "Фотоларды қазір жүктеу мүмкін болмады.",
        "ru": "Сейчас не удалось загрузить фото.",
        "en": "Couldn't load the photos right now.",
    },
    "photo_before": {"kk": "Бұрын", "ru": "До", "en": "Before"},
    "photo_after": {"kk": "Кейін (жөндеуден соң)", "ru": "После ремонта", "en": "After the repair"},
    "rejected_reason": {"kk": "⛔ Қабылданбау себебі: {reason}", "ru": "⛔ Причина отказа: {reason}", "en": "⛔ Rejection reason: {reason}"},
    "resolved_title": {"kk": "✅ <b>Шешілді</b>", "ru": "✅ <b>Решена</b>", "en": "✅ <b>Resolved</b>"},
    "resolved_note": {"kk": "Мекеме: {note}", "ru": "Служба: {note}", "en": "Service: {note}"},
    "fix_ok": {"kk": "ЖИ тексерісі: жөндеу расталды ✔️", "ru": "Проверка ИИ: ремонт подтверждён ✔️", "en": "AI check: repair confirmed ✔️"},
    "fix_bad": {"kk": "ЖИ тексерісі: жөндеу расталмады ✖️", "ru": "Проверка ИИ: ремонт не подтверждён ✖️", "en": "AI check: repair not confirmed ✖️"},
    "warranty_short": {"kk": "Кепілдік: {date} дейін", "ru": "Гарантия до {date}", "en": "Warranty until {date}"},
    "citizen_confirmed": {"kk": "Тұрғын растады ✔️", "ru": "Житель подтвердил ✔️", "en": "Confirmed by the citizen ✔️"},
    "ask_feedback": {
        "kk": "Мәселе расымен шешілді ме? Төменде жауап беріңіз 👇",
        "ru": "Проблема действительно решена? Ответьте ниже 👇",
        "en": "Is the problem really fixed? Answer below 👇",
    },
    "history": {"kk": "<b>Тарихы</b>", "ru": "<b>История</b>", "en": "<b>History</b>"},
    "fb_confirmed": {
        "kk": "Рахмет! Мәселенің шешілгенін растадыңыз ✅",
        "ru": "Спасибо! Вы подтвердили, что проблема решена ✅",
        "en": "Thank you! You confirmed the problem is fixed ✅",
    },
    "fb_ask_comment": {
        "kk": "Не дұрыс емес? Қысқаша жазыңыз (міндетті емес) немесе «Өткізіп жіберу» батырмасын басыңыз.",
        "ru": "Что не так? Напишите кратко (необязательно) или нажмите «Пропустить».",
        "en": "What's wrong? Write briefly (optional) or tap «Skip».",
    },
    "fb_disputed": {
        "kk": "🔁 Шағым қайта ашылды. Мекеме қайта қарайды, мәртебе өзгергенде хабарлаймын.",
        "ru": "🔁 Жалоба снова открыта. Служба рассмотрит её повторно, я сообщу об изменениях.",
        "en": "🔁 The report was reopened. The service will review it again; I'll keep you posted.",
    },
    "fb_error": {
        "kk": "Жауапты қазір жіберу мүмкін болмады, кейінірек қайталаңыз.",
        "ru": "Сейчас не удалось отправить ответ, попробуйте позже.",
        "en": "Couldn't send your answer right now, please try again later.",
    },
    "notify_status": {"kk": "🔔 «{title}»: {status}", "ru": "🔔 «{title}»: {status}", "en": "🔔 «{title}»: {status}"},
    "notify_resolved": {
        "kk": "Расымен шешілгенін растаңыз.",
        "ru": "Подтвердите, что проблема действительно решена.",
        "en": "Please confirm it is really fixed.",
    },
}


def norm(lang: str | None) -> str:
    return lang if lang in LANGS else DEFAULT_LANG


def t(lang: str | None, key: str, **kwargs) -> str:
    text = S[key][norm(lang)]
    return text.format(**kwargs) if kwargs else text


def variants(key: str) -> set[str]:
    return set(S[key].values())


def label(lang: str | None, kind: str, code: str | None, fallback: str | None = None) -> str:
    return LABELS[kind][norm(lang)].get(code or "", fallback or code or "")


def fmt_moment(value: str | None, pattern: str) -> str:
    if not value:
        return "—"
    try:
        moment = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return value
    if moment.tzinfo:
        moment = moment.astimezone(LOCAL_TZ)
    return moment.strftime(pattern)


def fmt_date(value: str | None) -> str:
    return fmt_moment(value, "%d.%m.%Y")


def fmt_datetime(value: str | None) -> str:
    return fmt_moment(value, "%d.%m.%Y %H:%M")


def status_icon(status: str | None) -> str:
    return STATUS_ICONS.get(status or "", "•")


def photos_received(lang: str, count: int, dropped: int) -> str:
    text = t(lang, "photos_received", count=count)
    if dropped:
        text += "\n" + t(lang, "photos_dropped", dropped=dropped)
    return text


def _status(lang: str, issue: dict) -> str:
    return escape(label(lang, "status", issue.get("status"), issue.get("status_label")))


def _warranty_block(lang: str, issue: dict) -> list[str]:
    warranty = issue.get("warranty") or {}
    contractor = warranty.get("contractor") or issue.get("contractor")
    until = warranty.get("warranty_until") or issue.get("warranty_until")
    block = ["\n" + t(lang, "warranty_title"), t(lang, "warranty_body")]
    if contractor:
        block.append(f"{t(lang, 'f_contractor')}: {escape(contractor)}")
    if warranty.get("fixed_at"):
        block.append(t(lang, "warranty_fixed", date=fmt_date(warranty["fixed_at"])))
    if until:
        block.append(t(lang, "warranty_until", date=fmt_date(until)))
    block.append(t(lang, "warranty_redo"))
    return block


def _org_line(lang: str, issue: dict) -> str | None:
    if issue.get("organization"):
        return f"{t(lang, 'f_org')}: {escape(issue['organization'].get('name') or '')}"
    if issue.get("suggested_organization"):
        return f"{t(lang, 'f_org_ai')}: {escape(issue['suggested_organization'].get('name') or '')}"
    return None


def _people(issue: dict) -> int:
    return (issue.get("reports_count") or 0) + (issue.get("confirmations_count") or 0)


def _labels_block(lang: str, issue: dict) -> list[str]:
    lines = []
    if issue.get("category"):
        lines.append(f"{t(lang, 'f_category')}: {escape(label(lang, 'category', issue['category'], issue.get('category_label')))}")
    if issue.get("severity"):
        lines.append(f"{t(lang, 'f_severity')}: {escape(label(lang, 'severity', issue['severity'], issue.get('severity_label')))}")
    org = _org_line(lang, issue)
    if org:
        lines.append(org)
    return lines


def submit_result(lang: str, result: dict) -> str:
    issue = result.get("issue") or {}
    title = escape(issue.get("title") or "Snappo")
    lines: list[str] = []
    if result.get("merged"):
        lines += [t(lang, "merged"), f"\n<b>{title}</b>", t(lang, "people", n=_people(issue))]
    else:
        lines += [t(lang, "accepted"), f"\n<b>{title}</b>"] + _labels_block(lang, issue)
    lines.append(f"{t(lang, 'f_status')}: {_status(lang, issue)}")
    if issue.get("warranty_case"):
        lines += _warranty_block(lang, issue)
    if result.get("ai_available") is False:
        lines.append("\n" + t(lang, "ai_unavailable"))
    lines.append("\n" + t(lang, "will_notify"))
    note = t(lang, "server_text_note")
    if note:
        lines.append(note)
    return "\n".join(lines)


def recent_issues(issues: list[dict]) -> list[dict]:
    return sorted(issues, key=lambda i: i.get("created_at") or "", reverse=True)[:10]


def my_issues(lang: str, issues: list[dict]) -> str:
    items = recent_issues(issues)
    lines = [t(lang, "my_title"), ""]
    for issue in items:
        title = escape(issue.get("title") or "Snappo")
        lines.append(f"{status_icon(issue.get('status'))} <b>{title}</b>\n{_status(lang, issue)} · {fmt_date(issue.get('created_at'))}")
    if len(issues) > len(items):
        lines.append(t(lang, "my_more", n=len(issues) - len(items)))
    lines.append("\n" + t(lang, "my_pick"))
    return "\n".join(lines)


def issue_detail(lang: str, issue: dict) -> str:
    title = escape(issue.get("title") or "Snappo")
    lines = [
        f"{status_icon(issue.get('status'))} <b>{title}</b>",
        f"№{issue.get('id')} · {fmt_datetime(issue.get('created_at'))}",
        "",
        f"{t(lang, 'f_status')}: <b>{_status(lang, issue)}</b>",
    ] + _labels_block(lang, issue)
    if issue.get("address"):
        lines.append(f"{t(lang, 'f_address')}: {escape(issue['address'])}")
    if _people(issue) > 1:
        lines.append(t(lang, "people", n=_people(issue)))
    if issue.get("summary") and issue.get("summary") != issue.get("title"):
        lines.append(f"\n<i>{escape(issue['summary'])}</i>")

    if issue.get("status") == "rejected" and issue.get("rejection_reason"):
        lines.append("\n" + t(lang, "rejected_reason", reason=escape(issue["rejection_reason"])))

    if issue.get("status") == "resolved":
        head = t(lang, "resolved_title")
        if issue.get("resolved_at"):
            head += f" · {fmt_date(issue['resolved_at'])}"
        block = ["\n" + head]
        if issue.get("resolution_note"):
            block.append(t(lang, "resolved_note", note=escape(issue["resolution_note"])))
        if issue.get("fix_verified") is True:
            block.append(t(lang, "fix_ok"))
        elif issue.get("fix_verified") is False:
            block.append(t(lang, "fix_bad"))
        if issue.get("fix_comment"):
            block.append(f"<i>{escape(issue['fix_comment'])}</i>")
        if issue.get("contractor"):
            block.append(f"{t(lang, 'f_contractor')}: {escape(issue['contractor'])}")
        if issue.get("warranty_until"):
            block.append(t(lang, "warranty_short", date=fmt_date(issue["warranty_until"])))
        if issue.get("citizen_feedback") == "confirmed":
            block.append(t(lang, "citizen_confirmed"))
        else:
            block.append("\n" + t(lang, "ask_feedback"))
        lines += block

    if issue.get("warranty_case"):
        lines += _warranty_block(lang, issue)

    events = (issue.get("events") or [])[-12:]
    if events:
        lines.append("\n" + t(lang, "history"))
        for event in events:
            actor = label(lang, "actor", event.get("actor"))
            status = escape(label(lang, "status", event.get("status"), event.get("status_label")))
            line = f"{status_icon(event.get('status'))} {fmt_datetime(event.get('created_at'))} — {status}"
            if actor:
                line += f" ({escape(actor)})"
            if event.get("note"):
                line += f"\n    {escape(event['note'])}"
            lines.append(line)
    return "\n".join(lines)


def notification(lang: str, item: dict, issue: dict | None) -> str:
    if norm(lang) == "kk" or not issue:
        return f"🔔 {escape(item.get('message') or '')}"
    text = t(lang, "notify_status", title=escape(issue.get("title") or "Snappo"), status=_status(lang, issue))
    if issue.get("status") == "rejected" and issue.get("rejection_reason"):
        text += "\n" + t(lang, "rejected_reason", reason=escape(issue["rejection_reason"]))
    if issue.get("status") == "resolved" and not issue.get("citizen_feedback"):
        text += "\n" + t(lang, "notify_resolved")
    return text
