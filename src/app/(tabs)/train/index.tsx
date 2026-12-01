import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { DbAdapter } from '@/lib/adapter';
import { useDb } from '@/lib/dbProvider';
import { useRefresh } from '@/hooks/useRefresh';
import { useRuns } from '@/hooks/useRuns';
import { useProgramme } from '@/hooks/useProgramme';
import { useWorkoutSession } from '@/hooks/useWorkoutSession';
import { listWorkoutSessions } from '@/lib/repositories/sessions';
import { RunLogSheet, type RunLogInput } from '@/components/RunLogSheet';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { ProgrammeDayWithPrescriptions, RunSession, WorkoutSession } from '@/types';

interface HistoryRow {
  key: string;
  kind: 'workout' | 'run';
  id: string;
  date: string;
  title: string;
  meta: string;
  sortKey: string;
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function workoutStatus(status: WorkoutSession['status']): string {
  if (status === 'in_progress') return 'In progress';
  if (status === 'abandoned') return 'Abandoned';
  return 'Completed';
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface HistoryState {
  rows: HistoryRow[];
  inProgress: WorkoutSession | null;
}

async function loadHistory(db: DbAdapter, runs: RunSession[]): Promise<HistoryState> {
  const workouts = await listWorkoutSessions(db, { limit: 50 });
  const workoutRows: HistoryRow[] = workouts.map((w) => ({
    key: `w-${w.id}`,
    kind: 'workout',
    id: w.id,
    date: w.date,
    title: 'Workout',
    meta: workoutStatus(w.status),
    sortKey: `${w.date} ${w.started_at}`,
  }));
  const runRows: HistoryRow[] = runs.map((r) => ({
    key: `r-${r.id}`,
    kind: 'run',
    id: r.id,
    date: r.date,
    title: `${r.run_type} run`,
    meta: `${formatDuration(r.duration_sec)}${r.distance_m ? ` · ${(r.distance_m / 1000).toFixed(2)} km` : ''}`,
    sortKey: `${r.date} ${r.created_at}`,
  }));
  const sorted = [...workoutRows, ...runRows].sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 50);
  const inProgress = workouts.find((w) => w.status === 'in_progress') ?? null;
  return { rows: sorted, inProgress };
}

export default function TrainScreen() {
  const db = useDb();
  const tick = useRefresh();
  const { runs, addRun } = useRuns(50);
  const { tree } = useProgramme();
  const { start } = useWorkoutSession();
  const [history, setHistory] = useState<HistoryState>({ rows: [], inProgress: null });
  const [showRunLog, setShowRunLog] = useState(false);
  const [startingDayId, setStartingDayId] = useState<string | null>(null);

  const handleStart = async (day: ProgrammeDayWithPrescriptions) => {
    if (startingDayId) return;
    setStartingDayId(day.id);
    try {
      const id = await start(day);
      router.push({ pathname: '/workout/[sessionId]', params: { sessionId: id } });
    } catch (err) {
      Alert.alert('Could not start workout', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setStartingDayId(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void loadHistory(db, runs).then((result) => {
      if (!cancelled) setHistory(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, runs, tick]);

  const rows = history.rows;
  const inProgress = history.inProgress;
  const weekDays = (tree?.days ?? []).slice().sort((a, b) => a.day_of_week - b.day_of_week);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.heading}>Train</Text>
        <View style={styles.headerActions}>
          <Pressable style={styles.ghostButton} onPress={() => router.push('/train/programme')}>
            <Text style={styles.ghostButtonText}>Programme</Text>
          </Pressable>
          <Pressable style={styles.logRun} onPress={() => setShowRunLog(true)}>
            <Text style={styles.logRunText}>Log run</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {inProgress && (
          <Pressable
            style={styles.resumeCard}
            onPress={() =>
              router.push({ pathname: '/workout/[sessionId]', params: { sessionId: inProgress.id } })
            }
          >
            <View style={styles.dayRowText}>
              <Text style={styles.dayRowTitle}>Workout in progress</Text>
              <Text style={styles.rowMeta}>Started {inProgress.date} · tap to resume and finish it</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}

        {weekDays.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>This week</Text>
            {weekDays.map((day) => (
              <View key={day.id} style={styles.dayRow}>
                <View style={styles.dayRowText}>
                  <Text style={styles.dayRowTitle}>
                    {WEEKDAYS[day.day_of_week]} · {day.label}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {day.modality ? `${day.modality[0].toUpperCase() + day.modality.slice(1)} · ` : ''}
                    {day.prescriptions.length} exercises
                  </Text>
                </View>
                <Pressable
                  style={[styles.startButton, startingDayId === day.id && styles.startButtonDisabled]}
                  onPress={() => void handleStart(day)}
                  disabled={startingDayId != null}
                >
                  <Text style={styles.startButtonText}>
                    {startingDayId === day.id ? 'Starting…' : 'Start'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>History</Text>
          {rows.length === 0 ? (
          <Text style={styles.empty}>No workouts or runs yet.</Text>
        ) : (
          rows.map((row) =>
            row.kind === 'workout' ? (
              <Pressable
                key={row.key}
                style={styles.row}
                onPress={() => router.push({ pathname: '/workout/[sessionId]', params: { sessionId: row.id } })}
              >
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowMeta}>
                    {row.date} · {row.meta}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ) : (
              <View key={row.key} style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowMeta}>
                    {row.date} · {row.meta}
                  </Text>
                </View>
              </View>
            ),
          )
        )}
        </View>
      </ScrollView>

      <RunLogSheet
        visible={showRunLog}
        onClose={() => setShowRunLog(false)}
        onSubmit={(input: RunLogInput) => {
          void addRun(input);
          setShowRunLog(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.l,
  },
  heading: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  ghostButton: {
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  ghostButtonText: {
    color: colors.primary,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  logRun: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  logRunText: {
    color: colors.bg,
    fontSize: typeScale.sm,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: spacing.l,
    paddingBottom: spacing.xl,
    gap: spacing.s,
  },
  empty: {
    color: colors.textDim,
    fontSize: typeScale.sm,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.m,
  },
  rowText: {
    flex: 1,
    gap: spacing.xs,
  },
  rowTitle: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  rowMeta: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  chevron: {
    color: colors.textDim,
    fontSize: typeScale.lg,
  },
  section: {
    gap: spacing.s,
  },
  sectionLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.m,
  },
  dayRowText: {
    flex: 1,
    gap: spacing.xs,
  },
  dayRowTitle: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
    marginLeft: spacing.s,
  },
  startButtonDisabled: {
    opacity: 0.6,
  },
  startButtonText: {
    color: colors.bg,
    fontSize: typeScale.sm,
    fontWeight: '700',
  },
});
