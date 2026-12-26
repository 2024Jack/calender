import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout } from '@/theme';

type Props = {
  label: string;
  direction: 'left' | 'right';
  onPress: () => void;
};

export function ArrowButton({ label, direction, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <View style={[styles.arrow, direction === 'left' ? styles.left : styles.right]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: layout.tapSize,
    minHeight: layout.tapSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: layout.tapSize / 2,
  },
  pressed: { backgroundColor: colors.pressed },
  arrow: {
    width: 11,
    height: 11,
    borderTopWidth: 1.8,
    borderRightWidth: 1.8,
    borderColor: colors.ink,
  },
  left: { transform: [{ translateX: 2 }, { rotate: '-135deg' }] },
  right: { transform: [{ translateX: -2 }, { rotate: '45deg' }] },
});
