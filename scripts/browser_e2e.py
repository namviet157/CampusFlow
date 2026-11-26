"""Phase 2 browser E2E against a running API/worker/frontend.

Run by scripts/test_e2e.py, which supplies E2E_BASE_URL and E2E_PASSWORD.
The flow covers sign-in, session restoration, workspace task lifecycle,
shared state on Overview/Virtual office, reload persistence and sign-out.
Screenshots go to artifacts/ (ignored).
"""

import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "artifacts"
SHOTS.mkdir(exist_ok=True)

base = os.environ["E2E_BASE_URL"]
password = os.environ["E2E_PASSWORD"]
title = "Kiểm tra email học vụ hôm nay"

console_errors = []
page_errors = []

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context(base_url=base, viewport={"width": 1440, "height": 1000})
    page = context.new_page()
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda error: page_errors.append(str(error)))

    page.goto("/")
    expect(page.get_by_role("heading", name="Chào mừng trở lại")).to_be_visible(timeout=20000)
    page.screenshot(path=str(SHOTS / "phase2-login.png"), full_page=True)

    page.get_by_label("Mật khẩu sinh viên").fill(password)
    page.get_by_role("button", name="Đăng nhập").click()
    expect(page.get_by_role("heading", name=re.compile("Chào buổi sáng"))).to_be_visible(timeout=20000)

    storage = page.evaluate(
        "() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) })"
    )
    assert storage == {"local": [], "session": []}, storage
    page.screenshot(path=str(SHOTS / "phase2-dashboard-live.png"), full_page=True)

    page.goto("/workspace")
    expect(page.get_by_role("heading", name="AI Workspace")).to_be_visible(timeout=20000)
    page.get_by_role("textbox", name="Yêu cầu AI").fill(title)
    page.get_by_role("button", name="Gửi yêu cầu AI").click()

    bubble = page.locator(".chat-bubble", has_text=title).last
    expect(bubble).to_be_visible(timeout=20000)
    expect(bubble.get_by_text("Cần bạn duyệt")).to_be_visible(timeout=40000)
    page.screenshot(path=str(SHOTS / "phase2-workspace-awaiting.png"), full_page=True)

    bubble.get_by_role("button", name="Phê duyệt kết quả").click()
    expect(bubble.get_by_text("Hoàn tất", exact=True)).to_be_visible(timeout=20000)
    page.screenshot(path=str(SHOTS / "phase2-workspace-completed.png"), full_page=True)

    page.goto("/office")
    expect(page.get_by_role("heading", name="Văn phòng AI")).to_be_visible(timeout=20000)
    expect(page.locator(".agent-roster")).to_contain_text("Hoàn tất", timeout=20000)
    page.screenshot(path=str(SHOTS / "phase2-office-live.png"), full_page=True)

    page.goto("/")
    expect(page.get_by_role("heading", name=re.compile("Chào buổi sáng"))).to_be_visible(timeout=20000)
    expect(page.locator(".activity-list")).to_contain_text(title, timeout=20000)
    expect(page.locator(".activity-list")).to_contain_text("Hoàn tất", timeout=20000)

    page.reload()
    expect(page.get_by_role("heading", name=re.compile("Chào buổi sáng"))).to_be_visible(timeout=20000)

    for route in (
        "/inbox",
        "/planner",
        "/feed",
        "/analytics",
        "/career",
        "/automations",
    ):
        page.goto(route)
        expect(page.locator(".app-shell")).to_be_visible(timeout=20000)
        expect(page.get_by_role("heading").first).to_be_visible(timeout=20000)

    page.set_viewport_size({"width": 390, "height": 844})
    page.goto("/")
    expect(page.locator(".app-shell")).to_be_visible(timeout=20000)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=str(SHOTS / "phase2-dashboard-mobile.png"), full_page=True)
    page.set_viewport_size({"width": 1440, "height": 1000})

    page.goto("/settings")
    expect(page.get_by_role("heading", name="Cài đặt cá nhân")).to_be_visible(timeout=20000)
    page.get_by_role("button", name="Đăng xuất").click()
    expect(page.get_by_role("heading", name="Chào mừng trở lại")).to_be_visible(timeout=20000)
    page.screenshot(path=str(SHOTS / "phase2-signed-out.png"), full_page=True)

    context.close()
    browser.close()

print("console errors:", len(console_errors))
for item in console_errors[:10]:
    print("  ", item)
print("page errors:", len(page_errors))
for item in page_errors[:10]:
    print("  ", item)
assert not page_errors, page_errors
