import sys
from pathlib import Path

from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.main import app


def main():
    client = TestClient(app)

    health = client.get("/health")
    health.raise_for_status()

    login = client.post(
        "/auth/login",
        json={"email": "hk123@gmail.com", "password": "hardik"},
    )
    login.raise_for_status()
    session = login.json()
    token = session["access_token"]
    user_id = session["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/auth/me", headers=headers)
    me.raise_for_status()

    status = client.get(f"/user/{user_id}/music-profile-status")
    status.raise_for_status()
    assert status.json()["music_profile_complete"] is True

    matches = client.get(f"/match/{user_id}", params={"limit": 5})
    matches.raise_for_status()
    assert matches.json()["match_count"] >= 1

    next_match = client.get(f"/swipe/next/{user_id}", headers=headers)
    next_match.raise_for_status()
    target_id = next_match.json()["user_id"]

    swipe = client.post(
        "/swipe/",
        headers=headers,
        json={"swiped_user_id": target_id, "action": "like"},
    )
    swipe.raise_for_status()

    print("smoke ok")


if __name__ == "__main__":
    main()
