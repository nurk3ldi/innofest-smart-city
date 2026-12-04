SEVERITIES = {
    "low": "Төмен",
    "medium": "Орташа",
    "high": "Жоғары",
}

STATUSES = {
    "new": "Жаңа",
    "assigned": "Мекемеге жіберілді",
    "in_progress": "Жұмыста",
    "resolved": "Шешілді",
    "rejected": "Қабылданбады",
}

ORGANIZATIONS = [
    {
        "slug": "roads",
        "name": "Жол қызметі",
        "description": "Жол, тротуар, шұңқыр, жол белгілері мен жол жабындысы",
        "color": "#ea580c",
    },
    {
        "slug": "lighting",
        "name": "Қалалық жарық қызметі",
        "description": "Көше шамдары, бағаналар, түнгі жарықтандыру",
        "color": "#ca8a04",
    },
    {
        "slug": "sanitation",
        "name": "Тазалық қызметі",
        "description": "Қоқыс жәшіктері, заңсыз қоқыс үйінділері, көше тазалығы",
        "color": "#16a34a",
    },
    {
        "slug": "water",
        "name": "Су арнасы",
        "description": "Су құбыры, кәріз, су ағуы, люктер",
        "color": "#0284c7",
    },
    {
        "slug": "heating",
        "name": "Жылу желілері",
        "description": "Жылу құбырлары, жылу трассасындағы ақаулар, бу шығуы",
        "color": "#dc2626",
    },
    {
        "slug": "greenery",
        "name": "Көгалдандыру қызметі",
        "description": "Ағаштар, саябақтар, көгалдар, суару жүйелері",
        "color": "#65a30d",
    },
    {
        "slug": "transport",
        "name": "Көлік және жол қозғалысы бөлімі",
        "description": "Бағдаршамдар, аялдамалар, жол қозғалысын ұйымдастыру",
        "color": "#7c3aed",
    },
    {
        "slug": "city_services",
        "name": "Қала шаруашылығы бөлімі",
        "description": "Қауіпті объектілер, бұзылған құрылымдар, балалар алаңдары, басқа мәселелер",
        "color": "#475569",
    },
]

CATEGORIES = {
    "road": {"name": "Жол және тротуар", "organization": "roads"},
    "lighting": {"name": "Көше жарығы", "organization": "lighting"},
    "waste": {"name": "Қоқыс және тазалық", "organization": "sanitation"},
    "water": {"name": "Су және кәріз", "organization": "water"},
    "heating": {"name": "Жылу", "organization": "heating"},
    "greenery": {"name": "Көгалдандыру", "organization": "greenery"},
    "transport": {"name": "Көлік және бағдаршам", "organization": "transport"},
    "hazard": {"name": "Қауіпті объект", "organization": "city_services"},
    "other": {"name": "Басқа", "organization": "city_services"},
}

ROUTES: dict[str, str] = {code: item["organization"] for code, item in CATEGORIES.items()}


def route_of(category: str) -> str:
    return ROUTES.get(category) or CATEGORIES.get(category, CATEGORIES["other"])["organization"]


SEVERITY_WEIGHT = {"low": 1.0, "medium": 2.0, "high": 3.0}
