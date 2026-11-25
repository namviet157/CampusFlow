"""Playful geometric visual/interaction smoke against the running local frontend.

From the workspace root (optional Python Playwright dependencies installed):
  .venv/Scripts/python.exe frontend/tests/playful_geometric_smoke.py

Uses an owned headless browser, empty storage and fixture mode only.
"""
import argparse
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:5173")
    parser.add_argument("--chromium", default=None)
    parser.add_argument("--output", type=Path, default=Path(os.environ.get("LOCALAPPDATA", ".")) /
                        "Temp" / "opencode" / "campusflow-playful-geometric")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    candidates = sorted((Path(os.environ.get("LOCALAPPDATA", ".")) / "ms-playwright")
                        .glob("chromium-*/chrome-win64/chrome.exe"))
    executable = args.chromium or (str(candidates[-1]) if candidates else None)
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=executable)
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 1080}, reduced_motion="reduce")
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(args.url, wait_until="networkidle")
            expect(page.locator(".app-shell")).to_have_attribute("data-ready", "true")
            assert page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(255, 253, 245)"
            assert "Plus Jakarta Sans" in page.evaluate("getComputedStyle(document.body).fontFamily")
            assert "Outfit" in page.locator("h1").evaluate("element => getComputedStyle(element).fontFamily")
            assert page.locator(".stat-card").first.evaluate(
                """element => {
                    const values = getComputedStyle(element).boxShadow.match(/-?[\\d.]+px/g).map(parseFloat);
                    return values[0] === 8 && values[1] === 8 && values[2] === 0;
                }"""
            )
            assert page.locator(".stat-icon").first.evaluate(
                "element => getComputedStyle(element).borderTopWidth === '2px'"
            )
            expect(page.locator(".office-floor-plan")).to_be_visible()
            for button in page.locator(".briefing-actions button").all():
                assert button.bounding_box()["height"] >= 56
            assert page.locator(".briefing-actions button").first.evaluate(
                "element => getComputedStyle(element).boxShadow.includes('4px 4px 0px')"
            )
            assert page.locator(".briefing-actions button").first.evaluate(
                "element => getComputedStyle(element).borderTopWidth === '2px'"
            )
            page.screenshot(path=str(args.output / "dashboard-desktop.png"), full_page=True)

            # The existing shared provider and URL-addressable routes remain intact.
            page.locator(".briefing-actions button").first.click()
            page.get_by_role("link", name="AI Workspace", exact=False).first.click()
            expect(page).to_have_url(args.url + "/workspace")
            expect(page.locator(".chat-bubble.user").get_by_text(
                "Kiểm tra email học vụ hôm nay", exact=True
            )).to_be_visible()

            for route in ["/office", "/inbox", "/feed", "/planner", "/career",
                          "/workspace", "/automations", "/analytics", "/settings"]:
                page.goto(args.url + route, wait_until="networkidle")
                expect(page.locator("h1").first).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), route
                soft_effects = page.evaluate(r"""() => Array.from(document.querySelectorAll('.app-shell, .app-shell *'))
                    .flatMap(element => ['', '::before', '::after'].flatMap(pseudo => {
                        const style = getComputedStyle(element, pseudo || null);
                        const px = (style.boxShadow.match(/-?[\d.]+px/g) || []).map(parseFloat);
                        const blurred = px.length >= 3 && px[2] !== 0;
                        return blurred || style.backdropFilter !== 'none'
                            ? [element.tagName + '.' + element.className + pseudo] : [];
                    })).slice(0, 10)""")
                assert not soft_effects, (route, soft_effects)
            field = page.locator(".form-input").first
            field.focus()
            assert field.evaluate("element => getComputedStyle(element).boxShadow.includes('4px 4px 0px')")
            page.screenshot(path=str(args.output / "settings-desktop.png"), full_page=True)

            page.goto(args.url, wait_until="networkidle")
            page.get_by_role("button", name="Hỏi Flow AI", exact=False).click()
            expect(page.get_by_role("dialog")).to_be_visible()
            assert page.locator(".ui-dialog").evaluate(
                "element => getComputedStyle(element).boxShadow.includes('8px 8px 0px')"
            )
            assert page.locator(".ui-overlay").evaluate(
                "element => getComputedStyle(element).backdropFilter === 'none'"
            )
            page.keyboard.press("Escape")
            for width in [360, 390, 767, 768]:
                page.set_viewport_size({"width": width, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            page.set_viewport_size({"width": 390, "height": 844})
            assert page.locator(".floating-assistant").evaluate(
                "element => getComputedStyle(element).boxShadow.includes('2px 2px 0px')"
            )
            menu = page.get_by_role("button", name="Mở menu", exact=True)
            expect(menu).to_have_attribute("aria-expanded", "false")
            menu.click()
            expect(page.get_by_role("button", name="Đóng menu", exact=True)).to_be_focused()
            page.keyboard.press("Escape")
            expect(menu).to_be_focused()
            menu.click()
            page.get_by_role("link", name="Văn phòng AI", exact=True).click()
            expect(page).to_have_url(args.url + "/office")
            expect(menu).to_have_attribute("aria-expanded", "false")
            page.screenshot(path=str(args.output / "office-mobile.png"), full_page=True)
            page.goto(args.url, wait_until="networkidle")
            page.screenshot(path=str(args.output / "dashboard-mobile.png"), full_page=True)

            # Reduced motion makes the single entrance pop effectively instantaneous.
            assert page.locator(".briefing-art").evaluate(
                "element => parseFloat(getComputedStyle(element).animationDuration) < 0.01"
            )
            assert page.locator(".floating-assistant").evaluate(
                "element => parseFloat(getComputedStyle(element).transitionDuration) < 0.01"
            )
            assert not errors, errors
            print(f"Playful geometric browser smoke passed. Screenshots: {args.output}")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
