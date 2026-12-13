<div align="center">

<br/>

# ✦ NODEWORK ✦

### *Connect the dots, build your future.*

<br/>

[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK_58-090E18?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS_%2B_Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-A5D8E6?style=for-the-badge)](./LICENSE)

<br/>

**Nodework** is not another static contact list.  
It is a **privacy-first, 3D Architectural Glass-Block Personal Networking (CRM) & Live Event Telemetry** app that transforms real-world encounters into a living **Relationship Constellation** — powered by **Astrophysical Stellar Evolution**, **Bilateral Handshakes**, and **Supabase PostgreSQL + Row Level Security**.

<br/>

[Overview](#-project-overview--motivation) · [Philosophy](#-the-nodework-philosophy) · [Stellar Progression](#-astrophysical-stellar-evolution--event-arena) · [Core Modules](#-core-features--modules) · [Design System](#-uiux-3d-architectural-glass-block--dual-mode-theme) · [Tech Stack](#-tech-stack--architecture) · [Setup](#-setup--installation)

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
| 🔇 Contacts get lost in flat alphabetical lists | **Focus Constellation** — an interactive orbital star-chart with animated vector locking |
| 🤝 Connections are unilateral & superficial | **Bilateral Handshake Protocol** — connections form ONLY with mutual QR / 6-digit code approval |
| 📝 Context fades after conferences & meetups | **Relationship Timeline + Hardware Capture** — auto GPS venue tags, OCR card reader & 15s voice memos |
| 🔓 Personal notes shouldn't leak to peers | **Collaborative vs. Strictly Private Data Planes** enforced by PostgreSQL Row Level Security (RLS) |
| 🧊 Breaking the ice at summits is intimidating | **Event Arena & Stellar Evolution** — isolated per-event rooms, live role radar, crowd verification & astrophysical tiers |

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
│   A Node forms ONLY through real-time, bilateral consent       │
│   (Dynamic QR Scan or 6-Digit Shared Handshake Code).          │
└────────────────────────────────────────────────────────────────┘
```

### Collaborative vs. Strictly Private Data Architecture

When two users complete a mutual handshake, Nodework enforces a strict database-level separation via **Supabase Row Level Security (RLS)**:

```
┌────────────────────────────────────────────────────────────────┐
│                   🤝 SHARED DATA PLANE                         │
│             public.connections (RLS: participant A/B)          │
│                                                                │
│   📸 Mutual meeting photos (shared-photos bucket)              │
│   📍 Auto-tagged GPS location & meeting context                │
│   📜 Shared Relationship Timeline milestones                   │
│   💬 1-on-1 Direct Chat & Verified Contact Payloads            │
└────────────────────────────────────────────────────────────────┘

┌──────────────────────────────┐  ┌──────────────────────────────┐
│   🔒 YOUR PRIVATE VAULT      │  │   🔒 THEIR PRIVATE VAULT     │
│  public.private_notes (RLS)  │  │  public.private_notes (RLS)  │
│                              │  │                              │
│  💭 Personal notes           │  │  💭 Personal notes           │
│  🎙️ 15s Private audio memos  │  │  🎙️ 15s Private audio memos  │
│  ✨ Inspiration quotes       │  │  ✨ Inspiration quotes       │
│  🏷️ Private tags & priority  │  │  🏷️ Private tags & priority  │
│                              │  │                              │
│  Visible ONLY to auth.uid()  │  │  Visible ONLY to auth.uid()  │
└──────────────────────────────┘  └──────────────────────────────┘
```

<br/>

---

<br/>

## 🌌 Astrophysical Stellar Evolution & Event Arena

Instead of arbitrary game badges, Nodework models networking progression on **real-world astrophysical stellar evolution (surface temperature & luminosity spectrum)**. Users begin in a warm, low-pressure orbit and ascend toward luminous pearl white and glacier blue-white as they cultivate authentic relationships.

### 5-Tier Stellar Spectrum (`src/constants/stellarTiers.ts`)

| Tier | Stellar Class | Score Range | Role Tag | Spectrum | Simulated Temp |
|:---:|:---|:---:|:---|:---:|:---:|
| **01** | **Red Dwarf** | `0 – 49 PTS` | `EARLY ORBITER` | `#D98A8C` Soft Terracotta | `< 3,500 K` · M-Class |
| **02** | **Orange Star** | `50 – 149 PTS` | `ACTIVE ORBITER` | `#E5A97B` Warm Apricot | `3,500 K – 5,000 K` · K-Class |
| **03** | **Yellow Star** | `150 – 299 PTS` | `CONNECTOR NODE` | `#EAD298` Champagne Gold | `5,000 K – 6,000 K` · G-Class |
| **04** | **White Star** | `300 – 599 PTS` | `ECOSYSTEM RESONATOR` | `#F4F7F6` Pearl Alabaster | `7,500 K – 10,000 K` · A-Class |
| **05** | **Blue-White Giant** | `600+ PTS` | `SYSTEM ARCHITECT` | `#A5D8E6` Glacier Ice | `> 30,000 K` · O/B-Class |

### Transparent Scoring Engine (`src/utils/scoringEngine.ts`)

```
Encounter Score = (10 Base PTS × Role Multiplier) + Depth Bonuses
```

- **Role Multipliers** *(auto-detected from OCR card or profile title)*:
  - `Peer / Student` → **`x1.0`** (`#D98A8C`)
  - `Senior / Expert` → **`x1.5`** (`#E5A97B`)
  - `Leadership / Academia` *(Director, VP, Manager, Prof., Dr.)* → **`x2.0`** (`#EAD298`)
  - `C-Level / Founder` *(CEO, CTO, CFO, Founder, Co-Founder)* → **`x3.0`** (`#A5D8E6`)
- **Relationship Depth Bonuses** *(prevents passive card hoarding)*:
  - 📸 Shared Photo Added: **`+15 PTS`**
  - 🎙️ Audio Memo Recorded: **`+10 PTS`**
  - 💭 Personal Note / Insight: **`+5 PTS`**
- **Example:** Student connects with a CTO + Shared Photo + Audio Memo → **`(10 × 3.0) + 15 + 10 = 55 PTS`**.

### Isolated Event Arenas & Fairness Protocol
- **Per-Event Isolation:** Small campus meetups and large tech summits live in separate `events/{id}` arenas so leaderboards stay fair.
- **Live Role Radar & GPS Check-In:** Discover nearby events via Haversine GPS distance, preview live attendee breakdown (*e.g., 18 C-Level, 34 Leaders*), and check in with a **`GPS & SESSION VERIFIED`** badge.
- **Crowd-Verified Presence:** Attendees can verify peers at the same event (*"11 Confirmed · 9 Networked"*) and earn community verification points.
- **Anti-Spam Locks:**
  1. **Hash Re-Scan Lock:** Contact `email`/`phone` hashed per `eventId` so re-scanning yields `0` duplicate points.
  2. **Single Encounter Cap:** Maximum `1` base score per unique person per event.
  3. **Privacy-Preserving Leaderboard:** Only scores, ranks, and counts are public — **never** who you connected with or your private notes.

<br/>

---

<br/>

## 🚀 Core Features & Modules

| Module | Highlights |
|:---|:---|
| 🪐 **Focus Constellation** (`(tabs)/index.tsx`) | Interactive orbital star-chart with your profile at center, 7–8 priority nodes orbiting, smooth **Lavender → Mint** vector animation on tap, and a frosted Bottom Sheet drawer with 1-tap `Direct Chat` & `Exchange ID`. |
| 📰 **Orbit Feed** (`(tabs)/feed.tsx`) | LinkedIn-style social updates inside 3D Glass-Block cards with corner-framed conference photos, photo composer, and minimalist `Resonate`, `Comment`, and `Link Orbit` actions. |
| 📡 **Event Arena** (`(tabs)/arena.tsx`) | Live GPS event discovery, active check-in HUD, role breakdown radar, 3D `TierProgressionCard`, `ScoreBreakdownSheet`, per-event Leaderboard, Crowd Verification Radar, and 5-second **Lilac Glass-Block Toast** on leave. |
| 🔗 **Connect Hub** (`(tabs)/connect.tsx`) | Dynamic QR generator & `CameraView` scanner, 6-digit bilateral code handshake with 5-minute TTL, and **OCR.space Business Card / Name Badge Scanner** with automatic seniority scoring. |
| 💬 **Direct Chat & Contact Payloads** (`chat/[id].tsx`) | 1-on-1 frosted glass chat with inline **Verified Contact Payload Cards** (1-tap copy Phone, Email, LinkedIn/Portfolio, and Event Met Context) plus inline photo sharing. |
| 📜 **Relationship Dossier** (`contact/[id].tsx`) | Full-screen contact view separating `SHARED` vs. `PRIVATE` timeline events, **15-second Quick Audio Memo Recorder** (`expo-audio`), personal notes, inspiration quotes, and local follow-up notification scheduling. |
| 👤 **Operator Profile** (`(tabs)/profile.tsx`) | **Neutral View ↔ Adaptive Tier Glow** live theme toggle, Hero 3D Stellar Progression card, avatar upload, verified contact status, and system diagnostics. |

### Hardware & Sensor Integrations

| Hardware / API | Purpose | Package |
|:---:|:---|:---|
| 📷 **Camera + OCR** | QR handshake scanning + Business Card / Badge text extraction | `expo-camera`, `expo-image-picker`, OCR.space API |
| 🎙️ **Microphone** | 10–15s private voice memos stored in private Storage bucket | `expo-audio` |
| 📍 **GPS + Geocoding** | Automatic *"Where we met"* tagging & 500m Event Arena geofence verification | `expo-location` |
| 🔔 **Local Notifications** | Smart follow-up reminders (3-day, 6-month milestone, LinkedIn nudges) | `expo-notifications`, `expo-linking` |
| 📳 **Haptics** | Tactile feedback on constellation vector lock, resonates & theme switches | `expo-haptics` |

<br/>

---

<br/>

## 🎨 UI/UX: 3D Architectural Glass-Block & Dual-Mode Theme

Nodework implements a **3D Architectural Glass-Block (Cam Tuğla)** design system over a deep midnight-slate cosmos (`#090E18` → `#11192A`):

- **3D Glass-Block Cards (`GlassBlockCard.tsx`):** `expo-blur` (`intensity: 45`, `tint="dark"`), `1.5px` specular outer rim (`16px` radius), `3px` recessed refractive channel, `1px` inner frosted hairline (`12px` radius), and diagonal SVG glass sheen gradient.
- **Volumetric 3D Satin Planets (`StellarPlanetOrb.tsx`):** Top-left directional radial shading, clipped atmospheric bands, depth-layered translucent rings (back + front arcs), and **3-layer optical orbital axis dots**.
- **Dual-Mode Theme Engine (`useThemeStore.ts` + `useActiveTheme.ts`):**
  - **Mode A — Neutral Minimalist Pearl-Silver (Default):** Calm monochrome silver-slate glass across all screens regardless of rank.
  - **Mode B — Adaptive Tier Glow (Optional Toggle):** Glass bevels, planet atmosphere, avatar rings, progress bar, and active tab tints dynamically shift to match your current Stellar Tier.
  - **Global Separation Rule:** Unselected tabs & general accents remain in **Muted Steel Slate (`#5C82A6`)** so Tier 05 Glacier Ice Blue (`#A5D8E6`) stays exclusive.
- **2-State Node Color System:**
  - `nodeDefault`: **`#C4B5FD`** (Soft Lavender Mist) for resting orbit dots & constellation vectors.
  - `nodeSelected`: **`#6EE7B7`** (Luminous Mint) with `#FFFFFF` `4px` inner core and 25% soft radial glow when tapped/inspected.
- **Typography:** `SpaceGrotesk_700Bold` (`-0.5` tracking) for headings & planet titles; `JetBrainsMono_400Regular` (`tabular-nums`) for scores, temperatures, timestamps, and contact numbers.

<br/>

---

<br/>

## 🛠 Tech Stack & Architecture

| Layer | Technology |
|:---|:---|
| **Mobile Framework** | React Native `0.88` + Expo `SDK 58` + Expo Router |
| **Language** | TypeScript `6.x` (strict mode, `0` type errors) |
| **Backend & Database** | **Supabase** — PostgreSQL, Row Level Security (RLS), Supabase Realtime |
| **Authentication & Storage** | Supabase Auth (`AsyncStorage` session persistence) + Supabase Storage (`avatars`, `shared-photos`, `private-audio-memos`) |
| **State Management** | Zustand (`useAuthStore`, `useNetworkStore`, `useEventArenaStore`, `useThemeStore`) |
| **Graphics & Motion** | `react-native-svg`, `expo-blur`, `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `lucide-react-native` |
| **OCR Engine** | OCR.space API (Engine 2, TR/EN heuristic business card parser) |

<br/>

---

<br/>

## 📂 Project Structure

```
Nodework/
├── GEMINI.md                                  # Design system specification
├── supabase/
│   └── schema.sql                             # Full PostgreSQL schema, RLS, Storage & Realtime
├── src/
│   ├── app/                                   # Expo Router screens
│   │   ├── _layout.tsx                        # Root layout, font loader & auto Demo/Supabase boot
│   │   ├── (auth)/login.tsx                   # Sign In / Create Node + Instant Demo Console
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx                    # 5-tab bar (Focus, Feed, Events, Connect, Profile)
│   │   │   ├── index.tsx                      # Focus Constellation + Bottom Sheet drawer
│   │   │   ├── feed.tsx                       # Orbit Feed (LinkedIn-style updates + photos)
│   │   │   ├── arena.tsx                      # Event Arena (GPS check-in, Leaderboard, Verify, Toast)
│   │   │   ├── connect.tsx                    # QR Handshake, 6-Digit Code & OCR Card Scanner
│   │   │   ├── contacts.tsx                   # Searchable Nodes & OCR Cards Directory
│   │   │   └── profile.tsx                    # Dual-Mode Theme Toggle, Tier Card & Operator Profile
│   │   ├── chat/[id].tsx                      # 1-on-1 Direct Chat & Verified Contact Payloads
│   │   └── contact/[id].tsx                   # Full Relationship Dossier (Timeline, Vault, Audio)
│   ├── components/
│   │   ├── ui/                                # GlassBlockCard, CosmosBackdrop, LilacGlassToast, etc.
│   │   ├── stellar/                           # StellarPlanetOrb, TierProgressionCard, ScoreBreakdownSheet
│   │   └── constellation/                     # ConstellationCanvas (2-State Lavender -> Mint vectors)
│   ├── constants/stellarTiers.ts              # 5-Tier Astrophysical Spectrum config
│   ├── utils/                                 # scoringEngine.ts & calculateNetworkScore.ts
│   ├── services/                              # supabase, auth, connection, privateData, handshake,
│   │                                          # eventArena, feed, chat, location, audio, ocr, notifications
│   ├── store/                                 # Zustand stores (Auth, Network, EventArena, Theme)
│   ├── hooks/                                 # useActiveTheme, useEventArena, useConnectionDetail,
│   │                                          # useHandshake, useAudioMemoRecorder, useOCRScanner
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

### 2. Instant Preview (Demo Telemetry Mode — No Keys Required)

If `.env` is empty, Nodework automatically boots into **Mock / Demo Telemetry Mode** with 8 orbiting Focus nodes, a live Event Arena (18 C-Levels), Leaderboard, Orbit Feed, Direct Chat with Verified Contact Payloads, and 3D Stellar Evolution planets:

```bash
npx expo start
```

Scan the QR code with **Expo Go** (Android) or **Camera** (iOS), or run `npx expo start --web` for a quick browser preview.

### 3. Connect Live Supabase Backend (~2 Minutes, Free Tier)

1. Create a free project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor → New Query**, paste the entire [`supabase/schema.sql`](./supabase/schema.sql), and click **Run** (creates all 15 tables, RLS policies, Storage buckets, and Realtime publications).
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
| **v1.0** | Focus Constellation + 2-State Optical Node System (`#C4B5FD` → `#6EE7B7`) | ✅ Completed |
| **v1.0** | 5-Tier Astrophysical Stellar Evolution + Anti-Spam Scoring Engine | ✅ Completed |
| **v1.0** | Event Arena (GPS Check-In, Role Radar, Crowd Verification, Lilac Toast) | ✅ Completed |
| **v1.0** | Orbit Feed + Direct Chat with Verified Contact Payloads | ✅ Completed |
| **v1.0** | Supabase PostgreSQL + RLS + Realtime + Storage Migration | ✅ Completed |
| **v1.0** | Camera QR/OCR, 15s Audio Memos, GPS Tagging & Local Notifications | ✅ Completed |
| **v1.1** | NFC Tap-to-Connect (EAS Development Build) | 🔜 Next |
| **v1.2** | End-to-End Encrypted Private Vault & AI Conversation Starters | 📋 Planned |
| **v2.0** | AR Constellation Spatial Overlay | 🔮 Vision |

<br/>

---

<div align="center">

Developed with ❤️ as a **Final Project** for **Mobile Application Development** (3rd Year).

**✦ Nodework** — *Because every handshake is the first line of a story yet to be written.*

</div>
