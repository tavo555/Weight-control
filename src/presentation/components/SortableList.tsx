import { Ionicons } from '@expo/vector-icons';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, radius, spacing } from '@/presentation/theme';

const GAP = spacing.sm;
const SETTLE = { duration: 180 };

interface SortableListProps<T extends string> {
  items: readonly T[];
  /** Height of every row, gap included: the drop position is worked out from it alone. */
  rowHeight: number;
  renderItem: (item: T) => ReactNode;
  /** Name screen readers announce for each row's handle. */
  itemLabel: (item: T) => string;
  onReorder: (items: T[]) => void;
  /** Lets the screen stop scrolling while a row is being dragged. */
  onDragStateChange?: (dragging: boolean) => void;
}

/**
 * A vertical list reordered by dragging each row's handle.
 *
 * Screen readers get "move up" and "move down" actions on the handle instead,
 * since they cannot drag.
 */
export function SortableList<T extends string>({
  items,
  rowHeight,
  renderItem,
  itemLabel,
  onReorder,
  onDragStateChange,
}: SortableListProps<T>) {
  const order = useSharedValue<string[]>([...items]);

  useEffect(() => {
    order.set([...items]);
  }, [items, order]);

  const commit = (next: string[]) => {
    const unchanged =
      next.length !== items.length || next.every((id, index) => id === items[index]);
    if (!unchanged) onReorder(next as T[]);
  };

  const move = (item: T, offset: number) => {
    const from = items.indexOf(item);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= items.length) return;
    const next = [...items];
    next.splice(from, 1);
    next.splice(to, 0, item);
    onReorder(next);
  };

  return (
    <View style={{ height: items.length * rowHeight }}>
      {items.map((item, index) => (
        <SortableRow
          key={item}
          id={item}
          initialIndex={index}
          count={items.length}
          rowHeight={rowHeight}
          order={order}
          label={itemLabel(item)}
          onDrop={commit}
          onMove={(offset) => move(item, offset)}
          onDragStateChange={onDragStateChange}>
          {renderItem(item)}
        </SortableRow>
      ))}
    </View>
  );
}

interface SortableRowProps {
  id: string;
  initialIndex: number;
  count: number;
  rowHeight: number;
  order: SharedValue<string[]>;
  label: string;
  onDrop: (order: string[]) => void;
  onMove: (offset: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
  children: ReactNode;
}

function SortableRow({
  id,
  initialIndex,
  count,
  rowHeight,
  order,
  label,
  onDrop,
  onMove,
  onDragStateChange,
  children,
}: SortableRowProps) {
  const top = useSharedValue(initialIndex * rowHeight);
  const start = useSharedValue(0);
  const dragging = useSharedValue(false);

  // The other rows slide into the gap as the dragged one passes them.
  useAnimatedReaction(
    () => order.get().indexOf(id),
    (index, previous) => {
      if (index < 0 || index === previous || dragging.get()) return;
      top.set(withTiming(index * rowHeight, SETTLE));
    }
  );

  // Activating on touch-down claims the finger before the screen can start scrolling.
  const drag = Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((_event, manager) => {
      manager.activate();
    })
    .onStart(() => {
      dragging.set(true);
      start.set(top.get());
      if (onDragStateChange) scheduleOnRN(onDragStateChange, true);
    })
    .onUpdate((event) => {
      const y = Math.min(Math.max(start.get() + event.translationY, 0), (count - 1) * rowHeight);
      top.set(y);

      const current = order.get();
      const from = current.indexOf(id);
      const to = Math.round(y / rowHeight);
      if (from >= 0 && to !== from) {
        const next = current.slice();
        next.splice(from, 1);
        next.splice(to, 0, id);
        order.set(next);
      }
    })
    .onFinalize(() => {
      if (!dragging.get()) return;
      dragging.set(false);
      top.set(withTiming(order.get().indexOf(id) * rowHeight, SETTLE));
      scheduleOnRN(onDrop, order.get());
      if (onDragStateChange) scheduleOnRN(onDragStateChange, false);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    zIndex: dragging.get() ? 1 : 0,
    opacity: dragging.get() ? 0.95 : 1,
    transform: [
      { translateY: top.get() },
      { scale: withTiming(dragging.get() ? 1.03 : 1, { duration: 120 }) },
    ],
  }));

  return (
    <Animated.View style={[styles.slot, { height: rowHeight }, animatedStyle]}>
      <View style={[styles.row, { height: rowHeight - GAP }]}>
        <View style={styles.content}>{children}</View>
        <GestureDetector gesture={drag}>
          <View
            style={styles.handle}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`Mover ${label}`}
            accessibilityHint="Desliza hacia arriba o hacia abajo para cambiarla de lugar"
            accessibilityActions={[
              { name: 'decrement', label: 'Subir' },
              { name: 'increment', label: 'Bajar' },
            ]}
            onAccessibilityAction={(event) =>
              onMove(event.nativeEvent.actionName === 'increment' ? 1 : -1)
            }>
            <Ionicons name="reorder-three" size={26} color={colors.textSecondary} />
          </View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingLeft: spacing.md,
  },
  content: {
    flex: 1,
  },
  handle: {
    width: 52,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
