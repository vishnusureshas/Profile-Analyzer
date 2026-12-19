import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors } from '../constants/colors';
import { VERDICT_META } from '../constants/scoring';
import type { Verdict } from '../types/analysis';

type VerdictBadgeProps = {
  verdict: Verdict;
};

type IconName = ComponentProps<typeof Ionicons>['name'];

const VERDICT_STYLES: Record<
  Verdict,
  {
    gradient: readonly [string, string];
    icon: IconName;
  }
> = {
  suitable: {
    gradient: colors.successGradient,
    icon: 'checkmark-circle',
  },
  needs_improvement: {
    gradient: colors.warningGradient,
    icon: 'alert-circle',
  },
  not_recommended: {
    gradient: colors.dangerGradient,
    icon: 'close-circle',
  },
};

export function VerdictBadge({ verdict }: VerdictBadgeProps) {
  const meta = VERDICT_META[verdict];
  const style = VERDICT_STYLES[verdict];

  return (
    <LinearGradient
      accessible
      accessibilityLabel={`Suitability verdict: ${meta.label}`}
      colors={style.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.badge}>
      <Ionicons name={style.icon} size={14} color="#FFFFFF" />
      <Text className="font-jakarta-bold text-[11px] uppercase tracking-wide text-white">
        {meta.label}
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
