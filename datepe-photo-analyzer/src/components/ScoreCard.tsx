import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/colors';
import { VERDICT_META } from '../constants/scoring';
import type { Verdict } from '../types/analysis';
import { formatScore } from '../utils/scorePhoto';
import { VerdictBadge } from './VerdictBadge';

type ScoreCardProps = {
  score: number;
  verdict: Verdict;
};

export function ScoreCard({ score, verdict }: ScoreCardProps) {
  const percent = Math.max(0, Math.min(100, score * 10));
  const verdictMeta = VERDICT_META[verdict];

  return (
    <View className="flex-1 justify-center">
      <VerdictBadge verdict={verdict} />

      <View className="mt-2 flex-row items-end">
        <Text
          accessibilityLabel={`${formatScore(score)} out of 10`}
          className="font-jakarta-extrabold text-[42px] leading-[46px] text-ink">
          {formatScore(score)}
        </Text>
        <Text className="mb-1 ml-1 font-jakarta-semibold text-sm text-muted">
          / 10
        </Text>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Presentation score"
        accessibilityValue={{ min: 0, max: 10, now: score }}
        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-line">
        <LinearGradient
          colors={colors.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${percent}%` }]}
        />
      </View>

      <Text
        numberOfLines={2}
        className="mt-2 font-jakarta text-[11px] leading-4 text-muted">
        {verdictMeta.description}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
