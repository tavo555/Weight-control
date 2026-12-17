import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { DASHBOARD_CARDS } from '@/domain/entities/dashboardLayout';
import type { UserProfile } from '@/domain/entities/profile';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { DASHBOARD_CARD_INFO } from '@/presentation/content/dashboardCards';
import { colors, spacing, typography } from '@/presentation/theme';
import { useDashboardLayout } from '@/presentation/viewmodels/useDashboardLayout';

/**
 * Turns the summary screen's cards on and off. Rows keep a fixed order so a
 * switch never moves under the finger; on screen, a card turned back on goes
 * to the bottom.
 */
export function DashboardCardsCard({
  profile,
  onReorder,
}: {
  profile: UserProfile | null;
  onReorder: () => void;
}) {
  const { layout, hide, show } = useDashboardLayout(profile);

  return (
    <Card
      title="Pantalla de resumen"
      subtitle="Elige qué tarjetas ver. Las que vuelvas a activar aparecen hasta abajo.">
      <View style={styles.rows}>
        {DASHBOARD_CARDS.map((id) => {
          const info = DASHBOARD_CARD_INFO[id];
          const shown = layout.visible.includes(id);
          return (
            <View key={id} style={styles.row}>
              <Ionicons
                name={info.icon}
                size={18}
                color={shown ? colors.accent : colors.textMuted}
              />
              <Text style={[styles.label, !shown && styles.labelOff]} numberOfLines={1}>
                {info.title}
              </Text>
              <Switch
                value={shown}
                onValueChange={(on) => (on ? show(id) : hide(id))}
                trackColor={{ false: colors.border, true: colors.accent }}
                thumbColor={colors.textPrimary}
                accessibilityLabel={`Mostrar ${info.title} en el resumen`}
              />
            </View>
          );
        })}
      </View>
      <Button
        label="Cambiar el orden"
        icon="reorder-three-outline"
        variant="secondary"
        onPress={onReorder}
        style={styles.action}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  labelOff: {
    color: colors.textMuted,
  },
  action: {
    marginTop: spacing.md,
  },
});
