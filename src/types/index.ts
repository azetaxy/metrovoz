export interface Station {
  name: string;
  slug: string;
  troncal: number;
  lat: number;
  lon: number;
  sequence: number;
  services: Service[];
  isTerminal: boolean;
}

export interface Service {
  name: string;
  direction: 'north' | 'south';
  color: string;
  description: string;
}

export interface Route {
  name: string;
  direction: 'north' | 'south';
  color: string;
  description: string;
  stops: RouteStop[];
}

export interface RouteStop {
  troncal: number;
  name: string;
}

export interface Journey {
  id: string;
  startStation: Station;
  endStation: Station;
  service: Service | null;
  startTime: number;
  endTime?: number;
  estimatedDuration: number;
  actualDuration?: number;
  delay?: number;
  status: 'active' | 'completed' | 'cancelled';
  gpsLog: GPSPoint[];
  notificationsSent: string[];
}

export interface GPSPoint {
  timestamp: number;
  lat: number;
  lon: number;
  accuracy: number;
  speed?: number;
  heading?: number;
}

export interface DelayProof {
  journeyId: string;
  userName: string;
  dni: string;
  generatedAt: number;
  journey: Journey;
  hash: string;
}

export interface AppSettings {
  voiceEnabled: boolean;
  voiceLanguage: string;
  voiceRate: number;
  voicePitch: number;
  alertDistance: number;
  backgroundTracking: boolean;
  notificationsEnabled: boolean;
  autoStartJourney: boolean;
}
