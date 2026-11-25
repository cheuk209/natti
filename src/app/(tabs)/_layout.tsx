import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/theme';

function TabIcon({ label }: { label: string }) {
  return <Text style={{ color: colors.text, fontSize: 12 }}>{label}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textDim,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: () => <TabIcon label="◎" /> }} />
      <Tabs.Screen name="train/index" options={{ title: 'Train', tabBarIcon: () => <TabIcon label="▤" /> }} />
      <Tabs.Screen name="progress/index" options={{ title: 'Progress', tabBarIcon: () => <TabIcon label="▥" /> }} />
      <Tabs.Screen name="settings/index" options={{ title: 'Settings', tabBarIcon: () => <TabIcon label="⚙" /> }} />
    </Tabs>
  );
}
