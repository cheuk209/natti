import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { ExerciseInput } from '@/lib/repositories/exercises';
import type { Category, Equipment, Exercise, Pattern, ProgressionModel } from '@/types';

const CATEGORIES: Category[] = ['push', 'pull', 'legs', 'core', 'mobility', 'cardio', 'full_body'];
const EQUIPMENT: Equipment[] = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'assisted', 'band', 'none', 'medicine_ball', 'kettlebell'];
const PATTERNS: Pattern[] = [
  'horizontal_push',
  'vertical_push',
  'horizontal_pull',
  'vertical_pull',
  'squat',
  'hinge',
  'lunge',
  'carry',
  'core',
  'mobility',
  'walk',
  'run',
  'elbow_flex',
  'elbow_ext',
  'rotation',
  'lateral_raise',
];
const MODELS: ProgressionModel[] = ['double', 'assisted', 'fixed', 'weight', 'test_max', 'time_distance', 'manual'];
const MUSCLES = ['chest', 'back', 'shoulders', 'triceps', 'biceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'grip', 'hips', 'traps'];

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable style={styles.select} onPress={() => setOpen(true)}>
        <Text style={styles.selectText}>{value}</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <ScrollView contentContainerStyle={styles.sheetList}>
              {options.map((o) => (
                <Pressable
                  key={o}
                  style={styles.sheetRow}
                  onPress={() => {
                    onChange(o);
                    setOpen(false);
                  }}
                >
                  <Text style={styles.sheetRowText}>{o}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function ExerciseEditorSheet({
  initial,
  onSave,
  onClose,
  title,
}: {
  initial: Exercise | null;
  onSave: (input: ExerciseInput) => Promise<void>;
  onClose: () => void;
  title?: string;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'push');
  const [equipment, setEquipment] = useState<Equipment>(initial?.equipment ?? 'barbell');
  const [pattern, setPattern] = useState<Pattern>(initial?.pattern ?? 'horizontal_push');
  const [model, setModel] = useState<ProgressionModel>(initial?.progression_model ?? 'double');
  const [units, setUnits] = useState(initial?.units ?? 'kg');
  const [muscles, setMuscles] = useState<string[]>(initial?.primary_muscles ?? []);

  const toggleMuscle = (m: string) => {
    setMuscles((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const save = async () => {
    if (!name.trim()) return;
    await onSave({
      name: name.trim(),
      category,
      equipment,
      pattern,
      primary_muscles: muscles,
      progression_model: model,
      units,
    });
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView style={styles.editorSheet} contentContainerStyle={styles.editorContent}>
          <Text style={styles.title}>{title ?? (initial ? 'Edit exercise' : 'New exercise')}</Text>

          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={colors.textDim} style={styles.input} />

          <SelectField label="Category" value={category} options={CATEGORIES} onChange={setCategory} />
          <SelectField label="Equipment" value={equipment} options={EQUIPMENT} onChange={setEquipment} />
          <SelectField label="Pattern" value={pattern} options={PATTERNS} onChange={setPattern} />
          <SelectField label="Progression model" value={model} options={MODELS} onChange={setModel} />

          <Text style={styles.fieldLabel}>Units</Text>
          <TextInput value={units} onChangeText={setUnits} placeholder="kg" placeholderTextColor={colors.textDim} style={styles.input} />

          <Text style={styles.fieldLabel}>Primary muscles</Text>
          <View style={styles.muscles}>
            {MUSCLES.map((m) => {
              const active = muscles.includes(m);
              return (
                <Pressable
                  key={m}
                  onPress={() => toggleMuscle(m)}
                  style={[styles.muscle, active && styles.muscleActive]}
                >
                  <Text style={[styles.muscleText, active && styles.muscleTextActive]}>{m}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable style={styles.save} onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
          <Pressable onPress={onClose}>
            <Text style={styles.cancel}>Cancel</Text>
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
    maxHeight: '60%',
  },
  sheetList: {
    padding: spacing.l,
    gap: spacing.s,
  },
  sheetRow: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
  },
  sheetRowText: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  editorSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    maxHeight: '90%',
  },
  editorContent: {
    padding: spacing.xl,
    gap: spacing.s,
  },
  title: {
    color: colors.text,
    fontSize: typeScale.lg,
    fontWeight: '700',
    marginBottom: spacing.s,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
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
  select: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
  },
  selectText: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  muscles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  muscle: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
  },
  muscleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  muscleText: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  muscleTextActive: {
    color: colors.bg,
  },
  save: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    padding: spacing.l,
    alignItems: 'center',
    marginTop: spacing.m,
  },
  saveText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  cancel: {
    color: colors.textDim,
    fontSize: typeScale.sm,
    textAlign: 'center',
    padding: spacing.m,
  },
});
