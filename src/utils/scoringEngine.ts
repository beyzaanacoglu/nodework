/**
 * Canonical Scoring Engine & Anti-Spam Fairness Protocol
 * Formula: Encounter Score = (10 Base PTS × Role Multiplier) + Depth Bonuses
 */
export {
  BASE_CONTACT_POINTS,
  ROLE_MULTIPLIERS,
  DEPTH_BONUSES,
  calculateNetworkScore,
  projectTierProgression,
  buildEventContactHash,
  type RoleMultiplierConfig,
  type EncounterScoreInput,
  type EncounterScoreResult,
} from './calculateNetworkScore';

import { calculateDistanceMeters } from '../services/eventArenaService';
import { GeoCoordinates } from '../types/models';

export interface ProximityValidationResult {
  gpsVerified: boolean;
  sessionActive: boolean;
  eligibleForEventMultipliers: boolean;
  distanceMeters?: number;
}

/**
 * Validates check-in time window and GPS proximity before awarding event multipliers.
 */
export function validateEventProximityAndSession(params: {
  userCoordinates?: GeoCoordinates;
  eventCoordinates?: GeoCoordinates;
  geofenceRadiusMeters?: number;
  eventStartsAt: number;
  eventEndsAt: number;
  now?: number;
}): ProximityValidationResult {
  const now = params.now ?? Date.now();
  const sessionActive = now >= params.eventStartsAt - 30 * 60_000 && now <= params.eventEndsAt + 60 * 60_000;

  if (!params.userCoordinates || !params.eventCoordinates) {
    return {
      gpsVerified: false,
      sessionActive,
      eligibleForEventMultipliers: sessionActive,
    };
  }

  const distanceMeters = Math.round(
    calculateDistanceMeters(params.userCoordinates, params.eventCoordinates)
  );
  const radius = params.geofenceRadiusMeters ?? 500;
  const gpsVerified = distanceMeters <= radius;

  return {
    gpsVerified,
    sessionActive,
    eligibleForEventMultipliers: sessionActive && gpsVerified,
    distanceMeters,
  };
}
