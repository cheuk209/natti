import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { DbAdapter } from '@/lib/adapter';
import { useDb } from '@/lib/dbProvider';
import { useRefresh } from '@/hooks/useRefresh';
import { useRuns } from '@/hooks/useRuns';
import { listWorkoutSessions } from '@/lib/repositories/sessions';
import { RunLogSheet, type RunLogInput } from '@/components/RunLogSheet';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { RunSession, WorkoutSession } from '@/types';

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

async function loadHistory(db: DbAdapter, runs: RunSession[]): Promise<HistoryRow[]> {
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
  return [...workoutRows, ...runRows].sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 50);
}

export default function TrainScreen() {
  const db = useDb();
  const tick = useRefresh();
  const { runs, addRun } = useRuns(50);
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [showRunLog, setShowRunLog] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadHistory(db, runs).then((result) => {
      if (!cancelled) setRows(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, runs, tick]);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.heading}>History</Text>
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
});
