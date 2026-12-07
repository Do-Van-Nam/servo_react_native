import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ActivityIndicator, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { PATHS, toHref } from '@/core/navigation';
import { isRole, ROLE_TAGS, type Role } from '@/core/types';
import { layout, PinDots, PinPad, Pressable, Text, Tile } from '@/design-system';

import { PIN_LENGTH } from '../../domain';
import { AuthBackdrop } from '../components/AuthBackdrop';
import { usePinEntry, type PinEntry } from '../hooks/use-pin-entry';

const SHAKE_OFFSETS = [-10, 10, -6, 6, 0] as const;
const SHAKE_STEP_MS = 50;

/** A2 — 4-digit PIN for the role chosen on A1 (`/login/pin?role=waiter`). */
export function PinScreen() {
  const { role } = useLocalSearchParams<{ role?: string }>();
  if (!isRole(role)) return <Redirect href={toHref(PATHS.login)} />;
  return <PinForm role={role} />;
}

function PinForm({ role }: { role: Role }) {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const entry = usePinEntry(role);
  const message = useStatusMessage(entry);
  const shake = useShake(entry.failures);
  const failed = entry.status === 'invalid' || entry.status === 'error';
  const disabled = entry.status === 'verifying' || entry.status === 'locked';

  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <AuthBackdrop maxWidth={layout.maxContentNarrow} testID="pin-screen">
      <View style={styles.header}>
        <Tile
          label={ROLE_TAGS[role]}
          color={theme.colors.role[role].tile}
          size={theme.size.tileXl}
        />
        <Text variant="titleLg" align="center" accessibilityRole="header" style={styles.title}>
          {tc(`roles.${role}`)}
        </Text>
        <Text variant="bodySm" tone="secondary" align="center" style={styles.subtitle}>
          {t('enterPin')}
        </Text>
      </View>

      <Animated.View style={[styles.dots, shake]}>
        <PinDots
          length={PIN_LENGTH}
          filled={entry.pin.length}
          error={failed}
          accessibilityLabel={t('pinProgress', { count: entry.pin.length })}
        />
      </Animated.View>

      <View style={styles.message} accessibilityLiveRegion="polite" testID="pin-message">
        {entry.status === 'verifying' ? (
          <ActivityIndicator size="small" color={theme.colors.text.secondary} />
        ) : null}
        {message ? (
          <Text
            variant="bodySm"
            align="center"
            color={failed ? theme.colors.status.danger.fg : undefined}
            tone="secondary"
          >
            {message}
          </Text>
        ) : null}
      </View>

      <PinPad
        onDigit={entry.onDigit}
        onDelete={entry.onDelete}
        disabled={disabled}
        deleteLabel={t('deleteDigit')}
      />

      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace(toHref(PATHS.login)))}
        accessibilityRole="button"
        style={styles.otherRole}
        testID="pin-other-role"
      >
        <Text variant="bodySm" tone="secondary" align="center">
          {`← ${t('otherRole')}`}
        </Text>
      </Pressable>
    </AuthBackdrop>
  );
}

function useStatusMessage({ status, error, lockSecondsLeft }: PinEntry): string | null {
  const { t } = useTranslation('auth');
  const errorMessage = useErrorMessage();
  switch (status) {
    case 'verifying':
      return t('verifying');
    case 'invalid':
      return t('pinInvalid');
    case 'locked':
      return t('locked', { seconds: lockSecondsLeft });
    case 'error':
      return errorMessage(error);
    default:
      return null;
  }
}

/** Horizontal shake of the dots after each failed attempt. */
function useShake(failures: number) {
  const offset = useSharedValue(0);
  useEffect(() => {
    if (failures === 0) return;
    offset.value = withSequence(
      ...SHAKE_OFFSETS.map((x) => withTiming(x, { duration: SHAKE_STEP_MS })),
    );
  }, [failures, offset]);
  return useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
}

const styles = StyleSheet.create((theme) => ({
  header: { alignItems: 'center' },
  title: { marginTop: theme.space[16] },
  subtitle: { marginTop: theme.space[4] },
  dots: { marginTop: theme.space[26] },
  // The design's 28 dp gap under the dots holds the status line.
  message: {
    minHeight: theme.space[28],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[8],
  },
  otherRole: { marginTop: theme.space[20], alignSelf: 'center' },
}));
