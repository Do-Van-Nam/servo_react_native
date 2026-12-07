/**
 * Minimal Reanimated mock for unit tests: animations resolve instantly, layout animations are
 * no-ops. Covers the API surface used in src/ — extend when you use more of Reanimated.
 */
const React = require('react');
const { View, Text, Image, ScrollView, FlatList } = require('react-native');

const chainable = () => {
  const builder = {};
  const self = () => builder;
  [
    'duration',
    'delay',
    'easing',
    'springify',
    'damping',
    'withInitialValues',
    'withCallback',
    'reduceMotion',
  ].forEach((m) => (builder[m] = self));
  return builder;
};

class Keyframe {
  constructor() {
    Object.assign(this, chainable());
  }
}

const createAnimatedComponent = (Component) =>
  React.forwardRef(function Animated({ entering: _e, exiting: _x, layout: _l, ...props }, ref) {
    return React.createElement(Component, { ...props, ref });
  });

const Animated = {
  View: createAnimatedComponent(View),
  Text: createAnimatedComponent(Text),
  Image: createAnimatedComponent(Image),
  ScrollView: createAnimatedComponent(ScrollView),
  FlatList: createAnimatedComponent(FlatList),
  createAnimatedComponent,
};

const identityEasing = (t) => t;
const Easing = {
  linear: identityEasing,
  ease: identityEasing,
  quad: identityEasing,
  cubic: identityEasing,
  bezier: () => identityEasing,
  in: () => identityEasing,
  out: () => identityEasing,
  inOut: () => identityEasing,
};

const layoutAnimations = [
  'FadeIn',
  'FadeOut',
  'FadeInUp',
  'FadeOutUp',
  'FadeInDown',
  'FadeOutDown',
  'SlideInDown',
  'SlideOutDown',
  'ZoomIn',
  'ZoomOut',
  'LinearTransition',
];

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  Keyframe,
  Easing,
  ...Object.fromEntries(layoutAnimations.map((n) => [n, chainable()])),
  useSharedValue: (init) => React.useRef({ value: init }).current,
  useAnimatedStyle: (fn) => fn(),
  useDerivedValue: (fn) => ({ value: fn() }),
  useAnimatedProps: (fn) => fn(),
  withTiming: (to) => to,
  withSpring: (to) => to,
  withDelay: (_d, anim) => anim,
  withRepeat: (anim) => anim,
  withSequence: (...anims) => anims[anims.length - 1],
  cancelAnimation: () => {},
  runOnJS: (fn) => fn,
  interpolate: (v) => v,
  Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
};
