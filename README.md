# MetroVoz 🚌🔊

**Tu guía de voz en el Metropolitano de Lima**

App móvil que te avisa por voz cuándo bajar en tu estación, mide tu tiempo de viaje y genera constancias automáticas para justificar retrasos en el trabajo.

## ✨ Características

- **🔊 Alertas de voz en español**: "Próxima parada: UNI", "Llegando a Central. Prepare para descender"
- **🗺️ Mapa en vivo**: Tu ubicación, origen y destino en tiempo real
- **⏱️ Temporizador inteligente**: Tiempo estimado vs real, detección automática de retrasos
- **📋 Historial persistente**: Todos tus viajes guardados con log GPS completo
- **📄 Constancias automáticas**: PDF/CSV con hash de integridad para tu empleador
- **🌙 Funciona en background**: Rastreo GPS aunque apagues la pantalla (requiere build nativo)
- **🚇 47 estaciones reales**: Datos de RutaLima + GTFS comunitario
- **🚌 11 servicios**: Regular A/B/D, Expreso 2/3/5/10/11, Super Expreso, Lechucero

## 🚀 Inicio rápido

```bash
# Instalar dependencias
npm install

# Desarrollo con Expo Go
npx expo start

# Build nativo Android (requiere Java 17 + Android SDK)
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

## 📱 Testing con Expo Go

1. Instala **Expo Go** en tu teléfono
2. Ejecuta `npx expo start`
3. Escanea el QR con Expo Go
4. Dale permisos de ubicación "Mientras usa la app"
5. Selecciona origen/destino → **INICIAR VIAJE**

> ⚠️ En Expo Go: GPS foreground, voz, mapa, historial y export funcionan. Background GPS y push notifications requieren build nativo.

## 🏗️ Build automático (GitHub Actions)

El workflow `.github/workflows/build-android.yml` compila APK/AAB en cada push:

1. Haz push a GitHub
2. Ve a **Actions** → **Build Android APK**
3. Descarga el artifact `metrovoz-apk` (`.apk` firmado en release)

### Para builds firmados (Play Store):

Añade estos secrets en GitHub:
- `KEYSTORE_BASE64` - Tu keystore codificado en base64
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

## 📂 Estructura

```
metrovoz-app/
├── app/                    # Expo Router (file-based routing)
│   ├── (tabs)/            # 4 tabs: Inicio, Viaje, Historial, Ajustes
│   └── _layout.tsx
├── src/
│   ├── data/stations.ts   # 47 estaciones + 11 rutas
│   ├── services/
│   │   ├── storage.ts     # SQLite (journeys, settings, GPS)
│   │   ├── location.ts    # GPS + geofencing + background
│   │   ├── tts.ts         # Text-to-speech español
│   │   ├── notifications.ts
│   │   └── export.ts      # PDF/CSV constancias
│   ├── hooks/useJourney.ts # Lógica principal
│   └── types/index.ts
├── assets/stations.json   # Datos estaciones (coords, servicios)
└── app.json               # Config Expo (bg location, notifs)
```

## 🔧 Configuración

### Servicios del Metropolitano (aprox.)

| Servicio | Paradas | Tipo |
|----------|---------|------|
| Regular A/B/D | Todas (47) | Regular |
| Expreso 2/3/5/10/11 | ~9-15 paradas | Expreso |
| Super Expreso | 5 paradas | Súper rápido |
| Lechucero L | Nocturno | Especial |

*Edita `serviceStops` en `scripts/fetch_routes.js` para ajustar paradas exactas.*

## 📦 Build para producción

```bash
# Opción 1: EAS Build (recomendado)
eas login
eas build -p android --profile production

# Opción 2: Local (requiere Java 17 + Android SDK)
npx expo prebuild -p android --clean
cd android && ./gradlew bundleRelease
# AAB en: android/app/build/outputs/bundle/release/app-release.aab
```

## 🛡️ Privacidad

- **Datos locales**: Todo se guarda en tu teléfono (SQLite)
- **Sin tracking**: No enviamos tu ubicación a servidores externos
- **Código abierto**: MIT License

## 🤝 Contribuir

1. Fork → mejora → PR
2. Issues: reportar paradas incorrectas, sugerir features
3. Datos: ayudar a refinar `serviceStops` con horarios reales ATU

## 📄 Licencia

MIT © 2024 - MetroVoz

---

**¿Problemas?** Abre un issue o revisa `docs/TROUBLESHOOTING.md`
