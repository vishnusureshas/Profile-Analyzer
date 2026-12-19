import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '../constants/colors';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

const PRIMARY_GRADIENT = colors.brandGradient;
const SECONDARY_GRADIENT = ['#FFEAF2', '#F0ECFF'] as const;

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityHint,
  icon,
}: AppButtonProps) {
  const isDisabled = disabled || loading;
  const isPrimary = variant === 'primary';
  const contentColor = isPrimary ? '#FFFFFF' : colors.brandDark;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.pressable,
        isPrimary && !isDisabled && styles.primaryShadow,
        isDisabled && styles.disabled,
      ]}>
      <LinearGradient
        colors={isPrimary ? PRIMARY_GRADIENT : SECONDARY_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}>
        {loading ? (
          <ActivityIndicator color={contentColor} />
        ) : (
          <View className="flex-row items-center justify-center gap-2">
            {icon && <Ionicons name={icon} size={18} color={contentColor} />}
            <Text
              className={`font-jakarta-bold text-base ${
                isPrimary ? 'text-white' : 'text-brand-dark'
              }`}>
              {label}
            </Text>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: 18,
  },
  primaryShadow: {
    shadowColor: colors.brand,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  disabled: {
    opacity: 0.5,
  },
  gradient: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
});
