<div align="center">

# Snappo

**Суретке түсір. Қалғанын ЖИ шешеді.**

Қала мәселелерін тіркеу және **қала жөндеуін азаматтардың өздері тексеруі** үшін платформа.<br>
INNOFEST Qyzylorda 2026 · AI Software · «Ақылды қала» бағыты

[Мүмкіндіктер](#мүмкіндіктер) · [Скриншоттар](#интерфейс) · [Архитектура](#архитектура) · [Іске қосу](#жергілікті-іске-қосу) · [Deploy](#deploy) · [API](docs/API.md)

<img src="docs/screenshots/landing.jpg" alt="Snappo лендинг беті" width="100%">

</div>

---

## Мазмұны

1. [Мәселе және шешім](#мәселе-және-шешім)
2. [Snappo-ның ерекшелігі: жөндеу аудиті](#snappo-ның-ерекшелігі-жөндеу-аудиті)
3. [Мүмкіндіктер](#мүмкіндіктер)
4. [Интерфейс](#интерфейс)
5. [ЖИ не істейді](#жи-не-істейді)
6. [Рөлдер](#рөлдер)
7. [Платформалар](#платформалар)
8. [Архитектура](#архитектура)
9. [Технологиялар](#технологиялар)
10. [Репозиторий құрылымы](#репозиторий-құрылымы)
11. [Жергілікті іске қосу](#жергілікті-іске-қосу)
12. [Орта айнымалылары](#орта-айнымалылары)
13. [Deploy](#deploy)
14. [Қауіпсіздік](#қауіпсіздік)
15. [Демо деректер мен аккаунттар](#демо-деректер-мен-аккаунттар)
16. [Не дайын алынды, ЖИ не істейді, біз не жасадық](#не-дайын-алынды-жи-не-істейді-біз-не-жасадық)

---

## Мәселе және шешім

**Мәселе.** Тұрғындар қаладағы мәселені күн сайын көреді: жолдағы шұңқыр, жанбайтын шам, толған қоқыс жәшігі, ашық люк, су ағып жатқан құбыр. Бірақ:

- кімге хабарлау керегін білмейді, ресми өтініш жазу ұзақ әрі күрделі;
- мекемелер шағымды «орындалды» деп жабады, ал іс жүзінде ештеңе өзгермейді;
- мердігерлер бір жерді бюджет қаражатымен қайта-қайта жамайды, дегенмен келісімшартта **кепілдік мерзімі** бар.

**Шешім.** Тұрғын мәселені суретке түсіреді, орны GPS арқылы белгіленеді. Қалғанын Snappo жасайды:

1. ЖИ фотодан мәселенің түрін, қауіптілігін және жауапты мекемені анықтайды, ресми өтініш мәтінін жазады.
2. Мәселе қала картасына шығады, ал бақылаушы (әкімдік диспетчері) оны мекемеге жібереді.
3. Мекеме жұмысты орындап, «кейін» фотосын жүктейді.
4. ЖИ «дейін» және «кейін» фотоларын салыстырып, жұмыстың шынымен орындалғанын тексереді.
5. Тұрғын хабарлама алып, жөндеуді растайды немесе дау айтады.

> «Қала бір шұңқырды үш рет жамайды. Snappo оны бірінші рет көрсетеді.»

## Snappo-ның ерекшелігі: жөндеу аудиті

«Фото → ЖИ → мекеме» бағыты — тек негіз. Snappo-ның басты құндылығы — **қала жөндеуінің азаматтық аудиті**:

| | Не істейді |
|---|---|
| **Жалған жабуды бұғаттау** | Мекеме «шешілді» дегенде ЖИ «дейін/кейін» фотоларын салыстырады. Тұрғын «шешілмеді» десе, шағым қайта ашылады. |
| **Кепілдік жағдайы** | Мекеме жөндеуді жабарда мердігерді және кепілдік мерзімін көрсетеді. Сол жерде, сол санатта кепілдік ішінде жаңа шағым түссе, Snappo оны **кепілдік жағдайы** деп белгілейді. ЖИ бұрынғы жөндеумен салыстырып растайды, ал ресми хат жұмысты мердігердің өз есебінен қайта істеуді талап етеді. |
| **Мердігерлер рейтингі** | Әкімдік әр мердігер бойынша көреді: неше жөндеу жасады, кепілдік ішінде неше рет қайта бұзылды. |
| **Жөндеу есебі** | Фото, мердігер, мерзімдер, кепілдік, тарих және тұрғын растауы бар «Жөндеу жұмысы туралы есеп». PDF ретінде жүктеуге болады. |

<img src="web/public/images/landing/warranty.jpg" alt="Кепілдік жағдайы" width="100%">

## Мүмкіндіктер

**Тұрғын (web PWA, mobile қолданба, Telegram бот)**
- 5 фотоға дейін, GPS немесе қолмен жазылған мекенжай, қысқа мәтін. Санат таңдаудың қажеті жоқ, оны ЖИ анықтайды.
- Қала картасы, «Қала бүгін» ЖИ шолуы, жақын маңдағы мәселелер.
- «Менің шағымдарым»: іздеу, күй бойынша сүзгі, күйлер тізбегі (timeline), дейін/кейін фотолары.
- «Мен де көрдім»: бар мәселені растау. Растағандар саны артқан сайын мәселенің басымдығы өседі.
- Жөндеуді растау немесе дау айту.
- Күй өзгергенде хабарлама келеді.
- Аккаунт: PWA-да міндетті емес, mobile-да міндетті. Құрылғыдағы анонимді шағымдар аккаунтқа көшеді.
- Құпиясөзді пошта арқылы қалпына келтіру (6 таңбалы код).

**Бақылаушы (әкімдік диспетчері)**
- Жаңа шағымдар кезегі және ЖИ ұсынысы (санат, қауіптілік, мекеме, сенімділік).
- ЖИ ұсынысын қабылдау немесе түзету, мекемеге жіберу, себебін көрсетіп қабылдамау.
- ЖИ күмәнді деп белгілеген шағымдар (спам, жарамсыз фото), даулы жабулар, кепілдік жағдайлары.

**Мекеме**
- Мекемеге жіберілген шағымдар, «Жұмыста» күйі.
- «Шешілді»: «кейін» фотосы, мердігер, кепілдік мерзімі, ЖИ-дің жұмысты тексеруі.
- Мекеме деректемелері және жөндеу есебі (PDF).

**Әкімдік**
- Толық статистика: мекемелер, бақылаушы, мердігерлер, санаттар.
- Барлық шағымды тек оқу режимінде қарау.
- Бақылаушыға немесе мекемеге ішкі ескерту жіберу; тұрғындар оны көрмейді.

**Әкімші**
- Қызметкер аккаунттары: жасау, рөл беру, бұғаттау, құпиясөз.
- Мекемелер және санаттар бойынша бағыттау: ЖИ қай санатқа қай мекемені ұсынатыны.
- Әр өзгерістің жүйе журналы. Демо деректерді бастапқы күйге қайтару.

## Интерфейс

### Web: тұрғын

| Басты бет (компьютер) | Телефон (PWA) |
|---|---|
| <img src="web/public/images/landing/citizen-home.jpg" alt="Тұрғынның басты беті"> | <img src="web/public/images/landing/phone-report.jpg" alt="Шағым жіберу, телефон" width="260"> <img src="web/public/images/landing/phone-home.jpg" alt="Басты бет, телефон" width="260"> |

### Бақылаушы

<img src="web/public/images/landing/moderator.jpg" alt="Бақылаушы панелі" width="100%">

### Мекеме

<img src="web/public/images/landing/organization.jpg" alt="Мекеме панелі" width="100%">

### Әкімдік

| Шолу | Мердігерлер рейтингі |
|---|---|
| <img src="web/public/images/landing/akimat.jpg" alt="Әкімдік шолуы"> | <img src="web/public/images/landing/contractors.jpg" alt="Мердігерлер рейтингі"> |

<img src="web/public/images/landing/akimat-map.jpg" alt="Қызметкерлер картасы" width="100%">

### Әкімші

<img src="docs/screenshots/admin.jpg" alt="Әкімші панелі: қызметкерлер" width="100%">

### Кіру, тіркелу, құпиясөзді қалпына келтіру

| Қызметкерлер кіру беті | Тұрғын тіркелуі | Құпиясөзді қалпына келтіру |
|---|---|---|
| <img src="docs/screenshots/login.jpg" alt="Кіру беті"> | <img src="docs/screenshots/account.jpg" alt="Тіркелу" width="220"> | <img src="docs/screenshots/reset.jpg" alt="Құпиясөзді қалпына келтіру" width="220"> |

### Desktop (Electron)

<img src="docs/screenshots/desktop.jpg" alt="Snappo desktop қолданбасы" width="100%">

## ЖИ не істейді

ЖИ = **Claude** (Anthropic API). Барлық шақыру тек серверде (`server/app/services/ai.py`) орындалады, ЖИ кілті клиентке ешқашан жіберілмейді. Әр шақыруда таймаут бар. ЖИ жауап бермесе, жүйе құламайды: шағым қабылданады да, бақылаушыға жіберіледі.

**Бірінші тірек: фотоны түсіну.** Бір шақыруда, құрылымды JSON түрінде:
- мәселенің санаты (жол, жарық, қоқыс, су, жылу, көгалдандыру, көлік, қауіпті объект);
- қауіптілік деңгейі және жауапты мекеме;
- қысқа атау мен түйіндеме;
- мекемеге арналған ресми өтініш мәтіні;
- спам немесе жарамсыз фото белгісі (бақылаушыға көмек);
- кепілдік жағдайында: жаңа фото бұрын жөнделген ақаудың қайталануы ма.

**Екінші тірек: жөндеу аудиті.**
- «Дейін» және «кейін» фотоларын салыстырып, мәселенің шынымен шешілгенін тексеру;
- жөндеу есебінің мәтінін сол шақыруда жазу.

**Қосымша:** «Қала бүгін», яғни қала жағдайының қысқа шолуы. Ол жеңіл модельмен ең көбі 2 сағатта бір рет жасалады.

## Рөлдер

| Рөл | Қайда жұмыс істейді | Кіру |
|---|---|---|
| Тұрғын | Web PWA, iOS/Android қолданба, Telegram бот | PWA-да аккаунт міндетті емес, mobile-да міндетті, ботта Telegram ID |
| Бақылаушы | Web, desktop | Email + құпиясөз, «Демо ретінде кіру» |
| Мекеме | Web, desktop | Email + құпиясөз, «Демо ретінде кіру» |
| Әкімдік | Web, desktop | Email + құпиясөз, «Демо ретінде кіру» |
| Әкімші | Web, desktop | Email + құпиясөз, «Демо ретінде кіру» |

**Мәселенің өмірлік циклі**

```mermaid
stateDiagram-v2
    [*] --> new: тұрғын жіберді, ЖИ талдады
    new --> assigned: бақылаушы мекемеге жіберді
    new --> rejected: спам / жарамсыз
    assigned --> in_progress: мекеме жұмысты бастады
    assigned --> rejected
    in_progress --> resolved: «кейін» фото, ЖИ тексерді
    resolved --> assigned: тұрғын дау айтты
    resolved --> [*]: тұрғын растады
```

## Платформалар

Барлық платформа бір API-ге қосылады ([docs/API.md](docs/API.md)), сондықтан шағым қайдан жіберілсе де бір картаға және бір кезекке түседі.

| Платформа | Папка | Кімге | Технология |
|---|---|---|---|
| Web + PWA | `web/` | барлық рөл | React, Vite, TypeScript, CSS Modules, vite-plugin-pwa |
| Mobile | `mobile/` | тұрғын | Expo SDK 58, React Native, Expo Router |
| Desktop | `desktop/` | бақылаушы, мекеме, әкімдік, әкімші | Electron, electron-builder |
| Telegram бот | `bot/` | тұрғын (қазақша, орысша, ағылшынша) | Python, aiogram 3 |
| Backend | `server/` | бәрі | Python, FastAPI, SQLAlchemy, PostgreSQL |

## Архитектура

```mermaid
flowchart LR
    subgraph Clients[Клиенттер]
        PWA[Web / PWA<br>React]
        MOB[Mobile<br>Expo]
        DESK[Desktop<br>Electron]
        BOT[Telegram бот<br>aiogram]
    end

    subgraph Railway
        API[FastAPI<br>/api/v1 + web SPA]
        DB[(PostgreSQL<br>деректер + медиа bytea)]
        BOTSVC[Бот сервисі]
    end

    AI[Claude API]
    MAIL[Пошта<br>Apps Script / Brevo / Resend]
    TG[Telegram]

    PWA -->|HTTPS, cookie| API
    DESK -->|HTTPS, cookie| API
    MOB -->|HTTPS, Bearer token| API
    BOT --- BOTSVC
    BOTSVC -->|HTTPS| API
    TG <--> BOTSVC
    API --> DB
    API -->|фото талдау, аудит| AI
    API -->|құпиясөз коды| MAIL
```

- **Бір сервис:** FastAPI әрі `/api/*`-ге жауап береді, әрі жиналған web қолданбаны береді. Бір URL болғандықтан CORS мәселесі жоқ.
- **Медиа PostgreSQL-де** (`bytea`) сақталады. Сыртқы сақтау орны керек емес, redeploy кезінде фотолар жоғалмайды. Клиент фотоны жібермес бұрын сығады (ең үлкен жағы 1600 px, JPEG).
- **Кестелер** `create_all` арқылы жасалып, `seed.py` арқылы синтетикалық деректермен толтырылады. Жаңа бағандар үшін `db.py`-де `ADD COLUMN IF NOT EXISTS` қолданылады.

## Технологиялар

| Қабат | Технология |
|---|---|
| Backend | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), psycopg, Pillow, httpx |
| Дерекқор | PostgreSQL 16 |
| ЖИ | Anthropic Python SDK, Claude (`claude-opus-5-5`, шолу үшін `claude-haiku-5-5`), құрылымды шығыс |
| Web | React, Vite, TypeScript, React Router, CSS Modules, Leaflet + OpenStreetMap, Hugeicons, vite-plugin-pwa (Workbox) |
| Mobile | Expo SDK 58, React Native 0.88, Expo Router, react-native-maps, expo-image-picker, expo-location, expo-secure-store |
| Desktop | Electron 45, electron-builder (AppImage, NSIS, DMG) |
| Бот | aiogram 3, httpx, SQLite |
| Дизайн | Montserrat (қазақ әріптері тексерілген), жылы сұр шыны, қызғылт сары акцент |
| Хостинг | Railway (Docker), Railway PostgreSQL |

## Репозиторий құрылымы

```
project_2/
├── Dockerfile              web-ті жинап, FastAPI арқылы береді (Railway)
├── railway.json            healthcheck /api/health
├── docker-compose.yml      жергілікті PostgreSQL (порт 5433)
├── docs/
│   ├── API.md              API келісімі (web, mobile, бот, desktop)
│   ├── email-apps-script.gs  тегін пошта жіберуші (Google Apps Script)
│   └── screenshots/
├── server/                 FastAPI backend
│   └── app/
│       ├── api/            роутерлер: auth, issues, moderation, organizations, akimat, admin, stats, media
│       ├── services/       issues (өмірлік цикл), ai, auth, mailer, reports, remarks, admin, media
│       ├── models.py, schemas.py, catalog.py, seed.py, db.py, audit.py
│       └── demo_media/     демо фотолар (Wikimedia Commons)
├── web/                    React + Vite (тұрғын + қызметкерлер + лендинг)
├── mobile/                 Expo (тұрғын қолданбасы)
├── desktop/                Electron (қызметкерлер қолданбасы)
└── bot/                    Telegram бот (aiogram)
```

## Жергілікті іске қосу

**Талаптар:** Python 3.12+ және [uv](https://docs.astral.sh/uv/), Node.js 22+, Docker.

### 1. Дерекқор, сервер, web

```bash
docker compose up -d db

cd server
uv venv .venv
uv pip install -p .venv -r requirements.txt
cp .env.example .env          # ANTHROPIC_API_KEY осында жазылады
.venv/bin/fastapi dev app/main.py

cd ../web
npm install
npm run dev
```

| | URL |
|---|---|
| Сайт | http://localhost:5173 |
| API | http://localhost:8000 |
| Swagger | http://localhost:8000/docs |

Сервер бірінші рет қосылғанда кестелер мен демо деректерді өзі жасайды. Деректерді әкімші панеліндегі «Демо деректерді қалпына келтіру» батырмасымен бастапқы күйге қайтаруға болады.

Production режимін тексеру (web мен API бір портта):

```bash
cd web && npm run build
cd ../server && WEB_DIST=../web/dist .venv/bin/uvicorn app.main:app --port 8000
```

Телефоннан тексеру: камера мен GPS тек HTTPS-те жұмыс істейді. Ол үшін `cd web && npm run dev:https` іске қосып, телефонда `https://<компьютер IP>:5173` ашыңыз.

### 2. Mobile (Expo Go)

```bash
cd mobile
npm install
echo "EXPO_PUBLIC_API_URL=http://<компьютер IP>:8000" > .env
npx expo start
```

- Телефон мен компьютер бір желіде болуы керек, ал сервер `--host 0.0.0.0` параметрімен іске қосылуы керек.
- Брандмауэр болса, 8081 (Expo) мен API портын жергілікті желі үшін ашыңыз.
- iOS-та Expo Go мен Expo CLI-да бір Expo аккаунтымен кіру керек (`npx expo login`).

Толығырақ: [mobile/README.md](mobile/README.md).

### 3. Desktop (Electron)

```bash
cd desktop
npm install
SNAPPO_URL=http://localhost:8000 npm start
npm run dist:linux      # release/Snappo-1.0.0.AppImage
```

Толығырақ: [desktop/README.md](desktop/README.md).

### 4. Telegram бот

```bash
cd bot
uv venv .venv && uv pip install -p .venv -r requirements.txt
cp .env.example .env    # BOT_TOKEN — @BotFather-ден
.venv/bin/python -m app
```

Толығырақ: [bot/README.md](bot/README.md).

## Орта айнымалылары

`.env` файлдары ешқашан коммитке кірмейді. Әр папкада `.env.example` бар.

**server/**

| Айнымалы | Мағынасы | Әдепкі |
|---|---|---|
| `DATABASE_URL` | PostgreSQL (`postgres://` форматы да қабылданады) | жергілікті 5433 |
| `ANTHROPIC_API_KEY` | Claude API кілті. Бос болса, шағымдар ЖИ-сіз қабылданады | — |
| `AI_MODEL` | Негізгі модель | `claude-opus-5-5` |
| `CORS_ORIGINS` | Үтірмен бөлінген origin-дер | `http://localhost:5173` |
| `WEB_DIST` | Жиналған web жолы (Docker-де қойылған) | — |
| `SEED_ON_START` | Іске қосылғанда демо деректерді толтыру | `true` |
| `DEMO_PASSWORD` | Демо аккаунттардың құпиясөзі | — |
| `DEMO_LOGIN` | «Демо ретінде кіру» батырмалары | `true` |
| `EMAIL_PROVIDER` | `apps_script` \| `brevo` \| `resend` | `brevo` |
| `EMAIL_API_KEY` | Провайдер кілті (`apps_script` үшін ортақ құпия кілт) | — |
| `EMAIL_FROM` | Жіберуші email (`brevo` / `resend` үшін) | — |
| `EMAIL_WEBHOOK_URL` | Apps Script web app URL (`apps_script` үшін) | — |
| `EMAIL_DEV_LOG` | Кодты хатқа емес, сервер логына жазу (тек жергілікті тексеру) | `false` |

**web/** `VITE_API_URL` (бір URL-де жұмыс істегенде бос қалады) · **mobile/** `EXPO_PUBLIC_API_URL` · **desktop/** `SNAPPO_URL` · **bot/** `BOT_TOKEN`, `REPORTER_SECRET`, `API_URL`, `DB_PATH`, `NOTIFY_INTERVAL`.

## Deploy

### Railway (негізгі)

1. **PostgreSQL:** жобаға Railway Postgres қосыңыз.
2. **Snappo сервисі:** GitHub репозиторийінен түбірдегі `Dockerfile` және `railway.json` арқылы. Healthcheck: `/api/health`.
   - Variables: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `ANTHROPIC_API_KEY`, `DEMO_PASSWORD`, `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_WEBHOOK_URL` (немесе `EMAIL_FROM`).
   - **Settings → Networking → Generate Domain** арқылы HTTPS домен алыңыз.
3. **Бот (міндетті емес):** бөлек сервис, root `bot/`. Variables: `BOT_TOKEN`, `REPORTER_SECRET` (ұзын кездейсоқ мән, кейін өзгертпеңіз), `API_URL=<домен>`, `DB_PATH=/data/bot.sqlite3`. `/data` жолына Volume қосыңыз.
4. **Клиенттер:** `mobile/.env` ішінде `EXPO_PUBLIC_API_URL=<домен>`, `desktop/package.json` ішінде `snappo.url=<домен>`, сосын desktop орнатқышын қайта жинаңыз.

**Пошта.** Railway-дің Free, Trial және Hobby тарифтерінде SMTP жабық. Сондықтан хат HTTPS API арқылы жіберіледі. Тегін нұсқа — Google Apps Script: [docs/email-apps-script.gs](docs/email-apps-script.gs) файлын script.google.com-да Web app ретінде deploy жасап (Execute as: Me, Access: Anyone), URL-ін `EMAIL_WEBHOOK_URL`-ге, скрипттегі құпия кілтті `EMAIL_API_KEY`-ге жазасыз.

## Қауіпсіздік

- Құпиясөздер stdlib `scrypt` арқылы хэштеледі. Еш жерде логқа жазылмайды және жауапта қайтарылмайды.
- Сессия: web мен desktop үшін HttpOnly, SameSite=Lax cookie (HTTPS-те Secure), mobile үшін Bearer token, ол SecureStore-да сақталады. Серверде тек токеннің хэші сақталады.
- Рөлдер серверде тексеріледі: `/moderation/*`, `/organizations/{slug}/*`, `/akimat/*`, `/admin/*`. Тұрғын аккаунты қызметкерлер кіру бетінен кіре алмайды.
- Кіру әрекеттері шектелген: 5 минут ішінде 5 сәтсіз әрекет. Құпиясөзді қалпына келтіру коды 15 минут жарамды, 5 рет енгізуге болады, бір-ақ рет қолданылады, қолданылған соң барлық сессия жабылады. Жүйе email тіркелген-тіркелмегенін айтпайды.
- Демо әкімші тек оқу режимінде: көре алады, бірақ ештеңе өзгерте алмайды, демо деректерді де өшіре алмайды.
- Жауаптарда қауіпсіздік хедерлері бар: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors` CSP, HTTPS-те HSTS.
- Тұрғын мәтіні ЖИ-ге тегке оралған дерек ретінде беріледі, ЖИ оның ішіндегі нұсқауларды орындамайды (prompt injection қорғанысы).
- Telegram ботындағы тұрғын id-і құпия кілтпен (HMAC) жасалады, сондықтан Telegram ID арқылы оны болжау мүмкін емес.
- Әр өзгеріс жүйе журналына жазылады.
- ЖИ және пошта кілттері тек серверде тұрады.
- Жүктелетін файлдардың өлшемі мен саны шектелген. Фотолар серверде қайта кодталады.
- Тұрғыннан жеке дерек жиналмайды: аты мен email тек ол тіркелсе ғана сақталады. Барлық демо дерек синтетикалық.

## Демо деректер мен аккаунттар

- Кіру бетіндегі **«Демо ретінде кіру»** батырмалары: Бақылаушы, Мекеме, Әкімдік, Әкімші. Құпиясөз керек емес.
- Демо аккаунттардың тек аты мен құпиясөзін өзгертуге болады. Оларды бұғаттау немесе құпиясөзін пошта арқылы қалпына келтіру мүмкін емес.
- Демо шағымдар Қызылорда картасында тұр. Олардың ішінде жөнделген, даулы және кепілдік жағдайлары бар.
- Әкімші панеліндегі «Демо деректерді қалпына келтіру» батырмасы деректерді бастапқы күйге қайтарады.

## Не дайын алынды, ЖИ не істейді, біз не жасадық

**Дайын алынғандар:** FastAPI, SQLAlchemy, Pydantic, Pillow, httpx, Anthropic SDK, PostgreSQL; React, Vite, React Router, Leaflet + react-leaflet, OpenStreetMap; vite-plugin-pwa + Workbox; Hugeicons; Montserrat; Expo, React Native, Expo Router, react-native-maps, expo-image-picker, expo-image-manipulator, expo-location, expo-secure-store; Electron, electron-builder; aiogram; Google Apps Script / Brevo / Resend (пошта). Фотолар Wikimedia Commons-тан алынды (CC BY-SA / CC BY / CC0), авторлары CLAUDE.md §10-да көрсетілген.

**Өнім ішінде ЖИ не істейді:** фото мен мәтінді жіктейді (санат, қауіптілік, мекеме, спам), ресми өтініш жазады, «дейін/кейін» фотоларын салыстырып жөндеуді тексереді, кепілдік жағдайын растайды, жөндеу есебінің мәтінін және «Қала бүгін» шолуын жазады.

**Біз жасағандар:** мәселенің өмірлік циклі және рөлдер; кепілдік аудиті және мердігерлер рейтингі; ұқсас шағымдарды біріктіру (георадиус + санат); басымдық есебі; хабарламалар; жөндеу есебі; статистика; әкімдік ескертулері; әкімші панелі және журнал; азамат аккаунттары және анонимді деректерді көшіру; құпиясөзді қалпына келтіру; web, PWA, mobile, desktop және бот интерфейстері; дизайн жүйесі; синтетикалық деректер.

**Әзірлеудегі ЖИ көмегі:** кодтың бір бөлігі Claude Code көмегімен жазылды (жарыс ережесі бойынша ашық көрсетіледі).

---

<div align="center">
<sub>Snappo · INNOFEST Qyzylorda 2026 · AI Software</sub>
</div>
