import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { SetInput } from '@/hooks/useWorkoutSession';
import type { ExerciseSession, SetRecord } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

function num(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number.parseFloat(trimmed);
  return Number.isFinite(n) ? n : null;
}

function int(value: string): number | null {
  const n = num(value);
  return n == null ? null : Math.round(n);
}

function formatSet(s: SetRecord): string {
  if (s.duration_sec != null) {
    const m = Math.floor(s.duration_sec / 60);
    const sec = s.duration_sec % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }
  const reps = s.reps ?? '—';
  if (s.assistance_kg != null) return `${reps} @ ${s.assistance_kg}kg assist`;
  if (s.weight_kg != null) return `${reps} @ ${s.weight_kg}kg`;
  return `${reps} reps`;
}

export function SetLogger({
  exerciseSession,
  sets,
  disabled,
  onLogSet,
}: {
  exerciseSession: ExerciseSession;
  sets: SetRecord[];
  disabled: boolean;
  onLogSet: (input: SetInput) => void;
}) {
  const timed = exerciseSession.prescribed_time_sec != null;
  const [reps, setReps] = useState('');
  const [duration, setDuration] = useState('');
  const [weight, setWeight] = useState(exerciseSession.prescribed_weight_kg?.toString() ?? '');
  const [assistance, setAssistance] = useState(exerciseSession.prescribed_assistance_kg?.toString() ?? '');
  const [rir, setRir] = useState('');
  const [maxTest, setMaxTest] = useState(false);

  const log = () => {
    if (timed) {
      const durationSec = int(duration);
      if (durationSec == null || durationSec <= 0) return;
      onLogSet({
        set_number: sets.length + 1,
        reps: null,
        weight_kg: null,
        assistance_kg: null,
        duration_sec: durationSec,
        rir: null,
        is_max_rep_test: false,
      });
      setDuration('');
    } else {
      const repCount = int(reps);
      if (repCount == null || repCount <= 0) return;
      const weightKg = num(weight);
      const assistanceKg = num(assistance);
      if ((weightKg != null && weightKg < 0) || (assistanceKg != null && assistanceKg < 0)) return;
      onLogSet({
        set_number: sets.length + 1,
        reps: repCount,
        weight_kg: weightKg,
        assistance_kg: assistanceKg,
        duration_sec: null,
        rir: int(rir),
        is_max_rep_test: maxTest,
      });
      setReps('');
      setRir('');
    }
  };

  return (
    <View style={styles.wrap}>
      {sets.length > 0 && (
        <View style={styles.logged}>
          {sets.map((s) => (
            <View key={s.id} style={styles.loggedRow}>
              <Text style={styles.loggedSet}>Set {s.set_number}</Text>
              <Text style={styles.loggedValue}>
                {formatSet(s)}
                {s.rir != null ? ` · RIR ${s.rir}` : ''}
                {s.is_max_rep_test === 1 ? ' · max' : ''}
              </Text>
            </View>
          ))}
        </View>
      )}

      {!disabled && (
        <View style={styles.inputs}>
          {timed ? (
            <TextInput
              value={duration}
              onChangeText={setDuration}
              keyboardType="number-pad"
              placeholder="seconds"
              placeholderTextColor={colors.textDim}
              style={styles.input}
            />
          ) : (
            <>
              <TextInput
                value={reps}
                onChangeText={setReps}
                keyboardType="number-pad"
                placeholder="reps"
                placeholderTextColor={colors.textDim}
                style={styles.input}
              />
              <TextInput
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                placeholder="kg"
                placeholderTextColor={colors.textDim}
                style={styles.input}
              />
              <TextInput
                value={assistance}
                onChangeText={setAssistance}
                keyboardType="decimal-pad"
                placeholder="assist kg"
                placeholderTextColor={colors.textDim}
                style={styles.input}
              />
              <TextInput
                value={rir}
                onChangeText={setRir}
                keyboardType="number-pad"
                placeholder="RIR"
                placeholderTextColor={colors.textDim}
                style={styles.input}
              />
            </>
          )}

          {exerciseSession.progression_model === 'test_max' && !timed && (
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Max-rep test</Text>
              <Switch value={maxTest} onValueChange={setMaxTest} />
            </View>
          )}

          <Pressable style={styles.logButton} onPress={log}>
            <Text style={styles.logButtonText}>Log set</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.m,
  },
  logged: {
    gap: spacing.xs,
  },
  loggedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  loggedSet: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  loggedValue: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  inputs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  input: {
    flexGrow: 1,
    flexBasis: '20%',
    minWidth: 60,
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.s,
    fontSize: typeScale.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    marginTop: spacing.xs,
  },
  switchLabel: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  logButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  logButtonText: {
    color: colors.bg,
    fontSize: typeScale.sm,
    fontWeight: '700',
  },
});
