import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/AppBackground';
import { AppButton } from '@/components/AppButton';
import { FactorRow } from '@/components/FactorRow';
import { FeedbackList } from '@/components/FeedbackList';
import { ImprovementList } from '@/components/ImprovementList';
import { ResultPhoto } from '@/components/ResultPhoto';
import { ScoreCard } from '@/components/ScoreCard';
import { SurfaceCard } from '@/components/SurfaceCard';
import { colors } from '@/constants/colors';
import { FACTOR_ORDER } from '@/constants/scoring';
import { getLastAnalyzedPhotoUri } from '@/state/analysisResult';
import type { PhotoAnalysis } from '@/types/analysis';
import { validateAnalysisResponse } from '@/utils/scorePhoto';

type ParsedResult = {
  analysis: PhotoAnalysis;
  photoUri: string | null;
};

type ResultTab = 'overview' | 'factors' | 'tips';
type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { key: ResultTab; label: string; icon: IconName }[] = [
  { key: 'overview', label: 'Overview', icon: 'grid-outline' },
  { key: 'factors', label: 'Factors', icon: 'stats-chart-outline' },
  { key: 'tips', label: 'Tips', icon: 'bulb-outline' },
];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function normalizePhotoUri(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  const uriPattern = /^(file|content|ph|assets-library|blob|data|https?):/i;
  if (uriPattern.test(trimmed)) return trimmed;

  try {
    const decoded = decodeURIComponent(trimmed);
    if (uriPattern.test(decoded)) return decoded;
  } catch {
    // ignore malformed URI encodings
  }

  return null;
}

