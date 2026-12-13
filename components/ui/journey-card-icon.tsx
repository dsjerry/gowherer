import { Image } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

const icons = {
  light: {
    cityWalk: require('../../assets/images/card-icons/city-walk-light.png'),
    newJourney: require('../../assets/images/card-icons/new-journey-light.png'),
  },
  dark: {
    cityWalk: require('../../assets/images/card-icons/city-walk-dark.png'),
    newJourney: require('../../assets/images/card-icons/new-journey-dark.png'),
  },
};

export function JourneyCardIcon({ name }: { name: 'cityWalk' | 'newJourney' }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <Image source={icons[scheme][name]} style={{ width: 36, height: 36 }} resizeMode="contain" />
  );
}
