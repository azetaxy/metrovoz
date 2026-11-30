import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { stations, searchStations, findRouteBetweenStations, estimateDuration } from '../../src/data/stations';
import { Station, Service } from '../../src/types';
import { useJourney } from '../../src/hooks/useJourney';

export default function HomeScreen() {
  const router = useRouter();
  const { journey, isTracking, startJourney, requestPermissions, error, settings } = useJourney(stations);
  
  const [originQuery, setOriginQuery] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [originStation, setOriginStation] = useState<Station | null>(null);
  const [destStation, setDestStation] = useState<Station | null>(null);
  const [filteredOrigins, setFilteredOrigins] = useState<Station[]>([]);
  const [filteredDests, setFilteredDests] = useState<Station[]>([]);
  const [showOriginList, setShowOriginList] = useState(false);
  const [showDestList, setShowDestList] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(false);

  // If journey is active, navigate to journey tab
  useEffect(() => {
    if (isTracking && journey) {
      router.push('/(tabs)/journey');
    }
  }, [isTracking, journey, router]);

  useEffect(() => {
    const results = searchStations(originQuery);
    setFilteredOrigins(results.slice(0, 8));
  }, [originQuery]);

  useEffect(() => {
    const results = searchStations(destQuery);
    setFilteredDests(results.slice(0, 8));
  }, [destQuery]);

  const handleSelectOrigin = (station: Station) => {
    setOriginStation(station);
    setOriginQuery(station.name);
    setShowOriginList(false);
  };

  const handleSelectDest = (station: Station) => {
    setDestStation(station);
    setDestQuery(station.name);
    setShowDestList(false);
    if (originStation) {
      const route = findRouteBetweenStations(originStation, station);
      if (route) setSelectedService(route as any);
    }
  };

  const handleStartJourney = async () => {
    if (!originStation || !destStation) {
      Alert.alert('Faltan datos', 'Selecciona origen y destino');
      return;
    }
    if (originStation.troncal === destStation.troncal) {
      Alert.alert('Misma estación', 'Origen y destino deben ser diferentes');
      return;
    }

    setLoading(true);
    await requestPermissions();
    await startJourney(originStation, destStation, selectedService || undefined);
    setLoading(false);
  };

  const estimatedTime = originStation && destStation ? estimateDuration(originStation, destStation) : null;
  const canStart = originStation && destStation && !loading;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Ionicons name="bus" size={48} color="#007BFF" />
        <Text style={styles.title}>MetroVoz</Text>
        <Text style={styles.subtitle}>Tu guía de voz en el Metropolitano</Text>
      </View>

      {error && (
        <View style={styles.error}>
          <Text>{error}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Origen</Text>
        <TextInput
          style={styles.input}
          value={originQuery}
          onChangeText={setOriginQuery}
          placeholder="¿Desde dónde subes?"
          onFocus={() => setShowOriginList(true)}
          autoComplete="off"
        />
        {showOriginList && filteredOrigins.length > 0 && (
          <View style={styles.dropdown}>
            {filteredOrigins.map(s => (
              <TouchableOpacity key={s.slug} style={styles.dropdownItem} onPress={() => handleSelectOrigin(s)}>
                <Text style={styles.dropdownItemText}>{s.name}</Text>
                <Text style={styles.dropdownItemSub}>Troncal {s.troncal} • {s.services.length} servicios</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Destino</Text>
        <TextInput
          style={styles.input}
          value={destQuery}
          onChangeText={setDestQuery}
          placeholder="¿A dónde vas?"
          onFocus={() => setShowDestList(true)}
          autoComplete="off"
        />
        {showDestList && filteredDests.length > 0 && (
          <View style={styles.dropdown}>
            {filteredDests.map(s => (
              <TouchableOpacity key={s.slug} style={styles.dropdownItem} onPress={() => handleSelectDest(s)}>
                <Text style={styles.dropdownItemText}>{s.name}</Text>
                <Text style={styles.dropdownItemSub}>Troncal {s.troncal} • {s.services.length} servicios</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {originStation && destStation && (
        <View style={styles.summaryCard}>
          <View style={styles.routeLine}>
            <View style={styles.stationDot} />
            <View style={styles.line} />
            <View style={styles.stationDot} />
          </View>
          <View style={styles.stationNames}>
            <Text style={styles.stationName}>{originStation.name}</Text>
            <Text style={styles.stationName}>{destStation.name}</Text>
          </View>
          {estimatedTime && (
            <Text style={styles.estimatedTime}>⏱ {estimatedTime} min estimados</Text>
          )}
          {selectedService && (
            <View style={styles.serviceBadge} >
              <Text style={[styles.serviceBadgeText, { color: selectedService.color }]}>
                {selectedService.name}
              </Text>
            </View>
          )}
        </View>
      )}

      <TouchableOpacity 
        style={[styles.startButton, !canStart && styles.startButtonDisabled]}
        onPress={handleStartJourney}
        disabled={!canStart}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="large" />
        ) : (
          <>
            <Ionicons name="play" size={24} style={styles.startButtonIcon} />
            <Text style={styles.startButtonText}>INICIAR VIAJE</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.features}>
        <Text style={styles.featuresTitle}>Lo que hace MetroVoz por ti:</Text>
        <View style={styles.featureRow}>
          <Ionicons name="volume-high" size={20} color="#007BFF" />
          <Text>Alertas de voz: "Próxima parada...", "Llegando a tu destino"</Text>
        </View>
        <View style={styles.featureRow}>
          <Ionicons name="timer" size={20} color="#007BFF" />
          <Text>Temporizador de viaje con tiempo real</Text>
        </View>
        <View style={styles.featureRow}>
          <Ionicons name="document" size={20} color="#007BFF" />
          <Text>Constancia automática para justificar retrasos en el trabajo</Text>
        </View>
        <View style={styles.featureRow}>
          <Ionicons name="location" size={20} color="#007BFF" />
          <Text>Funciona en segundo plano, pantalla apagada</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, paddingBottom: 32 },
  header: { alignItems: 'center', marginBottom: 24, paddingTop: 16 },
  title: { fontSize: 28, fontWeight: '700', color: '#1a1a1a', marginTop: 8 },
  subtitle: { fontSize: 16, color: '#666', marginTop: 4 },
  error: { backgroundColor: '#ffe6e6', padding: 12, borderRadius: 8, marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 14, fontSize: 16, backgroundColor: '#fafafa' },
  dropdown: { marginTop: 4, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#eee', overflow: 'hidden' },
  dropdownItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dropdownItemText: { fontSize: 16, fontWeight: '500', color: '#1a1a1a' },
  dropdownItemSub: { fontSize: 12, color: '#888', marginTop: 2 },
  summaryCard: { backgroundColor: '#e8f4fd', borderRadius: 12, padding: 16, marginBottom: 20 },
  routeLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  stationDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#007BFF' },
  line: { flex: 1, height: 2, backgroundColor: '#007BFF', marginHorizontal: 8 },
  stationNames: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  stationName: { fontSize: 14, fontWeight: '500', color: '#333', flex: 1, paddingHorizontal: 4 },
  estimatedTime: { textAlign: 'center', color: '#007BFF', fontWeight: '600', marginBottom: 8 },
  serviceBadge: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: '#007BFF', marginTop: 4 },
  serviceBadgeText: { fontWeight: '600', fontSize: 13 },
  startButton: { backgroundColor: '#007BFF', borderRadius: 12, paddingVertical: 16, alignItems: 'center', flexDirection: 'row', gap: 8, marginBottom: 24 },
  startButtonDisabled: { backgroundColor: '#ccc' },
  startButtonIcon: { marginTop: 2 },
  startButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  features: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  featuresTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 12 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
});
