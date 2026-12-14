import { EventLeaderboardEntry, FocusNode, UserProfile } from '../types/models';

export type OrbitTierId =
  | 'stardust'
  | 'proto_star'
  | 'orbital_node'
  | 'constellation_core'
  | 'supernova';

export interface OrbitTierConfig {
  id: OrbitTierId;
  tierNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  minScore: number;
  nextMinScore: number | null;
  primaryColor: string;
  secondaryColor: string;
  glowFill: string;
  borderColor: string;
  isChromatic?: boolean;
}

export const ORBIT_TIERS: OrbitTierConfig[] = [
  {
    id: 'stardust',
    tierNumber: 1,
    name: 'Stardust',
    minScore: 0,
    nextMinScore: 500,
    primaryColor: '#CBD5E1',
    secondaryColor: '#F4F7F6',
    glowFill: 'rgba(203, 213, 225, 0.16)',
    borderColor: 'rgba(226, 238, 242, 0.42)',
  },
  {
    id: 'proto_star',
    tierNumber: 2,
    name: 'Proto-Star',
    minScore: 500,
    nextMinScore: 1200,
    primaryColor: '#67E8F9',
    secondaryColor: '#A5D8E6',
    glowFill: 'rgba(103, 232, 249, 0.18)',
    borderColor: 'rgba(103, 232, 249, 0.48)',
  },
  {
    id: 'orbital_node',
    tierNumber: 3,
    name: 'Orbital Node',
    minScore: 1200,
    nextMinScore: 2500,
    primaryColor: '#C4B5FD',
    secondaryColor: '#A78BFA',
    glowFill: 'rgba(196, 181, 253, 0.20)',
    borderColor: 'rgba(196, 181, 253, 0.52)',
  },
  {
    id: 'constellation_core',
    tierNumber: 4,
    name: 'Constellation Core',
    minScore: 2500,
    nextMinScore: 4500,
    primaryColor: '#FCD34D',
    secondaryColor: '#F59E0B',
    glowFill: 'rgba(252, 211, 77, 0.20)',
    borderColor: 'rgba(252, 211, 77, 0.55)',
  },
  {
    id: 'supernova',
    tierNumber: 5,
    name: 'Supernova',
    minScore: 4500,
    nextMinScore: null,
    primaryColor: '#A5D8E6',
    secondaryColor: '#C4B5FD',
    glowFill: 'rgba(165, 216, 230, 0.24)',
    borderColor: 'rgba(110, 231, 183, 0.65)',
    isChromatic: true,
  },
];

/**
 * Composite Orbit Score Formula:
 * orbitScore = (nodeCount * 100) + Math.round(avgWarmth * 2.5)
 */
export function computeOrbitScore(nodeCount: number, avgWarmth: number): number {
  const safeNodes = Math.max(0, Math.round(nodeCount));
  const safeWarmth = Math.max(0, Math.min(100, avgWarmth));
  return safeNodes * 100 + Math.round(safeWarmth * 2.5);
}

export interface OrbitTierEvolution {
  current: OrbitTierConfig;
  next: OrbitTierConfig | null;
  progress: number; // 0..1
  percentToNext: number; // 0..100
  pointsNeeded: number;
  nodesNeeded: number;
}

export function getOrbitTierEvolution(orbitScore: number): OrbitTierEvolution {
  const safeScore = Math.max(0, orbitScore);
  let idx = 0;
  for (let i = ORBIT_TIERS.length - 1; i >= 0; i--) {
    if (safeScore >= ORBIT_TIERS[i].minScore) {
      idx = i;
      break;
    }
  }
  const current = ORBIT_TIERS[idx];
  const next = ORBIT_TIERS[idx + 1] ?? null;

  if (!next) {
    return {
      current,
      next: null,
      progress: 1,
      percentToNext: 100,
      pointsNeeded: 0,
      nodesNeeded: 0,
    };
  }

  const span = Math.max(1, next.minScore - current.minScore);
  const gained = Math.max(0, safeScore - current.minScore);
  const progress = Math.min(1, gained / span);
  const pointsNeeded = Math.max(0, next.minScore - safeScore);
  const nodesNeeded = Math.max(1, Math.ceil(pointsNeeded / 100));

  return {
    current,
    next,
    progress,
    percentToNext: Math.round(progress * 100),
    pointsNeeded,
    nodesNeeded,
  };
}

