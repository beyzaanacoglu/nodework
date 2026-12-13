import {
  EventCheckIn,
  EventLeaderboardEntry,
  EventVerifiedCard,
  FocusNode,
  FollowUpReminder,
  NodeworkEvent,
  ScannedContact,
  UserProfile,
} from '../types/models';
import { DiscoveredEvent } from '../services/eventArenaService';

const NOW = Date.now();
const DAY = 86_400_000;

export const DEMO_USER: UserProfile = {
  uid: 'demo_user_01',
  email: 'beyza@nodework.app',
  displayName: 'Beyza Kaya',
  title: 'CS Junior · Mobile Architect',
  company: 'Istanbul Technical Univ.',
  bio: 'Building spatial relationship telemetry & authentic networking.',
  phone: '+90 532 410 22 08',
  linkedinUrl: 'https://linkedin.com/in/beyzakaya',
  createdAt: NOW - 180 * DAY,
  updatedAt: NOW,
};

const PEERS: Array<{
  uid: string;
  name: string;
  title: string;
  company: string;
  warmth: number;
  daysAgo: number;
  pinned: boolean;
  venue: string;
  context: string;
  quote: string;
  note: string;
}> = [
  {
    uid: 'peer_01',
    name: 'Selin Arslan',
    title: 'CEO & Co-Founder',
    company: 'Aether Robotics',
    warmth: 96,
    daysAgo: 2,
    pinned: true,
    venue: 'Zorlu PSM, Istanbul',
    context: 'Tech Summit 2026 Keynote',
    quote: 'Build networks of curiosity, not transactions.',
    note: 'Interested in seeing our React Native telemetry prototype next month.',
  },
  {
    uid: 'peer_02',
    name: 'Prof. Kerem Demir',
    title: 'Prof. · Distributed Systems',
    company: 'ITU Computer Engineering',
    warmth: 88,
    daysAgo: 6,
    pinned: true,
    venue: 'Ayazağa Campus, Istanbul',
    context: 'Mobile App Dev Research Seminar',
    quote: 'Privacy by architecture beats privacy by policy.',
    note: 'Offered to review our bilateral handshake protocol paper.',
  },
  {
    uid: 'peer_03',
    name: 'Mert Yıldız',
    title: 'CTO',
    company: 'OrbitPay',
    warmth: 91,
    daysAgo: 4,
    pinned: true,
    venue: 'Kolektif House Levent',
    context: 'FinTech Founders Night',
    quote: 'Latency is the enemy of magic in mobile UX.',
    note: 'Hiring summer mobile interns — follow up before February.',
  },
  {
    uid: 'peer_04',
    name: 'Deniz Aksoy',
    title: 'Senior Product Designer',
    company: 'Linear Labs',
    warmth: 82,
    daysAgo: 11,
    pinned: false,
    venue: 'Kadıköy, Istanbul',
    context: 'Design Systems Meetup',
    quote: 'Dark glass only works when hairlines stay razor sharp.',
    note: 'Shared great feedback on our Celestial Telemetry Glass palette.',
  },
  {
    uid: 'peer_05',
    name: 'Emre Çelik',
    title: 'Engineering Manager',
    company: 'Trendyol Tech',
    warmth: 75,
    daysAgo: 18,
    pinned: false,
    venue: 'Maslak, Istanbul',
    context: 'Cloud Native Summit',
    quote: 'Ship the smallest thing that proves the hardest assumption.',
    note: 'Great conversation about Firebase RTDB scaling.',
  },
  {
    uid: 'peer_06',
    name: 'Zeynep Kurt',
    title: 'Founder',
    company: 'Vela AI',
    warmth: 86,
    daysAgo: 8,
    pinned: false,
    venue: 'Teknopark Istanbul',
    context: 'AI Builders Hackathon',
    quote: 'Your classmates today are your co-founders in 3 years.',
    note: 'Won 1st place together on the OCR pipeline prototype.',
  },
  {
    uid: 'peer_07',
    name: 'Kaan Öztürk',
    title: 'Staff Mobile Engineer',
    company: 'Getir',
    warmth: 64,
    daysAgo: 35,
    pinned: false,
    venue: 'Beşiktaş, Istanbul',
    context: 'React Native Istanbul',
    quote: 'Always profile Reanimated worklets on mid-range Android.',
    note: 'Ask about his Reanimated 4 gestures talk.',
  },
  {
    uid: 'peer_08',
    name: 'Elif Şahin',
    title: 'CS Student · Classmate',
    company: 'ITU AI Club',
    warmth: 93,
    daysAgo: 1,
    pinned: false,
    venue: 'ITU Library, Istanbul',
    context: 'Final Project Sprint',
    quote: 'Demo day is won in the first 30 seconds.',
    note: 'Testing dual-device QR handshake together tomorrow.',
  },
];

