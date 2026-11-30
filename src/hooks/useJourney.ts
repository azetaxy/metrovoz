import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import * as Location from 'expo-location';
import { Journey, Station, Service, GPSPoint, AppSettings } from '../types';
import { 
  saveJourney, 
  getSettings, 
  saveSettings,
  addGPSPoint 
} from '../services/storage';
import { 
  startLocationUpdates, 
  stopBackgroundLocationUpdates,
  startBackgroundLocationUpdates,
  calculateDistance,
  findNearestStation,
  getNextStations 
} from '../services/location';
import { 
  speak, 
  announceApproaching, 
  announceArriving, 
  announcePassed,
  configureTTS 
} from '../services/tts';
import { 
  scheduleJourneyAlerts, 
  cancelAllNotifications,
  registerForPushNotifications 
} from '../services/notifications';
import { estimateDuration, findRouteBetweenStations } from '../data/stations';

interface UseJourneyReturn {
  // State
  journey: Journey | null;
  isTracking: boolean;
  currentLocation: GPSPoint | null;
  nearestStation: { station: Station; distance: number } | null;
  nextStations: Station[];
  settings: AppSettings;
  error: string | null;
  
  // Actions
  startJourney: (startStation: Station, endStation: Station, service?: Service) => Promise<void>;
  stopJourney: () => Promise<void>;
  cancelJourney: () => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  requestPermissions: () => Promise<boolean>;
}