function formatSafetyFlag(flag: string): string {
  return flag
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function ResultScreen() {
  const params = useLocalSearchParams<{
    analysis?: string;
    photoUri?: string;
  }>();
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');

  const parsed = useMemo<ParsedResult | null>(() => {
    const rawAnalysis = firstParam(params.analysis);
    if (!rawAnalysis) return null;

    try {
      const analysis = validateAnalysisResponse(JSON.parse(rawAnalysis));
      return {
        analysis,
        photoUri:
          normalizePhotoUri(getLastAnalyzedPhotoUri() ?? undefined) ??
          normalizePhotoUri(firstParam(params.photoUri)),
      };
    } catch {
      return null;
    }
  }, [params.analysis, params.photoUri]);

  if (!parsed) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        style={styles.safeArea}>
        <AppBackground />
        <View className="flex-1 justify-center px-5">
          <SurfaceCard className="items-center p-6">
            <View style={styles.emptyIcon}>
              <Ionicons name="alert-circle-outline" size={24} color="#FFFFFF" />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-3 text-center font-jakarta-bold text-lg text-ink">
              Result unavailable
            </Text>
            <Text className="mt-1.5 text-center font-jakarta text-sm leading-5 text-muted">
              Go back and analyse your photo again.
            </Text>
            <View className="mt-4 w-full">
              <AppButton
                label="Analyse a photo"
                icon="images-outline"
                onPress={() => router.dismissTo('/')}
              />
            </View>
          </SurfaceCard>
        </View>
      </SafeAreaView>
    );
  }

  const { analysis, photoUri } = parsed;
  const hasSafetyWarning = analysis.safetyFlags.length > 0;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={styles.safeArea}>
      <AppBackground />
      <View style={styles.content}>
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.dismissTo('/')}
            accessibilityRole="button"
            accessibilityLabel="Back to upload screen"
            style={styles.iconButton}>
            <Ionicons name="arrow-back" size={18} color={colors.ink} />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="font-jakarta-extrabold text-[22px] text-ink">
            Your photo analysis
          </Text>
        </View>

        <SurfaceCard className="mt-4 p-4">
          <View className="flex-row gap-4">
            <View style={styles.photoFrame}>
              {photoUri ? (
                <ResultPhoto key={photoUri} uri={photoUri} />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={26}
                  color={colors.muted}
                />
              )}
            </View>
            <ScoreCard score={analysis.score} verdict={analysis.verdict} />
          </View>
        </SurfaceCard>

        {hasSafetyWarning && (
          <View
            accessibilityLiveRegion="polite"
            className="mt-3 rounded-2xl border border-danger/20 bg-danger-soft px-3.5 py-3">
            <View className="flex-row items-center gap-1.5">
              <Ionicons
                name="shield-half-outline"
                size={14}
                color={colors.danger}
              />
              <Text className="font-jakarta-bold text-xs text-danger">
                Flagged for review
              </Text>
            </View>
            <View className="mt-2 flex-row flex-wrap gap-1.5">
              {analysis.safetyFlags.map((flag) => (
                <View
                  key={flag}
                  className="rounded-full bg-white/80 px-2.5 py-1">
                  <Text className="font-jakarta-semibold text-[11px] text-danger">
                    {formatSafetyFlag(flag)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View
          accessibilityRole="tablist"
          className="mt-3 flex-row rounded-[22px] border border-white bg-white/85 p-1.5"
          style={styles.tabBar}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: isActive }}
                className="flex-1 px-0.5">
                {isActive ? (
                  <LinearGradient
                    colors={colors.brandGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.tab, styles.tabActive]}>
                    <Ionicons name={tab.icon} size={15} color="#FFFFFF" />
                    <Text className="font-jakarta-bold text-xs text-white">
                      {tab.label}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.tab}>
                    <Ionicons
                      name={tab.icon}
                      size={15}
                      color={colors.muted}
                    />
                    <Text className="font-jakarta-semibold text-xs text-muted">
                      {tab.label}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          className="mt-3 flex-1"
          contentContainerStyle={styles.tabContent}
          showsVerticalScrollIndicator={false}>
          {activeTab === 'overview' && (
            <>
              <SurfaceCard className="p-4">
                <View className="flex-row items-center gap-2">
                  <View className="h-7 w-7 items-center justify-center rounded-xl bg-brand-soft">
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={14}
                      color={colors.brandDark}
                    />
                  </View>
                  <Text className="font-jakarta-bold text-sm text-ink">
                    Summary
                  </Text>
                </View>
                <Text className="mt-2 font-jakarta text-sm leading-[21px] text-ink-soft">
                  {analysis.summary}
                </Text>
              </SurfaceCard>

              <View className="mt-3 flex-row gap-3">
                <View className="flex-1 rounded-[22px] border border-white bg-success-soft p-3">
                  <View className="flex-row items-center gap-1.5">
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={colors.success}
                    />
                    <Text className="font-jakarta-bold text-[11px] uppercase tracking-wide text-success">
                      Strengths
                    </Text>
                  </View>
                  <View className="mt-2">
                    <FeedbackList
                      items={analysis.strengths}
                      tone="success"
                      emptyText="None noted."
                    />
                  </View>
                </View>

                <View className="flex-1 rounded-[22px] border border-white bg-warning-soft p-3">
                  <View className="flex-row items-center gap-1.5">
                    <Ionicons
                      name="alert-circle"
                      size={15}
                      color={colors.warning}
                    />
                    <Text className="font-jakarta-bold text-[11px] uppercase tracking-wide text-warning">
                      Weaknesses
                    </Text>
                  </View>
                  <View className="mt-2">
                    <FeedbackList
                      items={analysis.weaknesses}
                      tone="warning"
                      emptyText="None noted."
                    />
                  </View>
                </View>
              </View>

              <View className="mt-3 flex-row items-start gap-2 rounded-2xl border border-white bg-white/70 px-3 py-2.5">
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={colors.muted}
                  style={{ marginTop: 1 }}
                />
                <Text className="flex-1 font-jakarta text-[11px] leading-[16px] text-muted">
                  {analysis.fairnessNote}
                </Text>
              </View>
            </>
          )}

          {activeTab === 'factors' && (
            <View className="flex-row flex-wrap justify-between">
              {FACTOR_ORDER.map((factorKey) => (
                <View key={factorKey} className="w-[48%]">
                  <FactorRow
                    factorKey={factorKey}
                    score={analysis.factors[factorKey]}
                  />
                </View>
              ))}
            </View>
          )}

          {activeTab === 'tips' && (
            <ImprovementList items={analysis.improvements} />
          )}
        </ScrollView>

        <View className="pb-3 pt-2">
          <AppButton
            label="Analyse another photo"
            icon="refresh"
            onPress={() => router.dismissTo('/')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#5B2145',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  photoFrame: {
    width: 104,
    height: 136,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  tabBar: {
    shadowColor: '#5B2145',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tab: {
    minHeight: 38,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  tabActive: {
    shadowColor: colors.brand,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  tabContent: {
    paddingBottom: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
});
