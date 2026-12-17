import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UNIT_LABELS, type FoodUnit } from '@/domain/food/ports';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { parseDecimal } from '@/presentation/utils/format';

type Mode = 'pieces' | 'weight';

/** Handy amounts differ by what is being measured. */
const QUICK: Record<FoodUnit, number[]> = {
  g: [30, 50, 100, 150, 200, 250],
  ml: [100, 200, 250, 330, 500, 1000],
};
const QUICK_PIECES = [1, 2, 3, 4, 6];

interface PortionFieldProps {
  /** Always in grams or millilitres: the canonical amount everything computes from. */
  amount: number | null;
  unit: FoodUnit;
  /** When known, the portion can also be entered as a count. */
  gramsPerPiece: number | null;
  onChange: (amount: number | null) => void;
  hint?: string;
}

/**
 * Amount input that can switch between weight and pieces.
 *
 * Nobody weighs eggs or bananas, so when the weight of one piece is known the
 * count becomes the natural way in. The stored value stays in grams either way,
 * which keeps every calculation downstream untouched.
 */
export function PortionField({
  amount,
  unit,
  gramsPerPiece,
  onChange,
  hint,
}: PortionFieldProps) {
  const countable = gramsPerPiece != null && gramsPerPiece > 0;
  const [mode, setMode] = useState<Mode>(countable ? 'pieces' : 'weight');

  const unitLabel = UNIT_LABELS[unit];
  const showPieces = countable && mode === 'pieces';

  // Text mirrors whichever mode is active, so switching never loses the amount.
  const pieces = countable && amount != null ? amount / gramsPerPiece : null;
  const [text, setText] = useState(() => {
    const initial = countable ? pieces : amount;
    return initial != null ? trim(initial) : '';
  });

  const apply = (next: string, asPieces: boolean) => {
    setText(next);
    const parsed = parseDecimal(next);
    if (parsed == null) {
      onChange(null);
      return;
    }
    onChange(asPieces && countable ? parsed * gramsPerPiece : parsed);
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    const asPieces = next === 'pieces';
    const shown = asPieces ? (amount != null ? amount / gramsPerPiece! : null) : amount;
    setText(shown != null ? trim(shown) : '');
  };

  const quick = showPieces ? QUICK_PIECES : QUICK[unit];

  return (
    <View style={styles.container}>
      {countable && (
        <SegmentedControl
          options={[
            { value: 'pieces', label: 'Piezas' },
            { value: 'weight', label: unitLabel === 'ml' ? 'Mililitros' : 'Gramos' },
          ]}
          value={mode}
          onChange={switchMode}
        />
      )}

      <TextField
        label="Cantidad"
        value={text}
        onChangeText={(next) => apply(next, showPieces)}
        keyboardType="decimal-pad"
        unit={showPieces ? 'pz' : unitLabel}
        hint={
          showPieces
            ? `Una pieza pesa ${Math.round(gramsPerPiece!)} ${unitLabel}` +
              (amount != null ? ` · ${Math.round(amount)} ${unitLabel} en total` : '')
            : hint
        }
      />

      <View style={styles.quick}>
        {quick.map((value) => {
          const selected = showPieces
            ? pieces != null && Math.abs(pieces - value) < 0.01
            : amount === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              onPress={() => apply(String(value), showPieces)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && styles.chipPressed,
              ]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {value} {showPieces ? (value === 1 ? 'pieza' : 'pz') : unitLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function trim(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  quick: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.accentStrong,
    fontWeight: '700',
  },
});
