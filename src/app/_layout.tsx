import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { DbProvider } from '@/lib/dbProvider';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <DbProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            headerTitleStyle: { color: colors.text },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="workout/[sessionId]" options={{ presentation: 'modal', title: 'Workout' }} />
          <Stack.Screen name="exercise/[exerciseId]" options={{ title: 'Exercise' }} />
          <Stack.Screen name="train/programme" options={{ title: 'Programme' }} />
          <Stack.Screen name="settings/library" options={{ title: 'Exercise Library' }} />
        </Stack>
      </View>
    </DbProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
