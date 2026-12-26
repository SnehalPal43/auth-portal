# Decisions
| Date | Decision | Reason |
|---|---|---|
| 2026-12-26 | React, FastAPI, PostgreSQL, Cloudinary | Simple and beginner friendly |
| 2026-12-26 | Vite + React (JavaScript) for `frontend/` | Fast dev server and builds; matches project preference for JavaScript |
| 2026-12-26 | SQLAlchemy 2.x with `Base.metadata.create_all` (no Alembic) | Simple initial setup for the `users` table; migrations can be added later if needed |
| 2026-12-26 | `psycopg[binary]` (psycopg v3) with Python 3.15.2 | Native Windows cp315 wheel available; avoids downgrading Python or compiling from source |
| 2026-12-26 | Single root `.env` (gitignored) + `.env.example` | Matches `architecture.md` and keeps all secret placeholders in one place |