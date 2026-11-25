"""Create local secrets without printing them or overwriting existing configuration."""
from pathlib import Path
import secrets

root = Path(__file__).resolve().parents[1]
destination = root / ".env"
if destination.exists():
    raise SystemExit(".env already exists; update it manually (no changes made)")
values = {
    "POSTGRES_ADMIN_PASSWORD": secrets.token_urlsafe(32),
    "POSTGRES_PASSWORD": secrets.token_urlsafe(32),
    "N8N_DB_PASSWORD": secrets.token_urlsafe(32),
    "INTERNAL_API_TOKEN": secrets.token_urlsafe(48),
    "STUDENT_PASSWORD": secrets.token_urlsafe(24),
    "N8N_ENCRYPTION_KEY": secrets.token_hex(32),
    "AI_MODE": "fixture", "OPENAI_API_KEY": "",
    "OPENAI_MODEL": "gpt-4.1-mini-2025-04-14", "PUBLIC_ORIGIN": "http://localhost:8080",
}
destination.write_text("".join(f"{key}={value}\n" for key, value in values.items()))
print("Created .env. Read STUDENT_PASSWORD locally to sign in. Never commit this file.")
