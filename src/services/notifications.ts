import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Station } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    console.log('Must use physical device for push notifications');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!');
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#007BFF',
    });
    
    await Notifications.setNotificationChannelAsync('journey-alerts', {
      name: 'Alertas de viaje',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#007BFF',
      sound: 'default',
    });
  }
  
  return token;
}

export async function sendLocalNotification(
  title: string,
  body: string,
  data?: Record<string, any>
) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data || {},
      sound: 'default',
    },
    trigger: null, // immediate
  });
}

export async function scheduleJourneyAlerts(
  journeyId: string,
  approachingStation: Station,
  destinationStation: Station,
  alertDistance: number
) {
  // Approaching alert
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Próxima parada',
      body: `Se acerca ${approachingStation.name} (${alertDistance}m)`,
      data: { type: 'approaching', journeyId, stationId: approachingStation.slug },
      sound: 'default',
    },
    trigger: null,
  });

  // Destination alert
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Llegando a su destino',
      body: `Prepare para descender en ${destinationStation.name}`,
      data: { type: 'arriving', journeyId, stationId: destinationStation.slug },
      sound: 'default',
    },
    trigger: null,
  });
}

export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export function addNotificationListener(
  handler: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(handler);
}

export function addNotificationResponseListener(
  handler: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(handler);
}
