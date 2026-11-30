import * as SQLite from 'expo-sqlite';
import { Journey, Station, AppSettings, GPSPoint, Service } from '../types';

const db = SQLite.openDatabaseSync('metrovoz.db');

export function initDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS journeys (
      id TEXT PRIMARY KEY,
      startStation TEXT NOT NULL,
      endStation TEXT NOT NULL,
      service TEXT,
      startTime INTEGER NOT NULL,
      endTime INTEGER,
      estimatedDuration INTEGER NOT NULL,
      actualDuration INTEGER,
      delay INTEGER,
      status TEXT NOT NULL,
      gpsLog TEXT NOT NULL,
      notificationsSent TEXT NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS gps_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      journeyId TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      accuracy REAL NOT NULL,
      speed REAL,
      heading REAL
    );
  `);
}

// Settings
const DEFAULT_SETTINGS: AppSettings = {
  voiceEnabled: true,
  voiceLanguage: 'es-ES',
  voiceRate: 1.0,
  voicePitch: 1.0,
  alertDistance: 300,
  backgroundTracking: true,
  notificationsEnabled: true,
  autoStartJourney: false,
};

export function getSettings(): AppSettings {
  initDatabase();
  const rows = db.getAllSync('SELECT key, value FROM settings');
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    const r = row as { key: string; value: string };
    try {
      (settings as any)[r.key] = JSON.parse(r.value);
    } catch {
      (settings as any)[r.key] = r.value;
    }
  }
  return settings;
}

export function saveSettings(settings: Partial<AppSettings>): AppSettings {
  initDatabase();
  const current = getSettings();
  const merged = { ...current, ...settings };
  
  for (const [key, value] of Object.entries(merged)) {
    db.runSync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [key, JSON.stringify(value)]
    );
  }
  return merged;
}

// Journeys
export function saveJourney(journey: Journey) {
  initDatabase();
  db.runSync(
    `INSERT OR REPLACE INTO journeys 
    (id, startStation, endStation, service, startTime, endTime, estimatedDuration, actualDuration, delay, status, gpsLog, notificationsSent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      journey.id,
      JSON.stringify(journey.startStation),
      JSON.stringify(journey.endStation),
      journey.service ? JSON.stringify(journey.service) : null,
      journey.startTime,
      journey.endTime ?? null,
      journey.estimatedDuration,
      journey.actualDuration ?? null,
      journey.delay ?? null,
      journey.status,
      JSON.stringify(journey.gpsLog),
      JSON.stringify(journey.notificationsSent),
    ]
  );
  
  // Save GPS points separately for querying
  for (const point of journey.gpsLog) {
    db.runSync(
      `INSERT INTO gps_points (journeyId, timestamp, lat, lon, accuracy, speed, heading)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [journey.id, point.timestamp, point.lat, point.lon, point.accuracy, point.speed ?? null, point.heading ?? null]
    );
  }
}

export function getJourney(id: string): Journey | null {
  initDatabase();
  const row = db.getFirstSync('SELECT * FROM journeys WHERE id = ?', [id]);
  if (!row) return null;
  const r = row as Record<string, any>;
  return {
    ...r,
    startStation: JSON.parse(r.startStation as string),
    endStation: JSON.parse(r.endStation as string),
    service: r.service ? JSON.parse(r.service as string) : null,
    gpsLog: JSON.parse(r.gpsLog as string),
    notificationsSent: JSON.parse(r.notificationsSent as string),
  } as Journey;
}

export function getAllJourneys(): Journey[] {
  initDatabase();
  const rows = db.getAllSync('SELECT * FROM journeys ORDER BY startTime DESC');
  return rows.map(r => {
    const row = r as Record<string, any>;
    return {
      ...row,
      startStation: JSON.parse(row.startStation as string),
      endStation: JSON.parse(row.endStation as string),
      service: row.service ? JSON.parse(row.service as string) : null,
      gpsLog: JSON.parse(row.gpsLog as string),
      notificationsSent: JSON.parse(row.notificationsSent as string),
    };
  }) as Journey[];
}

export function deleteJourney(id: string) {
  initDatabase();
  db.runSync('DELETE FROM journeys WHERE id = ?', [id]);
  db.runSync('DELETE FROM gps_points WHERE journeyId = ?', [id]);
}

export function addGPSPoint(journeyId: string, point: GPSPoint) {
  initDatabase();
  db.runSync(
    `INSERT INTO gps_points (journeyId, timestamp, lat, lon, accuracy, speed, heading)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [journeyId, point.timestamp, point.lat, point.lon, point.accuracy, point.speed ?? null, point.heading ?? null]
  );
}

export function getGPSPoints(journeyId: string): GPSPoint[] {
  initDatabase();
  const rows = db.getAllSync(
    'SELECT timestamp, lat, lon, accuracy, speed, heading FROM gps_points WHERE journeyId = ? ORDER BY timestamp',
    [journeyId]
  );
  return rows as GPSPoint[];
}
