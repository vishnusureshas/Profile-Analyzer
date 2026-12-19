import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/colors';
import type { SelectedPhoto } from '../types/analysis';
import { formatFileSize } from '../utils/validateImage';

type PhotoPreviewProps = {
  photo: SelectedPhoto;
  onReplace: () => void;
  onRemove: () => void;
  disabled?: boolean;
};

export function PhotoPreview({
  photo,
  onReplace,
  onRemove,
  disabled = false,
}: PhotoPreviewProps) {
  const sizeLabel =
    typeof photo.fileSize === 'number' && photo.fileSize > 0
      ? formatFileSize(photo.fileSize)
      : null;

  return (
    <View style={styles.shadow}>
      <View className="overflow-hidden rounded-[26px] border border-white bg-surface">
        <View>
          <Image
            source={{ uri: photo.uri }}
            style={styles.image}
            contentFit="cover"
            transition={180}
            accessibilityLabel="Selected profile photo preview"
          />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(30,19,38,0)', 'rgba(30,19,38,0.55)']}
            style={styles.scrim}
          />
          <View className="absolute bottom-3 left-3 flex-row items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1">
            <Ionicons name="checkmark-circle" size={13} color="#FFFFFF" />
            <Text className="font-jakarta-semibold text-[11px] text-white">
              Ready to analyse
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-3 px-4 py-3.5">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-violet-soft">
            <Ionicons name="image-outline" size={17} color={colors.violetDark} />
          </View>
          <View className="flex-1">
            <Text
              className="font-jakarta-semibold text-sm text-ink"
              numberOfLines={1}>
              {photo.fileName}
            </Text>
            <Text className="mt-0.5 font-jakarta text-xs text-muted">
              {[photo.mimeType || 'image', sizeLabel]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={onReplace}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel="Replace photo"
              className={`rounded-full bg-brand-soft px-3 py-2 ${
                disabled ? 'opacity-50' : ''
              }`}>
              <Text className="font-jakarta-semibold text-xs text-brand-dark">
                Replace
              </Text>
            </Pressable>
            <Pressable
              onPress={onRemove}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel="Remove photo"
              className={`h-8 w-8 items-center justify-center rounded-full border border-line bg-white ${
                disabled ? 'opacity-50' : ''
              }`}>
              <Ionicons name="trash-outline" size={15} color={colors.muted} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 26,
    shadowColor: '#5B2145',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  image: {
    width: '100%',
    height: 296,
    backgroundColor: '#F6E9EB',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 86,
  },
});
