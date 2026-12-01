import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import type { DbAdapter } from '@/lib/adapter';
import { nowEpochMs } from '@/lib/dates';
import { useDb } from '@/lib/dbProvider';
import { useRefresh } from '@/hooks/useRefresh';
import { useWorkoutSession, type SetInput } from '@/hooks/useWorkoutSession';
import {
  getExerciseSessionsByWorkout,
  getSetRecordsByWorkout,
  getWorkoutSession,
  listAllExerciseHistory,
} from '@/lib/repositories/sessions';
import { listExercises } from '@/lib/repositories/exercises';
import { getProgrammeDay } from '@/lib/repositories/programmes';
import { INTENSITY_RULES, trainingTypeForModality } from '@/lib/intensity';
import { evaluateProgression } from '@/lib/engines/progression';
import { ProgressionHint } from '@/components/ProgressionHint';
import { RestTimer } from '@/components/RestTimer';
import { SetLogger } from '@/components/SetLogger';
import { SubstituteSheet } from '@/components/SubstituteSheet';
import { colors, radius, spacing, typeScale } from '@/theme';
import type {
  DayModality,
  Exercise,
  ExerciseHistoryEntry,
  ExerciseSession,
  ProgressionPrescription,
  SetRecord,
  WorkoutSession,
} from '@/types';

interface ExerciseView {
  session: ExerciseSession;
  sets: SetRecord[];
  history: ExerciseHistoryEntry[];
}

interface WorkoutView {
  workout: WorkoutSession;
  exercises: ExerciseView[];
  dayModality: DayModality | null;
}

function toPrescription(es: ExerciseSession): ProgressionPrescription {
  return {
    progression_config: es.prescribed_progression_config ?? {},
    rep_min: es.prescribed_rep_min,
    rep_max: es.prescribed_rep_max,
    weight_kg: es.prescribed_weight_kg,
    assistance_kg: es.prescribed_assistance_kg,
    time_sec: es.prescribed_time_sec,
    progression_model: es.progression_model,
    prescribed_sets: es.prescribed_sets,
  };
}

function formatTarget(es: ExerciseSession): string {
  const sets = `${es.prescribed_sets}×`;
  if (es.prescribed_time_sec != null) {
    const m = Math.floor(es.prescribed_time_sec / 60);
    const s = es.prescribed_time_sec % 60;
    return `${sets} ${m}:${s.toString().padStart(2, '0')}`;
  }
  const reps =
    es.prescribed_rep_min != null || es.prescribed_rep_max != null
      ? `${es.prescribed_rep_min ?? ''}–${es.prescribed_rep_max ?? ''} reps`
      : '';
  const load =
    es.prescribed_assistance_kg != null
      ? ` @ ${es.prescribed_assistance_kg}kg assist`
      : es.prescribed_weight_kg != null
        ? ` @ ${es.prescribed_weight_kg}kg`
        : '';
  return `${sets} ${reps}${load}`.trim();
}

async function loadWorkout(db: DbAdapter, sessionId: string): Promise<WorkoutView | null> {
  const workout = await getWorkoutSession(db, sessionId);
  if (!workout) return null;

  let dayModality: DayModality | null = null;
  if (workout.programme_day_id) {
    const day = await getProgrammeDay(db, workout.programme_day_id);
    dayModality = day?.modality ?? null;
  }

  const [esList, allSets, allHistory] = await Promise.all([
    getExerciseSessionsByWorkout(db, sessionId),
    getSetRecordsByWorkout(db, sessionId),
    listAllExerciseHistory(db),
  ]);

  const setsByEs = new Map<string, SetRecord[]>();
  for (const s of allSets) {
    const list = setsByEs.get(s.exercise_session_id) ?? [];
    list.push(s);
    setsByEs.set(s.exercise_session_id, list);
  }

  const exercises: ExerciseView[] = esList.map((es) => ({
    session: es,
    sets: setsByEs.get(es.id) ?? [],
    history: allHistory.filter(
      (e) => e.session.workout_session_id !== sessionId && e.session.exercise_id === es.exercise_id,
    ),
  }));

  return { workout, exercises, dayModality };
}

