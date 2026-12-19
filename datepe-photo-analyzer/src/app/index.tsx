import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/AppBackground';
import { AppButton } from '@/components/AppButton';
import { LoadingState } from '@/components/LoadingState';
import { PhotoPicker } from '@/components/PhotoPicker';
import { SurfaceCard } from '@/components/SurfaceCard';
import { colors } from '@/constants/colors';
import { MAX_UPLOAD_MB } from '@/constants/scoring';
import { analyzePhoto } from '@/services/analyzerApi';
import { setLastAnalyzedPhotoUri } from '@/state/analysisResult';
import type { SelectedPhoto } from '@/types/analysis';
import { createStablePhotoPreview } from '@/utils/photoPreview';
import { validateSelectedPhoto } from '@/utils/validateImage';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TIPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'eye-outline',
    title: 'Presentation, not appearance',
    text: 'The score reflects photo quality and presentation only, never attractiveness or identity.',
  },
  {
    icon: 'options-outline',
    title: 'Weighted, explainable factors',
    text: 'Face visibility, lighting, clarity, framing, background, expression, and authenticity are weighted.',
  },
  {
    icon: 'bulb-outline',
    title: 'Advice you can act on',
    text: 'Suggestions are tied to the weakest factors in your photo.',
  },
];

const TIP_ICON_STYLES: { box: string; color: string }[] = [
  { box: 'bg-brand-soft', color: colors.brandDark },
  { box: 'bg-violet-soft', color: colors.violetDark },
  { box: 'bg-peach-soft', color: colors.warning },
];

