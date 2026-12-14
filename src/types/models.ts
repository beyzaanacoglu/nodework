// ============================================================================
// Nodework Domain Models & Types
// Collaborative (Shared) vs. Private Data Architecture
// ============================================================================

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  title?: string;
  company?: string;
  bio?: string;
  phone?: string;
  linkedinUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface LocationTag {
  coordinates: GeoCoordinates;
  formattedAddress: string;
  venueName?: string;
  city?: string;
  country?: string;
  capturedAt: number;
}

export interface SharedPhoto {
  id: string;
  url: string;
  caption?: string;
  uploadedBy: string;
  createdAt: number;
}

export type TimelineEventType =
  | 'met'
  | 'coffee'
  | 'meeting'
  | 'collaboration'
  | 'event'
  | 'milestone'
  | 'custom';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description?: string;
  date: number; // Unix timestamp (ms)
  locationName?: string;
  photoUrl?: string;
  audioMemoId?: string;
  createdBy: string;
  isShared: boolean;
  createdAt: number;
}

export type HandshakeMethod = 'qr' | 'code' | 'nfc';

export type ConnectedVia =
  | 'qr_scan'
  | 'event_orbit'
  | 'resonance_match'
  | 'share_id'
  | 'external_qr';

/**
 * SHARED DATA PLANE — stored under `/connections/{connectionId}`
 * Readable & writable ONLY by the two authenticated participants.
 */
export interface Connection {
  id: string;
  participants: Record<string, true>;
  participantIds: [string, string];
  handshakeMethod: HandshakeMethod;
  createdAt: number;
  lastInteractionAt: number;
  meetingLocation?: LocationTag;
  meetingContext?: string;
  metAtEventId?: string;
  metAtEventTitle?: string;
  connectedVia?: ConnectedVia;
  connectedSourceLabel?: string;
  connectedAt?: number;
  sharedPhotos?: Record<string, SharedPhoto>;
  sharedTags?: string[];
  timeline?: Record<string, TimelineEvent>;
}

/**
 * PRIVATE AUDIO MEMO — stored in Storage under `/users/{uid}/audio_memos/{connectionId}/`
 * Metadata lives inside the owner's private_notes node.
 */
export interface AudioMemo {
  id: string;
  connectionId: string;
  storageUrl?: string;
  localUri?: string;
  durationMs: number;
  label?: string;
  createdAt: number;
}

export interface InspirationQuote {
  id: string;
  text: string;
  context?: string;
  createdAt: number;
}

export type ConnectionPriority = 'high' | 'normal' | 'low';

/**
 * STRICTLY PRIVATE DATA PLANE — stored under `/users/{uid}/private_notes/{connectionId}`
 * Never readable by the other participant.
 */
export interface PrivateNoteData {
  connectionId: string;
  personalNotes: string;
  inspirationQuotes?: Record<string, InspirationQuote>;
  audioMemos?: Record<string, AudioMemo>;
  privateTags?: string[];
  privateTimeline?: Record<string, TimelineEvent>;
  priority: ConnectionPriority;
  updatedAt: number;
}

export type HandshakeStatus =
  | 'waiting'    // Initiator created QR/6-digit code, waiting for peer
  | 'matched'    // Peer joined, awaiting mutual confirmation
  | 'completed'  // Both confirmed & connection created
  | 'expired'
  | 'cancelled';

/**
 * BILATERAL HANDSHAKE SESSION — stored under `/handshake_sessions/{sessionId}`
 * Enforces authentic, mutual real-world connections (no unilateral adds).
 */
export interface HandshakeSession {
  sessionId: string;
  code: string; // 6-digit numeric code
  method: HandshakeMethod;
  initiatorUid: string;
  initiatorName: string;
  initiatorPhotoUrl?: string;
  responderUid?: string;
  responderName?: string;
  responderPhotoUrl?: string;
  initiatorApproved: boolean;
  responderApproved: boolean;
  status: HandshakeStatus;
  connectionId?: string;
  meetingLocation?: LocationTag;
  meetingContext?: string;
  createdAt: number;
  expiresAt: number;
}

export type ReminderType =
  | 'new_followup'    // 3 days after meeting
  | 'anniversary'     // 6-month / 1-year milestone
  | 'meeting'         // Scheduled upcoming appointment
  | 'cold_alert'      // 90 days without interaction
  | 'linkedin_nudge'  // Check LinkedIn updates & congratulate
  | 'custom';

export interface FollowUpReminder {
  id: string;
  connectionId: string;
  peerUid: string;
  peerName: string;
  peerLinkedinUrl?: string;
  type: ReminderType;
  title: string;
  body: string;
  scheduledFor: number; // Unix timestamp (ms)
  notificationId?: string; // Expo local notification identifier
  completed: boolean;
  createdAt: number;
}

/**
 * Result returned by OCR.space business card / name badge scanner.
 */
