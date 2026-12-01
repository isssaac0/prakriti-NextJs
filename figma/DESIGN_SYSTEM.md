# Prakriti — Figma design system & frame spec

The UI was designed in Figma-style tokens first, then implemented 1:1 in `src/styles.css`.
Recreate or import these as Figma **Variables / Styles** (Local variables → Colors, Typography, Effects).

## Colour styles
| Token | Hex | Use |
|---|---|---|
| Cream | #F3EEE2 | page background |
| Paper | #FBF8F0 | cards, inputs |
| Forest | #0F3D2A | primary, nav, footer |
| Deep | #0A2A1C | dark sections (Eco) |
| Moss | #2F6B45 | success, accents |
| Sage | #B7CDA0 | on-dark secondary text |
| Marigold | #F2A93B | highlight, CTA, cursor hover |
| Chilli | #D9482B | emphasis, errors |
| Plum | #4B1F6F | wheel / brinjal accent |

## Type styles
- Display: **Fraunces** 500, tracking −2 %, line-height 1.02 (H1 112 / H2 64 / H3 32)
- Body: **Manrope** 400–700, 16–20 px
- Mono labels: **DM Mono** 12 px, +14 % tracking, uppercase
- Hindi: **Tiro Devanagari Hindi** (display) + **Noto Sans Devanagari** (body)

## Spacing / radius / effects
8-pt grid · radius 28 (cards) / 99 (pills) / 36–40 (feature blocks) · shadow `0 20 60 −24 rgba(15,61,42,.35)` · film-grain overlay 7 %.

## Components (Figma component sets)
Button (dark / sun / ghost × default / hover) · Product card · Food Club card (progress bar) · Review card · Order timeline (7 stages) ·
Coupon chip · Dashboard KPI tile · Data table row · Payment modal (UPI / Card / Netbanking / Wallet / COD) · Reward wheel.

## Frames (desktop 1440 + mobile 390)
1 Preloader · 2 Home (Hero, Manifesto, Pinned journey, Featured, Eco, Clubs, Rewards, Recipes, Journal, Footer) · 3 Menu overlay ·
4 Shop · 5 Seller profile & reviews · 6 Cart drawer · 7 Checkout · 8 Payment gateway (success / failure) · 9 Food Clubs ·
10 Recipe finder · 11 Subscription builder · 12 Journal list / Article · 13 Eco impact · 14 Rewards (wheel / quiz) ·
15 Auth (4 roles) · 16–19 Customer / Seller / Farmer / Admin dashboards.

## Motion spec (hand-off to GSAP / Framer Motion)
- Word reveal: yPercent 115 → 0, 1 s, stagger .05, `power4.out`
- Page curtain: scaleY 1 → 0, .8 s, `cubic-bezier(.76,0,.24,1)`
- Pinned horizontal journey: scrub 1, pin, translateX = −(trackWidth − viewport)
- Cards: pointer tilt ±10°, emoji parallax ±18 px
- Magnetic buttons: 35 % pointer follow, `power3` .5 s
