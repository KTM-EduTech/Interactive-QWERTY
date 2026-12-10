# Design System v1.0 exceptions: KeySense

**Live:** https://keyboard.ktmedu.dev · **Repository:** https://github.com/KTM-EduTech/Interactive-QWERTY

**Baseline:** KTM EduTech Design System v1.0.0 (2026-11-24). `assets/css/ktm-tokens.css` is a verbatim copy, and every app variable in `assets/css/app.css` is an alias of a v1.0 token unless listed below.

**Bound to v1.0 (no exception):** light theme by default with a dark toggle; canvas, surfaces, text, borders, buttons, focus rings, cards, dialogs and the toolbar; Poppins for all body and interface text; gold used only for active and selected states, focus rings, hairlines and small indicators. No gold fills.

**Status:** E1, E2 and E3 **approved** by Kyd Tantano Masong on 2026-12-10. Contrast ratios are WCAG 2.1 values computed from the hex values; axe-core 4.10 reports no WCAG 2.1 A/AA violations in either theme.

---

## E1 · Keyboard hardware palette (both themes)

**Status:** Approved · Kyd Tantano Masong · 2026-12-10

The virtual keyboard is a physical object, so it keeps one midnight-navy material in both themes, like the RespoTester device frames.

| Role | Value | Notes |
|---|---|---|
| Chassis | `#07080C` (gradient from `#111A2B`) | Requested midnight |
| Switch plate, LED panel | `#0D1625` | Requested midnight |
| Alpha keycaps | `#1C2B42` → `#233552` | v1.0 navy and v1.0 dark surface |
| Modifier keycaps | `#1F203E` → `#262850` | Requested midnight indigo |
| Legends | `#F1F5F9` | v1.0 dark primary text |
| Sub-legends | `#A9B8CC` | Lighter than v1.0 `#9FB0C7` so tiny legends pass AA |
| Pressed / latched ring, LEDs, Esc/Enter legends, Shift symbols | `#D4AF37` | Requested metallic gold, not a v1.0 token |

| Pair | Ratio | Requirement |
|---|---|---|
| Legend `#F1F5F9` on `#233552` / `#1C2B42` / `#262850` | 11.3 / 13.0 / 12.8 : 1 | 4.5:1 ✓ |
| Sub-legend `#A9B8CC` on `#233552` / `#262850` | 6.1 / 6.9 : 1 | 4.5:1 ✓ |
| Gold legend `#D4AF37` on `#233552` / `#262850` | 5.9 / 6.7 : 1 | 4.5:1 ✓ |
| Bezel text `#8D9CB3` on `#0D1625` / `#111A2B` | 6.5 / 6.3 : 1 | 4.5:1 ✓ |
| Gold ring and LED `#D4AF37` on `#0D1625` | 8.6 : 1 | 3:1 non-text ✓ |

Gold is never a keycap fill: it appears only as borders, rings, small legends and LED dots.

## E2 · Typography

**Status:** Approved · Kyd Tantano Masong · 2026-12-10

| Font | Use | v1.0 rule |
|---|---|---|
| Poppins | All body text, labels, buttons, dialogs | ✓ matches v1.0 |
| **Plus Jakarta Sans** 600–800 | Display text only: app name, readout headline, dialog titles | Exception: requested; v1.0 lists Poppins only |
| **JetBrains Mono** 400–700 | Keycaps, `kbd` badges, telemetry values, code | Exception: v1.0 mono is `'Courier New'`; requested for legibility of key legends |

Fallbacks: `var(--font-sans)` (Poppins → system) and `var(--font-mono)` (Courier New).

## E3 · Logo and favicon

**Status:** Approved · Kyd Tantano Masong · 2026-12-10

The header, the About dialog, the favicon and the Open Graph image use the **Signature Gold (blackbg)** mark, as requested, instead of the v1.0 3D favicon and primary wordmark. In-app, the mark sits on a small `#0D1625` tile with a faint gold border. The asset is designed for black backgrounds, so on the light header it needs a dark backing to stay legible. The tile also shows a gold "KTM" monogram (8.6:1) if ImageKit can't be reached. This matches the Signature Gold logo use proposed for the Periodic Table.

## Note · Semantic colours and small gold text (no exception needed)

These use the provisional v1.0 status hues and the AA-safe gold text values already used by other KTM apps, so they aren't exceptions. They're listed here for reference.

| Use | Light | Dark | Ratio | Notes |
|---|---|---|---|---|
| Small gold text (Shortcut badge) | `#7A5F14` | `#E3B830` | 5.6 / 5.5 : 1 | Same values as the Periodic Table |
| **OS-level** warning badge text | `#92400E` | `#FBBF24` | 6.4 / 6.0 : 1 | Built on the provisional v1.0 warning hue; text darkened for AA |
| "Listening" dot | `--status-success` | `--status-success` | non-text | Provisional v1.0 token; next to a text label |

The warning badge marks shortcuts that the operating system usually handles before the browser can see them. It's a functional status, not decoration, and it always appears beside text.