export interface OCRBusinessCardResult {
  rawText: string;
  fullName?: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  website?: string;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Enriched connection model ready for the Focus Network (Constellation) & Contacts UI.
 */
export interface FocusNode {
  connectionId: string;
  connection: Connection;
  peer: UserProfile;
  privateData?: PrivateNoteData;
  warmthScore: number; // 0 (cold) to 100 (warm/active)
  daysSinceLastInteraction: number;
  isPinnedToFocus: boolean;
}

// ============================================================================
// Event Arena (Gamified Event Networking, GPS Check-In & Crowd Verification)
// ============================================================================

export type SeniorityLevel = 'c_level' | 'leadership' | 'senior' | 'peer';

export type ConstellationTier =
  | 'red_dwarf'        // 0 - 49 pts
  | 'orange_star'      // 50 - 149 pts
  | 'yellow_star'      // 150 - 299 pts
  | 'white_star'       // 300 - 599 pts
  | 'blue_white_giant'; // 600+ pts

export interface RoleBreakdown {
  c_level: number;
  leadership: number;
  senior: number;
  peer: number;
}

/**
 * Isolated Event Room — stored under `/events/{eventId}`
 * Keeps small meetups and large summits in their own fair arenas.
 */
export interface NodeworkEvent {
  id: string;
  code: string; // e.g. "SUMMIT26"
  name: string;
  description?: string;
  venueName: string;
  city?: string;
  coordinates?: GeoCoordinates;
  geofenceRadiusMeters: number; // Default 500m for GPS-verified check-in
  startsAt: number;
  endsAt: number;
  createdBy: string;
  attendeeCount: number;
  roleBreakdown: RoleBreakdown;
  createdAt: number;
}

/**
 * Active user check-in at an event — stored under `/events/{eventId}/checkins/{uid}`
 */
export interface EventCheckIn {
  uid: string;
  displayName: string;
  photoUrl?: string;
  title?: string;
  company?: string;
  seniority: SeniorityLevel;
  checkedInAt: number;
  gpsVerified: boolean; // True if user was within event geofence when checking in
  peerConfirmationsCount: number; // "X kişi burada olduğunu onayladı"
  confirmedBy?: Record<string, true>;
  networkedCount: number; // "Y kişi network'üne ekledi"
  isCrowdVerified: boolean; // True once peerConfirmationsCount >= 2 or gpsVerified + 1 confirm
}

/**
 * Live per-event leaderboard entry — stored under `/events/{eventId}/leaderboard/{uid}`
 * Privacy-first: shows score, tier, and count — NEVER exposes who they connected with or private notes.
 */
export interface EventLeaderboardEntry {
  uid: string;
  displayName: string;
  photoUrl?: string;
  score: number;
  tier: ConstellationTier;
  connectionsCount: number;
  cLevelCount: number;
  updatedAt: number;
}

/**
 * Crowd-verified presence of a scanned person (even if they don't use Nodework yet)
 * Stored under `/events/{eventId}/verified_cards/{cardHash}`
 */
export interface EventVerifiedCard {
  cardHash: string;
  displayName: string;
  title?: string;
  company?: string;
  seniority: SeniorityLevel;
  verifiedByCount: number; // How many attendees scanned/confirmed this person at this event
  addedToNetworkCount: number;
  isCrowdVerified: boolean; // True once >= 2 distinct attendees confirmed
  firstSeenAt: number;
  lastSeenAt: number;
}

/**
 * Business card scanned via OCR & saved to a user's personal list
 * Stored under `/users/{uid}/scanned_contacts/{cardId}`
 */
export interface ScannedContact {
  id: string;
  cardHash: string;
  fullName: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  website?: string;
  seniority: SeniorityLevel;
  eventId?: string;
  eventName?: string;
  locationTag?: LocationTag;
  personalNotes?: string;
  pointsAwarded: number;
  createdAt: number;
}

export interface EventScoreBreakdown {
  basePoints: number;
  seniority: SeniorityLevel;
  multiplier: number;
  depthBonus: number;
  totalPoints: number;
  newTotalScore: number;
  newTier: ConstellationTier;
  tierUpgraded: boolean;
  alreadyScored: boolean;
}

/**
 * Event-scoped Orbit Feed post — strictly visible to verified attendees of `eventId`.
 */
export interface EventFeedPost {
  id: string;
  eventId: string;
  authorUid: string;
  authorName: string;
  authorTitle: string;
  authorCompany: string;
  authorTier: ConstellationTier;
  connectionId?: string;
  eventTag?: string;
  body: string;
  photoUrl?: string;
  resonatesCount: number;
  resonatedByMe: boolean;
  commentsCount: number;
  createdAt: number;
}

/**
 * Summary card model for the Profile "Past Events / Orbit Archive" section.
 */
export interface PastEventSummary {
  event: NodeworkEvent;
  attendedAt: number;
  gpsVerified: boolean;
  connectionsCount: number;
  postsCount: number;
}


