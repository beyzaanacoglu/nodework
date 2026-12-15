<div align="center">

<br/>

# ✦ NODEWORK ✦

### *Meaningful Links, Zero Noise.*
**Chart Your Professional Universe.**

<br/>

[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK_58-090E18?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS_%2B_Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-A5D8E6?style=for-the-badge)](./LICENSE)

<br/>

A privacy-first **personal networking app** that turns real-world encounters into lasting professional relationships.

<br/>

[Overview](#-project-overview--motivation) · [Philosophy](#-the-nodework-philosophy) · [Stellar Evolution](#-astrophysical-stellar-evolution--scoring) · [Core Modules](#-core-features--modules) · [Design System](#-uiux-3d-architectural-glass-block--dual-mode-theme) · [Tech Stack](#-tech-stack--architecture) · [Setup](#-setup--installation)

<br/>

---

</div>

<br/>

## 📖 Project Overview & Motivation

> *"Your network is your net worth."* — **Porter Gale**

In a hyper-connected digital world, we struggle most to nurture the relationships forged **face-to-face**. Traditional social networks encourage one-click vanity connections with strangers, burying real encounters inside noisy feeds and 500-row contact lists.

**Nodework** is built on a clear belief:

> 🎯 **Networking isn't just for C-level executives.** It is for classmates who will co-found startups, professors who will mentor breakthroughs, and every visionary individual — because **everyone is a potential future leader.**

| Challenge | Nodework's Solution |
|:---|:---|
| 🔇 Contacts get lost in flat alphabetical lists | **Your Constellation** — an interactive 3D rotating Fibonacci sphere centered on `YOU` |
| 🤝 Connections are unilateral & superficial | **Organic Connection Engine** — bilateral QR / Event Orbit / Resonance-driven links with zero cold search |
| 📝 Context fades after conferences & meetups | **Relationship Dossier** — persistent interaction timeline, auto GPS venue tags & Private Vault text notes |
| 🔓 Personal notes shouldn't leak to peers | **Collaborative vs. Strictly Private Data Planes** enforced by PostgreSQL Row Level Security (RLS) |
| 🧊 Breaking the ice at summits is intimidating | **Summit Arena & Luma Calendar Sync** — live Luma/`.ics` event check-in, Event Intel radar, attendee-only feeds & stellar tiers |

<br/>

---

<br/>

## 🧬 The "Nodework" Philosophy

```
┌────────────────────────────────────────────────────────────────┐
│                     🔐  PRIVACY BY DESIGN                      │
│                                                                │
│   No username search. No cold requests. No one-sided follows.  │
│                                                                │
│   A Node forms ONLY through organic context:                   │
│   Universal QR Scan, Verified Node ID Exchange, Event Orbit    │
│   Check-In, or Mutual Resonance Milestone (>= 75% Warmth).     │
└────────────────────────────────────────────────────────────────┘
```

### Collaborative vs. Strictly Private Data Architecture

When two users connect, Nodework enforces strict database-level separation via **Supabase Row Level Security (RLS)**:

```
┌────────────────────────────────────────────────────────────────┐
│                   🤝 SHARED DATA PLANE                         │
│             public.connections (RLS: participant A/B)          │
│                                                                │
│   📸 Mutual meeting photos (shared-photos bucket)              │
│   📍 Auto-tagged GPS location & meeting provenance badge       │
│   📜 Shared Relationship Timeline milestones                   │
│   💬 1-on-1 Direct Chat & Verified Contact Payloads            │
└────────────────────────────────────────────────────────────────┘

┌──────────────────────────────┐  ┌──────────────────────────────┐
│   🔒 YOUR PRIVATE VAULT      │  │   🔒 THEIR PRIVATE VAULT     │
│  public.private_notes (RLS)  │  │  public.private_notes (RLS)  │
│                              │  │                              │
│  💭 Personal text notes      │  │  💭 Personal text notes      │
│  ✨ Key takeaways & quotes   │  │  ✨ Key takeaways & quotes   │
│  🏷️ Private tags & reminders │  │  🏷️ Private tags & reminders │
│                              │  │                              │
│  Visible ONLY to auth.uid()  │  │  Visible ONLY to auth.uid()  │
└──────────────────────────────┘  └──────────────────────────────┘
```

<br/>

---

<br/>

## 🌌 Astrophysical Stellar Evolution & Scoring

Instead of generic badges, Nodework models networking progression on **real-world astrophysical stellar evolution (surface temperature & luminosity spectrum)**. Every tier is rendered as a custom SVG astronomical star (`CelestialStarVisual.tsx`), evolving from a compact crimson **Red Dwarf** to a hyper-luminous **Blue-White Giant**.

### 5-Tier Celestial Star Spectrum (`src/constants/stellarTiers.ts`)

| Tier | Stellar Class | Score Range | Role Tag | Star Spectrum | Simulated Temp |
|:---:|:---|:---:|:---|:---:|:---:|
| **01** | **Red Dwarf** | `0 – 49 PTS` | `EARLY ORBITER` | `#EF4444` Crimson Plasma | `< 3,500 K` · M-Class |
| **02** | **Orange Star** | `50 – 149 PTS` | `ACTIVE ORBITER` | `#FB923C` Warm Amber | `3,500 K – 5,000 K` · K-Class |
| **03** | **Yellow Star** | `150 – 299 PTS` | `CONNECTOR NODE` | `#FACC15` Solar Gold | `5,000 K – 6,000 K` · G-Class |
| **04** | **White Star** | `300 – 599 PTS` | `ECOSYSTEM RESONATOR` | `#F8FAFC` Luminous Chrome | `7,500 K – 10,000 K` · A-Class |
| **05** | **Blue-White Giant** | `600+ PTS` | `SYSTEM ARCHITECT` | `#38BDF8` Electric Sapphire | `> 30,000 K` · O/B-Class |

### Dynamic Network Points & Realistic Warmth Engine (`src/utils/warmthAndPoints.ts`)

- **Encounter Formula:** `Encounter Score = (10 Base PTS × Role Multiplier) + Depth Bonuses`
  - **Role Multipliers:** `Peer / Student` (`x1.0`), `Senior / Expert` (`x1.5`), `Leadership / Academia` (`x2.0`), `C-Level / Founder` (`x3.0`).
  - **Depth Bonuses:** Shared Photo (`+15 PTS`), Personal Note / Insight (`+5 PTS`).
- **Live Network Progression:**
  - Verified Nodework Peer QR: **`+25 NETWORK PTS`**
  - Exchange ID / Share ID: **`+20 NETWORK PTS`** (+8% peer Warmth & Timeline entry, duplicate-guarded)
  - Event Orbit Check-In: **`+20 NETWORK PTS`**
  - External Social / vCard QR Saved: **`+15 NETWORK PTS`**
  - Timeline Interaction or Vault Note Logged: **`+10 NETWORK PTS`** (+5%–6% Warmth)
  - Post Resonate: **`+5 NETWORK PTS`** (+5% Warmth; unlocks Direct Chat toast at `>= 75%`)
- **Context-Aware Initial Warmth:** Newly added connections start at realistic baselines (`28%` external QR, `32%` event orbit, `42%` peer QR) plus shared-event and interest modifiers instead of static numbers.

### Anti-Spam & Fairness Protocol
1. **Hash Re-Scan Lock:** Contact `email`/`phone` is hashed per `eventId` so re-scanning yields `0` duplicate points.
2. **Single Encounter Cap:** Maximum `1` base encounter score per unique person per event.
3. **Privacy-Preserving Leaderboard:** Only scores, ranks, and counts are public — **never** who you connected with or your private notes.

<br/>

---

<br/>

## 🚀 Core Features & Modules

| Module | Highlights |
|:---|:---|
| 🪐 **Your Constellation** (`(tabs)/index.tsx`) | Interactive **3D rotating Fibonacci sphere** anchored on `YOU` `(0, 0, 0)` with perspective depth projection, smooth drag + inertia, 2-state **Lavender → Mint** node inspection, and a frosted Bottom Sheet with 1-tap `Direct Chat` & `Exchange ID`. |
| 📰 **Orbit Feed & Archive** (`(tabs)/feed.tsx`, `event-archive/[id].tsx`) | **Event-scoped, attendee-only** live feed enforced by Supabase RLS. Posting stays open until `23:59` on the event day, then automatically locks into a read-only **Orbit Archive** accessible from the Profile tab's **Past Events** section. |
| 📡 **Summit Arena & Event Intel** (`(tabs)/arena.tsx`) | Three tabs: **`LEADERBOARD`** (`EVENT` \| `ALL-TIME` with Top 3 orbital podium, rolling odometer counters, lilac rank hierarchy, star-colored `pts`, and level-up shockwave), **`ATTENDEES`** (crowd peer verification), and **`CHECK-IN`** (instant optimistic check-in, city discovery, `.ics` calendar export, **Launch Event Arena** multi-section studio modal, and interactive **Event Intel Modal** with tappable `C-LEVEL / LEADERS / SENIOR / PEERS` role drill-down + *"Your Nodes at This Event"* highlights). |
| 🔗 **Connect Hub & Universal QR** (`(tabs)/connect.tsx`) | Segmented **`MY NODE PASS`** (scannable Node QR + `SHARE ID`) and **`SCAN & JOIN`** (native `CameraView`, live Web webcam scanner, QR image upload via `jsqr`, and universal manual input). Parses Nodework Peer QRs, Event Orbit QRs, LinkedIn/GitHub/X/Instagram URLs, `BEGIN:VCARD` cards, and plain text. |
| 💬 **Direct Chat & Contact Payloads** (`chat/[id].tsx`) | 1-on-1 frosted glass chat with meeting provenance badges (`CONNECTED AT ...`), inline **Verified Contact Payload Cards**, and inline photo sharing. |
| 📜 **Relationship Dossier** (`contact/[id].tsx`) | Full-screen dossier with interactive **`+ LOG NEW INTERACTION`** composer (`COFFEE / MEETUP`, `EVENT CHAT`, `FOLLOW-UP`, `NOTE`), persistent **Private Vault** text notes, local follow-up reminders, and **`REMOVE NODE`** deletion with confirmation modal. |
| 👤 **Operator Profile & KVKK** (`(tabs)/profile.tsx`) | **Neutral View ↔ Adaptive Tier Glow** live theme toggle, Hero Celestial Star card (starting at **Tier 01 Red Dwarf** for new `0 PTS` accounts), scrollable `(i)` Tier Info Modal, **Past Events Archive**, **6698 Sayılı KVKK Privacy Center**, and **KVKK Madde 11 Permanent Account Deletion** (`DELETE ACCOUNT`). |

### Hardware & Sensor Integrations

| Hardware / API | Purpose | Package |
|:---:|:---|:---|
| 📷 **Camera + QR + OCR** | Live native & web QR scanning, QR image upload decoding, and Business Card OCR | `expo-camera`, `expo-image-picker`, `jsqr`, OCR.space API |
| 📍 **GPS + Geocoding** | Automatic *"Where we met"* tagging, Haversine distance & geofence verification | `expo-location` |
| 📅 **Luma Calendar & iCal** | Live `lu.ma` city/calendar sync, RFC 5545 `.ics` import & bi-directional `.ics` export | `lumaCalendarService.ts`, `expo-linking` |
| 🔔 **Local Notifications** | Smart follow-up reminders (3-day, 6-month milestone, LinkedIn nudges) | `expo-notifications` |
| 📳 **Haptics** | Tactile feedback on constellation selection, resonates, rank climbs & theme switches | `expo-haptics` |

<br/>

---

<br/>

## 🎨 UI/UX: 3D Architectural Glass-Block & Dual-Mode Theme

Nodework implements a **3D Architectural Glass-Block** design system over a deep midnight-slate cosmos (`#090E18` → `#11192A`), built with `SafeAreaView` and `useWindowDimensions()` for clean fit across narrow mobile (`320px–375px`) and web viewports:

- **3D Glass-Block Cards (`GlassBlockCard.tsx`):** `expo-blur` (`tint="dark"`), `16px` rounded corners, specular pearlescent rim borders, and diagonal SVG glass sheen.
- **Custom SVG Celestial Stars (`CelestialStarVisual.tsx`):** Distinct astronomical star illustrations for all 5 tiers used consistently across Profile, the `(i)` Tier Info Modal, and the Leaderboard.
- **Dual-Mode Theme Engine (`useThemeStore.ts` + `useActiveTheme.ts`):**
  - **Mode A — Neutral Minimalist Pearl-Silver (Default):** Calm monochrome silver-slate glass across all screens regardless of rank.
  - **Mode B — Adaptive Tier Glow (Optional Toggle):** Glass rims, avatar rings, progress bars, and accents dynamically shift to match your active Celestial Star tier.
- **2-State Node Color System:** `#C4B5FD` (Soft Lavender) for resting orbit nodes and `#6EE7B7` (Luminous Mint) when tapped/inspected; lilac-purple opacity hierarchy (`#D8B4FE` → muted violet) for Leaderboard ranks.
- **Typography:** `SpaceGrotesk_700Bold` (`-0.5` tracking) for headings & titles; `JetBrainsMono_400Regular` (`tabular-nums`) for scores, temperatures, multipliers, and timestamps.

<br/>

---

<br/>

## 🛠 Tech Stack & Architecture

| Layer | Technology |
|:---|:---|
| **Mobile & Web Framework** | React Native `0.88` + Expo `SDK 58` + Expo Router |
| **Language** | TypeScript `6.x` (strict mode, `0` type errors) |
| **Backend & Database** | **Supabase** — PostgreSQL, Row Level Security (RLS), Supabase Realtime |
| **Authentication & Storage** | Supabase Auth (`AsyncStorage` session persistence) + Supabase Storage (`avatars`, `shared-photos`) |
| **State Management** | Zustand (`useAuthStore`, `useNetworkStore`, `useEventArenaStore`, `useThemeStore`) |
| **Graphics & Motion** | `react-native-svg`, `expo-blur`, `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `lucide-react-native` |
| **QR & OCR** | `expo-camera`, `jsqr` (web webcam & image upload), OCR.space API (TR/EN business card parser) |

<br/>

---

<br/>

## 📂 Project Structure

```
Nodework/
├── GEMINI.md                                  # Design system specification
├── supabase/
│   └── schema.sql                             # PostgreSQL schema, RLS, Storage & Realtime
├── src/
│   ├── app/                                   # Expo Router screens
│   │   ├── _layout.tsx                        # Root layout, font loader & Demo/Supabase boot
│   │   ├── (auth)/login.tsx                   # Sign In / Sign Up (required validation + KVKK consents)
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx                    # 5-tab bar (Focus, Feed, Events, Connect, Profile)
│   │   │   ├── index.tsx                      # Your Constellation (3D Sphere + Bottom Sheet)
│   │   │   ├── feed.tsx                       # Event-Scoped Orbit Feed (Attendee-Only)
│   │   │   ├── arena.tsx                      # Summit Arena (Leaderboard, Attendees, Check-In)
│   │   │   ├── connect.tsx                    # My Node Pass, Universal QR Scanner & OCR
│   │   │   ├── contacts.tsx                   # Searchable Nodes & Scanned Contacts Directory
│   │   │   └── profile.tsx                    # Theme Toggle, Celestial Tier, Archive & KVKK Delete
│   │   ├── chat/[id].tsx                      # 1-on-1 Direct Chat & Verified Contact Payloads
│   │   ├── contact/[id].tsx                   # Relationship Dossier (Timeline, Vault & Remove Node)
│   │   └── event-archive/[id].tsx             # Read-Only Past Event Feed Archive
│   ├── components/
│   │   ├── CelestialStarVisual.tsx            # 5-Tier Astronomical SVG Star visuals
│   │   ├── arena/                             # EventIntelModal (role drill-down), LaunchEventModal
│   │   ├── legal/KvkkPrivacyModal.tsx         # 6698 Sayılı KVKK & Bilateral Privacy Center modal
│   │   ├── connect/WebCameraQrScanner.tsx     # Live Web webcam QR scanner (jsqr)
│   │   ├── constellation/ConstellationCanvas.tsx  # 3D Fibonacci rotating constellation sphere
│   │   ├── feed/EventFeedView.tsx             # Active & Archived event feed renderer
│   │   ├── leaderboard/TelemetryLeaderboardView.tsx # Podium, odometers & rank animations
│   │   ├── stellar/                           # TierProgressionCard, ScoreBreakdownSheet
│   │   └── ui/                                # GlassBlockCard, CosmosBackdrop, LilacGlassToast
│   ├── constants/stellarTiers.ts              # 5-Tier Astrophysical Spectrum config
│   ├── utils/                                 # qrParser, qrImageDecoder, warmthAndPoints,
│   │                                          # exchangeId, orbitLeaderboard, eventLifecycle,
│   │                                          # demoPersistence, scoringEngine
│   ├── services/                              # supabase, auth, connection, privateData, handshake,
│   │                                          # eventArena, lumaCalendar, feed, chat, location,
│   │                                          # ocr, notifications, storageHelper
│   ├── store/                                 # Zustand stores (Auth, Network, EventArena, Theme)
│   ├── hooks/                                 # useActiveTheme, useEventArena, useConnectionDetail,
│   │                                          # useHandshake, useOCRScanner, useResponsiveLayout
│   ├── theme/theme.ts                         # Colors, typography, glass & 2-state node tokens
│   ├── types/models.ts                        # Domain TypeScript interfaces
│   └── data/demoData.ts                       # Rich mock telemetry dataset for instant preview
├── .env.example                               # Supabase & OCR.space environment template
├── app.json                                   # Expo SDK 58 config & hardware permissions
└── package.json
```

<br/>

---

<br/>

## ⚡ Setup & Installation

### 1. Clone & Install

```bash
git clone https://github.com/beyzaanacoglu/nodework.git
cd nodework
npm install --legacy-peer-deps
```

### 2. Instant Preview (Demo Mode — No Keys Required)

If `.env` is empty, Nodework automatically boots into **Demo Mode** with `AsyncStorage` persistence across reloads, 8 orbiting 3D Constellation nodes, a live Summit Arena with Luma Calendar discovery, Event Intel inspection, Orbit Feed & Past Events Archive, and Direct Chat:

```bash
npx expo start
```

Scan the QR code with **Expo Go** (Android) or **Camera** (iOS), or run `npx expo start --web` for a quick browser preview.

### 3. Connect Live Supabase Backend (~2 Minutes, Free Tier)

1. Create a free project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor → New Query**, paste [`supabase/schema.sql`](./supabase/schema.sql), and click **Run** (creates all tables, RLS policies, Storage buckets, and Realtime publications).
3. Copy `.env.example` to `.env` and fill in your credentials from **Project Settings → API** (plus your free key from [ocr.space/ocrapi/freekey](https://ocr.space/ocrapi/freekey)):

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_OCR_SPACE_API_KEY=your_ocr_space_api_key
```

4. Restart Expo with cache clear:

```bash
npx expo start -c
```

<br/>

---

<br/>

## 🗺️ Roadmap

| Phase | Milestone | Status |
|:---:|:---|:---:|
| **v1.0** | 3D Architectural Glass-Block UI + Dual-Mode Theme Engine | ✅ Completed |
| **v1.0** | Interactive 3D Rotating Constellation Sphere (`YOU` Core + Fibonacci Lattice) | ✅ Completed |
| **v1.0** | 5-Tier Celestial Star Evolution + Dynamic Points & Realistic Warmth Engine | ✅ Completed |
| **v1.0** | Summit Arena (`LEADERBOARD`, `ATTENDEES`, `CHECK-IN`), Launch Studio & Interactive Event Intel | ✅ Completed |
| **v1.0** | 6698 Sayılı KVKK Consent Flow, Privacy Center, Remove Node & Permanent Account Deletion | ✅ Completed |
| **v1.0** | Event-Scoped Attendee-Only Orbit Feed + Profile Past Events Archive | ✅ Completed |
| **v1.0** | Universal QR Parser (Nodework, Social, vCard) + Native/Web Camera & Image Upload | ✅ Completed |
| **v1.0** | Functional Relationship Dossier Timeline + Private Vault Notes + Direct Chat | ✅ Completed |
| **v1.0** | Supabase PostgreSQL + RLS + Realtime + Storage Integration | ✅ Completed |
| **v1.1** | NFC Tap-to-Connect (EAS Development Build) | 🔜 Next |
| **v1.2** | End-to-End Encrypted Private Vault & AI Conversation Starters | 📋 Planned |
| **v2.0** | AR Constellation Spatial Overlay | 🔮 Vision |

<br/>

---

<div align="center">

Developed with ❤️ as a **Final Project** for **Mobile Application Development** (3rd Year).

**✦ Nodework** — *Because every handshake is the first line of a story yet to be written.*

</div>
