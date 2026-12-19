import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/colors';
import { FACTOR_LABELS, FACTOR_WEIGHTS } from '../constants/scoring';
import type { FactorKey } from '../types/analysis';
import { formatScore } from '../utils/scorePhoto';

type FactorRowProps = {
  factorKey: FactorKey;
  score: number;
  showWeight?: boolean;
};

function toneFor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 7.5) return 'success';
  if (score >= 5) return 'warning';
  return 'danger';
}

const BAR_GRADIENTS = {
  success: colors.successGradient,
  warning: colors.warningGradient,
  danger: colors.dangerGradient,
} as const;

const SCORE_TEXT_CLASSES = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
} as const;

export function FactorRow({
  factorKey,
  score,
  showWeight = true,
}: FactorRowProps) {
  const label = FACTOR_LABELS[factorKey];
  const weightPercent = Math.round(FACTOR_WEIGHTS[factorKey] * 100);
  const percent = Math.max(0, Math.min(100, score * 10));
  const tone = toneFor(score);

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${formatScore(score)} out of 10`}
      className="mb-3 rounded-2xl border border-white bg-white p-3"
      style={styles.tileShadow}>
      <View className="flex-row items-center justify-between gap-2">
        <Text
          numberOfLines={1}
          className="flex-1 font-jakarta-semibold text-[11px] text-ink">
          {label}
        </Text>
        <Text
          className={`font-jakarta-bold text-sm ${SCORE_TEXT_CLASSES[tone]}`}>
          {formatScore(score)}
        </Text>
      </View>

      <View className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
        <LinearGradient
          colors={BAR_GRADIENTS[tone]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${percent}%` }]}
        />
      </View>

      {showWeight && (
        <Text className="mt-1.5 font-jakarta text-[10px] text-muted">
          {weightPercent}% weight
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tileShadow: {
    shadowColor: '#5B2145',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
