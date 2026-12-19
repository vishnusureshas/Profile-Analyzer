import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as ExpoImage } from 'expo-image';
import { useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import { colors } from '../constants/colors';

type ResultPhotoProps = {
  uri: string;
};

export function ResultPhoto({ uri }: ResultPhotoProps) {
  const [useExpoImage, setUseExpoImage] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <Ionicons name="image-outline" size={28} color={colors.muted} />
    );
  }

  if (useExpoImage) {
    return (
      <ExpoImage
        source={{ uri }}
        style={styles.photo}
        contentFit="contain"
        transition={120}
        accessibilityLabel="Analyzed photo"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.photo}
      resizeMode="contain"
      accessibilityLabel="Analyzed photo"
      onError={() => setUseExpoImage(true)}
    />
  );
}

const styles = StyleSheet.create({
  photo: {
    width: 104,
    height: 136,
    backgroundColor: colors.cream,
  },
});
