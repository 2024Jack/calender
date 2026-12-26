import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Mode } from '@/domain/entry';
import { periodTitle, scopes, type PeriodScope } from '@/domain/periods';
import { colors, layout } from '@/theme';

type Props = {
  scope: PeriodScope;
  mode: Mode;
  onSelect: (scope: PeriodScope, mode: Mode) => void;
  onDismiss: () => void;
};

export function PeriodMenu({ scope, mode, onSelect, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible transparent animationType="fade"
      statusBarTranslucent navigationBarTranslucent onRequestClose={onDismiss}>
      <View style={[styles.overlay, {
        paddingTop: insets.top + layout.tapSize * 2 + 4,
        paddingBottom: insets.bottom + layout.gutter,
        paddingHorizontal: Math.max(layout.gutter, insets.left, insets.right),
      }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="关闭周期菜单"
          style={styles.shade}
          onPress={onDismiss}
        />
        <View style={styles.panel} accessibilityViewIsModal>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {scopes.map((dimension) => (
              <View style={styles.row} key={dimension}>
                {(['plan', 'review'] as const).map((kind) => {
                  const selected = dimension === scope && kind === mode;
                  const label = periodTitle(dimension, kind);
                  return (
                    <Pressable
                      key={kind}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected }}
                      aria-selected={selected}
                      onPress={() => onSelect(dimension, kind)}
                      style={({ pressed }) => [
                        styles.option,
                        selected && (kind === 'plan' ? styles.plan : styles.review),
                        pressed && styles.pressed,
                      ]}>
                      {selected && <View style={[styles.check, { borderColor: colors[kind] }]} />}
                      <Text style={[styles.label, selected && styles.selected]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30, 31, 27, 0.14)' },
  panel: {
    width: '100%', maxWidth: 362, flexShrink: 1, borderRadius: 18,
    paddingHorizontal: 8, paddingVertical: 12, backgroundColor: colors.paper, elevation: 6,
    boxShadow: '0 8px 30px rgba(20, 27, 40, 0.09)',
  },
  row: { flexDirection: 'row', gap: 4, marginVertical: 1 },
  option: {
    flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', borderRadius: 12, paddingHorizontal: 21, paddingVertical: 8,
  },
  label: { flexShrink: 1, color: colors.ink, fontSize: 16, textAlign: 'center' },
  selected: { fontWeight: '600' },
  plan: { backgroundColor: '#E8EEF3' },
  review: { backgroundColor: '#F3EBE3' },
  pressed: { opacity: 0.6 },
  check: {
    position: 'absolute', left: 12, height: 11, width: 6,
    borderRightWidth: 1.8, borderBottomWidth: 1.8, transform: [{ rotate: '45deg' }],
  },
});
