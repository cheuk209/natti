import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Polyline, Rect } from 'react-native-svg';
import { addDays, todayLocal } from '@/lib/dates';
import { useProgress } from '@/hooks/useProgress';
import { GoalProgressCard } from '@/components/GoalProgressCard';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { VolumeTrend, WeekPoint } from '@/types';

const trendLabel: Record<VolumeTrend, string> = {
  up: 'Volume up',
  down: 'Volume down',
  flat: 'Volume stable',
  none: 'Not enough data',
};

const trendColor: Record<VolumeTrend, string> = {
  up: colors.green,
  down: colors.red,
  flat: colors.amber,
  none: colors.textDim,
};

function VolumeChart({ weeks }: { weeks: WeekPoint[] }) {
  const { width } = useWindowDimensions();
  const w = Math.max(120, width - spacing.l * 4);
  const h = 160;

  if (weeks.length === 0) {
    return <Text style={styles.dim}>Complete a full week of workouts to see volume.</Text>;
  }

  const max = Math.max(...weeks.map((wk) => wk.tonnageKg), 1);
  const slot = w / weeks.length;

  return (
    <View style={styles.chart}>
      <Text style={styles.chartTitle}>Weekly volume (kg)</Text>
      <Svg width={w} height={h}>
        {weeks.map((wk, i) => {
          const barH = (wk.tonnageKg / max) * (h - 30);
          return (
            <Rect
              key={wk.weekStart}
              x={i * slot + slot * 0.2}
              y={h - 20 - barH}
              width={slot * 0.6}
              height={Math.max(barH, 1)}
              rx={3}
              fill={colors.primary}
            />
          );
        })}
      </Svg>
      <View style={styles.axisLabels}>
        {weeks.map((wk) => (
          <Text key={wk.weekStart} style={styles.axisLabel}>
            {wk.weekStart.slice(5)}
          </Text>
        ))}
      </View>
    </View>
  );
}

function RecoveryTrend({ checkins }: { checkins: { date: string; energy: number; soreness: number }[] }) {
  const { width } = useWindowDimensions();
  const w = Math.max(120, width - spacing.l * 4);
  const h = 140;
  const points = checkins.slice().reverse();

  if (points.length < 2) {
    return <Text style={styles.dim}>Log a few check-ins to see the recovery trend.</Text>;
  }

  const toPts = (key: 'energy' | 'soreness') =>
    points
      .map((c, i) => `${(i / (points.length - 1)) * w},${h - 10 - ((c[key] - 1) / 4) * (h - 20)}`)
      .join(' ');

  return (
    <View style={styles.chart}>
      <View style={styles.legend}>
        <Text style={styles.chartTitle}>Recovery trend</Text>
        <View style={styles.legendRow}>
          <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
          <Text style={styles.dim}>Energy</Text>
          <View style={[styles.legendDot, { backgroundColor: colors.amber }]} />
          <Text style={styles.dim}>Soreness</Text>
        </View>
      </View>
      <Svg width={w} height={h}>
        <Polyline points={toPts('energy')} fill="none" stroke={colors.primary} strokeWidth={2} />
        <Polyline points={toPts('soreness')} fill="none" stroke={colors.amber} strokeWidth={2} />
        {points.map((c, i) => {
          const x = (i / (points.length - 1)) * w;
          const ye = h - 10 - ((c.energy - 1) / 4) * (h - 20);
          return <Circle key={c.date} cx={x} cy={ye} r={2} fill={colors.primary} />;
        })}
      </Svg>
    </View>
  );
}

export default function ProgressScreen() {
  const progress = useProgress();

  if (!progress) {
    return (
      <View style={styles.centered}>
        <Text style={styles.dim}>Loading…</Text>
      </View>
    );
  }

  const cutoff = addDays(todayLocal(), -30);
  const recentWeeks = progress.weeks.filter((w) => w.weekStart >= cutoff);
  const weeklySessions = recentWeeks.map((w) => w.sessions);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Training volume</Text>
          <View style={[styles.chip, { backgroundColor: trendColor[progress.trend] }]}>
            <Text style={styles.chipText}>{trendLabel[progress.trend]}</Text>
          </View>
        </View>
        <VolumeChart weeks={progress.weeks} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Last 30 days</Text>
        <View style={styles.statRow}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>
              {recentWeeks.length ? Math.max(...weeklySessions) : 0}
            </Text>
            <Text style={styles.statLabel}>Sessions / week (best)</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>
              {recentWeeks.reduce((a, w) => a + w.timedSec, 0)}
            </Text>
            <Text style={styles.statLabel}>Timed seconds (total)</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <RecoveryTrend checkins={progress.checkins} />
      </View>

      <GoalProgressCard goals={progress.goals} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: spacing.l,
    gap: spacing.l,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.m,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
  },
  chipText: {
    color: colors.bg,
    fontSize: typeScale.xs,
    fontWeight: '700',
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  statCell: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
    gap: spacing.xs,
  },
  statValue: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  chart: {
    gap: spacing.s,
  },
  chartTitle: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  axisLabels: {
    flexDirection: 'row',
  },
  axisLabel: {
    flex: 1,
    color: colors.textDim,
    fontSize: 8,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dim: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
});
