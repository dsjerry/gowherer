import { Image } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

const icons = {
  light: {
    journey: {
      active: require('../../assets/images/tab-icons/journey-light-active.png'),
      inactive: require('../../assets/images/tab-icons/journey-light-inactive.png'),
    },
    review: {
      active: require('../../assets/images/tab-icons/review-light-active.png'),
      inactive: require('../../assets/images/tab-icons/review-light-inactive.png'),
    },
    settings: {
      active: require('../../assets/images/tab-icons/settings-light-active.png'),
      inactive: require('../../assets/images/tab-icons/settings-light-inactive.png'),
    },
  },
  dark: {
    journey: {
      active: require('../../assets/images/tab-icons/journey-dark-active.png'),
      inactive: require('../../assets/images/tab-icons/journey-dark-inactive.png'),
    },
    review: {
      active: require('../../assets/images/tab-icons/review-dark-active.png'),
      inactive: require('../../assets/images/tab-icons/review-dark-inactive.png'),
    },
    settings: {
      active: require('../../assets/images/tab-icons/settings-dark-active.png'),
      inactive: require('../../assets/images/tab-icons/settings-dark-inactive.png'),
    },
  },
};

type TabName = 'journey' | 'review' | 'settings';

export function TabIcon({ name, focused }: { name: TabName; focused: boolean }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <Image
      source={icons[scheme][name][focused ? 'active' : 'inactive']}
      style={{ width: 28, height: 28 }}
      resizeMode="contain"
    />
  );
}
