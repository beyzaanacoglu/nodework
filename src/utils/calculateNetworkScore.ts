import { SeniorityLevel } from '../types/models';
import { getStellarProgression, StellarProgressionState } from '../constants/stellarTiers';

/**
 * NODEWORK — Network Score & Anti-Vanity Calculation Engine
 * Formula: Total Encounter Score = (Base Contact Points × Role Multiplier) + Depth Bonuses
 */

export const BASE_CONTACT_POINTS = 10;

export interface RoleMultiplierConfig {
  level: SeniorityLevel;
  label: string;
  examples: string;
  multiplier: number;
  accentColor: string;
}

export const ROLE_MULTIPLIERS: Record<SeniorityLevel, RoleMultiplierConfig> = {
  peer: {
    level: 'peer',
    label: 'Peer / Student',
    examples: 'Student, Intern, Attendee, Classmate',
    multiplier: 1.0,
    accentColor: '#D98A8C',
  },
  senior: {
    level: 'senior',
    label: 'Senior / Expert',
    examples: 'Senior Engineer, Designer, Architect, Specialist',
    multiplier: 1.5,
    accentColor: '#E5A97B',
  },
  leadership: {
    level: 'leadership',
    label: 'Leadership / Academia',
    examples: 'Director, VP, Manager, Lead, Prof., Dr.',
    multiplier: 2.0,
    accentColor: '#EAD298',
  },
  c_level: {
    level: 'c_level',
    label: 'C-Level / Founder',
    examples: 'CEO, CTO, CFO, COO, Founder, Co-Founder',
    multiplier: 3.0,
    accentColor: '#A5D8E6',
  },
};

export const DEPTH_BONUSES = {
  sharedPhoto: {
    key: 'photo' as const,
    label: 'Shared Photo Added',
    description: 'Capturing a mutual photo together at the event',
    points: 15,
  },
  audioMemo: {
    key: 'audio' as const,
    label: 'Audio Memo Recorded',
    description: 'Leaving a quick voice note summarizing what you discussed',
    points: 10,
  },
  personalNote: {
    key: 'note' as const,
    label: 'Personal Note / Insight',
    description: 'Writing a follow-up context note or memorable quote',
    points: 5,
  },
} as const;

export interface EncounterScoreInput {
  seniority: SeniorityLevel;
  basePoints?: number; // Defaults to BASE_CONTACT_POINTS (10)
  hasSharedPhoto?: boolean;
  hasAudioMemo?: boolean;
  hasPersonalNote?: boolean;
  alreadyScoredInEvent?: boolean; // Anti-spam Hash Re-Scan Lock / Single Encounter Cap
}

export interface EncounterScoreResult {
  basePoints: number;
  role: RoleMultiplierConfig;
  reachPoints: number;
  depthBonus: number;
  totalPoints: number;
  blockedByAntiSpam: boolean;
  formulaDisplay: string;
}

/**
 * Computes transparent encounter points separating Network Reach from Relationship Depth.
 * Example: Student + CTO + Photo + Audio = (10 × 3.0) + 15 + 10 = 55 PTS
 */
export function calculateNetworkScore(input: EncounterScoreInput): EncounterScoreResult {
  const role = ROLE_MULTIPLIERS[input.seniority];
  const basePoints = input.basePoints ?? BASE_CONTACT_POINTS;

  if (input.alreadyScoredInEvent) {
    return {
      basePoints: 0,
      role,
      reachPoints: 0,
      depthBonus: 0,
      totalPoints: 0,
      blockedByAntiSpam: true,
      formulaDisplay: '0 PTS (Hash Re-Scan Lock — Already Scored)',
    };
  }

  const reachPoints = Math.round(basePoints * role.multiplier);
  const bonusParts: number[] = [];
  if (input.hasSharedPhoto) bonusParts.push(DEPTH_BONUSES.sharedPhoto.points);
  if (input.hasAudioMemo) bonusParts.push(DEPTH_BONUSES.audioMemo.points);
  if (input.hasPersonalNote) bonusParts.push(DEPTH_BONUSES.personalNote.points);

  const depthBonus = bonusParts.reduce((sum, p) => sum + p, 0);
  const totalPoints = reachPoints + depthBonus;

  const bonusFormula = bonusParts.length > 0 ? ` + ${bonusParts.join(' + ')}` : '';
  const formulaDisplay = `(${basePoints} × ${role.multiplier.toFixed(1)})${bonusFormula} = ${totalPoints} PTS`;

  return {
    basePoints,
    role,
    reachPoints,
    depthBonus,
    totalPoints,
    blockedByAntiSpam: false,
    formulaDisplay,
  };
}

/**
 * Evaluates a user's updated stellar tier progression after earning new encounter points.
 */
export function projectTierProgression(
  currentTotalScore: number,
  encounterPoints: number
): {
  before: StellarProgressionState;
  after: StellarProgressionState;
  tierUpgraded: boolean;
} {
  const before = getStellarProgression(currentTotalScore);
  const after = getStellarProgression(currentTotalScore + encounterPoints);
  return {
    before,
    after,
    tierUpgraded: before.current.id !== after.current.id,
  };
}

/**
 * Deterministic Hash Re-Scan Lock key scoped per `eventId` using email/phone.
 */
export function buildEventContactHash(
  eventId: string,
  contact: { email?: string; phone?: string; fullName?: string; company?: string }
): string {
  const normalized =
    contact.email?.trim().toLowerCase() ||
    contact.phone?.replace(/\D/g, '').slice(-10) ||
    `${contact.fullName ?? ''}_${contact.company ?? ''}`.trim().toLowerCase();

  const source = `${eventId}::${normalized}`;
  let hash = 5381;
  for (let i = 0; i < source.length; i++) {
    hash = ((hash << 5) + hash + source.charCodeAt(i)) >>> 0;
  }
  return `evt_card_${hash.toString(36)}`;
}
