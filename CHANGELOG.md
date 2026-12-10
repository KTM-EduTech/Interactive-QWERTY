# Changelog

All notable changes to KeySense. Dates are in ICT (UTC+7).

## 2.0.0 · 2026-12-10

First release as a KTM EduTech web application at https://keyboard.ktmedu.dev.

### Added
- Separate Windows and macOS shortcut dictionaries (166 / 146 entries with single keys), with categories, Classroom essentials and OS-level tags
- Shortcut library dialog with search and filters; selecting an entry plays it on the keyboard
- Quick demo chips, clickable history (last 12), Reset button
- Cross-system hints ("On macOS: ⌘ C does the same") and "Did you mean" suggestions
- Event inspector: `key`, `code`, `keyCode`, `location`, modifiers, `repeat`, source
- About & guide dialog with classroom ideas, limitations, MIT licence and credits
- Light/dark themes, saved settings and URL presets (`os`, `layout`, `theme`, `sound`)
- "Listening" indicator for embedded use; strict CSP and framing headers (`vercel.json`)
- End-to-end test suite (101 checks, including axe WCAG 2.1 AA)

### Changed
- Rebuilt on KTM EduTech Design System v1.0.0 tokens; Tailwind Play CDN removed
- Keyboard drawn on a unit grid that scales to the screen; macOS modifier order and labels
- Phones show the keyboard directly under the readout

### Design system
- Exceptions E1 (keyboard palette), E2 (typography) and E3 (Signature Gold logo) approved by Kyd Tantano Masong on 2026-12-10

### Fixed
- See `docs/AUDIT.md`: 24 issues, including stuck keys on macOS, the keyboard trap, wrong macOS meanings, undefined row heights, the `Control`/`Ctrl` label mismatch and forced horizontal scrolling
