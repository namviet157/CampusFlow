"""Exercise persistent browser interactions against isolated synthetic data."""
import os
import time

from playwright.sync_api import expect, sync_playwright

if os.environ.get("E2E_ISOLATED") != "1":
    raise SystemExit("Run this check through scripts/test_e2e.py")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(base_url=os.environ["E2E_BASE_URL"], viewport={"width": 1440, "height": 900})
    errors = []
    page.on("pageerror", lambda _: errors.append("Uncaught page error"))
    page.goto("/")
    page.get_by_label("Mật khẩu sinh viên").fill(os.environ["E2E_PASSWORD"])
    page.get_by_role("button", name="Đăng nhập", exact=True).click()
    expect(page.get_by_role("heading", name="Tập trung hôm nay")).to_be_visible(timeout=20000)
    expect(page.locator(".focus-avatar")).to_have_text("NV")
    assert page.evaluate("localStorage.length === 0 && sessionStorage.length === 0")
    control = {"X-CampusFlow": "1"}
    fixture = page.request.post("/api/v1/demo", headers=control)
    assert fixture.status == 202
    fixture_url = f"/api/v1/tasks/{fixture.json()['task_id']}"
    until = time.monotonic() + 12
    while time.monotonic() < until:
        if page.request.get(fixture_url).json()["state"] == "awaiting_approval":
            break
        time.sleep(0.3)
    else:
        raise AssertionError("Isolated worker did not complete fixture")
    assert page.request.get(fixture_url.replace("/tasks/", "/focus/items/")).status == 404

    page.goto("/inbox")
    expect(page.locator("#focus-search")).to_be_visible()
    page.keyboard.press("Control+k")
    expect(page.locator("#focus-search")).to_be_focused()
    page.locator("#focus-search").fill("không có kết quả")
    expect(page.get_by_text("Không có mục phù hợp.")).to_be_visible()
    page.locator("#focus-search").fill("cách ly")
    choice = page.locator(".focus-list-choice")
    expect(choice).to_have_count(1)
    choice.click()
    expect(page.locator(".focus-deadline strong")).to_have_text("29/11/2026")
    page.get_by_role("button", name="Đánh dấu đã đọc").click()
    expect(page.get_by_role("button", name="Đánh dấu chưa đọc")).to_be_visible()
    page.get_by_role("button", name="Quan trọng").click()
    expect(page.get_by_role("button", name="Quan trọng")).to_have_attribute("aria-pressed", "true")
    page.get_by_role("button", name="Xác nhận và thêm vào lịch").click()
    expect(page.get_by_role("heading", name="Hạn đã xác nhận")).to_be_visible()
    page.get_by_role("button", name="Duyệt kết quả AI").click()
    expect(page.get_by_text("Công việc chưa hoàn thành")).to_be_visible()
    page.get_by_role("button", name="Lưu trữ", exact=True).click()
    expect(page.get_by_role("button", name="Bỏ lưu trữ")).to_be_visible()
    page.reload()
    expect(page.get_by_role("button", name="Bỏ lưu trữ")).to_be_visible()
    page.goto("/planner")
    expect(page.locator(".focus-list-choice")).to_contain_text("Đã xác nhận: 29/11/2026")
    page.goto("/")
    expect(page.get_by_role("link").filter(has_text="29/11/2026")).to_be_visible()
    page.goto("/settings")
    page.get_by_label("Tên hiển thị").fill("Việt Nam")
    page.get_by_role("button", name="Lưu hồ sơ").click()
    expect(page.locator(".focus-avatar")).to_have_text("VN")
    page.reload()
    expect(page.get_by_label("Tên hiển thị")).to_have_value("Việt Nam")

    page.set_viewport_size({"width": 390, "height": 844})
    page.goto("/planner")
    page.locator(".focus-list-choice").click()
    expect(page.locator(".focus-list")).to_be_hidden()
    expect(page.locator(".focus-detail h2")).to_be_focused()
    page.get_by_role("button", name="Danh sách").click()
    expect(page.locator(".focus-list")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto("/settings")
    page.get_by_role("button", name="Đăng xuất").click()
    expect(page.get_by_role("heading", name="Chào mừng trở lại")).to_be_visible()
    assert not errors, errors
    browser.close()

print("Isolated browser E2E passed: hidden fixtures, inbox actions, deadline, profile, reload and mobile.")
