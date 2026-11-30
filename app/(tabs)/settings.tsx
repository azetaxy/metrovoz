import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSettings, saveSettings } from '../../src/services/storage';
import { AppSettings } from '../../src/types';
import { exportAllJourneysCSV } from '../../src/services/export';
import { getAllJourneys } from '../../src/services/storage';
import { shareDelayProof } from '../../src/services/export';

export default function SettingsScreen() {
  const [settings, setSettingsState] = useState<AppSettings>(getSettings());
  const [userName, setUserName] = useState('');
  const [userDni, setUserDni] = useState('');

  const updateSetting = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const merged = saveSettings({ [key]: value });
    setSettingsState(merged);
  };

  const handleExportAll = async () => {
    try {
      const journeys = getAllJourneys();
      if (journeys.length === 0) {
        Alert.alert('Sin datos', 'No hay viajes para exportar');
        return;
      }
      const fileUri = await exportAllJourneysCSV(journeys);
      await shareDelayProof(fileUri);
    } catch (e) {
      Alert.alert('Error', 'No se pudo exportar');
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Borrar todos los datos',
      'Esta acción eliminará TODO tu historial de viajes y configuraciones. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sí, borrar todo', 
          style: 'destructive',
          onPress: () => {
            Alert.alert('Función pendiente', 'Implementar limpieza completa');
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ajustes</Text>
        <Text style={styles.headerSubtitle}>Configura tu experiencia</Text>
      </View>

      {/* Voice Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="volume-high" size={20} color="#007BFF" style={styles.sectionIcon} />
          Alertas de voz
        </Text>
        
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Activar voz</Text>
            <Text style={styles.settingDesc}>Avisos de "próxima parada", "llegando a destino", etc.</Text>
          </View>
          <Switch
            value={settings.voiceEnabled}
            onValueChange={(v) => updateSetting('voiceEnabled', v)}
            thumbColor={settings.voiceEnabled ? '#007BFF' : '#ccc'}
            trackColor={{ false: '#ccc', true: '#e8f4fd' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Idioma</Text>
            <Text style={styles.settingDesc}>{settings.voiceLanguage === 'es-ES' ? 'Español (España)' : 'Español (Latinoamérica)'}</Text>
          </View>
          <TouchableOpacity style={styles.settingButton} onPress={() => {
            updateSetting('voiceLanguage', settings.voiceLanguage === 'es-ES' ? 'es-MX' : 'es-ES');
          }}>
            <Text style={styles.settingButtonText}>Cambiar</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Velocidad</Text>
            <Text style={styles.settingDesc}>{settings.voiceRate}x</Text>
          </View>
          <TouchableOpacity style={styles.settingButton} onPress={() => {
            const rates = [0.8, 1.0, 1.2, 1.5];
            const idx = rates.indexOf(settings.voiceRate);
            updateSetting('voiceRate', rates[(idx + 1) % rates.length]);
          }}>
            <Text style={styles.settingButtonText}>{settings.voiceRate}x</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Tono</Text>
            <Text style={styles.settingDesc}>{settings.voicePitch}x</Text>
          </View>
          <TouchableOpacity style={styles.settingButton} onPress={() => {
            const pitches = [0.8, 1.0, 1.2];
            const idx = pitches.indexOf(settings.voicePitch);
            updateSetting('voicePitch', pitches[(idx + 1) % pitches.length]);
          }}>
            <Text style={styles.settingButtonText}>{settings.voicePitch}x</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.settingRow, styles.settingRowNoBorder]}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Distancia de alerta</Text>
            <Text style={styles.settingDesc}>Avisar cuando falten X metros para la parada</Text>
          </View>
          <TouchableOpacity style={styles.settingButton} onPress={() => {
            const distances = [100, 200, 300, 500, 800];
            const idx = distances.indexOf(settings.alertDistance);
            updateSetting('alertDistance', distances[(idx + 1) % distances.length]);
          }}>
            <Text style={styles.settingButtonText}>{settings.alertDistance} m</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tracking Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="location" size={20} color="#007BFF" style={styles.sectionIcon} />
          Rastreo y notificaciones
        </Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Rastreo en segundo plano</Text>
            <Text style={styles.settingDesc}>Funciona con pantalla apagada y app en background</Text>
          </View>
          <Switch
            value={settings.backgroundTracking}
            onValueChange={(v) => updateSetting('backgroundTracking', v)}
            thumbColor={settings.backgroundTracking ? '#007BFF' : '#ccc'}
            trackColor={{ false: '#ccc', true: '#e8f4fd' }}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Notificaciones push</Text>
            <Text style={styles.settingDesc}>Recibir alertas aunque la app esté cerrada</Text>
          </View>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={(v) => updateSetting('notificationsEnabled', v)}
            thumbColor={settings.notificationsEnabled ? '#007BFF' : '#ccc'}
            trackColor={{ false: '#ccc', true: '#e8f4fd' }}
          />
        </View>

        <View style={[styles.settingRow, styles.settingRowNoBorder]}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Auto-iniciar viaje</Text>
            <Text style={styles.settingDesc}>Detectar automáticamente cuando subes al bus</Text>
          </View>
          <Switch
            value={settings.autoStartJourney}
            onValueChange={(v) => updateSetting('autoStartJourney', v)}
            thumbColor={settings.autoStartJourney ? '#007BFF' : '#ccc'}
            trackColor={{ false: '#ccc', true: '#e8f4fd' }}
          />
        </View>
      </View>

      {/* User Data for Delay Proofs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="person" size={20} color="#007BFF" style={styles.sectionIcon} />
          Datos para constancias
        </Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nombre completo</Text>
          <TextInput
            style={styles.textInput}
            value={userName}
            onChangeText={setUserName}
            placeholder="Juan Pérez García"
            autoCapitalize="words"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>DNI</Text>
          <TextInput
            style={styles.textInput}
            value={userDni}
            onChangeText={setUserDni}
            placeholder="12345678"
            keyboardType="numeric"
            maxLength={8}
          />
        </View>

        <Text style={styles.inputHelp}>
          Estos datos se usan para generar constancias de retraso válidas para tu empleador.
        </Text>
      </View>

      {/* Data Management */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="download" size={20} color="#007BFF" style={styles.sectionIcon} />
          Datos y exportación
        </Text>

        <TouchableOpacity style={styles.actionButton} onPress={handleExportAll}>
          <Ionicons name="download" size={20} color="#007BFF" />
          <Text style={styles.actionButtonText}>Exportar todo el historial (CSV)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionButton, styles.actionButtonNoBorder]} onPress={handleClearData}>
          <Ionicons name="trash" size={20} color="#F44336" />
          <Text style={[styles.actionButtonText, { color: '#F44336' }]}>Borrar todos los datos</Text>
        </TouchableOpacity>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Ionicons name="information-circle" size={20} color="#007BFF" style={styles.sectionIcon} />
          Acerca de
        </Text>

        <View style={styles.aboutItem}>
          <Text style={styles.aboutLabel}>Versión</Text>
          <Text style={styles.aboutValue}>1.0.0 (MVP)</Text>
        </View>

        <View style={styles.aboutItem}>
          <Text style={styles.aboutLabel}>Datos de estaciones</Text>
          <Text style={styles.aboutValue}>RutaLima + GTFS comunitario (47 estaciones)</Text>
        </View>

        <View style={styles.aboutItem}>
          <Text style={styles.aboutLabel}>Desarrollado con</Text>
          <Text style={styles.aboutValue}>React Native + Expo + TypeScript</Text>
        </View>

        <View style={[styles.aboutItem, { borderBottomWidth: 0 }]}>
          <Text style={styles.aboutLabel}>Código abierto</Text>
          <Text style={styles.aboutValue}>MIT License</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#1a1a1a' },
  headerSubtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  section: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: '700', color: '#1a1a1a', marginBottom: 16 },
  sectionIcon: { marginTop: 1 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  settingRowNoBorder: { borderBottomWidth: 0 },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 16, fontWeight: '500', color: '#1a1a1a' },
  settingDesc: { fontSize: 13, color: '#888', marginTop: 2 },
  settingButton: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#e8f4fd', borderRadius: 20 },
  settingButtonText: { fontSize: 14, fontWeight: '600', color: '#007BFF' },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  textInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 14, fontSize: 16, backgroundColor: '#fafafa' },
  inputHelp: { fontSize: 12, color: '#888', fontStyle: 'italic' },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  actionButtonNoBorder: { borderBottomWidth: 0 },
  actionButtonText: { fontSize: 16, fontWeight: '500', color: '#1a1a1a', flex: 1 },
  aboutItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  aboutLabel: { fontSize: 14, color: '#666' },
  aboutValue: { fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
});
