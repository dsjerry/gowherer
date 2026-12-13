import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import { toggleJourneyEntryFavorite } from '@/lib/journey-repository';
import { loadJourneys } from '@/lib/journey-storage';
import { logLocalError } from '@/lib/local-log';
import { Journey, TimelineEntry } from '@/types/journey';

export type FavoriteEntryItem = {
  journey: Journey;
  entry: TimelineEntry;
};

export function useFavoriteEntries() {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const stored = await loadJourneys();
          if (active) {
            setJourneys(stored);
          }
        } catch (error) {
          void logLocalError('favorites-load', error);
        } finally {
          if (active) {
            setHasLoaded(true);
          }
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const items = useMemo<FavoriteEntryItem[]>(
    () =>
      journeys
        .flatMap((journey) =>
          journey.entries.filter((entry) => entry.favorite).map((entry) => ({ journey, entry })),
        )
        .sort((a, b) => b.entry.createdAt.localeCompare(a.entry.createdAt)),
    [journeys],
  );

  const toggleFavorite = useCallback(async (journeyId: string, entryId: string) => {
    setJourneys(await toggleJourneyEntryFavorite(journeyId, entryId));
  }, []);

  return { items, hasLoaded, toggleFavorite };
}
