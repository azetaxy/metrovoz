import * as Speech from 'expo-speech';
import { Station, AppSettings } from '../types';

export interface VoiceAlert {
  type: 'approaching' | 'arriving' | 'passed' | 'delay' | 'custom';
  station: Station;
  message: string;
}

const DEFAULT_MESSAGES = {
  approaching: (station: Station) => 
    `Próxima parada: ${station.name}.`,
  arriving: (station: Station) => 
    `Llegando a su destino: ${station.name}. Prepare para descender.`,
  passed: (station: Station) => 
    `Atención: se ha pasado su parada ${station.name}. Retroceda en la próxima oportunidad.`,
  delay: (minutes: number) => 
    `Su viaje tiene un retraso estimado de ${minutes} minutos.`,
};

let currentSettings: AppSettings = {
  voiceEnabled: true,
  voiceLanguage: 'es-ES',
  voiceRate: 1.0,
  voicePitch: 1.0,
  alertDistance: 300,
  backgroundTracking: true,
  notificationsEnabled: true,
  autoStartJourney: false,
};

export function configureTTS(settings: Partial<AppSettings>) {
  currentSettings = { ...currentSettings, ...settings };
}

export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!currentSettings.voiceEnabled) {
      resolve();
      return;
    }
    
    Speech.speak(text, {
      language: currentSettings.voiceLanguage,
      rate: currentSettings.voiceRate,
      pitch: currentSettings.voicePitch,
      onDone: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function stopSpeaking() {
  Speech.stop();
}

export async function announceApproaching(station: Station) {
  const message = DEFAULT_MESSAGES.approaching(station);
  await speak(message);
  return message;
}

export async function announceArriving(station: Station) {
  const message = DEFAULT_MESSAGES.arriving(station);
  await speak(message);
  return message;
}

export async function announcePassed(station: Station) {
  const message = DEFAULT_MESSAGES.passed(station);
  await speak(message);
  return message;
}

export async function announceDelay(minutes: number) {
  const message = DEFAULT_MESSAGES.delay(minutes);
  await speak(message);
  return message;
}

export function getAvailableVoices(): Promise<Speech.Voice[]> {
  return Speech.getAvailableVoicesAsync();
}