export default function WorkoutScreen() {
  useKeepAwake();
  const db = useDb();
  const tick = useRefresh();
  const params = useLocalSearchParams<{ sessionId: string }>();
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;
  const { logSet, complete, abandon, deleteSession, addSubstituteExercise } = useWorkoutSession();

  const [view, setView] = useState<WorkoutView | null>(null);
  const [rest, setRest] = useState<{ startedAt: number; durationSec: number } | null>(null);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [substituteTarget, setSubstituteTarget] = useState<Exercise | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    void loadWorkout(db, sessionId).then((result) => {
      if (!cancelled) setView(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, sessionId, tick]);

  useEffect(() => {
    let cancelled = false;
    void listExercises(db).then((result) => {
      if (!cancelled) setAllExercises(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick]);

  if (!view) {
    return (
      <View style={styles.centered}>
        <Text style={styles.dim}>Loading workout…</Text>
      </View>
    );
  }

  const readOnly = view.workout.status !== 'in_progress';

  const handleLogSet = async (es: ExerciseSession, input: SetInput) => {
    await logSet(es.id, input);
    const restSec = es.prescribed_progression_config?.restSec ?? 90;
    setRest({ startedAt: nowEpochMs(), durationSec: restSec });
  };

  const handleComplete = async () => {
    await complete(view.workout.id);
    router.back();
  };

  const handleAbandon = async () => {
    await abandon(view.workout.id);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Delete session?', 'This removes the session and all of its sets.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await deleteSession(view.workout.id);
            router.back();
          })();
        },
      },
    ]);
  };

  return (
    <>
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {readOnly && (
        <Text style={styles.statusBanner}>
          {view.workout.status === 'completed' ? 'Completed' : 'Abandoned'} session
        </Text>
      )}

      {(() => {
        const type = trainingTypeForModality(view.dayModality);
        const guidance = type ? INTENSITY_RULES[type].guidance : null;
        return guidance ? <Text style={styles.dayGuidance}>{guidance}</Text> : null;
      })()}

      {rest && !readOnly && (
        <RestTimer startedAt={rest.startedAt} durationSec={rest.durationSec} onSkip={() => setRest(null)} />
      )}

      {view.exercises.map((ex) => {
        const currentEntry: ExerciseHistoryEntry = {
          session: ex.session,
          sets: ex.sets,
          date: view.workout.date,
        };
        const recommendation = evaluateProgression(toPrescription(ex.session), [
          currentEntry,
          ...ex.history,
        ]);

        return (
          <View key={ex.session.id} style={styles.card}>
            <View style={styles.cardHeader}>
              {ex.session.exercise_id != null ? (
                <Pressable onPress={() => router.push(`/exercise/${ex.session.exercise_id}`)}>
                  <Text style={styles.exerciseName}>{ex.session.exercise_name}</Text>
                </Pressable>
              ) : (
                <Text style={styles.exerciseName}>{ex.session.exercise_name}</Text>
              )}
              <Text style={styles.target}>{formatTarget(ex.session)}</Text>
            </View>
            <SetLogger
              exerciseSession={ex.session}
              sets={ex.sets}
              disabled={readOnly}
              onLogSet={(input) => handleLogSet(ex.session, input)}
            />
            <ProgressionHint recommendation={recommendation} />
            {!readOnly && allExercises.some((e) => e.id === ex.session.exercise_id) && (
              <Pressable
                style={styles.substituteButton}
                onPress={() => setSubstituteTarget(allExercises.find((e) => e.id === ex.session.exercise_id) ?? null)}
              >
                <Text style={styles.substituteText}>Substitute exercise</Text>
              </Pressable>
            )}
          </View>
        );
      })}

      {!readOnly && (
        <View style={styles.actions}>
          <Pressable style={styles.completeButton} onPress={handleComplete}>
            <Text style={styles.completeText}>Complete workout</Text>
          </Pressable>
          <Pressable style={styles.ghostButton} onPress={handleAbandon}>
            <Text style={styles.ghostText}>Abandon</Text>
          </Pressable>
          <Pressable style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteText}>Delete session</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
    {substituteTarget && (
      <SubstituteSheet
        visible
        current={substituteTarget}
        all={allExercises}
        onSelect={(exercise) => {
          void addSubstituteExercise(view.workout.id, exercise);
        }}
        onClose={() => setSubstituteTarget(null)}
      />
    )}
    </>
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
  dim: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  statusBanner: {
    color: colors.textDim,
    fontSize: typeScale.sm,
    textAlign: 'center',
  },
  dayGuidance: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.m,
  },
  cardHeader: {
    gap: spacing.xs,
  },
  exerciseName: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  target: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  actions: {
    gap: spacing.s,
  },
  completeButton: {
    backgroundColor: colors.green,
    borderRadius: radius,
    padding: spacing.l,
    alignItems: 'center',
  },
  completeText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  ghostButton: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
  },
  ghostText: {
    color: colors.text,
    fontSize: typeScale.md,
  },
  deleteButton: {
    borderColor: colors.red,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
  },
  deleteText: {
    color: colors.red,
    fontSize: typeScale.md,
  },
  substituteButton: {
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.s,
    alignItems: 'center',
  },
  substituteText: {
    color: colors.primary,
    fontSize: typeScale.sm,
  },
});
