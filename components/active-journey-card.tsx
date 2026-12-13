import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { AudioPlayer } from '@/components/audio-player';
import { getCityWalkTheme } from '@/components/city-walk-theme';
import { MediaVideoCover } from '@/components/media-viewers';
import { JourneyToolIcon, type JourneyToolIconName } from '@/components/ui/journey-tool-icon';
import { useI18n } from '@/hooks/locale-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { JOURNEY_COST_MODES } from '@/lib/journey-cost';
import {
  Journey,
  JourneyCostMode,
  JourneyKind,
  TimelineLocation,
  TimelineMedia,
} from '@/types/journey';
import { EntryTemplate } from '@/types/template';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

interface Props {
  activeJourney: Journey;

  // End journey
  onEndJourney: () => void;

  // Location tracking
  locationTracking: boolean;
  trackingBusy: boolean;
  onLocationTrackingChange: (value: boolean) => void;

  // Entry draft
  editingEntryId: string | null;
  entryText: string;
  onEntryTextChange: (text: string) => void;
  entryTagsInput: string;
  onEntryTagsInputChange: (text: string) => void;
  draftLocation: TimelineLocation | undefined;
  onRemoveDraftLocation: () => void;
  draftMedia: TimelineMedia[];
  onRemoveDraftMedia: (id: string) => void;

  // Templates
  entryTemplates: EntryTemplate[];
  onApplyTemplate: (template: EntryTemplate) => void;
  onOpenTemplateModal: () => void;

  // Actions
  savingEntry: boolean;
  onSaveEntry: () => void;
  onResetDraft: () => void;

  // Media & Location pickers
  openingLocationPicker: boolean;
  onOpenLocationPicker: () => void;
  pickingMedia: boolean;
  onPickMediaFromLibrary: () => void;
  onCapturePhoto: () => void;
  onCaptureVideo: () => void;

  // Audio
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;

  // Entry cost draft
  draftCostMode: JourneyCostMode;
  onDraftCostModeChange: (mode: JourneyCostMode) => void;
  draftCostAmount: string;
  onDraftCostAmountChange: (amount: string) => void;
}

const lightPalette = {
  heroBg: '#e8f2ea',
  heroText: '#173b34',
  heroMuted: '#527166',
  heroChip: 'rgba(255,255,255,0.72)',
  heroAccent: '#bd6847',
  heroBlob: 'rgba(35,115,89,0.06)',
  heroButton: '#ffffff',
  heroButtonText: '#176b58',
  surface: '#ffffff',
  tint: '#f0f6f3',
  tintLine: '#e1ebe5',
  primary: '#0f766e',
  onPrimary: '#ffffff',
  primarySoft: '#d7f0ea',
  onPrimarySoft: '#0b5f58',
  text: '#10231f',
  muted: '#5f7068',
  input: '#f7f9f7',
  inputLine: '#d9e4de',
  placeholder: '#8a9a94',
  switchOff: '#b8c7c1',
};

const darkPalette = {
  heroBg: '#213b37',
  heroText: '#e7f5ee',
  heroMuted: '#b6d8c8',
  heroChip: 'rgba(255,255,255,0.1)',
  heroAccent: '#ffb38c',
  heroBlob: 'rgba(255,255,255,0.04)',
  heroButton: '#33544c',
  heroButtonText: '#dcf5e7',
  surface: '#1b292a',
  tint: '#12242a',
  tintLine: '#284044',
  primary: '#5eead4',
  onPrimary: '#0b1f1c',
  primarySoft: '#134e4a',
  onPrimarySoft: '#9cf2e4',
  text: '#e2e8f0',
  muted: '#94a3b8',
  input: '#101b22',
  inputLine: '#2b3d43',
  placeholder: '#7b8b93',
  switchOff: '#475569',
};

function mediaPreviewUri(media: TimelineMedia) {
  if (media.type === 'video') return media.thumbnailUri;
  if (media.type === 'audio') return undefined;
  return media.uri;
}

function SectionTitle({
  palette,
  icon,
  title,
  trailing,
}: {
  palette: typeof lightPalette;
  icon: IconName;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIcon, { backgroundColor: palette.primarySoft }]}>
        <MaterialIcons name={icon} size={16} color={palette.primary} />
      </View>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>
      {trailing ? <View style={styles.sectionTrailing}>{trailing}</View> : null}
    </View>
  );
}

