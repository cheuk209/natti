import { StyleSheet, Text, View } from 'react-native';
import type { ProgressionRecommendation } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

function formatNext(next: ProgressionRecommendation['next']): string {
  const parts: string[] = [];
  if (next.weightKg != null) parts.push(`${next.weightKg}kg`);
  if (next.assistanceKg != null) parts.push(`${next.assistanceKg}kg assist`);
  if (next.repMin != null || next.repMax != null) parts.push(`${next.repMin ?? ''}–${next.repMax ?? ''} reps`);
  if (next.timeSec != null) parts.push(`${next.timeSec}s`);
  return parts.join(' · ') || 'unchanged';
}

export function ProgressionHint({ recommendation }: { recommendation: ProgressionRecommendation }) {
  return (
    <View style={styles.card}>
      <Text style={styles.next}>
        Next session: <Text style={styles.nextValue}>{formatNext(recommendation.next)}</Text>
      </Text>
      <Text style={styles.rationale}>{recommendation.rationale}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
    gap: spacing.xs,
  },
  next: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  nextValue: {
    color: colors.primary,
  },
  rationale: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
});
