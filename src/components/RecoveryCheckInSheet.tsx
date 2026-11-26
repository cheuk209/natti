import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { RecoveryInput } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

interface Props {
  visible: boolean;
  onSubmit: (input: RecoveryInput) => void;
}

function ScalePicker({
  label,
  value,
  minLabel,
  maxLabel,
  onChange,
}: {
  label: string;
  value: number;
  minLabel: string;
  maxLabel: string;
  onChange: (value: number) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.scaleRow}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n === value;
          return (
            <Pressable
              key={n}
              onPress={() => onChange(n)}
              style={[styles.scaleCell, active && styles.scaleCellActive]}
            >
              <Text style={[styles.scaleText, active && styles.scaleTextActive]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.scaleCaptionRow}>
        <Text style={styles.caption}>{minLabel}</Text>
        <Text style={styles.caption}>{maxLabel}</Text>
      </View>
    </View>
  );
}

export function RecoveryCheckInSheet({ visible, onSubmit }: Props) {
  const [energy, setEnergy] = useState(3);
  const [soreness, setSoreness] = useState(3);
  const [sleepHours, setSleepHours] = useState('');
  const [feltHard, setFeltHard] = useState(false);

  const submit = () => {
    const parsed = Number.parseFloat(sleepHours);
    const sleep = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    onSubmit({
      energy,
      soreness,
      sleepHours: sleep,
      lastSessionFeltHard: feltHard,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.sheetContent}>
          <Text style={styles.title}>How are you recovering?</Text>

          <ScalePicker
            label="Energy"
            value={energy}
            minLabel="Exhausted"
            maxLabel="Full"
            onChange={setEnergy}
          />
          <ScalePicker
            label="Soreness"
            value={soreness}
            minLabel="None"
            maxLabel="Very sore"
            onChange={setSoreness}
          />

          <View style={styles.field}>
            <Text style={styles.label}>Sleep (hours, optional)</Text>
            <TextInput
              value={sleepHours}
              onChangeText={setSleepHours}
              keyboardType="decimal-pad"
              placeholder="e.g. 7.5"
              placeholderTextColor={colors.textDim}
              style={styles.input}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.label}>Last session felt hard</Text>
            <Switch value={feltHard} onValueChange={setFeltHard} />
          </View>

          <Pressable style={styles.submit} onPress={submit}>
            <Text style={styles.submitText}>Save check-in</Text>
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
  sheetContent: {
    padding: spacing.xl,
    gap: spacing.l,
  },
  title: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '700',
  },
  field: {
    gap: spacing.s,
  },
  label: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  scaleRow: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  scaleCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderRadius: radius,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scaleCellActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  scaleText: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '600',
  },
  scaleTextActive: {
    color: colors.bg,
  },
  scaleCaptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  caption: {
    color: colors.textDim,
    fontSize: typeScale.xs,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: spacing.l,
    alignItems: 'center',
    marginTop: spacing.s,
  },
  submitText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
});
