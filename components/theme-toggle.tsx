import { Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { useI18n } from '@/hooks/locale-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemePreference } from '@/hooks/theme-preference';

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useThemePreference();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { t } = useI18n();

  return (
    <Pressable
      style={[
        styles.button,
        {
          borderColor: isDark ? '#34524a' : '#d5e9dc',
          backgroundColor: isDark ? '#263c3b' : '#e9f5ec',
        },
      ]}
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={t('settings.theme')}
    >
      <MaterialIcons
        name={resolvedTheme === 'dark' ? 'light-mode' : 'dark-mode'}
        size={18}
        color={isDark ? '#ffd287' : '#176b58'}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 999,
    borderWidth: 1,
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
