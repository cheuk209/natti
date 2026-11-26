import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typeScale } from '@/theme';

function format(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function RestTimer({
  startedAt,
  durationSec,
  onSkip,
}: {
  startedAt: number;
  durationSec: number;
  onSkip: () => void;
}) {
  const [remaining, setRemaining] = useState(durationSec);

  useEffect(() => {
    const update = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRemaining(Math.max(0, durationSec - elapsed));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [startedAt, durationSec]);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Rest</Text>
      <Text style={styles.time}>{format(remaining)}</Text>
      <Pressable style={styles.skip} onPress={onSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
  },
  label: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  time: {
    color: colors.text,
    fontSize: typeScale.xl,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  skip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  skipText: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
});