export function useJourney(stations: Station[]): UseJourneyReturn {
  const [journey, setJourney] = useState<Journey | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<GPSPoint | null>(null);
  const [nearestStation, setNearestStation] = useState<{ station: Station; distance: number } | null>(null);
  const [nextStations, setNextStations] = useState<Station[]>([]);
  const [settings, setSettings] = useState<AppSettings>(getSettings());
  const [error, setError] = useState<string | null>(null);
  
  const locationSubscription = useRef<any>(null);
  const announcedStations = useRef<Set<number>>(new Set());
  const journeyIdRef = useRef<string>('');

  // Initialize settings and TTS
  useEffect(() => {
    const savedSettings = getSettings();
    setSettings(savedSettings);
    configureTTS(savedSettings);
    registerForPushNotifications();
  }, []);

  // Update nearest station and next stations when location changes
  useEffect(() => {
    if (!currentLocation || !journey) return;
    
    const nearest = findNearestStation(currentLocation.lat, currentLocation.lon, stations);
    setNearestStation(nearest);
    
    if (nearest) {
      const direction = journey.startStation.sequence < journey.endStation.sequence ? 'north' : 'south';
      const next = getNextStations(currentLocation.lat, currentLocation.lon, stations, direction, 3);
      setNextStations(next);
    }
  }, [currentLocation, journey, stations]);

  // Check for station alerts
  useEffect(() => {
    if (!currentLocation || !journey || !settings.voiceEnabled) return;
    if (!nearestStation) return;
    
    const { station, distance } = nearestStation;
    const isDestination = station.troncal === journey.endStation.troncal;
    const isApproaching = distance <= settings.alertDistance && distance > 50;
    const isArriving = distance <= 50;
    const isPassed = distance > settings.alertDistance && announcedStations.current.has(station.troncal);
    
    // Announce approaching destination
    if (isDestination && isApproaching && !announcedStations.current.has(station.troncal)) {
      announcedStations.current.add(station.troncal);
      announceArriving(station);
    }
    // Announce approaching intermediate station
    else if (!isDestination && isApproaching && !announcedStations.current.has(station.troncal)) {
      announcedStations.current.add(station.troncal);
      announceApproaching(station);
    }
    // Announce passed station (went past without stopping)
    else if (isPassed && !journey.notificationsSent.includes(`passed_${station.troncal}`)) {
      announcePassed(station);
      setJourney(prev => prev ? {
        ...prev,
        notificationsSent: [...prev.notificationsSent, `passed_${station.troncal}`]
      } : null);
    }
  }, [currentLocation, journey, nearestStation, settings.alertDistance, settings.voiceEnabled]);

  const requestPermissions = useCallback(async () => {
    try {
      const granted = await Location.requestForegroundPermissionsAsync();
      if (granted.status !== 'granted') {
        setError('Permisos de ubicación requeridos');
        return false;
      }
      const bgGranted = await Location.requestBackgroundPermissionsAsync();
      return bgGranted.status === 'granted';
    } catch (e) {
      setError('Error solicitando permisos');
      return false;
    }
  }, []);

  const startJourney = useCallback(async (
    startStation: Station,
    endStation: Station,
    service?: Service
  ) => {
    try {
      setError(null);
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permisos requeridos', 'Necesitamos acceso a tu ubicación para rastrear el viaje');
        return;
      }

      const route = findRouteBetweenStations(startStation, endStation);
      const estimatedDuration = estimateDuration(startStation, endStation);
      
      const newJourney: Journey = {
        id: `journey_${Date.now()}`,
        startStation,
        endStation,
        service: service || route?.stops[0] ? route as any : null,
        startTime: Date.now(),
        estimatedDuration,
        status: 'active',
        gpsLog: [],
        notificationsSent: [],
      };

      journeyIdRef.current = newJourney.id;
      announcedStations.current.clear();
      setJourney(newJourney);
      setIsTracking(true);

      // Start location tracking
      locationSubscription.current = await startLocationUpdates(
        newJourney.id,
        (point) => {
          setCurrentLocation(point);
          setJourney(prev => prev ? {
            ...prev,
            gpsLog: [...prev.gpsLog, point]
          } : null);
        },
        (err) => setError(err.message)
      );

      // Start background updates
      await startBackgroundLocationUpdates(newJourney.id);

      // Schedule notifications
      await scheduleJourneyAlerts(newJourney.id, startStation, endStation, settings.alertDistance);

    } catch (e) {
      setError('Error iniciando viaje');
      console.error(e);
    }
  }, [requestPermissions, settings.alertDistance]);

  const stopJourney = useCallback(async () => {
    if (!journey) return;

    try {
      // Stop location tracking
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
      await stopBackgroundLocationUpdates();
      await cancelAllNotifications();

      // Finalize journey
      const endTime = Date.now();
      const actualDuration = Math.round((endTime - journey.startTime) / 60000);
      const delay = Math.max(0, actualDuration - journey.estimatedDuration);

      const completedJourney: Journey = {
        ...journey,
        endTime,
        actualDuration,
        delay,
        status: 'completed',
      };

      saveJourney(completedJourney);
      setJourney(completedJourney);
      setIsTracking(false);
      announcedStations.current.clear();

      // Announce delay if significant
      if (delay > 5 && settings.voiceEnabled) {
        await speak(`Su viaje tuvo un retraso de ${delay} minutos. Se ha generado la constancia automáticamente.`);
      }

    } catch (e) {
      setError('Error finalizando viaje');
      console.error(e);
    }
  }, [journey, settings.voiceEnabled]);

  const cancelJourney = useCallback(async () => {
    if (!journey) return;

    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
    await stopBackgroundLocationUpdates();
    await cancelAllNotifications();

    const cancelledJourney: Journey = {
      ...journey,
      status: 'cancelled',
    };

    saveJourney(cancelledJourney);
    setJourney(cancelledJourney);
    setIsTracking(false);
    announcedStations.current.clear();
  }, [journey]);

  const updateSettings = useCallback(async (newSettings: Partial<AppSettings>) => {
    const merged = saveSettings(newSettings);
    setSettings(merged);
    configureTTS(merged);
  }, []);

  return {
    journey,
    isTracking,
    currentLocation,
    nearestStation,
    nextStations,
    settings,
    error,
    startJourney,
    stopJourney,
    cancelJourney,
    updateSettings,
    requestPermissions,
  };
}