export default function UploadScreen() {
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handlePhotoSelected = (selected: SelectedPhoto) => {
    setSubmitError(null);
    const result = validateSelectedPhoto(selected);

    if (!result.valid) {
      setPhoto(null);
      setPickerError(result.message);
      return;
    }

    setPickerError(null);
    setPhoto(result.photo);
  };

  const handleRemove = () => {
    if (isAnalyzing) return;
    setPhoto(null);
    setPickerError(null);
    setSubmitError(null);
  };

  const handleAnalyze = async () => {
    if (isAnalyzing) return;

    setSubmitError(null);
    const result = validateSelectedPhoto(photo);

    if (!result.valid) {
      setPickerError(result.message);
      return;
    }

    setPickerError(null);
    setIsAnalyzing(true);

    let navigated = false;

    try {
      const analysis = await analyzePhoto(
        result.photo.uri,
        result.photo.fileName,
        result.photo.webFile
      );

      const previewUri = await createStablePhotoPreview(
        result.photo.uri,
        result.photo.mimeType
      );

      setLastAnalyzedPhotoUri(previewUri);
      router.push({
        pathname: '/result',
        params: {
          analysis: JSON.stringify(analysis),
          photoUri: previewUri,
        },
      });
      navigated = true;
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while analysing your photo. Please try again.'
      );
    } finally {
      if (navigated) {
        setTimeout(() => {
          setPhoto(null);
          setPickerError(null);
          setSubmitError(null);
          setIsAnalyzing(false);
        }, 350);
      } else {
        setIsAnalyzing(false);
      }
    }
  };

  const hasPhoto = photo !== null;

  if (isAnalyzing) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        style={styles.safeArea}>
        <AppBackground />
        <View className="flex-1 justify-center px-5">
          <LoadingState photoUri={photo?.uri} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <AppBackground />
      <ScrollView
        className="flex-1"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={colors.brandGradient}
          locations={[0, 0.52, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View pointerEvents="none" style={styles.heroOrbTop} />
          <View pointerEvents="none" style={styles.heroOrbBottom} />

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-white/20">
                <Ionicons name="sparkles" size={15} color="#FFFFFF" />
              </View>
              <Text className="font-jakarta-extrabold text-sm uppercase tracking-[2px] text-white">
                DatePe
              </Text>
            </View>
            <View className="rounded-full bg-white/20 px-3 py-1.5">
              <Text className="font-jakarta-semibold text-[11px] text-white">
                Photo review
              </Text>
            </View>
          </View>

          <Text
            accessibilityRole="header"
            className="mt-5 font-jakarta-extrabold text-[30px] leading-[38px] text-white">
            Look your best.{'\n'}Get honest photo feedback.
          </Text>
          <Text className="mt-2.5 font-jakarta-medium text-sm leading-6 text-white/85">
            Upload one profile photo to get a clear suitability verdict, a
            presentation score out of 10, and practical ways to improve it.
          </Text>

          <View className="mt-5 flex-row flex-wrap gap-2">
            {['Clear verdict', 'Score / 10', 'Action tips'].map((label) => (
              <View
                key={label}
                className="rounded-full border border-white/20 bg-white/15 px-3 py-1.5">
                <Text className="font-jakarta-semibold text-[11px] text-white">
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <SurfaceCard className="mt-5 p-5">
          <View className="flex-row items-center gap-3">
            <LinearGradient
              colors={colors.brandGradient}
              style={styles.stepBadge}>
              <Text className="font-jakarta-bold text-sm text-white">1</Text>
            </LinearGradient>
            <View className="flex-1">
              <Text
                accessibilityRole="header"
                className="font-jakarta-bold text-base text-ink">
                Choose one photo
              </Text>
              <Text className="mt-0.5 font-jakarta text-sm leading-5 text-muted">
                A single clear photo works best. JPEG, PNG, or WebP up to{' '}
                {MAX_UPLOAD_MB} MB.
              </Text>
            </View>
          </View>

          <View className="mt-4">
            <PhotoPicker
              photo={photo}
              disabled={isAnalyzing}
              onPhotoSelected={handlePhotoSelected}
              onPickError={(message) => {
                setPickerError(message);
                setSubmitError(null);
              }}
              onClearError={() => setPickerError(null)}
              onRemove={handleRemove}
            />
          </View>

          {pickerError && (
            <View
              accessibilityLiveRegion="polite"
              className="mt-3 flex-row items-start gap-2 rounded-2xl border border-danger/20 bg-danger-soft px-3.5 py-3">
              <Ionicons
                name="alert-circle"
                size={18}
                color={colors.danger}
                style={{ marginTop: 1 }}
              />
              <Text className="flex-1 font-jakarta-medium text-sm leading-5 text-danger">
                {pickerError}
              </Text>
            </View>
          )}

          <View className="mt-4">
            <AppButton
              label="Analyse Photo"
              onPress={handleAnalyze}
              disabled={!hasPhoto}
              icon="sparkles"
              accessibilityHint="Sends the selected photo for presentation analysis"
            />
          </View>

          {submitError && (
            <View
              accessibilityLiveRegion="assertive"
              className="mt-3 gap-3 rounded-2xl border border-danger/20 bg-danger-soft px-3.5 py-3.5">
              <View className="flex-row items-start gap-2">
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color={colors.danger}
                  style={{ marginTop: 1 }}
                />
                <Text className="flex-1 font-jakarta-medium text-sm leading-5 text-danger">
                  {submitError}
                </Text>
              </View>
              <AppButton
                label="Try again"
                variant="secondary"
                icon="refresh"
                onPress={handleAnalyze}
              />
            </View>
          )}
        </SurfaceCard>

        <SurfaceCard className="mt-4 p-5">
          <Text
            accessibilityRole="header"
            className="font-jakarta-bold text-base text-ink">
            How the analysis works
          </Text>
          <View className="mt-4 gap-4">
            {TIPS.map((tip, index) => (
              <View key={tip.title} className="flex-row gap-3">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${TIP_ICON_STYLES[index].box}`}>
                  <Ionicons
                    name={tip.icon}
                    size={17}
                    color={TIP_ICON_STYLES[index].color}
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-jakarta-semibold text-sm text-ink">
                    {tip.title}
                  </Text>
                  <Text className="mt-0.5 font-jakarta text-sm leading-5 text-muted">
                    {tip.text}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </SurfaceCard>

        <LinearGradient
          colors={['#FFF1F7', '#F2EEFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.privacyCard}>
          <View className="flex-row items-center gap-2">
            <Ionicons name="lock-closed" size={15} color={colors.violetDark} />
            <Text
              accessibilityRole="header"
              className="font-jakarta-bold text-sm text-violet-dark">
              Privacy note
            </Text>
          </View>
          <Text className="mt-1.5 font-jakarta text-sm leading-[22px] text-ink-soft">
            Your photo is sent to the DatePe analysis server only when you tap
            Analyse Photo. It is processed in memory for this single check and
            is not stored by the backend. A temporary on-device preview stays
            in app cache for the result screen.
          </Text>
        </LinearGradient>

        <View className="mt-5 flex-row items-start justify-center gap-1.5 px-2">
          <Ionicons
            name="shield-checkmark-outline"
            size={14}
            color={colors.muted}
            style={{ marginTop: 2 }}
          />
          <Text className="flex-1 font-jakarta text-xs leading-5 text-muted">
            Fairness: this tool reviews presentation only. It does not score
            attractiveness, identity, gender, age, skin tone, or background,
            and it does not use face recognition.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 44,
  },
  hero: {
    borderRadius: 32,
    overflow: 'hidden',
    padding: 22,
    shadowColor: colors.violet,
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  heroOrbTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 210,
    height: 210,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  heroOrbBottom: {
    position: 'absolute',
    bottom: -90,
    left: -40,
    width: 190,
    height: 190,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  stepBadge: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCard: {
    marginTop: 16,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(124,92,252,0.12)',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
});
