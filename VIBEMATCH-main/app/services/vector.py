import hashlib
import math
from sqlalchemy.orm import Session

_model = None
MODEL_NAME = "all-MiniLM-L6-v2"
FALLBACK_VECTOR_SIZE = 64


def get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer

        try:
            _model = SentenceTransformer(MODEL_NAME)
        except Exception:
            _model = SentenceTransformer(MODEL_NAME, local_files_only=True)#used chashed file if internet isnt working
    return _model


def encode_text_locally(text: str) -> list[float]:
    """
    Build a deterministic lightweight embedding so local development works
    without downloading a transformer model.
    """
    vector = [0.0 for _ in range(FALLBACK_VECTOR_SIZE)]
    tokens = text.lower().replace(".", " ").replace(",", " ").split()

    for token in tokens:
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        index = int.from_bytes(digest[:2], "big") % FALLBACK_VECTOR_SIZE
        sign = 1.0 if digest[2] % 2 == 0 else -1.0
        weight = 1.0 + (digest[3] / 255.0)
        vector[index] += sign * weight

    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude == 0:
        return []

    return [round(value / magnitude, 8) for value in vector]


def build_music_text(user):
    """
    Convert a user's saved artists and tracks into one text string.
    This text is later turned into an embedding vector.
    """
    artists = user.artists or []
    tracks = user.tracks or []

    if not artists and not tracks:
        return ""

    artist_names = [artist.name for artist in artists if artist.name]

    all_tags = []
    for artist in artists:
        if artist.tags and isinstance(artist.tags, list):
            all_tags.extend(artist.tags)

    unique_tags = list(dict.fromkeys(all_tags))[:25]
    track_titles = [track.title for track in tracks if track.title]
    track_artists = list(
        dict.fromkeys(track.artist_name for track in tracks if track.artist_name)
    )

    parts = []

    if artist_names:
        parts.append(f"Favorite artists: {', '.join(artist_names)}")

    if track_titles:
        parts.append(f"Favorite songs: {', '.join(track_titles)}")

    if track_artists:
        parts.append(f"Songs selected from artists: {', '.join(track_artists)}")

    if unique_tags:
        parts.append(f"Genres and styles: {', '.join(unique_tags)}")

    return ". ".join(parts) + "."


def encode_text(text: str) -> list[float]:
    if not text.strip():
        return []

    try:
        model = get_model()
        vector = model.encode(text, normalize_embeddings=True)
        return vector.tolist()
    except Exception:
        return encode_text_locally(text)


def build_and_save_vector(user, db: Session) -> list[float]:
    music_text = build_music_text(user)

    if not music_text.strip():
        user.music_vector = []
        db.commit()
        db.refresh(user)
        return []

    vector = encode_text(music_text)
    user.music_vector = vector
    db.commit()
    db.refresh(user)
    return vector


def cosine_similarity(vec_a: list, vec_b: list) -> float:
    if not vec_a or not vec_b:
        return 0.0

    length = min(len(vec_a), len(vec_b))
    if length == 0:
        return 0.0

    return float(sum(float(vec_a[index]) * float(vec_b[index]) for index in range(length)))
