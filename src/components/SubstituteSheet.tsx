import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { suggestSubstitutes } from '@/lib/engines/programme-service';
import type { Exercise } from '@/types';
import { colors, radius, spacing, typeScale } from '@/theme';

export function SubstituteSheet({
  visible,
  current,
  all,
  onSelect,
  onClose,
}: {
  visible: boolean;
  current: Exercise;
  all: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  const subs = suggestSubstitutes(current, all);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Substitute for {current.name}</Text>
            <Pressable onPress={onClose}>
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {subs.length === 0 ? (
              <Text style={styles.empty}>No substitutes available</Text>
            ) : (
              subs.map((ex) => (
                <Pressable
                  key={ex.id}
                  style={styles.row}
                  onPress={() => {
                    onSelect(ex);
                    onClose();
                  }}
                >
                  <Text style={styles.name}>{ex.name}</Text>
                  <Text style={styles.meta}>
                    {ex.equipment} · {ex.primary_muscles.join(', ') || ex.pattern}
                  </Text>
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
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
    maxHeight: '70%',
    padding: spacing.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.m,
  },
  title: {
    color: colors.text,
    fontSize: typeScale.md,
    fontWeight: '700',
    flex: 1,
  },
  close: {
    color: colors.primary,
    fontSize: typeScale.sm,
  },
  list: {
    gap: spacing.s,
  },
  empty: {
    color: colors.textDim,
    fontSize: typeScale.sm,
  },
  row: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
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
});
