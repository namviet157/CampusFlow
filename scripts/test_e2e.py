"""Run an isolated CampusFlow stack (SQLite + API + worker + Vite) and browser E2E.

Requires backend deps, `npm ci` and `npx playwright install chromium` in
frontend/. Does not validate PostgreSQL, Docker images or n8n; a separate
Docker stack run covers those. No real credentials or external services.
"""
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def check_port(port):
    with socket.socket() as sock:
        if sock.connect_ex(("127.0.0.1", port)) == 0:
            raise SystemExit(f"Port {port} is already in use; stop that service before the isolated test")


def wait(url, process):
    for _ in range(240):
        if process.poll() is not None:
            raise RuntimeError(f"Owned server exited before readiness: {url}")
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return
        except Exception:
            time.sleep(0.25)
    raise RuntimeError(f"Server did not become ready: {url}")


def main():
    check_port(8000)
    check_port(5173)
    base = Path(os.environ.get("LOCALAPPDATA", tempfile.gettempdir())) / "Temp" / "opencode"
    base.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="campusflow-e2e-", dir=base) as directory:
        env = {
            **os.environ,
            "DATABASE_URL": f"sqlite:///{Path(directory).as_posix()}/e2e.db",
            "INTERNAL_API_TOKEN": secrets.token_urlsafe(48),
            "STUDENT_PASSWORD": secrets.token_urlsafe(24),
            "PUBLIC_ORIGIN": "http://127.0.0.1:5173",
            "ALLOWED_ORIGINS": "http://127.0.0.1:5173,http://localhost:5173",
            "AI_MODE": "fixture",
            "ALLOW_TEST_FIXTURES": "true",
            "VITE_API_MODE": "live",
            "API_PROXY_TARGET": "http://127.0.0.1:8000",
        }
        env["E2E_PASSWORD"] = env["STUDENT_PASSWORD"]
        env["E2E_BASE_URL"] = "http://127.0.0.1:5173"
        env["E2E_ISOLATED"] = "1"
        env["N8N_STATUS_ENABLED"] = "false"
        subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=ROOT / "backend",
            env=env,
            check=True,
        )
        subprocess.run(
            [sys.executable, str(ROOT / "scripts/seed_browser_e2e.py")],
            cwd=ROOT / "backend", env={**env, "PYTHONPATH": str(ROOT / "backend")}, check=True,
        )
        owned = []
        try:
            api = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
                cwd=ROOT / "backend",
                env=env,
                stdout=subprocess.DEVNULL,
            )
            owned.append(api)
            worker = subprocess.Popen([sys.executable, "-m", "app.worker"], cwd=ROOT / "backend", env=env)
            owned.append(worker)
            vite = subprocess.Popen(
                [shutil.which("node"), "node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173", "--strictPort"],
                cwd=ROOT / "frontend",
                env=env,
                stdout=subprocess.DEVNULL,
            )
            owned.append(vite)
            wait("http://127.0.0.1:8000/health", api)
            wait("http://127.0.0.1:5173", vite)
            result = subprocess.run(
                [sys.executable, str(ROOT / "scripts/browser_e2e.py")], cwd=ROOT, env=env
            )
            if worker.poll() is not None:
                raise RuntimeError("Worker exited during browser test")
            return result.returncode
        finally:
            for process in reversed(owned):
                process.terminate()
            for process in owned:
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == "__main__":
    raise SystemExit(main())
