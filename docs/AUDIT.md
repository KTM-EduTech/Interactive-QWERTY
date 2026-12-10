# Audit of the original inspector (pre-2.0)

**Live:** https://keyboard.ktmedu.dev · **Repository:** https://github.com/KTM-EduTech/Interactive-QWERTY · **Fixed in:** v2.0.0

Audited file: `interactive_qwerty_keyboard_shortcut_inspector.html` (single file, Tailwind Play CDN, Inter + JetBrains Mono, blue accents). Audit date: 10 December 2026. Every item below is fixed in 2.0.0 unless marked otherwise.

## Bugs

| # | Problem | Effect | Fix in 2.0 |
|---|---|---|---|
| 1 | `h-13` / `sm:h-13` aren't Tailwind classes | Rows had no defined height at `sm` and above; key heights depended on content | Keyboard rebuilt on a unit grid (`--u`); every key is positioned and sized exactly |
| 2 | `formatDisplayModifier()` checked `'Control'`, but modifiers were stored as `'Ctrl'` | macOS mode never showed `⌃ Control` | One modifier token set (`Ctrl/Alt/Shift/Meta`) with per-OS labels |
| 3 | Clicking a latched modifier to release it showed "ControlLeft Modifier Active" | Raw code shown to users | Release shows "Ctrl released"; latched state shown with a badge |
| 4 | One dictionary for both systems (`Meta+E` "Open File Explorer", `Meta+D` "Show desktop") | In macOS mode, ⌘D was described as "Show desktop" (it's Bookmark) | Separate Windows and macOS dictionaries; cross-system hints |
| 5 | macOS sends no key-up for keys released while ⌘ is held | Keys stayed lit ("stuck") after ⌘ + key | All non-modifier keys release when ⌘ comes up |
| 6 | Windows sends PrintScreen on key-up only | PrintScreen was never reported | Key-up-only PrintScreen is analysed |
| 7 | `mousedown` + `touchstart` both bound | Risk of double presses on hybrid devices | Single `pointerdown` handler |
| 8 | Latches only cleared after a *virtual* key | Latched Shift stayed on while typing on a real keyboard | Latches apply to, and clear after, the next key from either source |
| 9 | Repeat detection relied on the pressed-key set only | Held keys could re-add history; `e.repeat` ignored | Uses `e.repeat`; telemetry shows `repeat: true`; one history entry |
| 10 | Numpad keys never matched shortcuts (`Ctrl + NumpadAdd`) and ignored Num Lock | Zoom from the number pad unrecognised; Num Lock had no effect on meaning | Numpad aliases; with Num Lock off, numpad keys explain their navigation role |
| 11 | Keys outside the drawn layout (e.g. `IntlBackslash`) gave unclear output | Confusing on UK/ISO keyboards | Explained as "not on the US (ANSI) layout" with the physical code |

## Accessibility

| # | Problem | Fix |
|---|---|---|
| 12 | Tab, Space and arrows were always prevented, so keyboard users couldn't reach the controls (keyboard trap, WCAG 2.1.2) | Keys are only captured while the keyboard area has focus; **Esc then Tab** leaves it (stated on screen and in the guide); Tab works normally elsewhere |
| 13 | ~100 focusable keycap buttons in the tab order | Keycaps are `tabindex="-1"` (pointer targets); the keyboard area is one focus stop |
| 14 | No live announcement of results | Polite live region announces keys, title and description |
| 15 | No visible focus styles, no `aria-pressed` on toggles | Gold focus ring; `aria-pressed` on toggles, segmented controls and latched modifiers |
| 16 | `user-select: none` on the whole page | Only the keyboard is unselectable |
| 17 | Blue-on-blue accent keys; small grey text | All text meets WCAG AA (axe-core 4.10: no violations) |

## Layout and responsiveness

| # | Problem | Fix |
|---|---|---|
| 18 | `min-w-[860px]` / `min-w-[1080px]` forced sideways scrolling below those widths | Keyboard scales to the space available. Below a touch-friendly minimum it scrolls *inside its frame*, with a hint; the page never overflows (tested at 10 sizes, 320–1920 px) |
| 19 | On phones the keyboard sat far below the readout | Under 768 px the keyboard follows the readout directly |
| 20 | `min-h-screen` (100vh) jumps on mobile browsers | `100dvh` with a `100vh` fallback |

## Embedding (Google Sites) and robustness

| # | Problem | Fix |
|---|---|---|
| 21 | Tailwind Play CDN in production (console warning, ~300 KB of runtime CSS generation, not for production use) | Plain CSS on the KTM v1.0 tokens; no framework |
| 22 | No sign that the embedded frame needed focus | "Listening" pill shows whether key presses are reaching the app |
| 23 | Inline `onclick` handlers prevented a strict Content Security Policy | No inline scripts or styles; strict CSP with `frame-ancestors *` |
| 24 | No persistence; no URL presets | Settings saved (storage access guarded for sandboxed frames); `?os=`, `?layout=`, `?theme=`, `?sound=` |

## Known limitations (not fixable in a web page)

- Shortcuts that the OS takes first (Alt + Tab, ⊞ + L, ⌘ + Space, Ctrl + Alt + Del) may never reach the page. They're tagged **OS-level**, and can be explored by tapping.
- Browsers don't let pages block some shortcuts (close tab, new window).
- `fn` and media keys aren't exposed to web pages.
- macOS doesn't report Num Lock or Scroll Lock state.
