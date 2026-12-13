import * as Location from 'expo-location';
import { LocationTag } from '../types/models';

/**
 * Requests foreground location permission just-in-time.
 */
export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

/**
 * Captures the device's current GPS coordinates and reverse-geocodes them
 * into a human-readable LocationTag (e.g. "Kadıköy, Istanbul, Turkey").
 * Gracefully returns `undefined` if permission is denied or GPS fails.
 */
export async function captureCurrentLocationTag(): Promise<LocationTag | undefined> {
  try {
    const granted = await requestLocationPermission();
    if (!granted) return undefined;

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = position.coords;

    let venueName: string | undefined;
    let city: string | undefined;
    let country: string | undefined;
    let formattedAddress = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

    try {
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (places.length > 0) {
        const place = places[0];
        venueName = place.name || place.street || undefined;
        city = place.city || place.subregion || place.region || undefined;
        country = place.country || undefined;

        const parts = [place.name, place.district || place.street, city, country].filter(
          (p): p is string => Boolean(p && p.trim())
        );
        // Remove adjacent duplicates (e.g. when name == street)
        const deduped = parts.filter((part, idx) => idx === 0 || part !== parts[idx - 1]);
        if (deduped.length > 0) {
          formattedAddress = deduped.join(', ');
        }
      }
    } catch {
      // Reverse geocoding can fail offline; coordinates fallback is already set
    }

    return {
      coordinates: { latitude, longitude },
      formattedAddress,
      venueName,
      city,
      country,
      capturedAt: Date.now(),
    };
  } catch {
    return undefined;
  }
}