export const DEMO_FOCUS_NODES: FocusNode[] = PEERS.map((p, idx) => {
  const connId = `demo_conn_${idx + 1}`;
  const createdAt = NOW - (p.daysAgo + 25) * DAY;
  const lastAt = NOW - p.daysAgo * DAY;
  return {
    connectionId: connId,
    warmthScore: p.warmth,
    daysSinceLastInteraction: p.daysAgo,
    isPinnedToFocus: p.pinned,
    peer: {
      uid: p.uid,
      email: `${p.uid}@nodework.app`,
      displayName: p.name,
      title: p.title,
      company: p.company,
      linkedinUrl: `https://linkedin.com/in/${p.uid}`,
      createdAt,
      updatedAt: lastAt,
    },
    connection: {
      id: connId,
      participants: { [DEMO_USER.uid]: true, [p.uid]: true },
      participantIds: [DEMO_USER.uid, p.uid],
      handshakeMethod: idx % 2 === 0 ? 'qr' : 'code',
      createdAt,
      lastInteractionAt: lastAt,
      meetingContext: p.context,
      meetingLocation: {
        coordinates: { latitude: 41.066 + idx * 0.005, longitude: 29.012 + idx * 0.004 },
        formattedAddress: p.venue,
        city: 'Istanbul',
        country: 'Turkey',
        capturedAt: createdAt,
      },
      sharedTags: ['Istanbul', idx < 3 ? 'Priority' : 'Tech'],
      timeline: {
        ev_met: {
          id: 'ev_met',
          type: 'met',
          title: `Met at ${p.context}`,
          description: `Bilateral handshake verified at ${p.venue}.`,
          date: createdAt,
          locationName: p.venue,
          createdBy: DEMO_USER.uid,
          isShared: true,
          createdAt,
        },
        ev_followup: {
          id: 'ev_followup',
          type: 'coffee',
          title: 'Follow-up coffee & project sync',
          description: 'Discussed upcoming mobile architecture milestones.',
          date: lastAt,
          locationName: 'Istanbul',
          createdBy: p.uid,
          isShared: true,
          createdAt: lastAt,
        },
      },
    },
    privateData: {
      connectionId: connId,
      personalNotes: p.note,
      priority: p.pinned ? 'high' : 'normal',
      privateTags: [p.pinned ? 'VIP' : 'Network', '2026'],
      inspirationQuotes: {
        q1: {
          id: 'q1',
          text: p.quote,
          context: p.context,
          createdAt: lastAt,
        },
      },
      audioMemos: {
        m1: {
          id: 'm1',
          connectionId: connId,
          durationMs: 12_400,
          label: 'Post-meeting voice impression',
          createdAt: lastAt,
        },
      },
      updatedAt: lastAt,
    },
  };
});

export const DEMO_EVENT: NodeworkEvent = {
  id: 'demo_event_summit26',
  code: 'SUMMIT26',
  name: 'Istanbul Tech & Founders Summit 2026',
  description: 'Annual gathering of C-Level executives, startup founders, and visionary students.',
  venueName: 'Zorlu PSM · Main Hall, Istanbul',
  city: 'Istanbul',
  coordinates: { latitude: 41.0662, longitude: 29.0176 },
  geofenceRadiusMeters: 500,
  startsAt: NOW - 2 * 3_600_000,
  endsAt: NOW + 8 * 3_600_000,
  createdBy: 'peer_01',
  attendeeCount: 168,
  roleBreakdown: {
    c_level: 18,
    leadership: 34,
    senior: 52,
    peer: 64,
  },
  createdAt: NOW - 24 * 3_600_000,
};

export const DEMO_NEARBY_EVENTS: DiscoveredEvent[] = [
  { event: DEMO_EVENT, distanceMeters: 120, isWithinGeofence: true },
  {
    event: {
      ...DEMO_EVENT,
      id: 'demo_event_itu',
      code: 'ITUAI26',
      name: 'ITU AI & Mobile Engineering Night',
      venueName: 'ITU Ayazağa SDKM, Istanbul',
      attendeeCount: 74,
      roleBreakdown: { c_level: 6, leadership: 14, senior: 22, peer: 32 },
    },
    distanceMeters: 4800,
    isWithinGeofence: false,
  },
];

export const DEMO_LEADERBOARD: EventLeaderboardEntry[] = [
  {
    uid: 'peer_06',
    displayName: 'Zeynep Kurt',
    score: 415,
    tier: 'white_star',
    connectionsCount: 14,
    cLevelCount: 5,
    updatedAt: NOW - 120_000,
  },
  {
    uid: DEMO_USER.uid,
    displayName: DEMO_USER.displayName,
    score: 265,
    tier: 'yellow_star',
    connectionsCount: 9,
    cLevelCount: 3,
    updatedAt: NOW - 60_000,
  },
  {
    uid: 'peer_08',
    displayName: 'Elif Şahin',
    score: 190,
    tier: 'yellow_star',
    connectionsCount: 7,
    cLevelCount: 2,
    updatedAt: NOW - 300_000,
  },
  {
    uid: 'peer_04',
    displayName: 'Deniz Aksoy',
    score: 135,
    tier: 'orange_star',
    connectionsCount: 5,
    cLevelCount: 1,
    updatedAt: NOW - 600_000,
  },
];

