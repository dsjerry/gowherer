import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { ExpoGaodeMapModule } from 'expo-gaode-map';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActiveJourneyCard } from '@/components/active-journey-card';
import { CityWalkEntryCard } from '@/components/city-walk-entry-card';
import { CityWalkJourneyMap } from '@/components/city-walk-journey-map';
import { DataLoadError } from '@/components/data-load-error';
import { JourneyCreateCard } from '@/components/journey-create-card';
import { MediaPreviewModal } from '@/components/media-preview-modal';
import { TemplateModal } from '@/components/template-modal';
import { TimelineList } from '@/components/timeline-list';
import { useCityWalkTrack } from '@/hooks/use-city-walk-track';
import { useI18n } from '@/hooks/locale-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useJourneys } from '@/hooks/use-journeys';
import { useLocationTracking } from '@/hooks/use-location-tracking';
import { stopLocationTracking, syncBufferedTrackLocations } from '@/lib/background-location';
import { findCityWalkPlanForJourney } from '@/lib/city-walk-storage';
import { getLocalLogFileUri, logLocalError, logLocalInfo } from '@/lib/local-log';
import { persistTimelineMedia } from '@/lib/media-storage';
import { consumePendingLocation } from '@/lib/pending-location';
import { setPendingWalkMapPlan } from '@/lib/pending-walk-map';
import {
  getDefaultEntryTemplateConfig,
  loadEntryTemplateConfig,
  saveEntryTemplateConfig,
} from '@/lib/template-storage-i18n';
import { CityWalkPlan } from '@/types/city-walk';
import {
  EntryCost,
  JourneyCostMode,
  JourneyKind,
  MediaType,
  TimelineEntry,
  TimelineLocation,
  TimelineMedia,
} from '@/types/journey';
import { EntryTemplate, EntryTemplateConfig } from '@/types/template';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseTagsInput(raw: string) {
  return Array.from(
    new Set(
      raw
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

function buildTimelineMedia(asset: ImagePicker.ImagePickerAsset): TimelineMedia {
  const type: MediaType = asset.type === 'video' ? 'video' : 'photo';
  return {
    id: createId('media'),
    uri: asset.uri,
    type,
    thumbnailUri: undefined,
  };
}

function buildManualTimelineLocation(
  location: TimelineLocation | undefined,
  capturedAt: string,
): TimelineLocation | undefined {
  if (!location) {
    return undefined;
  }

  return {
    ...location,
    capturedAt: location.capturedAt ?? capturedAt,
    source: 'manual',
  };
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function JourneyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const { t, locale } = useI18n();
  const isDark = colorScheme === 'dark';

  const pageTitleColor = { color: isDark ? '#e2e8f0' : '#0f172a' };
  const pageSubTitleColor = { color: isDark ? '#94a3b8' : '#475569' };

  // ---- Journey data -------------------------------------------------------
  const {
    loading,
    loadError,
    retryLoad,
    activeJourney,
    completedJourneysCount,
    addJourney,
    completeJourney,
    addEntry,
    updateEntry,
    removeEntry,
    toggleEntryFavorite,
    refreshJourneys,
  } = useJourneys();

  // ---- Location tracking --------------------------------------------------
  const { locationTracking, trackingBusy, handleTrackingChange } = useLocationTracking(
    activeJourney,
    refreshJourneys,
  );

  // ---- City Walk route on the active journey ------------------------------
  const isFocused = useIsFocused();
  const [activeWalkPlan, setActiveWalkPlan] = useState<CityWalkPlan | null>(null);
  // 只读取当前旅程的轨迹，5 秒刷新一次，边走边更新
  const walkedTrack = useCityWalkTrack(activeJourney?.id, Boolean(activeWalkPlan));

  // AMap 同时存在多个地图实例会黑屏：离开本页时卸载地图，交给其他页面的地图
  const showWalkMap = isFocused && Boolean(activeWalkPlan);

  useEffect(() => {
    let active = true;
    const journeyId = activeJourney?.id;
    if (!journeyId) {
      setActiveWalkPlan(null);
      return;
    }
    void (async () => {
      try {
        const plan = await findCityWalkPlanForJourney(journeyId);
        if (active) {
          setActiveWalkPlan(plan ?? null);
        }
      } catch (error) {
        void logLocalError('JourneyScreen', 'failed to load city walk plan', error);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeJourney?.id]);

  // ---- Draft entry state --------------------------------------------------
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryText, setEntryText] = useState('');
  const [entryTagsInput, setEntryTagsInput] = useState('');
  const [draftLocation, setDraftLocation] = useState<TimelineLocation>();
  const [draftMedia, setDraftMedia] = useState<TimelineMedia[]>([]);
  // 交通费草稿：出行方式跨条目保留便于连续录入，金额随保存/重置清空
  const [draftCostMode, setDraftCostMode] = useState<JourneyCostMode>('metro');
  const [draftCostAmount, setDraftCostAmount] = useState('');

  // ---- New-journey form ---------------------------------------------------
  const [journeyTitle, setJourneyTitle] = useState('');
  const [journeyTagsInput, setJourneyTagsInput] = useState('');
  const [journeyKind, setJourneyKind] = useState<JourneyKind>('travel');
  const [creating, setCreating] = useState(false);

  // ---- Templates ----------------------------------------------------------
  const [templateConfig, setTemplateConfig] = useState<EntryTemplateConfig>(
    getDefaultEntryTemplateConfig(locale),
  );
  const [templateModalVisible, setTemplateModalVisible] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const stored = await loadEntryTemplateConfig(locale);
      if (!active) return;
      setTemplateConfig(stored);
    })();
    return () => {
      active = false;
    };
  }, [locale]);

  const templateKind: JourneyKind = activeJourney?.kind ?? journeyKind;
  const entryTemplates = useMemo(
    () => templateConfig[templateKind],
    [templateConfig, templateKind],
  );

  // ---- Media / audio state ------------------------------------------------
  const [pickingMedia, setPickingMedia] = useState(false);
  const [openingLocationPicker, setOpeningLocationPicker] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const [previewMedia, setPreviewMedia] = useState<TimelineMedia | null>(null);

  // ---- Sync data when the tab regains focus -------------------------------
  // Other screens (journey detail, city walk) write journeys while this tab
  // stays mounted, so returning here must re-read storage instead of showing
  // the state captured at mount.
  const hasFocusedOnceRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnceRef.current) {
        // 首次聚焦由 useJourneys 的挂载加载负责，避免重复读取
        hasFocusedOnceRef.current = true;
        return;
      }
      void refreshJourneys();
    }, [refreshJourneys]),
  );

  // ---- Pending location from picker page ----------------------------------
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const picked = await consumePendingLocation();
        if (active && picked) {
          setDraftLocation(picked);
          void logLocalInfo('JourneyScreen', 'location selected from picker page', picked);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  // ---- Handlers: journey CRUD --------------------------------------------

  async function handleCreateJourney() {
    const title = journeyTitle.trim();
    if (!title) {
      Alert.alert(t('journey.alertEnterTitleTitle'), t('journey.alertEnterTitleBody'));
      return;
    }
    if (activeJourney) {
      Alert.alert(t('journey.alertActiveJourneyTitle'), t('journey.alertActiveJourneyBody'));
      return;
    }
    setCreating(true);
    try {
      const tags = parseTagsInput(journeyTagsInput);
      await addJourney(title, journeyKind, tags);
      setJourneyTitle('');
      setJourneyTagsInput('');
      setJourneyKind('travel');
    } finally {
      setCreating(false);
    }
  }

  async function handleEndJourney() {
    if (!activeJourney) return;
    try {
      await stopLocationTracking();
      await syncBufferedTrackLocations(activeJourney.id);
    } catch (error) {
      void logLocalError(
        'JourneyScreen',
        'failed to stop location tracking while ending journey',
        error,
      );
    }
    await completeJourney(activeJourney.id);
    resetDraft();
  }

  // ---- Handlers: entry draft ----------------------------------------------

  function resetDraft() {
    setEditingEntryId(null);
    setEntryText('');
    setEntryTagsInput('');
    setDraftLocation(undefined);
    setDraftMedia([]);
    setDraftCostAmount('');
    if (recorderState.isRecording) {
      void audioRecorder.stop();
    }
  }

  function startEditEntry(entry: TimelineEntry) {
    setEditingEntryId(entry.id);
    setEntryText(entry.text);
    setEntryTagsInput(entry.tags.join(', '));
    setDraftLocation(entry.location);
    setDraftMedia(entry.media);
    if (entry.cost) {
      setDraftCostMode(entry.cost.mode);
      setDraftCostAmount(String(entry.cost.amount));
    } else {
      setDraftCostAmount('');
    }
  }

  async function handleDeleteEntry(entryId: string) {
    if (!activeJourney) return;
    await removeEntry(activeJourney.id, entryId);
    if (editingEntryId === entryId) {
      resetDraft();
    }
  }

  async function handleToggleFavorite(entryId: string) {
    if (!activeJourney) return;
    await toggleEntryFavorite(activeJourney.id, entryId);
  }

  /** 返回 undefined 表示未填写，null 表示填写无效（已弹窗提示） */
  function buildDraftCost(): EntryCost | null | undefined {
    const amountText = draftCostAmount.trim();
    if (!amountText) {
      return undefined;
    }
    const amount = Math.round(Number(amountText) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(
        t('journey.cost.alertInvalidAmountTitle'),
        t('journey.cost.alertInvalidAmountBody'),
      );
      return null;
    }
    return { mode: draftCostMode, amount };
  }

  async function handleSaveEntry() {
    if (!activeJourney) return;
    const text = entryText.trim();
    const tags = parseTagsInput(entryTagsInput);
    const cost = buildDraftCost();
    if (cost === null) return;
    if (!text && draftMedia.length === 0 && !draftLocation && tags.length === 0 && !cost) {
      Alert.alert(t('journey.recordEmptyTitle'), t('journey.recordEmptyBody'));
      return;
    }

    setSavingEntry(true);
    try {
      const persistedMedia = await persistTimelineMedia(draftMedia);
      if (editingEntryId) {
        const original = activeJourney.entries.find((e) => e.id === editingEntryId);
        const createdAt = original?.createdAt ?? new Date().toISOString();
        const entry: TimelineEntry = {
          id: editingEntryId,
          createdAt,
          text,
          tags,
          location: buildManualTimelineLocation(
            draftLocation,
            original?.location?.capturedAt ?? createdAt,
          ),
          media: persistedMedia,
          cost,
        };
        await updateEntry(activeJourney.id, entry);
      } else {
        const createdAt = new Date().toISOString();
        const entry: TimelineEntry = {
          id: createId('entry'),
          createdAt,
          text,
          tags,
          location: buildManualTimelineLocation(draftLocation, createdAt),
          media: persistedMedia,
          cost,
        };
        await addEntry(activeJourney.id, entry);
      }
      resetDraft();
    } finally {
      setSavingEntry(false);
    }
  }

  // ---- Handlers: template CRUD -------------------------------------------

  async function updateTemplateConfig(next: EntryTemplateConfig) {
    setTemplateConfig(next);
    await saveEntryTemplateConfig(locale, next);
  }

  async function handleSaveTemplate(
    label: string,
    text: string,
    tags: string[],
    editingId: string | null,
  ) {
    const templates = templateConfig[templateKind];
    const nextTemplate: EntryTemplate = {
      id: editingId ?? createId(`template-${templateKind}`),
      label,
      text,
      tags,
    };
    const nextTemplates = editingId
      ? templates.map((t) => (t.id === editingId ? nextTemplate : t))
      : [...templates, nextTemplate];
    await updateTemplateConfig({
      ...templateConfig,
      [templateKind]: nextTemplates,
    });
  }

  async function handleRemoveTemplate(templateId: string) {
    const templates = templateConfig[templateKind];
    const nextTemplates = templates.filter((t) => t.id !== templateId);
    if (nextTemplates.length === 0) return; // guarded by modal
    await updateTemplateConfig({
      ...templateConfig,
      [templateKind]: nextTemplates,
    });
  }

  async function handleResetTemplates() {
    const defaults = getDefaultEntryTemplateConfig(locale);
    await updateTemplateConfig({
      ...templateConfig,
      [templateKind]: defaults[templateKind],
    });
  }

  // ---- Handlers: media / audio / location ---------------------------------

  async function pickMediaFromLibrary() {
    setPickingMedia(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(t('journey.alertAlbumDeniedTitle'), t('journey.alertAlbumDeniedBody'));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 0.8,
      });
      if (result.canceled || result.assets.length === 0) return;
      setDraftMedia((prev) => [...prev, ...result.assets.map(buildTimelineMedia)]);
    } finally {
      setPickingMedia(false);
    }
  }

  async function captureMediaWithCamera(type: MediaType) {
    setPickingMedia(true);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t('journey.alertCameraDeniedTitle'), t('journey.alertCameraDeniedBody'));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes:
          type === 'video'
            ? ImagePicker.MediaTypeOptions.Videos
            : ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        videoMaxDuration: 120,
      });
      if (result.canceled || result.assets.length === 0) return;
      setDraftMedia((prev) => [...prev, ...result.assets.map(buildTimelineMedia)]);
    } finally {
      setPickingMedia(false);
    }
  }

  async function startRecording() {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('journey.alertMicDeniedTitle'), t('journey.alertMicDeniedBody'));
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await audioRecorder.prepareToRecordAsync();
    audioRecorder.record();
  }

  async function stopRecording() {
    if (!recorderState.isRecording) return;
    await audioRecorder.stop();
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
    const uri = audioRecorder.uri;
    if (uri) {
      setDraftMedia((prev) => [
        ...prev,
        {
          id: createId('audio'),
          uri,
          type: 'audio' as const,
          thumbnailUri: undefined,
        },
      ]);
    }
  }

  async function openAmapPlacePicker() {
    setOpeningLocationPicker(true);
    try {
      if (Platform.OS !== 'android') {
        Alert.alert(t('journey.alertMapUnsupportedTitle'), t('journey.alertMapUnsupportedBody'));
        return;
      }
      const perm = await ExpoGaodeMapModule.requestLocationPermission();
      if (!perm.granted) {
        Alert.alert(t('journey.alertLocationDeniedTitle'), t('journey.alertLocationDeniedBody'));
        return;
      }
      void logLocalInfo('JourneyScreen', 'open map picker page');
      const initial = draftLocation
        ? JSON.stringify({
            latitude: draftLocation.latitude,
            longitude: draftLocation.longitude,
            placeName: draftLocation.placeName,
          })
        : undefined;
      router.push({
        pathname: '/location-picker',
        params: initial ? { initial } : {},
      });
    } catch (error) {
      void logLocalError('JourneyScreen', error, { stage: 'open-map-picker' });
      Alert.alert(
        t('journey.alertOpenMapFailedTitle'),
        t('journey.alertOpenMapFailedBody', { uri: getLocalLogFileUri() }),
      );
    } finally {
      setOpeningLocationPicker(false);
    }
  }

  // ---- Render -------------------------------------------------------------

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={[styles.pageWrap, { paddingTop: insets.top }]}>
        <DataLoadError onRetry={() => void retryLoad()} />
      </View>
    );
  }

  const cityWalkSection =
    showWalkMap && activeWalkPlan ? (
      <CityWalkJourneyMap
        plan={activeWalkPlan}
        walkedTrack={walkedTrack}
        onOpenMap={() => {
          setPendingWalkMapPlan(activeWalkPlan);
          router.push('/walk-map');
        }}
        onOpenPlan={() =>
          router.push({ pathname: '/city-walk', params: { planId: activeWalkPlan.id } })
        }
      />
    ) : (
      <CityWalkEntryCard onPress={() => router.push('/city-walk')} />
    );

  return (
    <View style={styles.pageWrap}>
      <ScrollView
        style={{ backgroundColor: isDark ? '#0b1220' : '#f3f5f3' }}
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 104 },
        ]}
      >
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, pageTitleColor]}>{t('journey.screenTitle')}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: isDark ? '#102b2b' : '#e5f1ed' }]}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: activeJourney ? '#0f766e' : isDark ? '#64748b' : '#94a3b8' },
            ]}
          />
          <Text style={[styles.pageSubTitle, pageSubTitleColor]}>
            {t('journey.screenSummary', {
              count: completedJourneysCount,
              status: activeJourney ? t('journey.statusActive') : t('journey.statusInactive'),
            })}
          </Text>
        </View>

        {/* Create or Active journey card */}
        {!activeJourney ? (
          <>
            {cityWalkSection}
            <JourneyCreateCard
              journeyTitle={journeyTitle}
              onChangeTitle={setJourneyTitle}
              journeyTagsInput={journeyTagsInput}
              onChangeTagsInput={setJourneyTagsInput}
              journeyKind={journeyKind}
              onChangeKind={setJourneyKind}
              creating={creating}
              onCreateJourney={handleCreateJourney}
            />
          </>
        ) : (
          <>
            <ActiveJourneyCard
              activeJourney={activeJourney}
              onEndJourney={handleEndJourney}
              locationTracking={locationTracking}
              trackingBusy={trackingBusy}
              onLocationTrackingChange={handleTrackingChange}
              editingEntryId={editingEntryId}
              entryText={entryText}
              onEntryTextChange={setEntryText}
              entryTagsInput={entryTagsInput}
              onEntryTagsInputChange={setEntryTagsInput}
              draftLocation={draftLocation}
              onRemoveDraftLocation={() => setDraftLocation(undefined)}
              draftMedia={draftMedia}
              onRemoveDraftMedia={(id) => setDraftMedia((prev) => prev.filter((m) => m.id !== id))}
              entryTemplates={entryTemplates}
              onApplyTemplate={(template) => {
                const text = entryText.trim();
                const nextText = text ? `${text}\n${template.text}` : template.text;
                const currentTags = parseTagsInput(entryTagsInput);
                const merged = Array.from(new Set([...currentTags, ...template.tags]));
                setEntryText(nextText);
                setEntryTagsInput(merged.join(', '));
              }}
              onOpenTemplateModal={() => setTemplateModalVisible(true)}
              savingEntry={savingEntry}
              onSaveEntry={handleSaveEntry}
              onResetDraft={resetDraft}
              openingLocationPicker={openingLocationPicker}
              onOpenLocationPicker={openAmapPlacePicker}
              pickingMedia={pickingMedia}
              onPickMediaFromLibrary={pickMediaFromLibrary}
              onCapturePhoto={() => captureMediaWithCamera('photo')}
              onCaptureVideo={() => captureMediaWithCamera('video')}
              isRecording={recorderState.isRecording}
              onStartRecording={startRecording}
              onStopRecording={stopRecording}
              draftCostMode={draftCostMode}
              onDraftCostModeChange={setDraftCostMode}
              draftCostAmount={draftCostAmount}
              onDraftCostAmountChange={setDraftCostAmount}
            />

            {cityWalkSection}

            {/* Timeline */}
            {activeJourney.entries.length > 0 ? (
              <TimelineList
                entries={activeJourney.entries}
                onEditEntry={startEditEntry}
                onDeleteEntry={handleDeleteEntry}
                onToggleFavorite={handleToggleFavorite}
                onPreviewMedia={setPreviewMedia}
              />
            ) : null}
          </>
        )}

        {/* Template modal */}
        <TemplateModal
          visible={templateModalVisible}
          onClose={() => setTemplateModalVisible(false)}
          templateKind={templateKind}
          entryTemplates={entryTemplates}
          onSave={handleSaveTemplate}
          onRemove={handleRemoveTemplate}
          onReset={handleResetTemplates}
        />

        {/* Media preview */}
        <MediaPreviewModal previewMedia={previewMedia} onClose={() => setPreviewMedia(null)} />
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Remaining styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  pageWrap: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    gap: 14,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: '#0f172a',
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginTop: -4,
    marginBottom: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pageSubTitle: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
});
