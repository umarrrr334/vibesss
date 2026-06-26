VibeMatch is a music-first matchmaking MVP. It combines profile onboarding, music taste setup, vector generation, swipe actions, and compatibility matching through a FastAPI backend and an Expo React Native frontend.

The long-term direction is a richer matching engine built from four layers: music taste, identity context, behavioral signals, and explicit relationship preferences. The current app is the working MVP foundation for that direction.

What Works Now
Email/password auth with JWT sessions
Step-based profile onboarding
Artist and track selection backed by MusicBrainz search
Local deterministic music vectors for fast development
Match candidate scoring from music vectors
Swipe, pass, like, super-like, and mutual match infrastructure
Expo mobile frontend wired to the FastAPI API
Seed data and smoke test scripts
Tech Stack
Backend: Python, FastAPI, SQLAlchemy, SQLite
Mobile: Expo, React Native, TypeScript
Music data: MusicBrainz API
Matching: music text vectors plus cosine similarity
