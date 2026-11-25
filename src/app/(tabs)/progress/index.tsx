import { View, Text } from 'react-native';
import { colors } from '@/theme';

export default function ProgressScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.text }}>Progress</Text>
    </View>
  );
}
