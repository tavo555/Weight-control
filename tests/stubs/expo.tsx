import { createElement } from 'react';

export const Ionicons = Object.assign((props: Record<string, any>) => createElement('Icon', props), {
  glyphMap: {},
});

export const Image = (props: Record<string, any>) => createElement('Image', props);

export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 });
