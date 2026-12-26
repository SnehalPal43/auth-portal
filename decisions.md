# Decisions
| Date | Decision | Reason |
|---|---|---|
| 2026-12-26 | React, FastAPI, PostgreSQL, Cloudinary | Simple and beginner friendly |
| 2026-12-26 | Vite + React (JavaScript) for `frontend/` | Fast dev server and builds; matches project preference for JavaScript |
| 2026-12-26 | SQLAlchemy 2.x with `Base.metadata.create_all` (no Alembic) | Simple initial setup for the `users` table; migrations can be added later if needed |
| 2026-12-26 | `psycopg[binary]` (psycopg v3) with Python 3.15.2 | Native Windows cp315 wheel available; avoids downgrading Python or compiling from source |
| 2026-12-26 | Single root `.env` (gitignored) + `.env.example` | Matches `architecture.md` and keeps all secret placeholders in one place |
| 2026-12-26 | Use `bcrypt` directly (without `passlib`) | `passlib` is unmaintained and breaks with modern `bcrypt` and newer Python versions |
| 2026-12-26 | Normalize emails to lowercase + `409 Conflict` for duplicates | Prevents case-variant duplicate accounts and follows REST status semantics |
| 2026-12-26 | Defer React Router until Login/Dashboard | Only the registration page exists right now; avoids adding unused routing dependencies |
| 2026-12-26 | Use `PyJWT` for HS256 JWT tokens | Lightweight and actively maintained (preferred over unmaintained `python-jose`) |
| 2026-12-26 | Store JWT in `httpOnly`, `SameSite=Lax` cookie with `COOKIE_SECURE` env flag | Protects tokens from XSS/CSRF; keeps local HTTP dev working and supports HTTPS in prod |
| 2026-12-26 | Uniform `401` (`"Invalid email or password."`) on login failure | Prevents email enumeration (including >72-byte password check returning `False` in `verify_password`) |
| 2026-12-26 | Add `react-router-dom` for `/login`, `/register`, `/dashboard` | Standard client-side routing with `ProtectedRoute` gating `/dashboard` |