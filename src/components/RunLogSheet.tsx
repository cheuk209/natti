import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { todayLocal } from '@/lib/dates';
import { INTENSITY_RULES, trainingTypeForRun } from '@/lib/intensity';
import type { RunType } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

function parseMmSs(value: string): number | null {
  const match = value.trim().match(/^(\d{1,3}):([0-5]\d)$/);
  if (!match) return null;
  const mins = Number(match[1]);
  const secs = Number(match[2]);
  return mins * 60 + secs;
}

function isValidDate(value: string): boolean {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export interface RunLogInput {
  date: string;
  run_type: RunType;
  duration_sec: number;
  distance_m: number | null;
  notes: string | null;
}

export function RunLogSheet({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: RunLogInput) => void;
}) {
  const [date, setDate] = useState(todayLocal());
  const [runType, setRunType] = useState<RunType>('easy');
  const [duration, setDuration] = useState('30:00');
  const [distance, setDistance] = useState('');
  const [notes, setNotes] = useState('');

  const submit = () => {
    if (!isValidDate(date)) return;
    const durationSec = parseMmSs(duration);
    if (durationSec == null || durationSec <= 0) return;
    const distanceNum = Number.parseFloat(distance);
    onSubmit({
      date,
      run_type: runType,
      duration_sec: durationSec,
      distance_m: Number.isFinite(distanceNum) && distanceNum > 0 ? distanceNum : null,
      notes: notes.trim() || null,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Log a run</Text>
            <Pressable onPress={onClose}>
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Date</Text>
          <TextInput
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Type</Text>
          <View style={styles.segment}>
            {(['easy', 'interval'] as RunType[]).map((t) => (
              <Pressable
                key={t}
                onPress={() => setRunType(t)}
                style={[styles.segmentCell, runType === t && styles.segmentCellActive]}
              >
                <Text style={[styles.segmentText, runType === t && styles.segmentTextActive]}>
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.guidance}>{INTENSITY_RULES[trainingTypeForRun(runType)].guidance}</Text>

          <Text style={styles.label}>Duration (mm:ss)</Text>
          <TextInput
            value={duration}
            onChangeText={setDuration}
            keyboardType="numbers-and-punctuation"
            placeholder="30:00"
            placeholderTextColor={colors.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Distance (m, optional)</Text>
          <TextInput
            value={distance}
            onChangeText={setDistance}
            keyboardType="decimal-pad"
            placeholder="5000"
            placeholderTextColor={colors.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="How did it feel?"
            placeholderTextColor={colors.textDim}
            style={[styles.input, styles.notes]}
            multiline
          />

          <Pressable style={styles.submit} onPress={submit}>
            <Text style={styles.submitText}>Save run</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    maxHeight: '90%',
  },
  content: {
    padding: spacing.xl,
    gap: spacing.s,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.s,
  },
  title: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '700',
  },
  close: {
    color: colors.primary,
    fontSize: typeScale.sm,
  },
  label: {
    color: colors.text,
    fontSize: typeScale.sm,
    marginTop: spacing.xs,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.m,
    fontSize: typeScale.md,
  },
  notes: {
    minHeight: 60,
  },
  segment: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  segmentCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderRadius: radius,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: colors.bg,
  },
  guidance: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: spacing.l,
    alignItems: 'center',
    marginTop: spacing.m,
  },
  submitText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
});
