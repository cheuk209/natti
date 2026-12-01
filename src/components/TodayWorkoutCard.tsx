import { Pressable, StyleSheet, Text, View } from 'react-native';
import { INTENSITY_RULES, trainingTypeForModality } from '@/lib/intensity';
import type { ProgrammeDayWithPrescriptions } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

function formatTarget(p: ProgrammeDayWithPrescriptions['prescriptions'][number]): string {
  if (p.time_sec != null) {
    const mins = Math.floor(p.time_sec / 60);
    const secs = p.time_sec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  const reps =
    p.rep_min != null || p.rep_max != null
      ? `${p.rep_min ?? ''}–${p.rep_max ?? ''} reps`
      : '';
  const load =
    p.assistance_kg != null
      ? ` @ ${p.assistance_kg}kg assist`
      : p.weight_kg != null
        ? ` @ ${p.weight_kg}kg`
        : '';
  return `${reps}${load}`.trim();
}

export function TodayWorkoutCard({
  day,
  starting,
  onStart,
  onLogRun,
}: {
  day: ProgrammeDayWithPrescriptions | null;
  starting?: boolean;
  onStart: (day: ProgrammeDayWithPrescriptions) => void;
  onLogRun: () => void;
}) {
  if (!day) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Rest day</Text>
        <Text style={styles.subtitle}>No workout scheduled today.</Text>
        <Pressable style={styles.secondaryButton} onPress={onLogRun}>
          <Text style={styles.secondaryButtonText}>Log a run</Text>
        </Pressable>
      </View>
    );
  }

  const trainingType = day.modality ? trainingTypeForModality(day.modality) : null;
  const guidance = trainingType ? INTENSITY_RULES[trainingType].guidance : null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{day.label}</Text>
      {day.modality && (
        <Text style={styles.modalityLabel}>
          {day.modality[0].toUpperCase() + day.modality.slice(1)}
        </Text>
      )}
      {guidance && <Text style={styles.subtitle}>{guidance}</Text>}
      <View style={styles.summary}>
        {day.prescriptions.map((p) => (
          <View key={p.id} style={styles.exerciseRow}>
            <Text style={styles.exerciseName}>{p.exercise.name}</Text>
            <Text style={styles.exerciseTarget}>{formatTarget(p)}</Text>
          </View>
        ))}
      </View>
      <Pressable
        style={[styles.primaryButton, starting && styles.primaryButtonDisabled]}
        onPress={() => onStart(day)}
        disabled={starting}
      >
        <Text style={styles.primaryButtonText}>{starting ? 'Starting…' : 'Start workout'}</Text>
      </Pressable>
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
  subtitle: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  modalityLabel: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  summary: {
    gap: spacing.s,
  },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseName: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  exerciseTarget: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  secondaryButton: {
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: typeScale.md,
    fontWeight: '600',
  },
});
