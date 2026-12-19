import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { colors } from '../constants/colors';

type FeedbackListProps = {
  items: string[];
  tone: 'success' | 'warning';
  emptyText: string;
};

export function FeedbackList({ items, tone, emptyText }: FeedbackListProps) {
  if (items.length === 0) {
    return (
      <Text className="font-jakarta text-xs leading-[17px] text-muted">
        {emptyText}
      </Text>
    );
  }

  const isSuccess = tone === 'success';

  return (
    <View className="gap-2">
      {items.map((item, index) => (
        <View key={`${index}-${item}`} className="flex-row gap-1.5">
          <Ionicons
            name={isSuccess ? 'checkmark-circle' : 'alert-circle'}
            size={14}
            color={isSuccess ? colors.success : colors.warning}
            style={{ marginTop: 2 }}
          />
          <Text className="flex-1 font-jakarta text-xs leading-[17px] text-ink-soft">
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}