export const DEMO_CHECKINS: EventCheckIn[] = [
  {
    uid: 'peer_01',
    displayName: 'Selin Arslan',
    title: 'CEO & Co-Founder',
    company: 'Aether Robotics',
    seniority: 'c_level',
    checkedInAt: NOW - 5_400_000,
    gpsVerified: true,
    peerConfirmationsCount: 11,
    networkedCount: 9,
    isCrowdVerified: true,
  },
  {
    uid: 'peer_03',
    displayName: 'Mert Yıldız',
    title: 'CTO',
    company: 'OrbitPay',
    seniority: 'c_level',
    checkedInAt: NOW - 4_200_000,
    gpsVerified: true,
    peerConfirmationsCount: 7,
    networkedCount: 6,
    isCrowdVerified: true,
  },
  {
    uid: 'peer_05',
    displayName: 'Emre Çelik',
    title: 'Engineering Manager',
    company: 'Trendyol Tech',
    seniority: 'leadership',
    checkedInAt: NOW - 3_000_000,
    gpsVerified: true,
    peerConfirmationsCount: 4,
    networkedCount: 4,
    isCrowdVerified: true,
  },
  {
    uid: DEMO_USER.uid,
    displayName: DEMO_USER.displayName,
    title: DEMO_USER.title,
    company: DEMO_USER.company,
    seniority: 'peer',
    checkedInAt: NOW - 1_800_000,
    gpsVerified: true,
    peerConfirmationsCount: 3,
    networkedCount: 5,
    isCrowdVerified: true,
  },
];

export const DEMO_VERIFIED_CARDS: EventVerifiedCard[] = [
  {
    cardHash: 'card_demo_1',
    displayName: 'Hakan Aydın',
    title: 'Chief Executive Officer',
    company: 'NovaCloud Ventures',
    seniority: 'c_level',
    verifiedByCount: 8,
    addedToNetworkCount: 8,
    isCrowdVerified: true,
    firstSeenAt: NOW - 4_800_000,
    lastSeenAt: NOW - 300_000,
  },
  {
    cardHash: 'card_demo_2',
    displayName: 'Defne Yılmaz',
    title: 'VP of Engineering',
    company: 'Helios Systems',
    seniority: 'leadership',
    verifiedByCount: 5,
    addedToNetworkCount: 5,
    isCrowdVerified: true,
    firstSeenAt: NOW - 3_600_000,
    lastSeenAt: NOW - 500_000,
  },
];

export const DEMO_SCANNED_CONTACTS: ScannedContact[] = [
  {
    id: 'scan_1',
    cardHash: 'card_demo_1',
    fullName: 'Hakan Aydın',
    title: 'Chief Executive Officer',
    company: 'NovaCloud Ventures',
    email: 'hakan@novacloud.vc',
    phone: '+90 533 901 44 12',
    linkedinUrl: 'https://linkedin.com/in/hakanaydin',
    seniority: 'c_level',
    eventId: DEMO_EVENT.id,
    eventName: DEMO_EVENT.name,
    personalNotes: 'Loved the Nodework Constellation pitch — send deck Monday.',
    pointsAwarded: 35,
    createdAt: NOW - 2_400_000,
  },
];

export const DEMO_REMINDERS: FollowUpReminder[] = [
  {
    id: 'rem_1',
    connectionId: 'demo_conn_1',
    peerUid: 'peer_01',
    peerName: 'Selin Arslan',
    peerLinkedinUrl: 'https://linkedin.com/in/peer_01',
    type: 'new_followup',
    title: 'Follow up with Selin Arslan',
    body: 'Send telemetry prototype video after Tech Summit 2026.',
    scheduledFor: NOW + 1 * DAY,
    completed: false,
    createdAt: NOW - 2 * DAY,
  },
  {
    id: 'rem_2',
    connectionId: 'demo_conn_7',
    peerUid: 'peer_07',
    peerName: 'Kaan Öztürk',
    peerLinkedinUrl: 'https://linkedin.com/in/peer_07',
    type: 'linkedin_nudge',
    title: "Check Kaan Öztürk's LinkedIn",
    body: '35 days since last sync — check for updates and say hello.',
    scheduledFor: NOW + 2 * DAY,
    completed: false,
    createdAt: NOW - 5 * DAY,
  },
];
