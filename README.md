<div align="center">

<!-- Logo / Hero Banner -->
<img src="./assets/nodework-banner.png" alt="Nodework Banner" width="100%" />

<br/>

# ✦ NODEWORK ✦

### *Connect the dots, build your future.*

<br/>

[![React Native](https://img.shields.io/badge/React_Native-0.76-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK_52-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Realtime_DB-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-50C878?style=for-the-badge)](./LICENSE)

<br/>

**Nodework** is not just another contact list.  
It is a **privacy-first, next-generation Personal Networking (CRM) assistant** that transforms real-world encounters into a living **Relationship Constellation** — one authentic connection at a time.

<br/>

[Features](#-core-features) · [Philosophy](#-the-nodework-philosophy) · [UI/UX](#-uiux-concept--design-language) · [Tech Stack](#-tech-stack--architecture) · [Get Started](#-setup--installation) · [Roadmap](#-future-work--roadmap)

<br/>

---

</div>

<br/>

## 📖 Project Overview & Motivation

> *"Your network is your net worth."* — **Porter Gale**

In a hyper-connected digital world, we paradoxically struggle to maintain the connections that matter most — the ones forged **face-to-face**. Existing platforms like LinkedIn encourage shallow, one-click connections with strangers, reducing networking to a vanity metric.

**Nodework** was born from a simple but powerful belief:

> 🎯 **Networking isn't just for C-level executives.** It's for classmates who will co-found startups, professors who will write life-changing recommendations, and every visionary individual — because **everyone is a potential future leader.**

Nodework reimagines how we capture, nurture, and visualize our personal networks by combining:

| Challenge | Nodework's Answer |
|:---|:---|
| 🔇 Contacts get lost in a 500-entry phone list | **Focus Network** — an orbital, interactive constellation view |
| 🤝 Connections are one-sided and superficial | **Mutual Authentication** — connections only form with real-time, mutual consent |
| 📝 We forget *how* and *where* we met someone | **Relationship Timeline** — auto-tagged memories with GPS, photos & voice memos |
| 👻 Relationships go cold over time | **Smart Follow-Up Engine** — AI-powered nudges to keep bonds alive |
| 🔓 Private notes leak to the other party | **Collaborative + Private Data Architecture** — shared memories, private thoughts |

<br/>

---

<br/>

## 🧬 The "Nodework" Philosophy

<div align="center">

```
                          ┌──────────────────────────────────┐
                          │       🔐  PRIVACY FIRST          │
                          │                                  │
                          │  No search. No discovery.        │
                          │  No one-sided follows.           │
                          │                                  │
                          │  Connections form ONLY through   │
                          │  mutual, real-world interaction. │
                          └──────────────────────────────────┘
```

</div>

### 🤝 Authentic Connection Protocol

Unlike traditional social platforms where anyone can find and follow you, Nodework enforces a **bilateral handshake** — a connection (a "Node") is established **only** when both parties simultaneously verify each other through one of three methods:

| Method | How It Works | Use Case |
|:---:|:---|:---|
| 📱 **QR Code** | Both users open Nodework, one displays a dynamic QR code, the other scans it | Conferences, meetups, classrooms |
| 📶 **NFC Tap** | Devices are tapped together, triggering a mutual handshake | Quick 1-on-1 introductions |
| 🔗 **Shared Code** | A unique 6-digit code is exchanged verbally and entered by both parties | When cameras/NFC aren't convenient |

> [!IMPORTANT]
> **No connection can ever be formed unilaterally.** There is no "Add Friend" button, no username search, no email lookup. If you didn't meet them in person (or in a direct, private conversation), they don't belong in your constellation. This is by design.

### 🌟 Why This Matters

- **Quality over Quantity**: Every node in your constellation represents a *real* interaction.
- **Trust by Default**: Both parties have explicitly opted in — there are no ghost followers.
- **Context Preservation**: Because connections are forged in-person, the *where*, *when*, and *why* are captured at the moment of connection.

<br/>

---

<br/>

## 🚀 Core Features

### 1. 🤝 Collaborative & Private Data Spaces

When two users connect, Nodework creates a **shared data plane** synced via Firebase Realtime Database, alongside a **private local layer** for personal notes.

<div align="center">

```
┌─────────────────────────────────────────────────────────┐
│                   SHARED DATA PLANE                     │
│              (Firebase Realtime Database)                │
│                                                         │
│   📸 Mutual photos taken at the moment of meeting       │
│   📍 Where you met (auto-tagged GPS location)           │
│   📅 When you met (timestamp)                           │
│   🏷️  Shared tags & context labels                      │
│                                                         │
│        ┌─── Synced across both users' devices ───┐      │
└────────┴─────────────────────────────────────────┴──────┘

┌──────────────────────┐    ┌──────────────────────┐
│   🔒 YOUR PRIVATE    │    │   🔒 THEIR PRIVATE   │
│       SPACE          │    │       SPACE           │
│                      │    │                       │
│ 💭 Personal notes    │    │ 💭 Personal notes     │
│ 🎙️ Voice memos      │    │ 🎙️ Voice memos       │
│ ✨ Inspiration quotes│    │ ✨ Inspiration quotes │
│ 🏷️ Private tags      │    │ 🏷️ Private tags       │
│                      │    │                       │
│  Only YOU can see    │    │  Only THEY can see    │
│  this data.          │    │  this data.           │
└──────────────────────┘    └──────────────────────┘
```

</div>

> [!NOTE]
> Shared data (photos, meeting location, date) appears identically on both users' screens. Private data (notes, voice memos, quotes) is **never** transmitted to the other party — it stays encrypted on the owner's device and their authenticated Firebase private namespace.

---

### 2. 📜 Relationship Timeline

Instead of a flat, static contact form, each person's detail screen features a **vertical, scrollable timeline** chronicling your entire history with them:

```
    ┃
    ┃   📍 May 2026 — "Met at the Tech Summit in Istanbul"
    ┃       └─ 📸 Photo together at the keynote stage
    ┃
    ┃   ☕ June 2026 — "First coffee catch-up"
    ┃       └─ 🎙️ Voice memo: "Great ideas about AI startups"
    ┃
    ┃   💼 August 2026 — "Collaborated on hackathon project"
    ┃       └─ 💭 Note: "Excellent problem-solver, frontend expert"
    ┃
    ┃   🎉 October 2026 — "Attended their product launch"
    ┃       └─ 📸 Group photo with the team
    ┃
    ┃   🔔 November 2026 — ⏰ Upcoming: 6-month anniversary!
    ┃       └─ "Send a message to keep the bond alive"
    ┃
    ▼
```

Each timeline entry is auto-stamped and can include photos, notes, voice memos, or system-generated milestones.

---

### 3. 📷🎙️📍 Sensor & Hardware Integration

Nodework leverages the device's full hardware capabilities to create a seamless, context-rich experience:

| Sensor / Hardware | Feature | Implementation |
|:---:|:---|:---|
| 📷 **Camera + OCR** | **Business Card / Badge Reader** — Point your camera at a name badge or business card, and Nodework auto-extracts name, title, company, email, and phone using Optical Character Recognition. | `expo-camera` + ML Kit / Tesseract.js |
| 🎙️ **Microphone** | **Quick Audio Memos** — Record 10–15 second voice snapshots right on a contact's profile. Perfect for jotting down first impressions or key conversation points hands-free. | `expo-av` (Audio Recording API) |
| 📍 **GPS** | **Auto Location Tagging** — When a new connection is formed, Nodework silently captures the device's current location and reverse-geocodes it into a human-readable place name (e.g., *"Starbucks, Kadıköy, Istanbul"*). | `expo-location` + Reverse Geocoding API |
| 📶 **NFC** | **Tap-to-Connect** — Establish a mutual connection by simply tapping two phones together. | `react-native-nfc-manager` |
| 📱 **QR Scanner** | **Scan-to-Connect** — Generate and scan dynamic QR codes for mutual authentication. | `expo-barcode-scanner` |

> [!TIP]
> All sensor permissions are requested **just-in-time** (only when the feature is actively used) and follow a graceful degradation pattern — if a sensor is unavailable or permission is denied, Nodework falls back to manual input without breaking the workflow.

---

### 4. 🔔 Smart Calendar & Follow-Up Reminders

Nodework proactively helps you nurture your relationships with intelligent, context-aware notifications:

| Reminder Type | Example Notification |
|:---|:---|
| 🎂 **Milestone Anniversary** | *"It's been exactly 6 months since you met Ahmet — why not drop him a message?"* |
| 📅 **Upcoming Meeting** | *"Reminder: You have a coffee scheduled with Mehmet tomorrow at 3 PM."* |
| 🔗 **LinkedIn Nudge** | *"Ayşe just posted a career update — check it out and congratulate her!"* |
| ❄️ **Cold Connection Alert** | *"You haven't interacted with Emre in 90 days. Want to send a quick hello?"* |
| 🌱 **New Connection Follow-Up** | *"You met Zeynep 3 days ago. Now is a great time to follow up!"* |

Reminders are powered by a configurable engine that considers:
- **Relationship strength score** (based on interaction frequency)
- **Time decay** (days since last interaction)
- **User-defined priority tags** (e.g., "Mentor", "Collaborator", "Friend")

<br/>

---

<br/>

## 🎨 UI/UX Concept & Design Language

### Color Palette

<div align="center">

| Role | Color | Hex | Symbolism |
|:---:|:---:|:---:|:---|
| 🖤 **Background** | Deep Black | `#0A0A0A` | Depth, focus, elegance |
| 💚 **Primary Accent** | Emerald Green | `#50C878` | Trust, growth, prosperity |
| 🧡 **Action Accent** | Vivid Orange | `#FF6B35` | Energy, action, warmth |
| 🤍 **Text** | Pure White | `#FFFFFF` | Clarity, readability |
| 🩶 **Secondary Text** | Soft Gray | `#8A8A8A` | Subtlety, hierarchy |

</div>

### Focus Network — The Constellation View

The home screen abandons the boring, scrollable contact list in favor of an **orbital constellation** — a living, breathing visualization of your most active relationships.

<div align="center">

```
                         ╭──────╮
                    ╭────┤ Node ├────╮
                    │    ╰──────╯    │
               ╭────┴──╮       ╭──┴────╮
               │ Node  │       │ Node  │
               ╰────┬──╯       ╰──┬────╯
                    │    ╭──────╮    │
                    │  ╭─┤  YOU ├─╮  │
                    │  │ ╰──────╯ │  │
               ╭────┴──╮       ╭──┴────╮
               │ Node  │       │ Node  │
               ╰────┬──╯       ╰──┬────╯
                    │    ╭──────╮    │
                    ╰────┤ Node ├────╯
                         ╰──────╯
```

</div>

**How it works:**

1. **Your profile photo** sits at the center — the gravitational anchor of your constellation.
2. **7–8 priority contacts** orbit around you, displayed as circular profile photo nodes.
3. Nodes **pulse gently** to indicate relationship warmth (brighter = more recent interaction).
4. **Tapping a node** triggers a stunning connection animation:

### ✨ The Connection Animation Sequence

```
Step 1:  User taps an orbiting Node
         ┌─────────────────────────────────────┐
         │           ◯        ◯                │
         │       ◯      ●(YOU)     ◯           │
         │           ◯    👆   ◯               │
         │              (TAP!)                  │
         └─────────────────────────────────────┘

Step 2:  An orange connection line extends from center → tapped node (1 sec)
         ┌─────────────────────────────────────┐
         │           ◯        ◯                │
         │       ◯      ●━━━━━━◉              │
         │           ◯        ◯                │
         │          (🟠 orange line animates)   │
         └─────────────────────────────────────┘

Step 3:  The tapped profile rises as a half-circle Bottom Sheet
         ┌─────────────────────────────────────┐
         │       (Constellation fades up)      │
         │                                      │
         ├═══════════════════════════════════════┤
         │  ╭──────────────────────────────╮    │
         │  │  📸  Ahmet Yılmaz            │    │
         │  │  "Met at Tech Summit"        │    │
         │  │  ▼ Swipe down for full view  │    │
         │  ╰──────────────────────────────╯    │
         └─────────────────────────────────────┘

Step 4:  Swipe down → Full-screen profile with Shared Element Transition
         ┌─────────────────────────────────────┐
         │  📸  Ahmet Yılmaz                   │
         │  ───────────────────────────────    │
         │  📜 Timeline  │  💭 Notes  │ 🎙️ Memo│
         │  ───────────────────────────────    │
         │  📍 May 2026 · Tech Summit, IST    │
         │  ☕ Jun 2026 · Coffee catch-up      │
         │  💼 Aug 2026 · Hackathon collab     │
         │  ...                                │
         └─────────────────────────────────────┘
```

> [!NOTE]
> A traditional **search bar and scrollable list** is always accessible from the bottom navigation tab for users who prefer conventional contact browsing.

<br/>

---

<br/>

## 🛠 Tech Stack & Architecture

<div align="center">

| Layer | Technology | Purpose |
|:---:|:---|:---|
| 📱 **Frontend** | React Native + Expo (SDK 52) | Cross-platform mobile UI |
| 🎨 **UI Framework** | React Native Reanimated + Gesture Handler | Constellation animations & transitions |
| 🔥 **Backend** | Firebase | Auth, Realtime DB, Cloud Functions, Storage |
| 🗃️ **Shared Database** | Firebase Realtime Database | Collaborative data sync (mutual photos, meeting info) |
| 🔒 **Private Storage** | Firebase Auth-scoped paths + AsyncStorage | Encrypted personal notes, voice memos |
| 🧠 **OCR Engine** | Google ML Kit / Tesseract.js | Business card & badge text extraction |
| 📍 **Location** | Expo Location API + Reverse Geocoding | Auto location tagging on connection |
| 🎙️ **Audio** | Expo AV | Voice memo recording & playback |
| 📷 **Camera** | Expo Camera + Barcode Scanner | QR code scanning, photo capture, card reading |
| 📶 **NFC** | react-native-nfc-manager | Tap-to-connect functionality |
| 🔔 **Notifications** | Expo Notifications + Firebase Cloud Messaging | Smart follow-up reminders |
| 🧪 **Language** | TypeScript | Type-safe development |
| 🔀 **Version Control** | Git + GitHub | Source code management & collaboration |

</div>

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                        📱 CLIENT (Expo)                      │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │
│  │ Focus    │  │ Profile  │  │ Timeline │  │ Connection   │ │
│  │ Network  │  │ Detail   │  │ View     │  │ Handshake    │ │
│  │ (Home)   │  │ Screen   │  │ Screen   │  │ (QR/NFC/Code)│ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬───────┘ │
│       │              │             │               │         │
│       └──────────────┴─────────────┴───────────────┘         │
│                          │                                   │
│              ┌───────────┴───────────┐                       │
│              │   State Management    │                       │
│              │  (Context / Zustand)  │                       │
│              └───────────┬───────────┘                       │
│                          │                                   │
│          ┌───────────────┼───────────────┐                   │
│          │               │               │                   │
│   ┌──────┴──────┐ ┌──────┴──────┐ ┌─────┴──────┐           │
│   │ Hardware    │ │ Firebase    │ │ Local      │           │
│   │ Services    │ │ SDK         │ │ Storage    │           │
│   │ (Camera,   │ │ (Auth, DB,  │ │ (Async     │           │
│   │  Mic, GPS, │ │  Storage,   │ │  Storage)  │           │
│   │  NFC)      │ │  FCM)       │ │            │           │
│   └─────────────┘ └──────┬──────┘ └────────────┘           │
│                          │                                   │
└──────────────────────────┼───────────────────────────────────┘
                           │
                    ┌──────┴──────┐
                    │  ☁️ FIREBASE  │
                    │   BACKEND   │
                    │             │
                    │ ┌─────────┐ │
                    │ │  Auth   │ │
                    │ ├─────────┤ │
                    │ │Realtime │ │
                    │ │   DB    │ │
                    │ ├─────────┤ │
                    │ │ Cloud   │ │
                    │ │Storage  │ │
                    │ ├─────────┤ │
                    │ │ Cloud   │ │
                    │ │Functions│ │
                    │ └─────────┘ │
                    └─────────────┘
```

### Database Schema — Collaborative vs. Private

```
firebase-realtime-db/
│
├── connections/
│   └── {connectionId}/                    # 🤝 SHARED (both users see this)
│       ├── participants: [uid_A, uid_B]
│       ├── created_at: "2026-05-15T14:30:00Z"
│       ├── meeting_location: "Tech Summit, Istanbul"
│       ├── meeting_coordinates: {lat, lng}
│       ├── shared_photos: [url1, url2]
│       └── shared_tags: ["conference", "tech"]
│
├── users/
│   └── {userId}/
│       ├── profile/                       # 👤 Public profile info
│       │   ├── display_name
│       │   ├── photo_url
│       │   ├── title
│       │   └── company
│       │
│       └── private_notes/                 # 🔒 PRIVATE (only this user)
│           └── {connectionId}/
│               ├── personal_notes: "..."
│               ├── voice_memos: [audio_url1, ...]
│               ├── inspiration_quotes: ["..."]
│               └── private_tags: ["mentor", "follow-up"]
```

<br/>

---

<br/>

## ⚡ Setup & Installation

### Prerequisites

| Tool | Version | Install |
|:---|:---|:---|
| Node.js | ≥ 18.x | [nodejs.org](https://nodejs.org/) |
| npm / yarn | Latest | Comes with Node.js |
| Expo CLI | Latest | `npm install -g expo-cli` |
| Git | ≥ 2.x | [git-scm.com](https://git-scm.com/) |
| Expo Go App | Latest | [App Store](https://apps.apple.com/app/expo-go/id982107779) / [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) |

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/your-username/nodework.git
cd nodework

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your Firebase configuration:
#   FIREBASE_API_KEY=your_api_key
#   FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
#   FIREBASE_DATABASE_URL=https://your_project.firebaseio.com
#   FIREBASE_PROJECT_ID=your_project_id
#   FIREBASE_STORAGE_BUCKET=your_project.appspot.com

# 4. Start the development server
npx expo start

# 5. Scan the QR code with Expo Go (Android) or Camera app (iOS)
```

### Firebase Setup

1. Create a new project at [Firebase Console](https://console.firebase.google.com/)
2. Enable **Authentication** (Email/Password + Google Sign-In)
3. Enable **Realtime Database** and deploy the security rules from [`firebase/database.rules.json`](./firebase/database.rules.json)
4. Enable **Cloud Storage** for photo and voice memo uploads
5. Copy your Firebase config into the `.env` file

> [!WARNING]
> Never commit your `.env` file or Firebase service account keys to version control. The `.gitignore` file is pre-configured to exclude these sensitive files.

<br/>

---

<br/>

## 🗺️ Future Work / Roadmap

<div align="center">

| Phase | Feature | Status |
|:---:|:---|:---:|
| **v1.0** | Core constellation view & connection handshake (QR + Code) | ✅ Current |
| **v1.0** | Collaborative & private data architecture | ✅ Current |
| **v1.0** | Relationship timeline | ✅ Current |
| **v1.0** | Camera OCR business card reader | ✅ Current |
| **v1.0** | Voice memo recording | ✅ Current |
| **v1.0** | GPS auto-tagging | ✅ Current |
| **v1.1** | NFC tap-to-connect | 🔜 Next |
| **v1.1** | Smart follow-up reminder engine | 🔜 Next |
| **v1.2** | LinkedIn deep-link integration for nudges | 📋 Planned |
| **v1.2** | Relationship strength scoring algorithm | 📋 Planned |
| **v2.0** | Multi-device sync & web dashboard | 💡 Exploring |
| **v2.0** | AI-powered conversation starters | 💡 Exploring |
| **v2.0** | Group constellation clusters (e.g., "Hackathon Team") | 💡 Exploring |
| **v3.0** | End-to-end encrypted private notes | 🔮 Vision |
| **v3.0** | AR constellation overlay (view your network in AR) | 🔮 Vision |

</div>

<br/>

---

<br/>

## 📂 Project Structure

```
nodework/
├── app/                          # Expo Router screens
│   ├── (tabs)/                   # Tab navigation
│   │   ├── index.tsx             # Focus Network (Constellation Home)
│   │   ├── contacts.tsx          # Traditional contact list & search
│   │   ├── connect.tsx           # New connection screen (QR / NFC / Code)
│   │   └── profile.tsx           # User profile & settings
│   └── contact/
│       └── [id].tsx              # Contact detail with timeline
├── components/
│   ├── constellation/            # Orbital node rendering & animations
│   ├── timeline/                 # Relationship timeline components
│   ├── connection/               # QR, NFC, code handshake UI
│   └── common/                   # Shared UI elements
├── services/
│   ├── firebase.ts               # Firebase initialization & helpers
│   ├── ocr.ts                    # Business card OCR processing
│   ├── location.ts               # GPS & reverse geocoding
│   ├── audio.ts                  # Voice memo recording & playback
│   └── notifications.ts         # Smart reminder scheduling
├── hooks/                        # Custom React hooks
├── context/                      # React Context providers
├── utils/                        # Utility functions & helpers
├── constants/                    # Theme colors, config values
├── assets/                       # Images, fonts, icons
├── firebase/
│   └── database.rules.json       # Firebase security rules
├── app.json                      # Expo configuration
├── tsconfig.json                 # TypeScript configuration
├── .env.example                  # Environment variable template
└── package.json
```

<br/>

---

<br/>

## 👤 Author

<div align="center">

Developed with ❤️ as a **Final Project** for the **Mobile Application Development** course.

**Fall 2026 · 3rd Year · Computer Science**

</div>

<br/>

---

<br/>

<div align="center">

<img src="https://img.shields.io/badge/Made_with-React_Native-61DAFB?style=flat-square&logo=react" />
<img src="https://img.shields.io/badge/Powered_by-Firebase-FFCA28?style=flat-square&logo=firebase" />
<img src="https://img.shields.io/badge/Built_with-Expo-000020?style=flat-square&logo=expo" />
<img src="https://img.shields.io/badge/Written_in-TypeScript-3178C6?style=flat-square&logo=typescript" />

<br/><br/>

**✦ Nodework** — *Because every handshake is the first line of a story yet to be written.*

<br/>

⭐ Star this repository if you believe in authentic networking.

</div>
