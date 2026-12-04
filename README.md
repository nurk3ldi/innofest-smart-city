# Ақылды қала — Smart City

INNOFEST Qyzylorda 2026 · AI Software · «Ақылды қала» бағыты.

Тұрғын қаладағы мәселені суретке түсіріп, GPS арқылы орнын белгілейді. ЖИ мәселенің түрін, қауіп деңгейін және жауапты мекемені анықтайды. Мәселе қала картасында көрінеді, бақылаушы оны мекемеге жібереді, ал мекеме шешкенде тұрғынға хабарлама барады.

## Стек

| Бөлім | Технология |
|---|---|
| `server/` | Python, FastAPI (web, mobile және бот үшін ортақ backend) |
| `web/` | React + Vite + TypeScript, CSS |
| Дерекқор | PostgreSQL |
| ЖИ | Claude API |

## Талаптар

- Python 3.12+ және [uv](https://docs.astral.sh/uv/)
- Node.js 22+ және npm
- Docker (жергілікті PostgreSQL үшін)

## Алғашқы орнату

```bash
docker compose up -d db

cd server
uv venv .venv
uv pip install -p .venv -r requirements.txt
cp .env.example .env

cd ../web
npm install
```

## Іске қосу (әзірлеу режимі)

Дерекқор (PostgreSQL, порт 5433):

```bash
docker compose up -d db
```

Екі бөлек терминалда:

```bash
cd server
.venv/bin/fastapi dev app/main.py
```

```bash
cd web
npm run dev
```

- Сайт: http://localhost:5173
- API: http://localhost:8000
- API құжаттамасы (Swagger): http://localhost:8000/docs

Web `/api` сұраныстарын Vite арқылы `localhost:8000`-ге жібереді.

Телефоннан тексеру үшін (камера мен GPS HTTPS талап етеді): `cd web && npm run dev:https`, сосын телефонда `https://<компьютердің IP-і>:5173` ашып, сертификат ескертуін өткізіп жіберіңіз.

ЖИ жұмыс істеуі үшін `server/.env` файлына `ANTHROPIC_API_KEY` жазыңыз. Кілт болмаса, шағымдар ЖИ талдауынсыз қабылданады.

Сервер бірінші рет іске қосылғанда кестелер мен демо-деректер өздігінен жасалады. Дерекқорды тазалап, қайта толтыру:

```bash
cd server
.venv/bin/python -m app.seed
```

API сипаттамасы: [docs/API.md](docs/API.md)

## Production режимі (бір порт)

```bash
cd web
npm run build

cd ../server
WEB_DIST=../web/dist .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Сайт пен API бірге http://localhost:8000 мекенжайында ашылады.
