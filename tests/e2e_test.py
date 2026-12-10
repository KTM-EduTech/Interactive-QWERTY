"""
KeySense end-to-end checks (headless Chrome via Playwright for Python).

Usage:
  python3 -m http.server 8765            # from the repo root
  python3 tests/e2e_test.py [BASE_URL] [AXE_PATH] [IFRAME_HOST_DIR]

BASE_URL defaults to http://localhost:8765/.
AXE_PATH (optional) points to axe.min.js for WCAG 2.1 A/AA scans.
IFRAME_HOST_DIR (optional) is a folder served on another port (8766) used for
the cross-origin embed test.
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
AXE = sys.argv[2] if len(sys.argv) > 2 else None
HOST_DIR = sys.argv[3] if len(sys.argv) > 3 else None
SHOTS = os.environ.get("SHOTS", "/tmp/keysense-shots")
os.makedirs(SHOTS, exist_ok=True)

results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def title(page):
    return page.locator("#readoutTitle").inner_text()


def fresh(browser, url=BASE, **ctx):
    context = browser.new_context(**ctx)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
    page.goto(url)
    page.wait_for_function("window.KeySense && window.KeySense.version")
    return context, page, errors


def no_overflow(page):
    return page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")


def axe(page, label, context=None):
    if not AXE:
        return
    page.add_script_tag(path=AXE)
    res = page.evaluate(
        """async (ctx) => {
            const r = await axe.run(ctx || document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } });
            return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0,3).map(n => n.target.join(' ')) }));
        }""",
        context,
    )
    check(f"axe WCAG 2.1 AA: {label}", len(res) == 0, json.dumps(res)[:600])


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required"])

    # ---------- Load & data ----------
    ctx, page, errors = fresh(browser, BASE + "?os=win&layout=tkl&theme=light", viewport={"width": 1440, "height": 900})
    ks = page.evaluate("({d: KeySense.duplicates, c: KeySense.counts})")
    check("no duplicate shortcut entries", ks["d"] == [], ks["d"])
    check("dictionary sizes", ks["c"]["win"] > 120 and ks["c"]["mac"] > 100, ks["c"])
    check("light theme by default", page.evaluate("document.documentElement.classList.contains('theme-light')"))
    check("TKL renders 87 keys", page.locator(".key").count() == 87, page.locator(".key").count())

    # ---------- Physical typing ----------
    page.locator("#keyboardStage").click(position={"x": 5, "y": 5})
    page.keyboard.press("a")
    check("lowercase letter", title(page) == "Lowercase “a”", title(page))
    page.keyboard.press("Shift+KeyA")
    check("Shift+A capital", title(page) == "Capital “A”", title(page))
    page.keyboard.press("Shift+Digit2")
    check("Shift+2 symbol name", "at sign" in title(page), title(page))
    page.keyboard.press("Control+KeyC")
    check("Ctrl+C = Copy (Windows)", title(page) == "Copy", title(page))
    check("Ctrl+C hint mentions macOS", "macOS" in page.locator("#readoutHint").inner_text())
    page.keyboard.press("Meta+KeyC")
    check("Win+C unmapped with 'did you mean'", title(page) == "No common shortcut" and "Did you mean" in page.locator("#readoutHint").inner_text(), title(page))
    page.keyboard.press("Alt+Tab")
    check("Alt+Tab flagged OS-level", "OS-level" in page.locator("#readoutBadges").text_content())
    page.keyboard.press("F5")
    check("F5 function readout", "Refresh" in title(page), title(page))
    page.keyboard.press("Control+Shift+KeyT")
    check("Ctrl+Shift+T reopen tab", title(page) == "Reopen closed tab", title(page))
    page.keyboard.press("Control+Equal")
    check("Ctrl+= zoom in", title(page) == "Zoom in", title(page))
    check("telemetry code", page.locator("#tCode").inner_text() == "Equal")
    check("telemetry keyCode", page.locator("#tKeyCode").inner_text() == "187", page.locator("#tKeyCode").inner_text())

    # Hold Shift: legends switch, then repeat
    page.keyboard.down("Shift")
    check("Shift held: letters uppercase", page.locator('.key[data-code="KeyQ"] .k-letter').inner_text() == "Q")
    check("Shift held: stage shift-on class", page.evaluate("document.getElementById('keyboardStage').classList.contains('shift-on')"))
    page.keyboard.up("Shift")
    check("Shift released: letters lowercase", page.locator('.key[data-code="KeyQ"] .k-letter').inner_text() == "q")

    # Auto-repeat doesn't flood history
    before = page.locator(".history-item").count()
    page.evaluate("""() => {
        const o = {key:'b', code:'KeyB', bubbles:true};
        window.dispatchEvent(new KeyboardEvent('keydown', o));
        for (let i=0;i<5;i++) window.dispatchEvent(new KeyboardEvent('keydown', Object.assign({repeat:true}, o)));
        window.dispatchEvent(new KeyboardEvent('keyup', o));
    }""")
    check("auto-repeat adds one history item", page.locator(".history-item").count() == min(before + 1, 12))

    # macOS stuck-key fix: Meta up releases C
    page.evaluate("""() => {
        window.dispatchEvent(new KeyboardEvent('keydown', {key:'Meta', code:'MetaLeft', metaKey:true}));
        window.dispatchEvent(new KeyboardEvent('keydown', {key:'c', code:'KeyC', metaKey:true}));
        window.dispatchEvent(new KeyboardEvent('keyup', {key:'Meta', code:'MetaLeft'}));
    }""")
    check("Meta key-up releases keys with no key-up", not page.evaluate("document.querySelector('.key[data-code=KeyC]').classList.contains('active')"))

    # PrintScreen key-up only
    page.evaluate("window.dispatchEvent(new KeyboardEvent('keyup', {key:'PrintScreen', code:'PrintScreen'}))")
    check("PrintScreen key-up only is reported", title(page).startswith("Print Screen"), title(page))

    # Unknown key
    page.evaluate("window.dispatchEvent(new KeyboardEvent('keydown', {key:'\\\\', code:'IntlBackslash'})); window.dispatchEvent(new KeyboardEvent('keyup', {key:'\\\\', code:'IntlBackslash'}))")
    check("non-ANSI key explained", "ANSI" in page.locator("#readoutDesc").inner_text())

    # Blur releases keys
    page.keyboard.down("KeyK")
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    check("blur releases held keys", page.locator(".key.active").count() == 0)
    page.keyboard.up("KeyK")

    # ---------- Pointer & latching ----------
    page.locator('.key[data-code="ControlLeft"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("click Ctrl latches", page.locator('.key[data-code="ControlLeft"]').get_attribute("aria-pressed") == "true")
    check("latched badge", "Latched" in page.locator("#readoutBadges").text_content())
    page.locator('.key[data-code="ShiftLeft"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    page.locator('.key[data-code="KeyT"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("latched Ctrl+Shift + T = Reopen closed tab", title(page) == "Reopen closed tab", title(page))
    check("latches release after combo", page.locator(".key.latched").count() == 0)
    page.locator('.key[data-code="AltLeft"]').dispatch_event("pointerdown", {"pointerType": "touch"})
    page.locator('.key[data-code="AltLeft"]').dispatch_event("pointerdown", {"pointerType": "touch"})
    check("tap latched modifier again releases it", page.locator(".key.latched").count() == 0 and "released" in title(page), title(page))
    page.locator('.key[data-code="ShiftLeft"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    page.keyboard.press("g")
    check("latch applies to next physical key", title(page) == "Capital “G”", title(page))
    page.locator('.key[data-code="CapsLock"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("virtual Caps Lock lights LED", page.evaluate("document.getElementById('ledCaps').classList.contains('is-on')"))
    check("Caps Lock uppercases legends", page.locator('.key[data-code="KeyQ"] .k-letter').inner_text() == "Q")
    page.locator('.key[data-code="ShiftLeft"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    page.locator('.key[data-code="KeyQ"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("Shift + Caps gives lowercase", title(page) == "Lowercase “q”", title(page))
    page.locator('.key[data-code="CapsLock"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    page.locator('.key[data-code="MetaLeft"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    page.click("#btnReset")
    check("Reset releases latches", page.locator(".key.latched").count() == 0 and title(page) == "Ready when you are")

    # ---------- Focus handling ----------
    page.locator("#keyboardStage").focus()
    page.keyboard.press("Tab")
    check("Tab captured on keyboard stage", page.evaluate("document.activeElement.id") == "keyboardStage")
    check("Tab readout shown", title(page) == "Tab", title(page))
    page.keyboard.press("Escape")
    page.keyboard.press("Tab")
    check("Esc then Tab leaves the stage", page.evaluate("document.activeElement.id") != "keyboardStage", page.evaluate("document.activeElement.id"))
    page.evaluate("document.activeElement.blur()")
    page.keyboard.press("Tab")
    check("Tab from page start reaches a control", page.evaluate("document.activeElement.tagName") in ("A", "BUTTON"))

    # ---------- Demos, history, library ----------
    page.locator("#demoChips .chip").first.click()
    check("demo chip plays Copy", title(page) == "Copy", title(page))
    page.locator("#demoChips .chip").nth(7).click()
    check("demo Alt+Tab", title(page) == "Switch app", title(page))
    page.wait_for_timeout(900)
    page.locator(".history-item").nth(1).click()
    check("history replay", title(page) == "Copy", title(page))
    page.click("#btnLibrary")
    check("library opens with search focused", page.evaluate("document.activeElement.id") == "librarySearch")
    page.keyboard.type("screenshot")
    n = page.locator(".lib-item").count()
    check("search filters", 0 < n < 10, n)
    page.locator("#libraryFilters .chip", has_text="Classroom essentials").click()
    check("classroom filter combines with search", page.locator(".lib-item").count() <= n)
    page.fill("#librarySearch", "")
    page.locator("#libraryFilters .chip", has_text="All").first.click()
    total = page.locator(".lib-item").count()
    check("library lists all entries", total > 150, total)
    page.fill("#librarySearch", "zzzz")
    check("empty state", page.locator(".library-empty").count() == 1)
    page.fill("#librarySearch", "lock computer")
    page.locator(".lib-item").first.click()
    check("library item plays and closes", title(page) == "Lock computer" and not page.evaluate("document.getElementById('libraryDialog').open"), title(page))
    page.click("#btnLibrary")
    page.keyboard.press("Escape")
    check("Esc closes library", not page.evaluate("document.getElementById('libraryDialog').open"))

    # ---------- About modal ----------
    page.click("#btnInfo")
    check("about opens", page.evaluate("document.getElementById('aboutDialog').open"))
    check("about credits", "Kyd Tantano Masong" in page.locator("#aboutDialog").inner_text() and "MIT" in page.locator("#aboutDialog").inner_text())
    if AXE:
        axe(page, "About dialog (light)")
    page.keyboard.press("Escape")
    check("about closes, focus returns", page.evaluate("document.activeElement.id") == "btnInfo")

    # ---------- OS switch ----------
    page.click('[data-os="mac"]')
    check("macOS labels", page.locator('.key[data-code="MetaLeft"] .k-main').inner_text() == "command")
    check("macOS modifier order", page.evaluate("[...document.querySelectorAll('.key')].filter(k=>k.style.getPropertyValue('--y')==='5.25' && +k.style.getPropertyValue('--x')<3).sort((a,b)=>a.style.getPropertyValue('--x')-b.style.getPropertyValue('--x')).map(k=>k.dataset.code).join()") == "ControlLeft,AltLeft,MetaLeft")
    page.locator("#keyboardStage").focus()
    page.keyboard.press("Meta+KeyC")
    check("Cmd+C = Copy (macOS)", title(page) == "Copy", title(page))
    page.keyboard.press("Control+KeyC")
    check("Ctrl+C on Mac suggests Cmd", "Did you mean" in page.locator("#readoutHint").inner_text())
    page.keyboard.press("Meta+KeyD")
    check("Cmd+D is Bookmark on Mac (not Show desktop)", title(page) == "Bookmark page", title(page))
    page.click('[data-os="win"]')

    # ---------- Layout, theme, sound ----------
    page.click('[data-layout="full"]')
    check("Full layout has 104 keys", page.locator(".key").count() == 104, page.locator(".key").count())
    if page.evaluate("KeySense.state.num"):
        page.locator('.key[data-code="NumLock"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("Num LED reflects state", page.evaluate("document.getElementById('ledNum').classList.contains('is-on') === KeySense.state.num"))
    page.locator('.key[data-code="Numpad8"]').dispatch_event("pointerdown", {"pointerType": "mouse", "button": 0})
    check("Num Lock off: Numpad 8 acts as arrow", "Num Lock is off" in page.locator("#readoutDesc").inner_text(), page.locator("#readoutDesc").inner_text())
    page.click("#btnTheme")
    check("dark theme toggles", page.evaluate("document.documentElement.classList.contains('theme-dark')"))
    page.click("#btnSound")
    check("sound toggles off", page.locator("#btnSound").get_attribute("aria-pressed") == "false")
    page.goto(BASE)
    page.wait_for_function("window.KeySense")
    check("settings persist", page.evaluate("document.documentElement.classList.contains('theme-dark')") and page.locator(".key").count() == 104 and page.locator("#btnSound").get_attribute("aria-pressed") == "false")
    if AXE:
        page.keyboard.press("Control+KeyC")
        axe(page, "main view (dark, full)")
        page.click("#btnLibrary")
        axe(page, "library dialog (dark)")
        page.keyboard.press("Escape")
    page.screenshot(path=f"{SHOTS}/dark-1440-full.png", full_page=True)
    page.click("#btnTheme")
    page.click('[data-layout="tkl"]')
    page.click("#btnSound")
    if AXE:
        page.keyboard.press("Alt+Tab")
        axe(page, "main view (light, TKL, system badge)")
    check("no console errors", not errors, errors[:5])
    ctx.close()

    # ---------- Responsive ----------
    for w, h, touch in [(1920, 1080, False), (1440, 900, False), (1280, 800, False), (1024, 768, False), (820, 1180, True), (768, 1024, True), (390, 844, True), (360, 740, True), (320, 640, True), (844, 390, True)]:
        for layout in ("tkl", "full"):
            c, pg, errs = fresh(browser, BASE + f"?layout={layout}&theme=light", viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch and w < 900)
            ok = no_overflow(pg)
            u = pg.evaluate("parseFloat(getComputedStyle(document.getElementById('keyboardStage')).getPropertyValue('--u'))")
            hint = pg.evaluate("!document.getElementById('scrollHint').hidden")
            check(f"no page overflow {w}x{h} {layout}", ok)
            if w >= 1024:
                check(f"keyboard fits without scrolling {w} {layout}", not hint, f"u={u}")
            if layout == "tkl":
                pg.screenshot(path=f"{SHOTS}/light-{w}x{h}.png", full_page=False)
            c.close()

    # Mobile tap flow
    c, pg, errs = fresh(browser, BASE, viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg.locator('.key[data-code="ControlLeft"]').tap()
    pg.locator('.key[data-code="KeyZ"]').scroll_into_view_if_needed()
    pg.locator('.key[data-code="KeyZ"]').tap()
    check("touch: tap Ctrl then Z = Undo", title(pg) == "Undo", title(pg))
    pg.click("#btnInfo")
    check("about fits phone", pg.evaluate("(() => { const r = document.getElementById('aboutDialog').getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; })()"))
    pg.screenshot(path=f"{SHOTS}/phone-about.png")
    if AXE:
        pg.keyboard.press("Escape")
        axe(pg, "phone 390")
    c.close()

    # ---------- Cross-origin iframe (Google Sites-like sandbox) ----------
    if HOST_DIR:
        with open(os.path.join(HOST_DIR, "embed.html"), "w") as f:
            f.write(f"""<!doctype html><title>host</title><body style="margin:0">
<iframe id="f" src="{BASE}" style="width:1000px;height:900px;border:0"
 sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe></body>""")
        c = browser.new_context(viewport={"width": 1040, "height": 940})
        pg = c.new_page()
        pg.goto("http://localhost:8766/embed.html")
        fr = pg.frame_locator("#f")
        fr.locator("#keyboardStage").wait_for()
        fr.locator(".key").first.wait_for()
        fr.locator("#keyboardStage").click(position={"x": 6, "y": 6})
        pg.keyboard.press("Control+KeyS")
        check("iframe: receives keys after click", fr.locator("#readoutTitle").inner_text() == "Save", fr.locator("#readoutTitle").inner_text())
        check("iframe: listening pill on", fr.locator("#listenPill").get_attribute("data-state") == "on")
        fr.locator("#btnInfo").click()
        check("iframe: modal opens", fr.locator("#aboutDialog").evaluate("d => d.open"))
        pg.screenshot(path=f"{SHOTS}/iframe.png")
        c.close()

    browser.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
