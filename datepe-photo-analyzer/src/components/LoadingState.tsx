import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '../constants/colors';

type LoadingStateProps = {
  photoUri?: string | null;
};

export function LoadingState({ photoUri }: LoadingStateProps) {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    pulse.setValue(0);
    const animation = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      })
    );

    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.45],
  });
  const pulseOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0],
  });

  return (
    <LinearGradient
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel="Analysing your photo"
      colors={['#FFF1F7', '#F5F1FF', '#FFF8F4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.panel}>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />

      <View style={styles.visual}>
        <View style={styles.halo} />
        <Animated.View
          style={[
            styles.pulseRing,
            { opacity: pulseOpacity, transform: [{ scale: pulseScale }] },
          ]}
        />
        <LinearGradient
          colors={colors.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.photoBorder}>
          <View style={styles.photoInner}>
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                contentFit="cover"
                transition={150}
                accessibilityLabel="Photo being analysed"
              />
            ) : (
              <Ionicons name="image-outline" size={38} color={colors.brand} />
            )}
          </View>
        </LinearGradient>

        <View style={styles.spinnerBadge}>
          <ActivityIndicator size="small" color={colors.brand} />
        </View>
      </View>

      <Text className="mt-6 text-center font-jakarta-extrabold text-[23px] text-ink">
        Analysing your photo…
      </Text>
      <Text className="mt-2 text-center font-jakarta text-sm leading-[21px] text-muted">
        Checking visibility, lighting, clarity, framing, background, and
        expression. This usually takes a few seconds.
      </Text>

      <View className="mt-5 flex-row items-center gap-2 rounded-full border border-white bg-white/85 px-4 py-2">
        <View className="h-1.5 w-1.5 rounded-full bg-brand" />
        <Text className="font-jakarta-semibold text-[11px] text-brand-dark">
          Building your presentation report
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 24,
    paddingVertical: 32,
    shadowColor: '#5B2145',
    shadowOpacity: 0.14,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  glowTop: {
    position: 'absolute',
    top: -90,
    right: -60,
    width: 210,
    height: 210,
    borderRadius: 999,
    backgroundColor: 'rgba(229,51,111,0.12)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: -100,
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(124,92,252,0.12)',
  },
  visual: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 999,
    backgroundColor: 'rgba(229,51,111,0.08)',
  },
  pulseRing: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 999,
    backgroundColor: 'rgba(229,51,111,0.22)',
  },
  photoBorder: {
    width: 116,
    height: 116,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    shadowColor: colors.brand,
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  photoInner: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  spinnerBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: '#5B2145',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
