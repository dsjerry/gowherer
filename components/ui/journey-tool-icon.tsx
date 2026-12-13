import { Image } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

const icons = {
  light: {
    location: require('../../assets/images/tool-icons/location-light.png'),
    album: require('../../assets/images/tool-icons/album-light.png'),
    photo: require('../../assets/images/tool-icons/photo-light.png'),
    video: require('../../assets/images/tool-icons/video-light.png'),
    audio: require('../../assets/images/tool-icons/audio-light.png'),
    recording: require('../../assets/images/tool-icons/recording-light.png'),
  },
  dark: {
    location: require('../../assets/images/tool-icons/location-dark.png'),
    album: require('../../assets/images/tool-icons/album-dark.png'),
    photo: require('../../assets/images/tool-icons/photo-dark.png'),
    video: require('../../assets/images/tool-icons/video-dark.png'),
    audio: require('../../assets/images/tool-icons/audio-dark.png'),
    recording: require('../../assets/images/tool-icons/recording-dark.png'),
  },
};

export type JourneyToolIconName = keyof typeof icons.light;

export function JourneyToolIcon({ name }: { name: JourneyToolIconName }) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return (
    <Image source={icons[scheme][name]} style={{ width: 28, height: 28 }} resizeMode="contain" />
  );
}
