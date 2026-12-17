import { createElement, type ReactNode } from 'react';

type Props = Record<string, any> & { children?: ReactNode };

function host(name: string) {
  const Component = (props: Props) => createElement(name, props, props.children);
  Component.displayName = name;
  return Component;
}

export const View = host('View');
export const Text = host('Text');
export const ScrollView = host('ScrollView');
export const TextInput = host('TextInput');
export const ActivityIndicator = host('ActivityIndicator');
export const KeyboardAvoidingView = host('KeyboardAvoidingView');

export function Pressable({ children, style, ...props }: Props) {
  const content = typeof children === 'function' ? (children as any)({ pressed: false }) : children;
  const resolved = typeof style === 'function' ? style({ pressed: false }) : style;
  return createElement('Pressable', { ...props, style: resolved }, content);
}

export function FlatList({
  data,
  renderItem,
  keyExtractor,
  ListHeaderComponent,
  ListEmptyComponent,
}: Props) {
  const element = (value: any) =>
    value == null ? null : typeof value === 'function' ? createElement(value) : value;
  const rows = (data ?? []).map((item: any, index: number) =>
    createElement('Row', { key: keyExtractor ? keyExtractor(item, index) : index }, renderItem({ item, index }))
  );
  return createElement('FlatList', null, element(ListHeaderComponent), rows.length > 0 ? rows : element(ListEmptyComponent));
}

export const StyleSheet = {
  create: <T,>(styles: T) => styles,
  hairlineWidth: 1,
  absoluteFill: {},
  flatten: (style: any) => style,
};

export const Platform = {
  OS: 'android',
  select: (options: Record<string, any>) => options.android ?? options.native ?? options.default,
};

type AppStateListener = (status: string) => void;
const appStateListeners = new Set<AppStateListener>();
export const AppState = {
  currentState: 'active',
  addEventListener: (_type: 'change', listener: AppStateListener) => {
    appStateListeners.add(listener);
    return { remove: () => void appStateListeners.delete(listener) };
  },
};
/** Sends the app to the back or brings it to the front, as Android does. */
export function setAppState(status: 'active' | 'background') {
  AppState.currentState = status;
  for (const listener of [...appStateListeners]) listener(status);
}
export const appStateListenerCount = () => appStateListeners.size;

type AlertButton = { text: string; style?: string; onPress?: () => void };
/** Every dialog shown, so a test can read it and press one of its buttons. */
export const alerts: { title: string; message?: string; buttons?: AlertButton[] }[] = [];
export const Alert = {
  alert: (title: string, message?: string, buttons?: AlertButton[]) => {
    alerts.push({ title, message, buttons });
  },
};
