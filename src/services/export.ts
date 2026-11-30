import { Journey, Station, DelayProof } from '../types';
import { Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}min`;
}

async function generateHash(data: string): Promise<string> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    data,
    { encoding: Crypto.CryptoEncoding.HEX }
  );
  return hash;
}

// Get document directory properly using new API
const getDocumentDirectory = (): string => {
  return Paths.document.uri;
};

export async function generateDelayProofPDF(
  journey: Journey,
  userName: string,
  dni: string
): Promise<string> {
  const hash = await generateHash(
    `${journey.id}${journey.startTime}${journey.endTime}${userName}${dni}`
  );
  
  const proof: DelayProof = {
    journeyId: journey.id,
    userName,
    dni,
    generatedAt: Date.now(),
    journey,
    hash,
  };

  const pdfContent = `
CONSTANCIA DE VIAJE - METROPOLITANO LIMA
==========================================

DATOS DEL USUARIO
-----------------
Nombre: ${userName}
DNI: ${dni}
Fecha de generacion: ${formatDate(proof.generatedAt)}
Hash de integridad: ${hash}

DETALLES DEL VIAJE
------------------
ID de viaje: ${journey.id}
Estado: ${journey.status === 'completed' ? 'COMPLETADO' : journey.status.toUpperCase()}

ORIGEN: ${journey.startStation.name}
  Coordenadas: ${journey.startStation.lat.toFixed(6)}, ${journey.startStation.lon.toFixed(6)}
  Troncal: ${journey.startStation.troncal}

DESTINO: ${journey.endStation.name}
  Coordenadas: ${journey.endStation.lat.toFixed(6)}, ${journey.endStation.lon.toFixed(6)}
  Troncal: ${journey.endStation.troncal}

SERVICIO: ${journey.service?.name || 'No especificado'} (${journey.service?.direction || 'N/A'})

TIEMPOS
-------
Inicio del viaje: ${formatDate(journey.startTime)}
${journey.endTime ? `Fin del viaje: ${formatDate(journey.endTime)}` : 'Viaje en curso'}
Duracion estimada: ${formatDuration(journey.estimatedDuration)}
${journey.actualDuration !== undefined ? `Duracion real: ${formatDuration(journey.actualDuration)}` : ''}
${journey.delay !== undefined && journey.delay > 0 ? `⚠ RETRASO: ${journey.delay} minutos` : 'Sin retraso significativo'}

REGISTRO GPS (${journey.gpsLog.length} puntos)
----------------------------------------------
${journey.gpsLog.slice(0, 10).map((p, i) => 
  `${i + 1}. ${formatDate(p.timestamp)} - Lat: ${p.lat.toFixed(6)}, Lon: ${p.lon.toFixed(6)}, Precision: ${p.accuracy?.toFixed(1) || 'N/A'}m${p.speed ? `, Vel: ${p.speed.toFixed(1)}m/s` : ''}`
).join('\n')}
${journey.gpsLog.length > 10 ? `\n... y ${journey.gpsLog.length - 10} puntos mas` : ''}

ALERTAS ENVIADAS
----------------
${journey.notificationsSent.length > 0 
  ? journey.notificationsSent.map(n => `- ${n}`).join('\n')
  : 'Ninguna'}

----------------------------------------------------------------
Esta constancia fue generada automaticamente por la aplicacion MetroVoz.
El hash de integridad permite verificar que el documento no ha sido alterado.
Para verificar: https://metrovoz.app/verify/${hash}
`;

  // Save to file
  const fileName = `constancia_${journey.id}_${Date.now()}.txt`;
  const fileUri = getDocumentDirectory() + fileName;
  
  await FileSystem.writeAsStringAsync(fileUri, pdfContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  
  return fileUri;
}

export async function shareDelayProof(fileUri: string) {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/plain',
      dialogTitle: 'Compartir constancia de viaje',
    });
  }
}

export async function generateJourneyCSV(journey: Journey): Promise<string> {
  const headers = 'timestamp,lat,lon,accuracy,speed,heading\n';
  const rows = journey.gpsLog.map(p => 
    `${p.timestamp},${p.lat},${p.lon},${p.accuracy},${p.speed || ''},${p.heading || ''}`
  ).join('\n');
  
  const csv = headers + rows;
  const fileName = `gps_log_${journey.id}_${Date.now()}.csv`;
  const fileUri = getDocumentDirectory() + fileName;
  
  await FileSystem.writeAsStringAsync(fileUri, csv);
  return fileUri;
}

export async function exportAllJourneysCSV(journeys: Journey[]): Promise<string> {
  const headers = 'journeyId,startStation,endStation,startTime,endTime,estimatedDuration,actualDuration,delay,status\n';
  const rows = journeys.map(j => 
    `${j.id},"${j.startStation.name}","${j.endStation.name}",${j.startTime},${j.endTime || ''},${j.estimatedDuration},${j.actualDuration || ''},${j.delay || ''},${j.status}`
  ).join('\n');
  
  const csv = headers + rows;
  const fileName = `all_journeys_${Date.now()}.csv`;
  const fileUri = getDocumentDirectory() + fileName;
  
  await FileSystem.writeAsStringAsync(fileUri, csv);
  return fileUri;
}
