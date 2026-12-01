import { StyleSheet, Text, View } from 'react-native';
import type { GoalWithStatus } from '@/hooks/useProgress';
import { GOAL_GUIDANCE } from '@/lib/engines/goals';
import { colors, radius, spacing, typeScale } from '@/theme';

export function GoalProgressCard({ goals }: { goals: GoalWithStatus[] }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Goals</Text>
      {goals.length === 0 ? (
        <Text style={styles.empty}>No goals yet</Text>
      ) : (
        goals.map(({ goal, status }) => {
          const pct = Math.round(status.progress * 100);
          return (
            <View key={goal.id} style={styles.goal}>
              <View style={styles.goalHeader}>
                <Text style={styles.goalTitle}>{goal.title}</Text>
                {status.achieved ? (
                  <Text style={styles.badge}>✓</Text>
                ) : (
                  <Text style={styles.pct}>{pct}%</Text>
                )}
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.min(100, pct)}%`, backgroundColor: status.achieved ? colors.green : colors.primary },
                  ]}
                />
              </View>
              <Text style={styles.detail}>{status.detail}</Text>
              {GOAL_GUIDANCE[goal.goal_type] && (
                <Text style={styles.guidance}>{GOAL_GUIDANCE[goal.goal_type]}</Text>
              )}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.m,
  },
  title: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '700',
  },
  empty: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  goal: {
    gap: spacing.xs,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalTitle: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  pct: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  badge: {
    color: colors.green,
    fontSize: typeScale.md,
    fontWeight: '800',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  detail: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  guidance: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontStyle: 'italic',
  },
});
