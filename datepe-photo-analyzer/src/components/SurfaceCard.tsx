import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

type SurfaceCardProps = PropsWithChildren<{
  className?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function SurfaceCard({
  children,
  className = '',
  style,
}: SurfaceCardProps) {
  return (
    <View
      className={`rounded-[28px] border border-white bg-surface ${className}`}
      style={[styles.shadow, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#5B2145',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
});
