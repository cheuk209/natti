import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { CURRENT_MIGRATION_COUNT } from '@/lib/migrations';
import { useSettings } from '@/hooks/useSettings';
import { colors, radius, spacing, typeScale } from '@/theme';

function BodyweightCard({
  initial,
  onSave,
}: {
  initial: number | null;
  onSave: (value: number) => Promise<void>;
}) {
  const [bw, setBw] = useState(initial?.toString() ?? '');

  const save = async () => {
    const value = Number.parseFloat(bw);
    if (!Number.isFinite(value) || value <= 0) return;
    await onSave(value);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Bodyweight (kg, today)</Text>
      <View style={styles.row}>
        <TextInput
          value={bw}
          onChangeText={setBw}
          keyboardType="decimal-pad"
          placeholder="e.g. 80"
          placeholderTextColor={colors.textDim}
          style={styles.input}
        />
        <Pressable style={styles.primaryButton} onPress={save}>
          <Text style={styles.primaryText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { bodyweight, saveBodyweight, exportToFile, importFromPicker } = useSettings();

  const handleExport = async () => {
    try {
      const uri = await exportToFile();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export Natti data' });
      } else {
        Alert.alert('Sharing unavailable', 'Sharing is not available on this device.');
      }
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleImport = () => {
    const runImport = async () => {
      try {
        const result = await importFromPicker();
        Alert.alert(result.ok ? 'Import complete' : 'Import failed', result.message);
      } catch (err) {
        Alert.alert('Import failed', err instanceof Error ? err.message : 'Unknown error');
      }
    };

    Alert.alert(
      'Import data?',
      'Import will replace all current data. A backup is saved before import. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', style: 'destructive', onPress: () => void runImport() },
      ],
    );
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.section}>Baselines</Text>
      <BodyweightCard key={bodyweight ?? 'empty'} initial={bodyweight} onSave={saveBodyweight} />

      <Text style={styles.section}>Data</Text>
      <View style={styles.card}>
        <Pressable style={styles.action} onPress={handleExport}>
          <Text style={styles.actionText}>Export data</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={handleImport}>
          <Text style={styles.actionText}>Import data</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Library</Text>
      <View style={styles.card}>
        <Pressable style={styles.action} onPress={() => router.push('/settings/library')}>
          <Text style={styles.actionText}>Exercise library</Text>
        </Pressable>
      </View>

      <Text style={styles.info}>Natti · schema v{CURRENT_MIGRATION_COUNT}</Text>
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
    gap: spacing.m,
  },
  section: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.s,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    padding: spacing.l,
    gap: spacing.m,
  },
  label: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.s,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    color: colors.text,
    padding: spacing.m,
    fontSize: typeScale.md,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    justifyContent: 'center',
  },
  primaryText: {
    color: colors.bg,
    fontSize: typeScale.sm,
    fontWeight: '700',
  },
  action: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius,
    padding: spacing.m,
  },
  actionText: {
    color: colors.text,
    fontSize: typeScale.sm,
  },
  info: {
    color: colors.textDim,
    fontSize: typeScale.xs,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
