import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { GPSPoint, Station } from '../types';
import { addGPSPoint } from './storage';

const LOCATION_TASK_NAME = 'background-location-task';

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('Background location error:', error);
    return;
  }
  if (data) {
    const { locations } = data as { locations: Location.LocationObject[] };
    // GPS points are handled by the active journey in foreground
    // Background task just keeps the location permission alive
  }
});

export async function requestLocationPermissions(): Promise<boolean> {
  const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
  if (fgStatus !== 'granted') return false;
  
  const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
  return bgStatus === 'granted';
}

export async function startLocationUpdates(
  journeyId: string,
  onLocation: (point: GPSPoint) => void,
  onError: (error: Error) => void
): Promise<Location.LocationSubscription | null> {
  const hasPermission = await requestLocationPermissions();
  if (!hasPermission) {
    onError(new Error('Permisos de ubicación no concedidos'));
    return null;
  }

  try {
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000, // 5 seconds
        distanceInterval: 10, // 10 meters
        mayShowUserSettingsDialog: true,
      },
      (location) => {
        const point: GPSPoint = {
          timestamp: location.timestamp,
          lat: location.coords.latitude,
          lon: location.coords.longitude,
          accuracy: location.coords.accuracy ?? 0,
          speed: location.coords.speed ?? undefined,
          heading: location.coords.heading ?? undefined,
        };
        onLocation(point);
        addGPSPoint(journeyId, point);
      }
    );
    return subscription;
  } catch (error) {
    onError(error as Error);
    return null;
  }
}

export async function startBackgroundLocationUpdates(journeyId: string): Promise<void> {
  const hasPermission = await requestLocationPermissions();
  if (!hasPermission) return;

  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 10000,
    distanceInterval: 50,
    deferredUpdatesInterval: 30000,
    deferredUpdatesDistance: 100,
    pausesUpdatesAutomatically: true,
    foregroundService: {
      notificationTitle: 'MetroVoz - Viaje activo',
      notificationBody: 'Rastreando tu ubicación para alertas de parada',
      notificationColor: '#007BFF',
    },
  });
}

export async function stopBackgroundLocationUpdates(): Promise<void> {
  const isRegistered = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
  if (isRegistered) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestStation(
  lat: number,
  lon: number,
  stations: Station[]
): { station: Station; distance: number } | null {
  if (stations.length === 0) return null;
  
  let nearest = stations[0];
  let minDistance = calculateDistance(lat, lon, nearest.lat, nearest.lon);
  
  for (const station of stations.slice(1)) {
    const dist = calculateDistance(lat, lon, station.lat, station.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = station;
    }
  }
  
  return { station: nearest, distance: minDistance };
}

export function getNextStations(
  currentLat: number,
  currentLon: number,
  stations: Station[],
  direction: 'north' | 'south',
  count: number = 3
): Station[] {
  const sorted = [...stations].sort((a, b) => 
    direction === 'north' ? a.sequence - b.sequence : b.sequence - a.sequence
  );
  
  // Find current position in sequence
  let currentIndex = 0;
  let minDist = Infinity;
  for (let i = 0; i < sorted.length; i++) {
    const dist = calculateDistance(currentLat, currentLon, sorted[i].lat, sorted[i].lon);
    if (dist < minDist) {
      minDist = dist;
      currentIndex = i;
    }
  }
  
  // Return next stations in direction of travel
  return sorted.slice(currentIndex + 1, currentIndex + 1 + count);
}