export function ActiveJourneyCard({
  activeJourney,
  locationTracking,
  trackingBusy,
  onEndJourney,
  onLocationTrackingChange,
  editingEntryId,
  entryText,
  onEntryTextChange,
  entryTagsInput,
  onEntryTagsInputChange,
  draftLocation,
  onRemoveDraftLocation,
  draftMedia,
  onRemoveDraftMedia,
  entryTemplates,
  onApplyTemplate,
  onOpenTemplateModal,
  savingEntry,
  onSaveEntry,
  onResetDraft,
  openingLocationPicker,
  onOpenLocationPicker,
  pickingMedia,
  onPickMediaFromLibrary,
  onCapturePhoto,
  onCaptureVideo,
  isRecording,
  onStartRecording,
  onStopRecording,
  draftCostMode,
  onDraftCostModeChange,
  draftCostAmount,
  onDraftCostAmountChange,
}: Props) {
  const { t } = useI18n();
  const isDark = useColorScheme() === 'dark';
  const p = isDark ? darkPalette : lightPalette;
  const walk = getCityWalkTheme(isDark);
  const [costExpanded, setCostExpanded] = useState(false);

  useEffect(() => {
    if (draftCostAmount) setCostExpanded(true);
  }, [draftCostAmount]);

  function kindLabel(kind: JourneyKind) {
    return t(kind === 'travel' ? 'journey.kind.travel' : 'journey.kind.commute');
  }

  function formatDateTime(iso: string) {
    const date = new Date(iso);
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${mm}/${dd} ${hh}:${min}`;
  }

  const kindIcon: IconName = activeJourney.kind === 'travel' ? 'luggage' : 'train';
  const inputStyle = { backgroundColor: p.surface, borderColor: p.inputLine, color: p.text };
  const toolTones = {
    location: isDark ? '#3b2b27' : '#fff0e7',
    media: isDark ? '#203941' : '#e6f3f6',
    audio: isDark ? '#402b2d' : '#fcece8',
  };

  const toolButtons: {
    key: string;
    tone: keyof typeof toolTones;
    icon: JourneyToolIconName;
    label: string;
    onPress: () => void;
    disabled: boolean;
    active?: boolean;
  }[] = [
    {
      key: 'location',
      tone: 'location',
      icon: 'location',
      label: openingLocationPicker ? t('journey.openingMap') : t('journey.addLocation'),
      onPress: onOpenLocationPicker,
      disabled: openingLocationPicker,
    },
    {
      key: 'album',
      tone: 'media',
      icon: 'album',
      label: pickingMedia ? t('journey.readingAlbum') : t('journey.addFromAlbum'),
      onPress: onPickMediaFromLibrary,
      disabled: pickingMedia,
    },
    {
      key: 'photo',
      tone: 'media',
      icon: 'photo',
      label: pickingMedia ? t('journey.processingMedia') : t('journey.takePhoto'),
      onPress: onCapturePhoto,
      disabled: pickingMedia,
    },
    {
      key: 'video',
      tone: 'media',
      icon: 'video',
      label: pickingMedia ? t('journey.processingMedia') : t('journey.takeVideo'),
      onPress: onCaptureVideo,
      disabled: pickingMedia,
    },
    {
      key: 'audio',
      tone: 'audio',
      icon: 'audio',
      label: isRecording ? t('journey.stopRecording') : t('journey.recordAudio'),
      onPress: isRecording ? onStopRecording : onStartRecording,
      disabled: pickingMedia,
      active: isRecording,
    },
  ];

  return (
    <View style={[styles.card, { backgroundColor: walk.surface, borderColor: walk.line }]}>
      <View style={[styles.hero, { backgroundColor: p.heroBg }]}>
        <View
          style={[styles.heroBlobLarge, { backgroundColor: p.heroBlob }]}
          pointerEvents="none"
        />
        <View
          style={[styles.heroBlobSmall, { backgroundColor: p.heroBlob }]}
          pointerEvents="none"
        />
        <View style={styles.heroTop}>
          <View style={[styles.heroChip, { backgroundColor: p.heroChip }]}>
            <MaterialIcons name={kindIcon} size={13} color={p.heroAccent} />
            <Text style={[styles.heroChipText, { color: p.heroText }]}>
              {kindLabel(activeJourney.kind)} · {formatDateTime(activeJourney.createdAt)}
            </Text>
          </View>
          <Pressable
            style={[styles.endButton, { backgroundColor: p.heroButton }]}
            onPress={onEndJourney}
            accessibilityRole="button"
          >
            <MaterialIcons name="flag" size={14} color={p.heroButtonText} />
            <Text style={[styles.endButtonText, { color: p.heroButtonText }]}>
              {t('journey.endJourney')}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.heroTitle, { color: p.heroText }]} numberOfLines={2}>
          {activeJourney.title}
        </Text>
        <View style={styles.heroStat}>
          <MaterialIcons name="auto-stories" size={14} color={p.heroMuted} />
          <Text style={[styles.heroStatText, { color: p.heroMuted }]}>
            {t('journey.entryCount', { count: activeJourney.entries.length })}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={[styles.tracking, { backgroundColor: p.tint, borderColor: p.tintLine }]}>
          <View style={[styles.tile, { backgroundColor: p.surface }]}>
            <MaterialIcons name="my-location" size={18} color={p.primary} />
          </View>
          <View style={styles.trackingCopy}>
            <Text style={[styles.label, { color: p.text }]}>{t('journey.locationTracking')}</Text>
            {locationTracking && activeJourney.trackLocations.length > 0 ? (
              <Text style={[styles.hint, { color: p.muted }]}>
                {t('journey.trackingPoints', { count: activeJourney.trackLocations.length })}
              </Text>
            ) : null}
          </View>
          <Switch
            value={locationTracking}
            onValueChange={onLocationTrackingChange}
            disabled={trackingBusy}
            trackColor={{ false: p.switchOff, true: p.primary }}
            thumbColor="#ffffff"
          />
        </View>

        <View
          style={[
            styles.section,
            styles.editorPanel,
            { backgroundColor: p.tint, borderColor: p.tintLine },
          ]}
        >
          <SectionTitle
            palette={p}
            icon="edit-note"
            title={t('journey.recordEditorTitle', {
              mode: editingEntryId ? t('journey.modeEdit') : t('journey.modeCreate'),
            })}
          />
          <View style={styles.rowBetween}>
            <Text style={[styles.hint, { color: p.muted }]}>
              {t('journey.templateShortcuts', { kind: kindLabel(activeJourney.kind) })}
            </Text>
            <Pressable onPress={onOpenTemplateModal} hitSlop={6}>
              <Text style={[styles.linkText, { color: p.primary }]}>
                {t('journey.manageTemplates')}
              </Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {entryTemplates.map((template) => (
              <Pressable
                key={template.id}
                style={[styles.chip, { backgroundColor: p.surface, borderColor: p.tintLine }]}
                onPress={() => onApplyTemplate(template)}
              >
                <Text style={[styles.chipText, { color: p.onPrimarySoft }]}>{template.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <TextInput
            value={entryText}
            onChangeText={onEntryTextChange}
            placeholder={t('journey.entryTextPlaceholder')}
            placeholderTextColor={p.placeholder}
            style={[styles.input, styles.textArea, inputStyle]}
            multiline
          />
          <View style={[styles.tagInputShell, inputStyle]}>
            <MaterialIcons name="sell" size={17} color={p.primary} />
            <TextInput
              value={entryTagsInput}
              onChangeText={onEntryTagsInputChange}
              placeholder={t('journey.entryTagsPlaceholder')}
              placeholderTextColor={p.placeholder}
              style={[styles.tagInput, { color: p.text }]}
            />
          </View>
        </View>

        {draftMedia.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaRow}>
            {draftMedia.map((item) =>
              item.type === 'audio' ? (
                <View
                  key={item.id}
                  style={[
                    styles.mediaBox,
                    { borderColor: p.inputLine, backgroundColor: p.surface },
                  ]}
                >
                  <AudioPlayer uri={item.uri} label={t('journey.audioBadge')} />
                  <View style={[styles.mediaFooter, { backgroundColor: p.input }]}>
                    <Text style={[styles.mediaBadge, { color: p.text }]}>
                      {t('journey.audioBadge')}
                    </Text>
                    <Pressable onPress={() => onRemoveDraftMedia(item.id)}>
                      <Text style={[styles.linkText, { color: p.primary }]}>
                        {t('common.delete')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View
                  key={item.id}
                  style={[
                    styles.mediaBox,
                    { borderColor: p.inputLine, backgroundColor: p.surface },
                  ]}
                >
                  {mediaPreviewUri(item) ? (
                    <Image
                      source={{ uri: mediaPreviewUri(item) }}
                      style={styles.mediaPreview}
                      contentFit="cover"
                    />
                  ) : item.type === 'video' ? (
                    <MediaVideoCover uri={item.uri} />
                  ) : (
                    <View style={[styles.mediaPreview, styles.mediaPlaceholder]}>
                      <Text style={styles.mediaPlaceholderText}>
                        {t('journey.mediaBadgeVideo')}
                      </Text>
                    </View>
                  )}
                  <View style={[styles.mediaFooter, { backgroundColor: p.input }]}>
                    <Text style={[styles.mediaBadge, { color: p.text }]}>
                      {item.type === 'video'
                        ? t('journey.mediaBadgeVideo')
                        : t('journey.mediaBadgePhoto')}
                    </Text>
                    <Pressable onPress={() => onRemoveDraftMedia(item.id)}>
                      <Text style={[styles.linkText, { color: p.primary }]}>
                        {t('common.delete')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ),
            )}
          </ScrollView>
        ) : null}

        <View style={styles.toolRow}>
          {toolButtons.map((button) => {
            const active = Boolean(button.active);
            return (
              <Pressable
                key={button.key}
                style={[
                  styles.toolButton,
                  {
                    backgroundColor: active ? (isDark ? '#922f32' : '#a93937') : p.surface,
                    borderColor: active ? (isDark ? '#922f32' : '#a93937') : p.tintLine,
                  },
                  button.disabled && styles.disabled,
                ]}
                onPress={button.onPress}
                disabled={button.disabled}
                accessibilityRole="button"
                accessibilityLabel={button.label}
                accessibilityState={{ disabled: button.disabled, selected: active }}
              >
                <View
                  style={[
                    styles.toolIcon,
                    {
                      backgroundColor: active ? 'rgba(255,255,255,0.18)' : toolTones[button.tone],
                    },
                  ]}
                >
                  <JourneyToolIcon name={active ? 'recording' : button.icon} />
                </View>
              </Pressable>
            );
          })}
        </View>

        {draftLocation ? (
          <View style={[styles.locationRow, { backgroundColor: p.tint, borderColor: p.tintLine }]}>
            <MaterialIcons name="place" size={18} color={p.primary} />
            <View style={styles.locationCopy}>
              <Text style={[styles.label, { color: p.text }]}>{t('journey.locationLabel')}</Text>
              <Text style={[styles.hint, { color: p.muted }]} numberOfLines={2}>
                {draftLocation.placeName ? `${draftLocation.placeName} · ` : ''}
                {draftLocation.latitude.toFixed(5)}, {draftLocation.longitude.toFixed(5)}
              </Text>
            </View>
            <Pressable onPress={onRemoveDraftLocation} hitSlop={6}>
              <Text style={[styles.linkText, { color: p.primary }]}>
                {t('journey.removeLocation')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View
          style={[
            styles.section,
            styles.costPanel,
            { backgroundColor: p.tint, borderColor: p.tintLine },
          ]}
        >
          <Pressable
            onPress={() => setCostExpanded((expanded) => !expanded)}
            accessibilityRole="button"
            accessibilityLabel={`${t('journey.cost.title')}, ${draftCostAmount ? `¥${draftCostAmount}` : t('common.optional')}`}
            accessibilityState={{ expanded: costExpanded }}
            style={styles.costToggle}
          >
            <SectionTitle
              palette={p}
              icon="payments"
              title={t('journey.cost.title')}
              trailing={
                <View style={styles.costTrailing}>
                  <Text style={[styles.hint, { color: p.muted }]} numberOfLines={1}>
                    {draftCostAmount ? `¥${draftCostAmount}` : t('common.optional')}
                  </Text>
                  <MaterialIcons
                    name={costExpanded ? 'expand-less' : 'expand-more'}
                    size={20}
                    color={p.muted}
                  />
                </View>
              }
            />
          </Pressable>
          {costExpanded ? (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                {JOURNEY_COST_MODES.map((item) => {
                  const selected = item === draftCostMode;
                  return (
                    <Pressable
                      key={item}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? p.primarySoft : p.surface,
                          borderColor: selected ? p.primary : p.tintLine,
                        },
                      ]}
                      onPress={() => onDraftCostModeChange(item)}
                    >
                      <Text
                        style={[styles.chipText, { color: selected ? p.onPrimarySoft : p.muted }]}
                      >
                        {t(`journey.costMode.${item}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <View style={[styles.amountRow, inputStyle]}>
                <MaterialIcons name="currency-yen" size={17} color={p.primary} />
                <TextInput
                  value={draftCostAmount}
                  onChangeText={onDraftCostAmountChange}
                  placeholder={t('journey.cost.amountPlaceholder')}
                  placeholderTextColor={p.placeholder}
                  style={[styles.amountInput, { color: p.text }]}
                  keyboardType="decimal-pad"
                />
                {draftCostAmount ? (
                  <Pressable
                    onPress={() => onDraftCostAmountChange('')}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.remove')}
                  >
                    <MaterialIcons name="close" size={16} color={p.muted} />
                  </Pressable>
                ) : null}
              </View>
            </>
          ) : null}
        </View>

        <Pressable
          style={[
            styles.primaryButton,
            { backgroundColor: p.primary },
            savingEntry && styles.disabled,
          ]}
          onPress={onSaveEntry}
          disabled={savingEntry}
          accessibilityRole="button"
        >
          <MaterialIcons
            name={savingEntry ? 'hourglass-empty' : editingEntryId ? 'check' : 'add'}
            size={20}
            color={p.onPrimary}
          />
          <Text style={[styles.primaryButtonText, { color: p.onPrimary }]}>
            {savingEntry
              ? t('journey.savingEntry')
              : editingEntryId
                ? t('journey.updateEntry')
                : t('journey.saveEntry')}
          </Text>
        </Pressable>
        {editingEntryId ? (
          <Pressable
            style={[styles.cancelButton, { borderColor: p.primary }]}
            onPress={onResetDraft}
            accessibilityRole="button"
          >
            <Text style={[styles.cancelButtonText, { color: p.primary }]}>
              {t('journey.cancelEdit')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  hero: {
    padding: 18,
    paddingBottom: 20,
    gap: 8,
    overflow: 'hidden',
  },
  heroBlobLarge: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    top: -80,
    right: -60,
  },
  heroBlobSmall: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    bottom: -44,
    left: -24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  endButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 6,
  },
  heroStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroStatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  body: {
    padding: 16,
    gap: 14,
  },
  section: {
    gap: 10,
  },
  editorPanel: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  costPanel: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  costToggle: {
    minHeight: 44,
    justifyContent: 'center',
  },
  costTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  sectionTrailing: {
    marginLeft: 'auto',
  },
  tile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  hint: {
    fontSize: 11,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  tracking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
  },
  trackingCopy: {
    flex: 1,
    gap: 2,
  },
  chipRow: {
    flexGrow: 0,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  textArea: {
    minHeight: 112,
    textAlignVertical: 'top',
  },
  tagInputShell: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  tagInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    fontSize: 14,
  },
  mediaRow: {
    maxHeight: 110,
  },
  mediaBox: {
    marginRight: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    width: 110,
  },
  mediaPreview: {
    width: 110,
    height: 80,
  },
  mediaPlaceholder: {
    backgroundColor: '#0b5f58',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPlaceholderText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  mediaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  mediaBadge: {
    fontSize: 11,
    padding: 4,
  },
  toolRow: {
    flexDirection: 'row',
    gap: 6,
  },
  toolButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  toolIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locationCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  amountRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  amountInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryButton: {
    borderRadius: 16,
    minHeight: 52,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  cancelButton: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
});
