import { StyleSheet, Text, View } from 'react-native';
import type { RecoverySignal } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

const levelColor = {
  RED: colors.red,
  AMBER: colors.amber,
  GREEN: colors.green,
} as const;

export function RecoveryCard({ signal }: { signal: RecoverySignal }) {
  return (
    <View style={[styles.card, { borderColor: levelColor[signal.level] }]}>
      <View style={styles.header}>
        <Text style={[styles.level, { color: levelColor[signal.level] }]}>{signal.level}</Text>
      </View>
      <View style={styles.section}>
        {signal.reasons.map((r) => (
          <Text key={r} style={styles.reason}>
            • {r}
          </Text>
        ))}
      </View>
      <View style={styles.section}>
        {signal.guidance.map((g) => (
          <Text key={g} style={styles.guidance}>
            {g}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    padding: spacing.l,
    gap: spacing.m,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  level: {
    fontSize: typeScale.lg,
    fontWeight: '800',
    letterSpacing: 1,
  },
  section: {
    gap: spacing.xs,
  },
  reason: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  guidance: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
});
