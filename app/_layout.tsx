import { Stack } from 'expo-router';
import { Providers } from '../src/providers';

export default function RootLayout() {
  return (
    <Providers>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="journey-detail" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="delay-proof" />
      </Stack>
    </Providers>
  );
}