export interface OrbitLeaderboardRow {
  uid: string;
  displayName: string;
  photoUrl?: string;
  nodeCount: number;
  avgWarmth: number;
  orbitScore: number;
  tier: OrbitTierConfig;
  rank: number;
  isMe: boolean;
}

export type LeaderboardScope = 'event' | 'global';

const GLOBAL_BASE_PEERS: Array<{
  uid: string;
  displayName: string;
  nodeCount: number;
  avgWarmth: number;
}> = [
  { uid: 'peer_01', displayName: 'Selin Arslan', nodeCount: 44, avgWarmth: 94 },
  { uid: 'peer_06', displayName: 'Zeynep Kurt', nodeCount: 28, avgWarmth: 89 },
  { uid: 'peer_03', displayName: 'Mert Yıldız', nodeCount: 19, avgWarmth: 86 },
  { uid: 'peer_08', displayName: 'Elif Şahin', nodeCount: 13, avgWarmth: 84 },
  { uid: 'peer_04', displayName: 'Deniz Aksoy', nodeCount: 7, avgWarmth: 78 },
  { uid: 'peer_07', displayName: 'Kaan Öztürk', nodeCount: 4, avgWarmth: 68 },
];

/**
 * Builds ranked Orbit Leaderboard standings for either the active Event Orbit
 * or All-Time Constellation scope, syncing live connection counts and warmth %.
 */
export function buildOrbitLeaderboard(params: {
  scope: LeaderboardScope;
  eventEntries: EventLeaderboardEntry[];
  allNodes: FocusNode[];
  profile: UserProfile | null;
  simulatedBonusNodes: number;
  simulatedBonusWarmth: number;
}): OrbitLeaderboardRow[] {
  const { scope, eventEntries, allNodes, profile, simulatedBonusNodes, simulatedBonusWarmth } =
    params;

  const liveAvgWarmth =
    allNodes.length > 0
      ? Math.round(allNodes.reduce((sum, n) => sum + n.warmthScore, 0) / allNodes.length)
      : 72;

  const myUid = profile?.uid ?? 'demo_user_01';
  const myName = profile?.displayName ?? 'You';

  const rawRows: Array<{
    uid: string;
    displayName: string;
    photoUrl?: string;
    nodeCount: number;
    avgWarmth: number;
  }> = [];

  if (scope === 'event') {
    const seen = new Set<string>();
    for (const entry of eventEntries) {
      seen.add(entry.uid);
      const isMe = entry.uid === myUid;
      const baseNodes = isMe
        ? Math.max(entry.connectionsCount, allNodes.length) + simulatedBonusNodes
        : Math.max(1, entry.connectionsCount);
      const baseWarmth = isMe
        ? Math.min(100, liveAvgWarmth + simulatedBonusWarmth)
        : Math.min(98, Math.max(62, 68 + entry.cLevelCount * 5 + (entry.connectionsCount % 12)));

      rawRows.push({
        uid: entry.uid,
        displayName: isMe ? myName : entry.displayName,
        photoUrl: isMe ? profile?.photoUrl : entry.photoUrl,
        nodeCount: baseNodes,
        avgWarmth: baseWarmth,
      });
    }

    if (!seen.has(myUid) && profile) {
      rawRows.push({
        uid: myUid,
        displayName: myName,
        photoUrl: profile.photoUrl,
        nodeCount: allNodes.length + simulatedBonusNodes,
        avgWarmth: Math.min(100, liveAvgWarmth + simulatedBonusWarmth),
      });
    }
  } else {
    // ALL-TIME CONSTELLATION
    for (const peer of GLOBAL_BASE_PEERS) {
      rawRows.push({
        uid: peer.uid,
        displayName: peer.displayName,
        nodeCount: peer.nodeCount,
        avgWarmth: peer.avgWarmth,
      });
    }

    rawRows.push({
      uid: myUid,
      displayName: myName,
      photoUrl: profile?.photoUrl,
      nodeCount: allNodes.length + simulatedBonusNodes,
      avgWarmth: Math.min(100, liveAvgWarmth + simulatedBonusWarmth),
    });
  }

  return rawRows
    .map((r) => {
      const orbitScore = computeOrbitScore(r.nodeCount, r.avgWarmth);
      const tier = getOrbitTierEvolution(orbitScore).current;
      return {
        ...r,
        orbitScore,
        tier,
        rank: 0,
        isMe: r.uid === myUid,
      };
    })
    .sort((a, b) => b.orbitScore - a.orbitScore)
    .map((row, idx) => ({
      ...row,
      rank: idx + 1,
    }));
}
