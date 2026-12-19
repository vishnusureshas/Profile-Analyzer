import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { colors } from '../constants/colors';

export function AppBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={colors.backdropGradient}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.orb, styles.brandOrb]} />
      <View style={[styles.orb, styles.violetOrb]} />
      <View style={[styles.orb, styles.peachOrb]} />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  brandOrb: {
    top: -90,
    right: -110,
    width: 300,
    height: 300,
    backgroundColor: colors.brand,
    opacity: 0.09,
  },
  violetOrb: {
    top: 360,
    left: -150,
    width: 320,
    height: 320,
    backgroundColor: colors.violet,
    opacity: 0.08,
  },
  peachOrb: {
    bottom: -120,
    right: -80,
    width: 280,
    height: 280,
    backgroundColor: colors.peach,
    opacity: 0.1,
  },
});
