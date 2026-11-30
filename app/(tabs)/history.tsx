import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAllJourneys, deleteJourney } from '../../src/services/storage';
import { Journey, Station } from '../../src/types';
import { generateDelayProofPDF, shareDelayProof, generateJourneyCSV } from '../../src/services/export';

export default function HistoryScreen() {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJourneys();
  }, []);

  const loadJourneys = () => {
    try {
      const data = getAllJourneys();
      setJourneys(data);
    } catch (e) {
      console.error('Error loading journeys:', e);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}min`;
  };

  const getStatusColor = (status: Journey['status'], delay?: number) => {
    if (status === 'completed') {
      return delay && delay > 0 ? '#F44336' : '#4CAF50';
    }
    if (status === 'cancelled') return '#FF9800';
    return '#007BFF';
  };

  const getStatusText = (status: Journey['status']) => {
    switch (status) {
      case 'completed': return 'Completado';
      case 'cancelled': return 'Cancelado';
      case 'active': return 'Activo';
      default: return status;
    }
  };

  const renderJourney = ({ item }: { item: Journey }) => (
    <TouchableOpacity 
      style={styles.journeyCard}
      onPress={() => showJourneyOptions(item)}
    >
      <View style={styles.journeyHeader}>
        <View style={styles.routeMini}>
          <View style={[
            styles.miniDot,
            { backgroundColor: item.startStation.sequence < item.endStation.sequence ? '#4CAF50' : '#F44336' }
          ]} />
          <View style={styles.miniLine} />
          <View style={[
            styles.miniDot,
            { backgroundColor: item.startStation.sequence < item.endStation.sequence ? '#F44336' : '#4CAF50' }
          ]} />
        </View>
        <View style={styles.journeyInfo}>
          <Text style={styles.journeyRoute}>
            {item.startStation.name} → {item.endStation.name}
          </Text>
          <Text style={styles.journeyMeta}>
            {formatDate(item.startTime)} • {formatDuration(item.actualDuration || item.estimatedDuration)}
            {item.service && ` • ${item.service.name}`}
          </Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status, item.delay) }]}>
            <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          </View>
          {item.delay && item.delay > 0 && item.status === 'completed' && (
            <View style={styles.delayBadge}>
              <Text style={styles.delayText}>+{item.delay} min</Text>
            </View>
          )}
        </View>
      </View>
      
      <View style={styles.journeyDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="time" size={16} color="#888" />
          <Text style={styles.detailText}>
            Estimado: {formatDuration(item.estimatedDuration)}
            {item.actualDuration !== undefined ? ` • Real: ${formatDuration(item.actualDuration)}` : ''}
          </Text>
        </View>
        {item.delay !== undefined && item.delay > 0 && (
          <View style={styles.detailRow}>
            <Ionicons name="alert-circle" size={16} color="#F44336" />
            <Text style={[styles.detailText, { color: '#F44336', fontWeight: '600' }]}>
              Retraso: {item.delay} min
            </Text>
          </View>
        )}
        {item.gpsLog.length > 0 && (
          <View style={styles.detailRow}>
            <Ionicons name="location" size={16} color="#888" />
            <Text style={styles.detailText}>
              {item.gpsLog.length} puntos GPS registrados
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const showJourneyOptions = (journey: Journey) => {
    Alert.alert(
      'Opciones de viaje',
      undefined,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Ver detalles', 
          onPress: () => showJourneyDetails(journey)
        },
        {
          text: journey.delay && journey.delay > 0 ? 'Generar constancia' : 'Exportar GPS (CSV)',
          onPress: async () => {
            if (journey.delay && journey.delay > 0) {
              const fileUri = await generateDelayProofPDF(journey, 'Usuario', '12345678');
              await shareDelayProof(fileUri);
            } else {
              const fileUri = await generateJourneyCSV(journey);
              await shareDelayProof(fileUri);
            }
          }
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Eliminar viaje',
              '¿Estás seguro? Esta acción no se puede deshacer.',
              [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => {
                  deleteJourney(journey.id);
                  loadJourneys();
                }}
              ]
            );
          }
        }
      ]
    );
  };

  const showJourneyDetails = (journey: Journey) => {
    Alert.alert(
      'Detalles del viaje',
      `${journey.startStation.name} → ${journey.endStation.name}\n` +
      `Inicio: ${formatDate(journey.startTime)}\n` +
      `${journey.endTime ? `Fin: ${formatDate(journey.endTime)}` : 'En curso'}\n` +
      `Duración estimada: ${formatDuration(journey.estimatedDuration)}\n` +
      `${journey.actualDuration !== undefined ? `Duración real: ${formatDuration(journey.actualDuration)}` : ''}\n` +
      `${journey.delay !== undefined && journey.delay > 0 ? `⚠ Retraso: ${journey.delay} min` : ''}\n` +
      `Servicio: ${journey.service?.name || 'No especificado'}\n` +
      `Puntos GPS: ${journey.gpsLog.length}\n` +
      `Alertas enviadas: ${journey.notificationsSent.length}`,
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="time" size={48} color="#007BFF" />
      </View>
    );
  }

  if (journeys.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="time-outline" size={64} color="#ccc" />
        <Text style={styles.emptyText}>No hay viajes registrados</Text>
        <Text style={styles.emptySub}>Tus viajes completados aparecerán aquí</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Historial de viajes</Text>
        <Text style={styles.headerSubtitle}>{journeys.length} viaje{journeys.length !== 1 ? 's' : ''}</Text>
      </View>

      <FlatList
        data={journeys}
        renderItem={renderJourney}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, paddingBottom: 32 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#1a1a1a' },
  headerSubtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#888', marginTop: 16 },
  emptySub: { fontSize: 14, color: '#aaa', marginTop: 4 },
  journeyCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  journeyHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  routeMini: { flexDirection: 'row', alignItems: 'center', marginRight: 12 },
  miniDot: { width: 10, height: 10, borderRadius: 5 },
  miniLine: { width: 20, height: 2, backgroundColor: '#e0e0e0' },
  journeyInfo: { flex: 1 },
  journeyRoute: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  journeyMeta: { fontSize: 12, color: '#888', marginTop: 2 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '600', color: '#fff', textTransform: 'uppercase' },
  delayBadge: { paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#fff3f3', borderRadius: 12, borderWidth: 1, borderColor: '#F44336' },
  delayText: { fontSize: 11, fontWeight: '600', color: '#F44336' },
  journeyDetails: { borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  detailText: { fontSize: 13, color: '#666', flex: 1 },
  listContent: { paddingBottom: 16 },
});
