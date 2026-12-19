import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/colors';

type ImprovementListProps = {
  items: string[];
  emptyText?: string;
};

export function ImprovementList({
  items,
  emptyText = 'No specific suggestions.',
}: ImprovementListProps) {
  if (items.length === 0) {
    return (
      <View className="rounded-2xl border border-white bg-white/85 p-4">
        <Text className="font-jakarta text-xs text-muted">{emptyText}</Text>
      </View>
    );
  }

  return (
    <View className="gap-2.5">
      {items.map((item, index) => (
        <View
          key={`${index}-${item}`}
          className="flex-row items-start gap-3 rounded-2xl border border-white bg-white p-3"
          style={styles.itemShadow}>
          <LinearGradient
            colors={colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.badge}>
            <Text className="font-jakarta-bold text-[11px] text-white">
              {index + 1}
            </Text>
          </LinearGradient>
          <Text className="flex-1 font-jakarta-medium text-xs leading-[18px] text-ink-soft">
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  itemShadow: {
    shadowColor: '#5B2145',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
