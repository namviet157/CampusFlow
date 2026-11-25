"""Native Python Playwright smoke against an already running fixture workspace.

Requires E2E_PASSWORD; uses npm's installed Chromium or CHROMIUM_EXECUTABLE.
Never use real student credentials in test artifacts.
"""
import os
from pathlib import Path
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
password = os.environ.get("E2E_PASSWORD")
if not password:
    raise SystemExit("Set E2E_PASSWORD for the isolated fixture server")
executable = os.environ.get("CHROMIUM_EXECUTABLE") or subprocess.check_output(
    ["node", "-e", "console.log(require('playwright').chromium.executablePath())"],
    cwd=ROOT / "frontend", text=True,
).strip()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=executable)
    try:
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(os.environ.get("E2E_BASE_URL", "http://127.0.0.1:5173"))
        page.wait_for_load_state("networkidle")  # before authenticated SSE is opened
        page.get_by_label("Office password").fill(password)
        page.get_by_role("button", name="Open office", exact=True).click()
        expect(page.get_by_text("Fixture mode · no live Gmail")).to_be_visible()
        page.get_by_role("button", name="Virtual office", exact=False).click()
        expect(page.get_by_role("heading", name="Supervisor", exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="Academic Agent", exact=True)).to_be_visible()
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="Sign out", exact=True).click()
        expect(page.get_by_label("Office password")).to_be_visible()
        assert not errors, errors
        print("Native Python browser smoke passed (fixture-only, no external integration)")
    finally:
        browser.close()
