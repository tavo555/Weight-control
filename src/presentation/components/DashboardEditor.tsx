import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DashboardCardId, DashboardLayout } from '@/domain/entities/dashboardLayout';
import { Button } from '@/presentation/components/Button';
import { SortableList } from '@/presentation/components/SortableList';
import { DASHBOARD_CARD_INFO } from '@/presentation/content/dashboardCards';
import { colors, radius, spacing, typography } from '@/presentation/theme';

const ROW_HEIGHT = 72;

interface DashboardEditorProps {
  layout: DashboardLayout;
  /** Cards with something to show right now; the rest say what they are waiting for. */
  available: Record<DashboardCardId, boolean>;
  onReorder: (order: DashboardCardId[]) => void;
  onHide: (id: DashboardCardId) => void;
  onShow: (id: DashboardCardId) => void;
  onReset: () => void;
  onDragStateChange: (dragging: boolean) => void;
}

export function DashboardEditor({
  layout,
  available,
  onReorder,
  onHide,
  onShow,
  onReset,
  onDragStateChange,
}: DashboardEditorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Arrastra el ícono ≡ de cada tarjeta para cambiar el orden. Toca el botón rojo para
        quitarla; puedes volver a agregarla aquí abajo o en Ajustes.
      </Text>

      {layout.visible.length > 0 ? (
        <SortableList
          items={layout.visible}
          rowHeight={ROW_HEIGHT}
          itemLabel={(id) => DASHBOARD_CARD_INFO[id].title}
          onReorder={onReorder}
          onDragStateChange={onDragStateChange}
          renderItem={(id) => (
            <CardLine
              id={id}
              action="remove"
              note={available[id] ? null : (DASHBOARD_CARD_INFO[id].emptyNote ?? null)}
              onAction={() => onHide(id)}
            />
          )}
        />
      ) : (
        <Text style={styles.empty}>Tu resumen no tiene tarjetas. Agrega alguna de abajo.</Text>
      )}

      {layout.hidden.length > 0 && (
        <View style={styles.hiddenBlock}>
          <Text style={styles.sectionTitle}>Tarjetas quitadas</Text>
          {layout.hidden.map((id) => (
            <View key={id} style={styles.hiddenRow}>
              <CardLine id={id} action="add" note={null} onAction={() => onShow(id)} />
            </View>
          ))}
        </View>
      )}

      <Button
        label="Volver al orden original"
        icon="refresh-outline"
        variant="secondary"
        onPress={onReset}
      />
    </View>
  );
}

function CardLine({
  id,
  action,
  note,
  onAction,
}: {
  id: DashboardCardId;
  action: 'add' | 'remove';
  note: string | null;
  onAction: () => void;
}) {
  const info = DASHBOARD_CARD_INFO[id];
  const adding = action === 'add';

  return (
    <View style={styles.line}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${adding ? 'Agregar' : 'Quitar'} ${info.title}`}
        hitSlop={10}
        onPress={onAction}>
        <Ionicons
          name={adding ? 'add-circle' : 'remove-circle'}
          size={26}
          color={adding ? colors.success : colors.danger}
        />
      </Pressable>
      <Ionicons name={info.icon} size={20} color={colors.accent} />
      <View style={styles.lineText}>
        <Text style={styles.lineTitle} numberOfLines={1}>
          {info.title}
        </Text>
        <Text style={styles.lineCaption} numberOfLines={1}>
          {note ?? info.description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
  },
  hiddenBlock: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
  },
  hiddenRow: {
    height: ROW_HEIGHT - spacing.sm,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderStyle: 'dashed',
    paddingHorizontal: spacing.md,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  lineText: {
    flex: 1,
    gap: 2,
  },
  lineTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  lineCaption: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
