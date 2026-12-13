# NODEWORK — Stellar Evolution & Orbital Telemetry Design System

This file defines the mandatory visual, typographic, and gamification rules for **Nodework** (React Native / Expo). Every screen, card, modal, and celestial visualization MUST adhere to the **Soft 3D Atmospheric Planets + Orbital Axis Telemetry** aesthetic.

---

## 1. Core Concept & Astrophysical Progression Logic

Nodework's networking score mirrors **real-world astrophysical stellar evolution (surface temperature & luminosity spectrum)**. Lower-energy stars emit cooler terracotta/apricot wavelengths; high-mass, high-energy stars burn hotter and ascend toward pearl white and luminous glacier blue-white:

- **TIER 01 — Red Dwarf** (`0 – 49 PTS` | `EARLY ORBITER` | `#D98A8C` | `< 3,500 K`)
- **TIER 02 — Orange Star** (`50 – 149 PTS` | `ACTIVE ORBITER` | `#E5A97B` | `3,500 K – 5,000 K`)
- **TIER 03 — Yellow Star** (`150 – 299 PTS` | `CONNECTOR NODE` | `#EAD298` | `5,000 K – 6,000 K`)
- **TIER 04 — White Star** (`300 – 599 PTS` | `ECOSYSTEM RESONATOR` | `#F4F7F6` | `7,500 K – 10,000 K`)
- **TIER 05 — Blue-White Giant** (`600+ PTS` | `SYSTEM ARCHITECT` | `#A5D8E6` | `> 30,000 K`)

---

## 2. Visual Aesthetic & Glassmorphic Surface Rules

1. **Volumetric Satin 3D Celestial Bodies (`StellarPlanetOrb.tsx`):**
   - Never render tier planets as harsh neon wireframes.
   - Render smooth, satin-shaded 3D spheres with soft top-left directional lighting, subtle atmospheric cloud bands, and translucent multi-layered frosted rings.
2. **Orbital Axis Points & Telemetry Nodes:**
   - Overlay delicate orbital trajectory ellipses around each 3D planet with small glowing **axis anchor dots** at orbital intersections representing real human connections and verified event touchpoints.
3. **Calm Glassmorphic Containers (`src/theme/theme.ts`):**
   - **Canvas:** Deep midnight-slate cosmos (`#0B101B` to `#131B2E` soft gradient) with subtle dust-like starlight.
   - **Cards & Modals:** Milky-slate frosted glass (`rgba(28, 37, 54, 0.65)`) using `expo-blur` (`BlurView` dark tint), **`16px` rounded corners**, and **`1px` pearlescent hairline borders (`rgba(226, 238, 242, 0.14)`)**.
   - **No heavy opaque drop shadows:** Depth comes from surface translucency, pearlescent hairlines, and soft stellar glow.
4. **Typography:**
   - **Headings & Tier Names:** `SpaceGrotesk_700Bold` (`letterSpacing: -0.5`).
   - **Scores, Surface Temperature Telemetry, Multipliers & Timestamps:** `JetBrainsMono_400Regular` with `fontVariant: ['tabular-nums']`.

---

## 3. Scoring Engine & Anti-Vanity Fairness Protocol

- **Formula:** `Total Encounter Score = (Base Contact Points × Role Multiplier) + Depth Bonuses` (`Base = 10 PTS`).
- **Role Multipliers:**
  - `Peer / Student` → `x1.0` (`#D98A8C`)
  - `Senior / Expert` → `x1.5` (`#E5A97B`)
  - `Leadership / Academia` → `x2.0` (`#EAD298`)
  - `C-Level / Founder` → `x3.0` (`#A5D8E6`)
- **Depth Bonuses:**
  - Shared Photo (`+15 PTS`), Audio Memo (`+10 PTS`), Personal Note / Insight (`+5 PTS`).
- **Anti-Spam & Fairness Locks:**
  1. **Hash Re-Scan Lock:** Contact `email` and `phone` are hashed per `eventId` so re-scanning the same card yields `0` extra points.
  2. **Single Encounter Cap:** Maximum `1` base encounter score per unique person per event.
  3. **Proximity & Session Verification:** Valid event check-ins display a subtle `GPS & SESSION VERIFIED` telemetry badge.
