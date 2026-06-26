# VibeMatch

VibeMatch is a music-first matchmaking MVP. It combines profile onboarding, music taste setup, vector generation, swipe actions, and compatibility matching through a FastAPI backend and an Expo React Native frontend.

The long-term direction is a richer matching engine built from four layers: music taste, identity context, behavioral signals, and explicit relationship preferences. The current app is the working MVP foundation for that direction.

## What Works Now

- Email/password auth with JWT sessions
- Step-based profile onboarding
- Artist and track selection backed by MusicBrainz search
- Local deterministic music vectors for fast development
- Match candidate scoring from music vectors
- Swipe, pass, like, super-like, and mutual match infrastructure
- Expo mobile frontend wired to the FastAPI API
- Seed data and smoke test scripts

## Tech Stack

- Backend: Python, FastAPI, SQLAlchemy, SQLite
- Mobile: Expo, React Native, TypeScript
- Music data: MusicBrainz API
- Matching: music text vectors plus cosine similarity

## Project Structure

```text
app/
  models/      SQLAlchemy models
  routes/      FastAPI endpoints
  schemas/     Pydantic request/response models
  services/    music, vector, swipe, and behavior logic
mobile/
  src/         Expo React Native app
scripts/
  seed_proxy_data.py
  smoke_test.py
```

## Backend Setup

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r req.txt
.\.venv\Scripts\python.exe scripts\seed_proxy_data.py
.\.venv\Scripts\python.exe scripts\smoke_test.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: http://localhost:8000/docs

Health check: http://localhost:8000/health

Web showcase: http://localhost:8000/

Seeded login:

```text
email: hk123@gmail.com
password: hardik
```

## Website Showcase

The FastAPI backend serves the browser showcase directly from `app/static`.
It uses the same live API routes as the mobile app for demo login, profile status,
match candidates, and swipe actions.

```powershell
.\.venv\Scripts\python.exe scripts\seed_proxy_data.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/ and use the seeded login.

## Mobile Setup

```powershell
cd mobile
npm install
npm run build
npm start
```

For web/same-machine development, `mobile/.env` uses:

```text
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000
```

For Expo Go on a physical phone, replace `localhost` with your computer's LAN IP, for example:

```text
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8000
```

Restart Expo after changing `.env`.

## Useful Commands

```powershell
python -m compileall app scripts
.\.venv\Scripts\python.exe scripts\smoke_test.py
cd mobile
npm run build
```

## Roadmap

- Phase 1: auth, profile setup, music onboarding, vector generation, swipe flow
- Phase 2: cleaner candidate generation, stronger API contracts, profile completeness logic, tests
- Phase 3: behavioral learning and more intelligent scoring
- Phase 4: clustering, ranking, feedback systems, and multi-layer matching refinement
