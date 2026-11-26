import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useDb } from '@/lib/dbProvider';
import { getExercise } from '@/lib/repositories/exercises';
import { useExerciseHistory } from '@/hooks/useExerciseHistory';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { Exercise, ExerciseHistoryEntry } from '@/types';

type Metric = 'weight' | 'reps' | 'duration';

function metricFor(exercise: Exercise | null, history: ExerciseHistoryEntry[]): Metric {
  if (exercise?.progression_model === 'time_distance') return 'duration';
  if (history.some((e) => e.session.prescribed_time_sec != null)) return 'duration';
  if (history.some((e) => e.sets.some((s) => s.weight_kg != null))) return 'weight';
  return 'reps';
}

function valueFor(entry: ExerciseHistoryEntry, metric: Metric): number | null {
  if (metric === 'duration') {
    const vals = entry.sets.map((s) => s.duration_sec).filter((v): v is number => v != null);
    return vals.length ? Math.max(...vals) : null;
  }
  if (metric === 'weight') {
    const vals = entry.sets.map((s) => s.weight_kg).filter((v): v is number => v != null);
    return vals.length ? Math.max(...vals) : null;
  }
  const vals = entry.sets.map((s) => s.reps).filter((v): v is number => v != null);
  return vals.length ? Math.max(...vals) : null;
}

function TrendChart({ values, label }: { values: number[]; label: string }) {
  const { width } = useWindowDimensions();
  const w = Math.max(120, width - spacing.l * 4);
  const h = 120;

  if (values.length < 2) {
    return (
      <Text style={styles.dim}>Log at least two sessions to see a {label} trend.</Text>
    );
  }

  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * w,
    y: h - 10 - ((v - min) / range) * (h - 20),
  }));
  const points = pts.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={styles.chart}>
      <Text style={styles.chartLabel}>Top-set {label}</Text>
      <Svg width={w} height={h}>
        <Polyline points={points} fill="none" stroke={colors.primary} strokeWidth={2} />
        {pts.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={3} fill={colors.primary} />
        ))}
      </Svg>
      <View style={styles.axis}>
        <Text style={styles.dim}>{min}</Text>
        <Text style={styles.dim}>{max}</Text>
      </View>
    </View>
  );
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatSet(s: ExerciseHistoryEntry['sets'][number]): string {
  if (s.duration_sec != null) return formatDuration(s.duration_sec);
  const reps = s.reps ?? '—';
  if (s.assistance_kg != null) return `${reps} @ ${s.assistance_kg}kg assist`;
  if (s.weight_kg != null) return `${reps} @ ${s.weight_kg}kg`;
  return `${reps} reps`;
}

function prescribedLabel(entry: ExerciseHistoryEntry): string {
  const es = entry.session;
  if (es.prescribed_time_sec != null) return `${es.prescribed_sets}× ${formatDuration(es.prescribed_time_sec)}`;
  const reps =
    es.prescribed_rep_min != null || es.prescribed_rep_max != null
      ? `${es.prescribed_rep_min ?? ''}–${es.prescribed_rep_max ?? ''}`
      : '';
  const load =
    es.prescribed_assistance_kg != null
      ? ` @ ${es.prescribed_assistance_kg}kg assist`
      : es.prescribed_weight_kg != null
        ? ` @ ${es.prescribed_weight_kg}kg`
        : '';
  return `${es.prescribed_sets}× ${reps}${load}`.trim();
}

export default function ExerciseHistoryScreen() {
  const db = useDb();
  const params = useLocalSearchParams<{ exerciseId: string }>();
  const exerciseId = Array.isArray(params.exerciseId) ? params.exerciseId[0] : params.exerciseId;
  const history = useExerciseHistory(exerciseId);
  const [exercise, setExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    if (!exerciseId) return;
    let cancelled = false;
    void getExercise(db, exerciseId).then((result) => {
      if (!cancelled) setExercise(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, exerciseId]);

  const metric = metricFor(exercise, history);
  const values = history
    .slice()
    .reverse()
    .map((e) => valueFor(e, metric))
    .filter((v): v is number => v != null);

  const bestWeight = history.reduce((max, e) => {
    for (const s of e.sets) if (s.weight_kg != null) max = Math.max(max, s.weight_kg);
    return max;
  }, 0);
  const bestReps = history.reduce((max, e) => {
    for (const s of e.sets) if (s.reps != null) max = Math.max(max, s.reps);
    return max;
  }, 0);
  const bestDuration = history.reduce((max, e) => {
    for (const s of e.sets) if (s.duration_sec != null) max = Math.max(max, s.duration_sec);
    return max;
  }, 0);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{exercise?.name ?? 'Exercise'}</Text>

      <View style={styles.prRow}>
        <View style={styles.prCell}>
          <Text style={styles.prValue}>{bestWeight > 0 ? `${bestWeight}kg` : '—'}</Text>
          <Text style={styles.prLabel}>Best weight</Text>
        </View>
        <View style={styles.prCell}>
          <Text style={styles.prValue}>{bestReps > 0 ? `${bestReps}` : '—'}</Text>
          <Text style={styles.prLabel}>Best reps</Text>
        </View>
        <View style={styles.prCell}>
          <Text style={styles.prValue}>{bestDuration > 0 ? formatDuration(bestDuration) : '—'}</Text>
          <Text style={styles.prLabel}>Best duration</Text>
        </View>
      </View>

      <View style={styles.card}>
        <TrendChart values={values} label={metric} />
      </View>

      {history.map((entry) => (
        <View key={entry.session.id} style={styles.card}>
          <Text style={styles.sessionDate}>{entry.date}</Text>
          <Text style={styles.prescribed}>Prescribed: {prescribedLabel(entry)}</Text>
          <View style={styles.setTable}>
            {entry.sets.map((s) => (
              <View key={s.id} style={styles.setRow}>
                <Text style={styles.setNumber}>Set {s.set_number}</Text>
                <Text style={styles.setValue}>{formatSet(s)}</Text>
              </View>
            ))}
            {entry.sets.length === 0 && <Text style={styles.dim}>No sets logged</Text>}
          </View>
        </View>
      ))}

      {history.length === 0 && <Text style={styles.dim}>No history yet for this exercise.</Text>}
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
  title: {
    color: colors.text,
    fontSize: typeScale.xl,
    fontWeight: '800',
  },
  prRow: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  prCell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.m,
    gap: spacing.xs,
  },
  prValue: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  prLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.s,
  },
  sessionDate: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  prescribed: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  setTable: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  setNumber: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  setValue: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  dim: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  chart: {
    gap: spacing.s,
  },
  chartLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
