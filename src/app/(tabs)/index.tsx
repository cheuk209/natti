import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useDb } from '@/lib/dbProvider';
import { emit } from '@/lib/bus';
import { evaluateRecovery } from '@/lib/engines/recovery';
import { upsertCheckin } from '@/lib/repositories/recovery';
import { useToday } from '@/hooks/useToday';
import { useProgress } from '@/hooks/useProgress';
import { useWorkoutSession } from '@/hooks/useWorkoutSession';
import { GoalProgressCard } from '@/components/GoalProgressCard';
import { RecoveryCard } from '@/components/RecoveryCard';
import { RecoveryCheckInSheet } from '@/components/RecoveryCheckInSheet';
import { TodayWorkoutCard } from '@/components/TodayWorkoutCard';
import { colors, spacing } from '@/theme';
import type { ProgrammeDayWithPrescriptions, RecoveryInput } from '@/types';

export default function TodayScreen() {
  const db = useDb();
  const today = useToday();
  const progress = useProgress();
  const { start } = useWorkoutSession();
  const [starting, setStarting] = useState(false);

  const signal = today?.checkin
    ? evaluateRecovery({
        energy: today.checkin.energy,
        soreness: today.checkin.soreness,
        sleepHours: today.checkin.sleep_hours,
        lastSessionFeltHard: today.checkin.last_session_felt_hard === 1,
        recentVolumeTrend: today.trend,
        consecutiveLowEnergy: today.consecutiveLowEnergy,
      })
    : null;

  const handleCheckIn = async (input: RecoveryInput) => {
    if (!today) return;
    await upsertCheckin(db, today.today, input);
    emit('data-changed');
  };

  const handleStart = async (day: ProgrammeDayWithPrescriptions) => {
    if (starting) return;
    setStarting(true);
    try {
      const id = await start(day);
      router.push({ pathname: '/workout/[sessionId]', params: { sessionId: id } });
    } catch (err) {
      Alert.alert('Could not start workout', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setStarting(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {signal && <RecoveryCard signal={signal} />}

      <TodayWorkoutCard
        day={today?.todayDay ?? null}
        starting={starting}
        onStart={handleStart}
        onLogRun={() => router.push('/train')}
      />

      <GoalProgressCard goals={progress?.goals.slice(0, 3) ?? []} />

      <RecoveryCheckInSheet visible={!!today && !today.checkin} onSubmit={handleCheckIn} />
      <View style={styles.spacer} />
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
  spacer: {
    height: spacing.xl,
  },
});
