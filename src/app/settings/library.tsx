import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useDb } from '@/lib/dbProvider';
import {
  createExercise,
  deleteExercise,
  listExercises,
  updateExercise,
  type ExerciseInput,
} from '@/lib/repositories/exercises';
import { useRefresh } from '@/hooks/useRefresh';
import { emit } from '@/lib/bus';
import { ExerciseEditorSheet } from '@/components/ExerciseEditorSheet';
import { colors, radius, spacing, typeScale } from '@/theme';
import type { Exercise } from '@/types';

export default function LibraryScreen() {
  const db = useDb();
  const tick = useRefresh();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<{ mode: 'create' } | { mode: 'edit'; exercise: Exercise } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void listExercises(db).then((result) => {
      if (!cancelled) setExercises(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick]);

  const filtered = exercises.filter((e) => {
    const q = search.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.equipment.toLowerCase().includes(q) ||
      e.pattern.toLowerCase().includes(q)
    );
  });

  const handleSave = async (input: ExerciseInput) => {
    try {
      if (editor?.mode === 'edit') {
        await updateExercise(db, editor.exercise.id, input);
      } else {
        await createExercise(db, input);
      }
      emit('data-changed');
      setEditor(null);
    } catch (err) {
      Alert.alert('Save failed', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleDelete = (exercise: Exercise) => {
    Alert.alert('Delete exercise?', exercise.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteExercise(db, exercise.id);
              emit('data-changed');
            } catch (err) {
              Alert.alert('Cannot delete', err instanceof Error ? err.message : 'Unknown error');
            }
          })();
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, category, equipment, pattern"
          placeholderTextColor={colors.textDim}
          style={styles.search}
        />
        <Pressable style={styles.newButton} onPress={() => setEditor({ mode: 'create' })}>
          <Text style={styles.newButtonText}>New</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {filtered.map((e) => (
          <View key={e.id} style={styles.row}>
            <Pressable style={styles.rowText} onPress={() => router.push(`/exercise/${e.id}`)}>
              <Text style={styles.name}>{e.name}</Text>
              <Text style={styles.meta}>
                {e.category} · {e.equipment} · {e.pattern}
              </Text>
            </Pressable>
            <Pressable onPress={() => setEditor({ mode: 'edit', exercise: e })}>
              <Text style={styles.edit}>Edit</Text>
            </Pressable>
            <Pressable onPress={() => handleDelete(e)}>
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
          </View>
        ))}
        {filtered.length === 0 && <Text style={styles.empty}>No exercises match.</Text>}
      </ScrollView>

      {editor && (
        <ExerciseEditorSheet
          key={editor.mode === 'edit' ? editor.exercise.id : 'new'}
          initial={editor.mode === 'edit' ? editor.exercise : null}
          onSave={handleSave}
          onClose={() => setEditor(null)}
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
  header: {
    flexDirection: 'row',
    gap: spacing.s,
    padding: spacing.l,
  },
  search: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.s,
    fontSize: typeScale.sm,
  },
  newButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    justifyContent: 'center',
  },
  newButtonText: {
    color: colors.bg,
    fontSize: typeScale.sm,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: spacing.l,
    paddingBottom: spacing.xl,
    gap: spacing.s,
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
  name: {
    color: colors.text,
    fontSize: typeScale.sm,
    fontWeight: '600',
  },
  meta: {
    color: colors.textDim,
    fontSize: typeScale.xs,
  },
  edit: {
    color: colors.primary,
    fontSize: typeScale.xs,
    marginLeft: spacing.m,
  },
  delete: {
    color: colors.red,
    fontSize: typeScale.xs,
    marginLeft: spacing.m,
  },
  empty: {
    color: colors.textDim,
    fontSize: typeScale.sm,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
});
