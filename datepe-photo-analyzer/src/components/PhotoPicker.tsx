import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '../constants/colors';
import { MAX_UPLOAD_MB } from '../constants/scoring';
import type { SelectedPhoto } from '../types/analysis';
import { PhotoPreview } from './PhotoPreview';

type PhotoPickerProps = {
  photo: SelectedPhoto | null;
  disabled?: boolean;
  onPhotoSelected: (photo: SelectedPhoto) => void;
  onPickError: (message: string) => void;
  onClearError: () => void;
  onRemove: () => void;
};

const FORMAT_TAGS = ['JPEG', 'PNG', 'WebP'];

function toSelectedPhoto(asset: ImagePicker.ImagePickerAsset): SelectedPhoto {
  return {
    uri: asset.uri,
    fileName: asset.fileName?.trim() || 'profile-photo',
    mimeType: asset.mimeType?.trim().toLowerCase() || '',
    fileSize: asset.fileSize,
    width: asset.width,
    height: asset.height,
    webFile: asset.file,
  };
}

export function PhotoPicker({
  photo,
  disabled = false,
  onPhotoSelected,
  onPickError,
  onClearError,
  onRemove,
}: PhotoPickerProps) {
  const [isPicking, setIsPicking] = useState(false);

  const handlePick = async () => {
    if (isPicking || disabled) return;

    setIsPicking(true);
    onClearError();

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        onPickError(
          'Photo library permission is required. Allow photo access in settings and try again.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        allowsMultipleSelection: false,
        quality: 0.9,
        exif: false,
        base64: false,
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      onPhotoSelected(toSelectedPhoto(result.assets[0]));
    } catch {
      onPickError(
        'The photo library could not be opened. Please try again.'
      );
    } finally {
      setIsPicking(false);
    }
  };

  if (photo) {
    return (
      <PhotoPreview
        photo={photo}
        onReplace={handlePick}
        onRemove={onRemove}
        disabled={disabled || isPicking}
      />
    );
  }

  const isDisabled = disabled || isPicking;

  return (
    <Pressable
      onPress={handlePick}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel="Select profile photo"
      accessibilityHint="Opens your photo library to choose one photo"
      accessibilityState={{ disabled: isDisabled, busy: isPicking }}
      className={`rounded-[26px] border-2 border-dashed border-brand/30 p-1.5 ${
        isDisabled ? 'opacity-60' : ''
      }`}>
      <LinearGradient
        colors={['#FFF3F8', '#F4F0FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.tray}>
        <LinearGradient
          colors={colors.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.iconCircle}>
          {isPicking ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Ionicons name="images-outline" size={26} color="#FFFFFF" />
          )}
        </LinearGradient>

        <Text className="mt-4 font-jakarta-bold text-base text-ink">
          {isPicking ? 'Opening photo library…' : 'Select a profile photo'}
        </Text>
        <Text className="mt-1 text-center font-jakarta text-sm leading-5 text-muted">
          Choose one clear, well-lit portrait to review.
        </Text>

        <View className="mt-4 flex-row flex-wrap items-center justify-center gap-1.5">
          {FORMAT_TAGS.map((tag) => (
            <View
              key={tag}
              className="rounded-full border border-white bg-white/80 px-2.5 py-1">
              <Text className="font-jakarta-semibold text-[10px] uppercase tracking-wide text-violet-dark">
                {tag}
              </Text>
            </View>
          ))}
          <View className="rounded-full border border-white bg-white/80 px-2.5 py-1">
            <Text className="font-jakarta-semibold text-[10px] uppercase tracking-wide text-brand-dark">
              Up to {MAX_UPLOAD_MB} MB
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tray: {
    alignItems: 'center',
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.brand,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
});
