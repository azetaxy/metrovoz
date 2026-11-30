import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useJourney } from '../../src/hooks/useJourney';
import { stations } from '../../src/data/stations';
import { Journey, Station } from '../../src/types';
import { generateDelayProofPDF, shareDelayProof } from '../../src/services/export';

export default function JourneyScreen() {
  const { 
    journey, 
    isTracking, 
    currentLocation, 
    nearestStation, 
    nextStations,
    stopJourney, 
    cancelJourney,
    error,
    settings 
  } = useJourney(stations);

  const [mapRegion, setMapRegion] = useState<{
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  } | null>(null);

  // Update map region when location changes
  useEffect(() => {
    if (currentLocation) {
      setMapRegion({
        latitude: currentLocation.lat,
        longitude: currentLocation.lon,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, [currentLocation]);

  if (!isTracking || !journey) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="bus-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>No hay viaje activo</Text>
        <Text style={styles.emptySub}>Ve a la pestaña Inicio para empezar uno</Text>
      </View>
    );
  }

  const progress = journey.estimatedDuration > 0 
    ? Math.min(100, ((journey.actualDuration || 0) / journey.estimatedDuration) * 100)
    : 0;

  const isDestinationApproaching = nearestStation?.station.troncal === journey.endStation.troncal;
  const nextStop = nextStations[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {error && <View style={styles.error}><Text>{error}</Text></View>}

      {/* Map */}
      <View style={styles.mapContainer}>
        {mapRegion && (
          <MapView
            style={styles.map}
            initialRegion={mapRegion}
            provider={PROVIDER_GOOGLE}
            showsUserLocation={true}
            followsUserLocation={true}
            showsMyLocationButton={true}
            loadingEnabled={true}
          >
            {/* Start station marker */}
            <Marker
              coordinate={{
                latitude: journey.startStation.lat,
                longitude: journey.startStation.lon,
              }}
              title={journey.startStation.name}
              description="Origen"
              pinColor="#4CAF50"
            />
            {/* End station marker */}
            <Marker
              coordinate={{
                latitude: journey.endStation.lat,
                longitude: journey.endStation.lon,
              }}
              title={journey.endStation.name}
              description="Destino"
              pinColor="#F44336"
            />
            {/* Current location is shown automatically by showsUserLocation */}
          </MapView>
        )}
        {!mapRegion && (
          <View style={[styles.map, { justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ color: '#888' }}>Obteniendo ubicación...</Text>
          </View>
        )}
      </View>

      {/* Journey Header */}
      <View style={styles.journeyHeader}>
        <View style={styles.routeLine}>
          <View style={styles.stationDotStart} />
          <View style={styles.line} />
          <View style={styles.stationDotEnd} />
        </View>
        <View style={styles.stationNames}>
          <Text style={styles.stationNameStart}>{journey.startStation.name}</Text>
          <Text style={styles.stationNameEnd}>{journey.endStation.name}</Text>
        </View>
        {journey.service && (
          <View style={[styles.serviceBadge, { borderColor: journey.service.color }]}>
            <Text style={[styles.serviceBadgeText, { color: journey.service.color }]}>
              {journey.service.name}
            </Text>
          </View>
        )}
      </View>

      {/* Timer & Progress */}
      <View style={styles.timerCard}>
        <View style={styles.timerRow}>
          <View style={styles.timerItem}>
            <Text style={styles.timerLabel}>TIEMPO ESTIMADO</Text>
            <Text style={styles.timerValue}>{journey.estimatedDuration} min</Text>
          </View>
          <View style={styles.timerItem}>
            <Text style={styles.timerLabel}>TIEMPO REAL</Text>
            <Text style={styles.timerValue}>{journey.actualDuration || 0} min</Text>
          </View>
          <View style={styles.timerItem}>
            <Text style={styles.timerLabel}>
              {journey.delay && journey.delay > 0 ? 'RETRASO' : 'ADELANTO'}
            </Text>
            <Text style={[
              styles.timerValue, 
              { color: journey.delay && journey.delay > 0 ? '#F44336' : '#4CAF50' }
            ]}>
              {journey.delay ? Math.abs(journey.delay) : 0} min
            </Text>
          </View>
        </View>
        
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {isDestinationApproaching ? '¡LLEGANDO A DESTINO!' : nextStop ? `Próxima: ${nextStop.name}` : 'Calculando...'}
          </Text>
        </View>
      </View>

      {/* Next Stations */}
      <View style={styles.nextStationsCard}>
        <Text style={styles.sectionTitle}>PRÓXIMAS PARADAS</Text>
        {nextStations.map((station, index) => (
          <View key={station.slug} style={styles.nextStationRow}>
            <View style={[
              styles.stationIndicator,
              index === 0 && { backgroundColor: '#007BFF' }
            ]}>
              {index === 0 && <Text style={styles.stationNumber}>1</Text>}
            </View>
            <View style={styles.stationInfo}>
              <Text style={[
                styles.nextStationName,
                station.troncal === journey.endStation.troncal && styles.destinationName
              ]}>
                {station.name}
                {station.troncal === journey.endStation.troncal && ' 🎯'}
              </Text>
              <Text style={styles.nextStationDetail}>
                Troncal {station.troncal} • {station.services.length} servicios
              </Text>
            </View>
            <View style={styles.distanceBadge}>
              {nearestStation && station.troncal === nearestStation.station.troncal && (
                <Text style={styles.distanceText}>
                  {Math.round(nearestStation.distance)}m
                </Text>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Voice Status */}
      <View style={styles.voiceCard}>
        <View style={styles.voiceRow}>
          <Ionicons 
            name={settings.voiceEnabled ? 'volume-high' : 'volume-off'} 
            size={28} 
            color={settings.voiceEnabled ? '#007BFF' : '#888'} 
          />
          <View style={styles.voiceInfo}>
            <Text style={styles.voiceTitle}>
              {settings.voiceEnabled ? 'Alertas de voz activadas' : 'Alertas de voz desactivadas'}
            </Text>
            <Text style={styles.voiceSub}>
              {settings.voiceEnabled 
                ? `Te avisaré a ${settings.alertDistance}m de cada parada` 
                : 'Actívalas en Ajustes'}
            </Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => Alert.alert(
            'Cancelar viaje',
            '¿Estás seguro? Se perderá el registro actual.',
            [
              { text: 'No', style: 'cancel' },
              { text: 'Sí, cancelar', onPress: cancelJourney, style: 'destructive' }
            ]
          )}
        >
          <Text style={styles.cancelButtonText}>Cancelar viaje</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.stopButton} onPress={stopJourney}>
          <Ionicons name="stop" size={24} style={styles.stopButtonIcon} />
          <Text style={styles.stopButtonText}>FINALIZAR VIAJE</Text>
        </TouchableOpacity>
      </View>

      {/* Delay proof button (if completed with delay) */}
      {journey.status === 'completed' && journey.delay && journey.delay > 0 && (
        <TouchableOpacity style={styles.proofButton} onPress={async () => {
          const fileUri = await generateDelayProofPDF(journey, 'Usuario', '12345678');
          await shareDelayProof(fileUri);
        }}>
          <Ionicons name="document" size={24} style={styles.proofButtonIcon} />
          <Text style={styles.proofButtonText}>Generar constancia de retraso ({journey.delay} min)</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { paddingBottom: 32 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#888', marginTop: 16 },
  emptySub: { fontSize: 14, color: '#aaa', marginTop: 4 },
  error: { backgroundColor: '#ffe6e6', padding: 12, borderRadius: 8, margin: 16 },
  mapContainer: { height: 220, marginBottom: 16 },
  map: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  journeyHeader: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginHorizontal: 16, marginBottom: 16 },
  routeLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  stationDotStart: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#4CAF50', borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 3 },
  stationDotEnd: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#F44336', borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 3 },
  line: { flex: 1, height: 3, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  stationNames: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  stationNameStart: { fontSize: 14, fontWeight: '600', color: '#4CAF50', flex: 1, paddingHorizontal: 4 },
  stationNameEnd: { fontSize: 14, fontWeight: '600', color: '#F44336', flex: 1, paddingHorizontal: 4, textAlign: 'right' },
  serviceBadge: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, marginTop: 4 },
  serviceBadgeText: { fontWeight: '600', fontSize: 12 },
  timerCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginHorizontal: 16, marginBottom: 16 },
  timerRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  timerItem: { alignItems: 'center' },
  timerLabel: { fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  timerValue: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
  progressContainer: { marginTop: 8 },
  progressBar: { height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#007BFF', borderRadius: 4 },
  progressText: { textAlign: 'center', marginTop: 8, fontSize: 14, fontWeight: '600', color: '#007BFF' },
  nextStationsCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  nextStationRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  stationIndicator: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  stationNumber: { color: '#fff', fontWeight: '700', fontSize: 14 },
  stationInfo: { flex: 1 },
  nextStationName: { fontSize: 16, fontWeight: '500', color: '#1a1a1a' },
  destinationName: { color: '#F44336' },
  nextStationDetail: { fontSize: 12, color: '#888', marginTop: 2 },
  distanceBadge: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#e8f4fd', borderRadius: 12 },
  distanceText: { fontSize: 12, fontWeight: '600', color: '#007BFF' },
  voiceCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginHorizontal: 16, marginBottom: 16 },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  voiceInfo: { flex: 1 },
  voiceTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  voiceSub: { fontSize: 13, color: '#666', marginTop: 2 },
  actions: { paddingHorizontal: 16, gap: 12, marginBottom: 16 },
  cancelButton: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#ddd' },
  cancelButtonText: { fontSize: 16, fontWeight: '600', color: '#F44336' },
  stopButton: { backgroundColor: '#F44336', borderRadius: 12, paddingVertical: 16, alignItems: 'center', flexDirection: 'row', gap: 8 },
  stopButtonIcon: { marginTop: 2 },
  stopButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  proofButton: { backgroundColor: '#FF9800', borderRadius: 12, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', gap: 8, marginHorizontal: 16, marginBottom: 16 },
  proofButtonIcon: { marginTop: 2 },
  proofButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
