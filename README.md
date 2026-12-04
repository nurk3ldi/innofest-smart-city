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
- Node.js 20+ және npm

## Алғашқы орнату

```bash
cd server
uv venv .venv
uv pip install -p .venv -r requirements.txt
cp .env.example .env

cd ../web
npm install
```

## Іске қосу (әзірлеу режимі)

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

## Production режимі (бір порт)

```bash
cd web
npm run build

cd ../server
WEB_DIST=../web/dist .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Сайт пен API бірге http://localhost:8000 мекенжайында ашылады.
