import { MaterialIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FavoriteEntryCard } from '@/components/favorite-entry-card';
import { MediaPreviewModal } from '@/components/media-preview-modal';
import { useI18n } from '@/hooks/locale-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFavoriteEntries } from '@/hooks/use-favorite-entries';
import { TimelineMedia } from '@/types/journey';

export default function FavoritesScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const isDark = useColorScheme() === 'dark';
  const { items, hasLoaded, toggleFavorite } = useFavoriteEntries();
  const [previewMedia, setPreviewMedia] = useState<TimelineMedia | null>(null);

  const mutedColor = { color: isDark ? '#94a3b8' : '#64748b' };
  const titleColor = { color: isDark ? '#e2e8f0' : '#334155' };

  return (
    <View style={[styles.page, { backgroundColor: isDark ? '#0b1220' : '#f3f5f3' }]}>
      <Stack.Screen options={{ title: t('favorites.title') }} />

      {!hasLoaded ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <MaterialIcons name="star-outline" size={44} color={isDark ? '#475569' : '#94a3b8'} />
          <Text style={[styles.emptyTitle, titleColor]}>{t('favorites.empty')}</Text>
          <Text style={[styles.emptyHint, mutedColor]}>{t('favorites.emptyHint')}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <Text style={[styles.summary, mutedColor]}>
            {t('favorites.count', { count: items.length })}
          </Text>
          {items.map(({ journey, entry }) => (
            <FavoriteEntryCard
              key={entry.id}
              journey={journey}
              entry={entry}
              onOpenJourney={() =>
                router.push({ pathname: '/journey-detail', params: { id: journey.id } })
              }
              onToggleFavorite={() => void toggleFavorite(journey.id, entry.id)}
              onPreviewMedia={setPreviewMedia}
            />
          ))}
        </ScrollView>
      )}

      <MediaPreviewModal previewMedia={previewMedia} onClose={() => setPreviewMedia(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  emptyHint: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  list: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  summary: {
    fontSize: 12,
    fontWeight: '600',
  },
});
