import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useDb } from '@/lib/dbProvider';
import { useProgramme } from '@/hooks/useProgramme';
import { createExercise, listExercises, type ExerciseInput } from '@/lib/repositories/exercises';
import { emit } from '@/lib/bus';
import { ExerciseEditorSheet } from '@/components/ExerciseEditorSheet';
import { defaultRirTarget, INTENSITY_RULES, trainingTypeForModality } from '@/lib/intensity';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { DayModality, Exercise, ProgrammeSaveInput, ProgressionConfig } from '@/types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MODALITIES: DayModality[] = ['strength', 'ballistic', 'hypertrophy', 'conditioning'];

interface PrescriptionForm {
  key: string;
  exercise_id: string;
  sets: string;
  rep_min: string;
  rep_max: string;
  weight_kg: string;
  assistance_kg: string;
  time_sec: string;
  timed: boolean;
  incrementKg: string;
  rirTarget: string;
  assistDecrementKg: string;
  testEveryDays: string;
  restSec: string;
}

interface DayForm {
  key: string;
  day_of_week: number;
  label: string;
  modality: DayModality | null;
  prescriptions: PrescriptionForm[];
}

function numOrNull(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function numOrUndefined(s: string): number | undefined {
  const n = numOrNull(s);
  return n == null ? undefined : n;
}

function makePrescription(exerciseId: string): PrescriptionForm {
  return {
    key: `p-${Math.random().toString(36).slice(2)}`,
    exercise_id: exerciseId,
    sets: '',
    rep_min: '',
    rep_max: '',
    weight_kg: '',
    assistance_kg: '',
    time_sec: '',
    timed: false,
    incrementKg: '',
    rirTarget: '',
    assistDecrementKg: '',
    testEveryDays: '',
    restSec: '',
  };
}

function Field({
  label,
  value,
  onChange,
  keyboardType = 'numbers-and-punctuation',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  keyboardType?: 'numbers-and-punctuation' | 'decimal-pad';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        placeholder="-"
        placeholderTextColor={colors.textDim}
        style={styles.fieldInput}
      />
    </View>
  );
}

export default function ProgrammeScreen() {
  const db = useDb();
  const { tree, save } = useProgramme();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [name, setName] = useState('');
  const [days, setDays] = useState<DayForm[]>([]);
  const [picker, setPicker] = useState<{ dayKey: string; pKey: string } | null>(null);
  const [createTarget, setCreateTarget] = useState<{ dayKey: string; pKey: string } | null>(null);
  const [search, setSearch] = useState('');
  const initialized = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void listExercises(db).then((result) => {
      if (!cancelled) setExercises(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db]);

  useEffect(() => {
    if (!tree || initialized.current) return;
    initialized.current = true;
    setName(tree.programme.name);
    setDays(
      tree.days.map((d) => ({
        key: d.id,
        day_of_week: d.day_of_week,
        label: d.label,
        modality: d.modality ?? null,
        prescriptions: d.prescriptions.map((p) => {
          const cfg = p.progression_config;
          return {
            key: p.id,
            exercise_id: p.exercise_id,
            sets: cfg.sets?.toString() ?? '',
            rep_min: p.rep_min?.toString() ?? '',
            rep_max: p.rep_max?.toString() ?? '',
            weight_kg: p.weight_kg?.toString() ?? '',
            assistance_kg: p.assistance_kg?.toString() ?? '',
            time_sec: p.time_sec?.toString() ?? '',
            timed: p.time_sec != null,
            incrementKg: cfg.incrementKg?.toString() ?? '',
            rirTarget: cfg.rirTarget?.toString() ?? '',
            assistDecrementKg: cfg.assistDecrementKg?.toString() ?? '',
            testEveryDays: cfg.testEveryDays?.toString() ?? '',
            restSec: cfg.restSec?.toString() ?? '',
          };
        }),
      })),
    );
  }, [tree]);

  const updateDay = (dayKey: string, patch: Partial<DayForm>) => {
    setDays((prev) => prev.map((d) => (d.key === dayKey ? { ...d, ...patch } : d)));
  };

  const updatePrescription = (dayKey: string, pKey: string, patch: Partial<PrescriptionForm>) => {
    setDays((prev) =>
      prev.map((d) =>
        d.key === dayKey
          ? {
              ...d,
              prescriptions: d.prescriptions.map((p) => (p.key === pKey ? { ...p, ...patch } : p)),
            }
          : d,
      ),
    );
  };

  const addDay = () => {
    if (exercises.length === 0) {
      Alert.alert('No exercises', 'Add exercises in the library before building a programme.');
      return;
    }
    const used = new Set(days.map((d) => d.day_of_week));
    const free = WEEKDAYS.findIndex((_, i) => !used.has(i));
    if (free === -1) return;
    const firstExercise = exercises[0]?.id ?? '';
    setDays((prev) =>
      [...prev, { key: `d-${Math.random().toString(36).slice(2)}`, day_of_week: free, label: 'Day', modality: null, prescriptions: [makePrescription(firstExercise)] }].sort(
        (a, b) => a.day_of_week - b.day_of_week,
      ),
    );
  };

  const addPrescription = (dayKey: string) => {
    if (exercises.length === 0) {
      Alert.alert('No exercises', 'Add exercises in the library before building a programme.');
      return;
    }
    const firstExercise = exercises[0]?.id ?? '';
    setDays((prev) =>
      prev.map((d) =>
        d.key === dayKey
          ? { ...d, prescriptions: [...d.prescriptions, makePrescription(firstExercise)] }
          : d,
      ),
    );
  };

  const removePrescription = (dayKey: string, pKey: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.key === dayKey ? { ...d, prescriptions: d.prescriptions.filter((p) => p.key !== pKey) } : d,
      ),
    );
  };

  const removeDay = (dayKey: string) => {
    setDays((prev) => prev.filter((d) => d.key !== dayKey));
  };

  const setDayModality = (dayKey: string, modality: DayModality | null) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.key !== dayKey) return d;
        const dRir = defaultRirTarget(modality);
        const prescriptions =
          dRir != null
            ? d.prescriptions.map((p) => (p.rirTarget.trim() === '' ? { ...p, rirTarget: String(dRir) } : p))
            : d.prescriptions;
        return { ...d, modality, prescriptions };
      }),
    );
  };

  const setDayOfWeek = (dayKey: string, dow: number) => {
    setDays((prev) => {
      const target = prev.find((d) => d.key === dayKey);
      if (!target || target.day_of_week === dow) return prev;
      const next = prev.map((d) => {
        if (d.key === dayKey) return { ...d, day_of_week: dow };
        if (d.day_of_week === dow) return { ...d, day_of_week: target.day_of_week };
        return d;
      });
      return [...next].sort((a, b) => a.day_of_week - b.day_of_week);
    });
  };

  const handleSave = async () => {
    try {
      if (days.some((d) => d.prescriptions.some((p) => !p.exercise_id))) {
        Alert.alert('Choose exercises', 'Each exercise row needs a selected exercise before saving.');
        return;
      }
      const input: ProgrammeSaveInput = {
        name: name.trim() || 'Programme',
        days: days
          .filter((d) => d.prescriptions.length > 0)
          .map((d) => ({
            day_of_week: d.day_of_week,
            label: d.label.trim() || WEEKDAYS[d.day_of_week],
            modality: d.modality,
            prescriptions: d.prescriptions.map((p) => {
              const cfg: ProgressionConfig = {};
              const sets = numOrUndefined(p.sets);
              const incrementKg = numOrUndefined(p.incrementKg);
              const rirTarget = numOrUndefined(p.rirTarget);
              const assistDecrementKg = numOrUndefined(p.assistDecrementKg);
              const testEveryDays = numOrUndefined(p.testEveryDays);
              const restSec = numOrUndefined(p.restSec);
              if (sets != null) cfg.sets = sets;
              if (incrementKg != null) cfg.incrementKg = incrementKg;
              if (rirTarget != null) cfg.rirTarget = rirTarget;
              if (assistDecrementKg != null) cfg.assistDecrementKg = assistDecrementKg;
              if (testEveryDays != null) cfg.testEveryDays = testEveryDays;
              if (restSec != null) cfg.restSec = restSec;

              return {
                exercise_id: p.exercise_id,
                progression_config: cfg,
                rep_min: p.timed ? null : numOrNull(p.rep_min),
                rep_max: p.timed ? null : numOrNull(p.rep_max),
                weight_kg: p.timed ? null : numOrNull(p.weight_kg),
                assistance_kg: p.timed ? null : numOrNull(p.assistance_kg),
                time_sec: p.timed ? numOrNull(p.time_sec) : null,
              };
            }),
          })),
      };
      await save(input);
      router.back();
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Could not save the programme. No changes were applied.');
    }
  };

  const filteredExercises = exercises.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreateExercise = async (input: ExerciseInput) => {
    try {
      const created = await createExercise(db, input);
      emit('data-changed');
      setExercises(await listExercises(db));
      if (createTarget) {
        updatePrescription(createTarget.dayKey, createTarget.pKey, { exercise_id: created.id });
      }
      setCreateTarget(null);
    } catch (err) {
      Alert.alert('Could not add exercise', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <Field label="Programme name" value={name} onChange={setName} />

        {days.map((day, idx) => (
          <View key={day.key} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayName}>Day {idx + 1}</Text>
              <Pressable onPress={() => removeDay(day.key)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((w, i) => {
                const active = i === day.day_of_week;
                return (
                  <Pressable
                    key={w}
                    onPress={() => setDayOfWeek(day.key, i)}
                    style={[styles.weekdayChip, active && styles.weekdayChipActive]}
                  >
                    <Text style={[styles.weekdayChipText, active && styles.weekdayChipTextActive]}>{w}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={day.label}
              onChangeText={(v) => updateDay(day.key, { label: v })}
              placeholder="Day label"
              placeholderTextColor={colors.textDim}
              style={styles.input}
            />

            <View style={styles.modalityRow}>
              {MODALITIES.map((m) => {
                const active = day.modality === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setDayModality(day.key, active ? null : m)}
                    style={[styles.modalityChip, active && styles.modalityChipActive]}
                  >
                    <Text style={[styles.modalityChipText, active && styles.modalityChipTextActive]}>{m}</Text>
                  </Pressable>
                );
              })}
            </View>
            {(() => {
              const type = trainingTypeForModality(day.modality);
              return type ? <Text style={styles.modalityGuidance}>{INTENSITY_RULES[type].guidance}</Text> : null;
            })()}

            {day.prescriptions.map((p, idx) => (
              <View key={p.key} style={styles.prescription}>
                <Pressable
                  style={styles.exercisePicker}
                  onPress={() => setPicker({ dayKey: day.key, pKey: p.key })}
                >
                  <Text style={styles.exercisePickerText}>
                    {exercises.find((e) => e.id === p.exercise_id)?.name ?? 'Choose exercise'}
                  </Text>
                </Pressable>

                <View style={styles.row}>
                  <Field label="Sets" value={p.sets} onChange={(v) => updatePrescription(day.key, p.key, { sets: v })} />
                  <Pressable
                    style={[styles.toggle, p.timed && styles.toggleActive]}
                    onPress={() => updatePrescription(day.key, p.key, { timed: !p.timed })}
                  >
                    <Text style={[styles.toggleText, p.timed && styles.toggleTextActive]}>Timed</Text>
                  </Pressable>
                </View>

                {p.timed ? (
                  <Field
                    label="Time (sec)"
                    value={p.time_sec}
                    onChange={(v) => updatePrescription(day.key, p.key, { time_sec: v })}
                  />
                ) : (
                  <View style={styles.row}>
                    <Field label="Rep min" value={p.rep_min} onChange={(v) => updatePrescription(day.key, p.key, { rep_min: v })} />
                    <Field label="Rep max" value={p.rep_max} onChange={(v) => updatePrescription(day.key, p.key, { rep_max: v })} />
                  </View>
                )}

                <View style={styles.row}>
                  <Field label="Weight kg" value={p.weight_kg} onChange={(v) => updatePrescription(day.key, p.key, { weight_kg: v })} />
                  <Field label="Assist kg" value={p.assistance_kg} onChange={(v) => updatePrescription(day.key, p.key, { assistance_kg: v })} />
                </View>

                <View style={styles.row}>
                  <Field label="+kg" value={p.incrementKg} onChange={(v) => updatePrescription(day.key, p.key, { incrementKg: v })} />
                  <Field label="RIR target" value={p.rirTarget} onChange={(v) => updatePrescription(day.key, p.key, { rirTarget: v })} />
                </View>
                <View style={styles.row}>
                  <Field label="-assist kg" value={p.assistDecrementKg} onChange={(v) => updatePrescription(day.key, p.key, { assistDecrementKg: v })} />
                  <Field label="Test every days" value={p.testEveryDays} onChange={(v) => updatePrescription(day.key, p.key, { testEveryDays: v })} />
                </View>
                <Field label="Rest sec" value={p.restSec} onChange={(v) => updatePrescription(day.key, p.key, { restSec: v })} />

                <Pressable onPress={() => removePrescription(day.key, p.key)}>
                  <Text style={styles.remove}>Remove exercise {idx + 1}</Text>
                </Pressable>
              </View>
            ))}

            <Pressable style={styles.addButton} onPress={() => addPrescription(day.key)}>
              <Text style={styles.addButtonText}>+ Add exercise</Text>
            </Pressable>
          </View>
        ))}

        <Pressable style={styles.addButton} onPress={addDay}>
          <Text style={styles.addButtonText}>+ Add day</Text>
        </Pressable>

        <Pressable style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>Save programme</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={!!picker} animationType="fade" transparent onRequestClose={() => setPicker(null)}>
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Choose exercise</Text>
              <Pressable onPress={() => { setPicker(null); setSearch(''); }}>
                <Text style={styles.pickerClose}>✕</Text>
              </Pressable>
            </View>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search exercises"
              placeholderTextColor={colors.textDim}
              style={styles.input}
              autoFocus
            />
            <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
              {filteredExercises.length === 0 ? (
                <Text style={styles.pickerEmpty}>
                  No exercises match{search.trim() ? ` “${search.trim()}”` : ''}.
                </Text>
              ) : (
                filteredExercises.map((e) => (
                  <Pressable
                    key={e.id}
                    style={styles.pickerRow}
                    onPress={() => {
                      if (picker) updatePrescription(picker.dayKey, picker.pKey, { exercise_id: e.id });
                      setPicker(null);
                      setSearch('');
                    }}
                  >
                    <Text style={styles.pickerName}>{e.name}</Text>
                    <Text style={styles.pickerMeta}>
                      {e.category} · {e.equipment}
                    </Text>
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Pressable
              style={styles.pickerAdd}
              onPress={() => {
                if (picker) setCreateTarget(picker);
                setPicker(null);
                setSearch('');
              }}
            >
              <Text style={styles.pickerAddText}>+ Add new exercise</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {createTarget && (
        <ExerciseEditorSheet
          initial={null}
          title="New exercise"
          onSave={handleCreateExercise}
          onClose={() => setCreateTarget(null)}
        />
      )}
    </View>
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
  input: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.s,
    fontSize: typeScale.sm,
  },
  field: {
    flex: 1,
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  fieldInput: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.s,
    fontSize: typeScale.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  dayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.m,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayName: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  weekdayChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
  },
  weekdayChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  weekdayChipText: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontWeight: '600',
  },
  weekdayChipTextActive: {
    color: colors.bg,
  },
  modalityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  modalityChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
  },
  modalityChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalityChipText: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontWeight: '600',
  },
  modalityChipTextActive: {
    color: colors.bg,
  },
  modalityGuidance: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  prescription: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
    gap: spacing.s,
  },
  exercisePicker: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.s,
  },
  exercisePickerText: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  toggle: {
    alignSelf: 'flex-end',
    borderRadius: radius,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    marginTop: spacing.l,
  },
  toggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  toggleText: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: colors.bg,
  },
  remove: {
    color: colors.red,
    fontSize: typeScale.xs,
  },
  addButton: {
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
  },
  addButtonText: {
    color: colors.primary,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: colors.green,
    borderRadius: radius,
    padding: spacing.l,
    alignItems: 'center',
  },
  saveText: {
    color: colors.bg,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: spacing.l,
  },
  pickerSheet: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    maxHeight: '70%',
    padding: spacing.l,
    gap: spacing.m,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTitle: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
  },
  pickerClose: {
    color: colors.textDim,
    fontSize: typeScale.md,
    paddingHorizontal: spacing.s,
  },
  pickerList: {
    gap: spacing.s,
  },
  pickerEmpty: {
    color: colors.textDim,
    fontSize: typeScale.sm,
    textAlign: 'center',
    padding: spacing.xl,
  },
  pickerAdd: {
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius,
    padding: spacing.m,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  pickerAddText: {
    color: colors.primary,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  pickerRow: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
    gap: spacing.xs,
  },
  pickerName: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  pickerMeta: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
});
