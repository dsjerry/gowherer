import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

type IconName = ComponentProps<typeof MaterialIcons>['name'];
type Tone = 'teal' | 'amber' | 'blue' | 'coral';

function iconColors(tone: Tone, dark: boolean) {
  const colors = {
    teal: dark ? ['#20483e', '#9be2bc'] : ['#dff4ea', '#176b58'],
    amber: dark ? ['#403527', '#e4c58c'] : ['#f7efe0', '#966d2f'],
    blue: dark ? ['#203941', '#8bd2e1'] : ['#e6f3f6', '#256f87'],
    coral: dark ? ['#402b2d', '#ffaaa0'] : ['#fcece8', '#ad504a'],
  };
  return colors[tone];
}

function SettingsIcon({ name, tone }: { name: IconName; tone: Tone }) {
  const dark = useColorScheme() === 'dark';
  const [backgroundColor, color] = iconColors(tone, dark);
  return (
    <View style={[styles.icon, { backgroundColor }]}>
      <MaterialIcons name={name} size={19} color={color} />
    </View>
  );
}

export function SettingsSectionHeading({
  title,
  icon,
  tone,
}: {
  title: string;
  icon: IconName;
  tone: Tone;
}) {
  const dark = useColorScheme() === 'dark';
  return (
    <View style={styles.heading}>
      <SettingsIcon name={icon} tone={tone} />
      <Text style={[styles.headingText, { color: dark ? '#e2e8f0' : '#10231f' }]}>{title}</Text>
    </View>
  );
}

export function SettingsActionRow({
  title,
  hint,
  icon,
  tone,
  onPress,
  disabled,
  last,
}: {
  title: string;
  hint: string;
  icon: IconName;
  tone: Tone;
  onPress: () => void;
  disabled: boolean;
  last?: boolean;
}) {
  const dark = useColorScheme() === 'dark';
  return (
    <Pressable
      style={[
        styles.actionRow,
        !last && {
          borderBottomWidth: 1,
          borderBottomColor: dark ? '#293b42' : '#e8ede9',
        },
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
    >
      <SettingsIcon name={icon} tone={tone} />
      <View style={styles.actionCopy}>
        <Text style={[styles.actionTitle, { color: dark ? '#e2e8f0' : '#10231f' }]}>{title}</Text>
        <Text style={[styles.actionHint, { color: dark ? '#94a3b8' : '#64748b' }]}>{hint}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={19} color={dark ? '#84959b' : '#87938e'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headingText: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 64,
  },
  actionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionHint: {
    fontSize: 11,
    lineHeight: 16,
  },
  disabled: {
    opacity: 0.55,
  },
});
