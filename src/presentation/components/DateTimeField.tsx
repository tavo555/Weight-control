import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/presentation/components/Button';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatLongDate, isValidIsoDate, toIsoDate } from '@/presentation/utils/date';

interface DateTimeFieldProps {
  label: string;
  value: number;
  onChange: (timestamp: number) => void;
  /** Hide the clock for date-only values such as the date of birth. */
  showTime?: boolean;
  /** `past` (default) stops at today, for things that already happened; `future` starts tomorrow. */
  range?: 'past' | 'future';
}

type PickerMode = 'date' | 'time';

function pickerBounds(range: 'past' | 'future'): { minimumDate?: Date; maximumDate?: Date } {
  if (range === 'past') return { maximumDate: new Date() };
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return { minimumDate: tomorrow };
}

export function DateTimeField({
  label,
  value,
  onChange,
  showTime = true,
  range = 'past',
}: DateTimeFieldProps) {
  const [mode, setMode] = useState<PickerMode | null>(null);
  const [draft, setDraft] = useState<Date | null>(null);

  // The native picker is unavailable on web, so fall back to typed input there.
  if (Platform.OS === 'web') {
    return (
      <WebDateTimeField label={label} value={value} onChange={onChange} showTime={showTime} />
    );
  }

  const current = new Date(value);

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setMode(null);
      if (event.type === 'set' && selected) onChange(selected.getTime());
      return;
    }
    if (selected) setDraft(selected);
  };

  const confirmIos = () => {
    if (draft) onChange(draft.getTime());
    setDraft(null);
    setMode(null);
  };

  const open = (next: PickerMode) => {
    setDraft(current);
    setMode(next);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.buttonRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => open('date')}
          style={({ pressed }) => [styles.chip, styles.chipGrow, pressed && styles.chipPressed]}>
          <Text style={styles.chipText}>{formatLongDate(value)}</Text>
        </Pressable>
        {showTime && (
          <Pressable
            accessibilityRole="button"
            onPress={() => open('time')}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
            <Text style={styles.chipText}>{formatClock(current)}</Text>
          </Pressable>
        )}
      </View>

      {mode !== null && Platform.OS === 'android' && (
        <DateTimePicker
          value={current}
          mode={mode}
          display="default"
          {...pickerBounds(range)}
          onChange={handleChange}
        />
      )}

      {mode !== null && Platform.OS === 'ios' && (
        <Modal transparent animationType="slide" onRequestClose={() => setMode(null)}>
          <Pressable style={styles.backdrop} onPress={() => setMode(null)} />
          <View style={styles.sheet}>
            <DateTimePicker
              value={draft ?? current}
              mode={mode}
              display="spinner"
              {...pickerBounds(range)}
              onChange={handleChange}
            />
            <Button label="Listo" onPress={confirmIos} />
          </View>
        </Modal>
      )}
    </View>
  );
}

function WebDateTimeField({ label, value, onChange, showTime = true }: DateTimeFieldProps) {
  const current = new Date(value);
  const [dateText, setDateText] = useState(toIsoDate(current));
  const [timeText, setTimeText] = useState(formatClock(current));

  const commit = (nextDate: string, nextTime: string) => {
    if (!isValidIsoDate(nextDate) || !/^\d{2}:\d{2}$/.test(nextTime)) return;
    const parsed = new Date(`${nextDate}T${nextTime}:00`);
    if (!Number.isNaN(parsed.getTime())) onChange(parsed.getTime());
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.buttonRow}>
        <TextField
          style={styles.chipGrow}
          label="Fecha"
          value={dateText}
          placeholder="AAAA-MM-DD"
          onChangeText={(text) => {
            setDateText(text);
            commit(text, timeText);
          }}
        />
        {showTime && (
          <TextField
            label="Hora"
            value={timeText}
            placeholder="HH:MM"
            onChangeText={(text) => {
              setTimeText(text);
              commit(dateText, text);
            }}
          />
        )}
      </View>
    </View>
  );
}

function formatClock(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 50,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  chipGrow: {
    flex: 1,
  },
  chipPressed: {
    borderColor: colors.accent,
  },
  chipText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  sheet: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    gap: spacing.md,
  },
});
