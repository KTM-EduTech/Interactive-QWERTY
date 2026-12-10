# KeySense · QWERTY Keyboard & Shortcut Inspector

An interactive QWERTY keyboard that explains every key and shortcut in plain English. Press keys on a real keyboard, or tap the virtual keycaps on a touch screen, and KeySense shows the keys, what they do, where they work, and the browser's own key event data.

**Live:** https://keyboard.ktmedu.dev · **Repository:** https://github.com/KTM-EduTech/Interactive-QWERTY · **Part of:** [KTM EduTech](https://www.ktmedu.dev) · **Version:** 2.0.0 · **Design system:** KTM EduTech v1.0.0 (with [approved exceptions](docs/DESIGN-EXCEPTIONS.md))

## Features

- **Large readout:** key badges, a plain-English title and explanation, and the category. An **OS-level** tag marks shortcuts the operating system normally handles before the browser does.
- **Windows / PC and macOS modes.** Each mode has its own dictionary, labels (`Ctrl` / `⌘ Cmd`, `Enter` / `Return`) and modifier order. Hints show the equivalent on the other system, and suggest the right keys when you use a habit from the other one (for example `Ctrl + C` on a Mac).
- **Shortcut library:** 166 Windows and 146 macOS entries (shortcuts plus single keys). Search, then filter by **Classroom essentials**, **OS-level** or category. Select an entry to play it on the keyboard.
- **Quick demos** for the most-taught shortcuts.
- **Event inspector:** `event.key`, `event.code`, `keyCode`, `location`, active modifiers, `repeat` and the input source.
- **Modifier latching** for mouse and touch: tap `Ctrl`, `Shift`, `Alt`/`Option` or `Win`/`Cmd` and it stays on until the next key.
- **TKL 80% and full 100% layouts.** The keyboard scales to fit the screen.
- Live **Caps / Num / Scroll Lock lights**, Shift-aware legends and optional switch sounds.
- **Recent history:** your last 12 entries. Select one to show it again.
- **About & guide** dialog with classroom ideas, limitations and credits.
- Light theme by default, with a dark theme. Settings stay in your browser.

### URL options (handy for Google Sites)

| Parameter | Values | Example |
|---|---|---|
| `os` | `win`, `mac` | `?os=mac` |
| `layout` | `tkl`, `full` | `?layout=full` |
| `theme` | `light`, `dark` | `?theme=dark` |
| `sound` | `on`, `off` | `?sound=off` |

Combine them: `https://keyboard.ktmedu.dev/?os=mac&layout=full&sound=off`

### Embedding in Google Sites

**Insert › Embed › By URL** → `https://keyboard.ktmedu.dev`. Pupils click the embedded keyboard once so it receives their key presses; the "Listening" pill confirms it. The site sends `frame-ancestors *`, so any page can embed it.

## Project structure

```
index.html                 App markup (no inline scripts or styles: CSP-friendly)
assets/css/ktm-tokens.css  KTM EduTech Design System v1.0.0 tokens (verbatim copy)
assets/css/app.css         App styles, aliased to the tokens
assets/js/shortcuts.js     Shortcut dictionary (Windows + macOS) and single-key meanings
assets/js/app.js           Keyboard layout, analysis engine, input handling, UI
vercel.json                Security and framing headers, cache rules
tests/e2e_test.py          101 headless Chrome checks, including axe WCAG 2.1 AA
docs/                      Audit, design exceptions, deployment guide
```

No build step and no dependencies at runtime, apart from Google Fonts and the ImageKit logo. The app still works if either is unavailable: the logo falls back to a "KTM" monogram.

## Run locally

```bash
git clone https://github.com/KTM-EduTech/Interactive-QWERTY.git && cd Interactive-QWERTY
python3 -m http.server 8765
# open http://localhost:8765
```

## Tests

Requires Python 3 with `playwright`, Chrome or Chromium, and optionally `axe-core`.

```bash
python3 -m http.server 8765 &
python3 tests/e2e_test.py http://localhost:8765/ path/to/axe.min.js path/to/iframe-host-dir
```

The suite covers physical and virtual input, latching, Caps/Num Lock, auto-repeat, the macOS ⌘ key-up quirk, key-up-only PrintScreen, focus handling (no keyboard trap), the library, demos, history, both OS modes, both layouts, themes, persistence, no horizontal overflow at 10 viewport sizes, a cross-origin sandboxed iframe, and axe WCAG 2.1 A/AA scans.

## Editing shortcuts

Add entries in `assets/js/shortcuts.js`:

```js
pair('K', 'Insert link', 'Adds a hyperlink…', 'Format', C);        // Ctrl+K on Windows, ⌘K on macOS
w('Meta+E', 'File Explorer', 'Opens File Explorer.', 'System', OS); // Windows only, OS-level
m('Ctrl+Meta+Q', 'Lock screen', 'Locks your Mac.', 'System', COS);  // macOS only
```

Modifier order in a combo doesn't matter. Duplicates are reported in the console and fail the tests.

## Licence & credits

MIT Licence. See [LICENSE](LICENSE).

Designed and developed by **Kyd Tantano Masong** for **KTM EduTech**: [www.kydmasong.net](https://www.kydmasong.net) · [ktmedu.dev](https://www.ktmedu.dev)

© 2026 KTM EduTech by Kyd Tantano Masong. Designed for interactive learning.
