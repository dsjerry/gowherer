import type { PropsWithChildren } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

type HeaderName = 'review' | 'detail';

const backgrounds = {
  review: {
    light: require('../assets/images/headers/review-light.png'),
    dark: require('../assets/images/headers/review-dark.png'),
  },
  detail: {
    light: require('../assets/images/headers/detail-light.png'),
    dark: require('../assets/images/headers/detail-dark.png'),
  },
};

export function AtmosphereHeader({
  name,
  style,
  contentStyle,
  children,
}: PropsWithChildren<{
  name: HeaderName;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}>) {
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';

  return (
    <View style={[styles.shell, style]}>
      <Image
        source={backgrounds[name][mode]}
        resizeMode="stretch"
        style={StyleSheet.absoluteFillObject}
        accessible={false}
      />
      <View pointerEvents="none" style={styles.artwork}>
        <View style={styles.ring} />
        <View style={styles.path} />
        <View style={styles.dot} />
      </View>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(219,247,231,0.22)',
    backgroundColor: '#18483f',
    overflow: 'hidden',
    padding: 17,
  },
  content: {
    gap: 9,
  },
  artwork: {
    position: 'absolute',
    top: -36,
    right: -21,
    width: 165,
    height: 185,
    opacity: 0.6,
  },
  ring: {
    position: 'absolute',
    top: 8,
    right: 4,
    width: 145,
    height: 145,
    borderRadius: 73,
    borderWidth: 1,
    borderColor: '#b9e2ce',
  },
  path: {
    position: 'absolute',
    top: 12,
    right: 59,
    width: 65,
    height: 168,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#b9e2ce',
    borderBottomLeftRadius: 55,
    transform: [{ rotate: '32deg' }],
  },
  dot: {
    position: 'absolute',
    top: 68,
    right: 46,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ffc88b',
  },
});
