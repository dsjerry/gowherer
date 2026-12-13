import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AudioPlayer } from '@/components/audio-player';
import { VideoThumbCover } from '@/components/video-thumb-cover';
import { useI18n } from '@/hooks/locale-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { formatDateTime, formatLocationLabel, kindLabel } from '@/lib/journey-stats';
import { Journey, TimelineEntry, TimelineMedia } from '@/types/journey';

interface Props {
  journey: Journey;
  entry: TimelineEntry;
  onOpenJourney: () => void;
  onToggleFavorite: () => void;
  onPreviewMedia: (media: TimelineMedia) => void;
}

export function FavoriteEntryCard({
  journey,
  entry,
  onOpenJourney,
  onToggleFavorite,
  onPreviewMedia,
}: Props) {
  const { t } = useI18n();
  const isDark = useColorScheme() === 'dark';

  const textColor = { color: isDark ? '#e2e8f0' : '#0f172a' };
  const mutedColor = { color: isDark ? '#94a3b8' : '#64748b' };
  const isTravel = journey.kind === 'travel';
  const kindBadge = isTravel
    ? { backgroundColor: isDark ? '#173c3a' : '#e4f2ec' }
    : { backgroundColor: isDark ? '#3b3022' : '#f7efe0' };
  const kindBadgeText = isTravel
    ? { color: isDark ? '#78d3b0' : '#31755d' }
    : { color: isDark ? '#e4c58c' : '#966d2f' };
  const tagChip = { backgroundColor: isDark ? '#26383a' : '#edf3ef' };
  const tagChipText = { color: isDark ? '#cbd9d2' : '#587067' };

  const visualMedia = entry.media.filter((media) => media.type !== 'audio');
  const audioMedia = entry.media.filter((media) => media.type === 'audio');

  return (
    <Pressable
      style={[styles.card, isDark ? styles.cardDark : styles.cardLight]}
      onPress={onOpenJourney}
      accessibilityRole="button"
    >
      <View style={styles.header}>
        <View style={styles.journeyInfo}>
          <View style={[styles.kindBadge, kindBadge]}>
            <Text style={[styles.kindBadgeText, kindBadgeText]}>{kindLabel(journey.kind, t)}</Text>
          </View>
          <Text style={[styles.journeyTitle, textColor]} numberOfLines={1}>
            {journey.title}
          </Text>
        </View>
        <Pressable
          onPress={onToggleFavorite}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('journey.favoriteAdded')}
        >
          <MaterialIcons name="star" size={22} color="#f59e0b" />
        </Pressable>
      </View>

      <Text style={[styles.time, mutedColor]}>{formatDateTime(entry.createdAt)}</Text>

      {entry.text ? (
        <Text style={[styles.text, textColor]} numberOfLines={4}>
          {entry.text}
        </Text>
      ) : null}

      {entry.tags.length > 0 ? (
        <View style={styles.tagRow}>
          {entry.tags.map((tag) => (
            <View key={tag} style={[styles.tagChip, tagChip]}>
              <Text style={[styles.tagChipText, tagChipText]}>#{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {entry.location ? (
        <Text style={[styles.meta, mutedColor]}>
          {t('review.locationLine', { location: formatLocationLabel(entry.location) })}
        </Text>
      ) : null}

      {visualMedia.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {visualMedia.map((media) => (
            <Pressable key={media.id} style={styles.thumb} onPress={() => onPreviewMedia(media)}>
              {media.type === 'video' ? (
                <VideoThumbCover uri={media.uri} />
              ) : (
                <Image source={{ uri: media.uri }} style={styles.thumbImage} contentFit="cover" />
              )}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {audioMedia.map((media) => (
        <AudioPlayer key={media.id} uri={media.uri} label={t('common.audio')} />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    gap: 10,
  },
  cardLight: {
    backgroundColor: '#ffffff',
    borderColor: '#e3e9e5',
  },
  cardDark: {
    backgroundColor: '#17232b',
    borderColor: '#293b42',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  journeyInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kindBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kindBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  journeyTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  time: {
    fontSize: 12,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
  },
  thumb: {
    width: 110,
    height: 80,
    marginRight: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
  thumbImage: {
    width: 110,
    height: 80,
  },
});
