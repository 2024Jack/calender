import { useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayLabel } from '@/domain/dates';
import { jumpParts, parseJump, stepJump, type JumpScope } from '@/domain/jump';
import { describePeriod, type PeriodScope } from '@/domain/periods';
import { colors, layout } from '@/theme';

type Props = { initial: Date; scope?: JumpScope; onJump: (date: Date) => void; onClose: () => void };

const year = { label: '年份', unit: '年' };
const month = { label: '月份', unit: '月' };
const fields = {
  day: [year, month, { label: '日期', unit: '日' }],
  week: [year, { label: '周次', unit: '周' }],
  month: [year, month],
  year: [year],
};
const titles = { day: '跳转日期', week: '跳转周次', month: '跳转月份', year: '跳转年份' };
const current = { week: '回到本周', month: '回到本月', year: '回到今年' };
const errors = {
  day: '请输入有效日期，年份需为四位', week: '请输入有效年份和该年存在的周次',
  month: '请输入四位年份和 1 到 12 月', year: '请输入 0001 至 9999 之间的年份',
};

function preview(scope: PeriodScope, anchor: Date) {
  const { label, range } = describePeriod({ scope, mode: 'plan', anchor, offset: 0 });
  return range ? label + '\n' + range : label;
}

export function DateJump({ initial, scope = 'day', onJump, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState(scope);
  const [parts, setParts] = useState(() => jumpParts(scope, initial));
  const date = parseJump(kind, parts);

  function step(index: number, amount: number) {
    const next = stepJump(kind, date ?? initial, index, amount);
    if (next) setParts(jumpParts(kind, next));
  }

  function toggleWeekInput() {
    const next = kind === 'week' ? 'day' : 'week';
    setKind(next);
    setParts(jumpParts(next, date ?? initial));
  }

  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={styles.shade} onPress={onClose} accessibilityLabel="关闭日期选择" />
        <View style={styles.panel} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
            <View style={styles.bar}>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}>
                <Text style={styles.cancel}>取消</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.title}>{titles[scope]}</Text>
              <Pressable accessibilityRole="button" disabled={!date}
                onPress={() => date && onJump(date)} style={styles.button}>
                <Text style={[styles.confirm, !date && styles.disabled]}>跳转</Text>
              </Pressable>
            </View>
            <View style={[styles.columns, scope === 'year' && styles.yearOnly]}>
              {fields[kind].map(({ label, unit }, index) => (
                <View key={unit} style={[styles.column, index === 0 && styles.year]}>
                  <Pressable accessibilityRole="button" accessibilityLabel={'增加一' + unit}
                    style={styles.button} onPress={() => step(index, 1)}>
                    <View style={[styles.arrow, styles.up]} />
                  </Pressable>
                  <View style={styles.value}>
                    <TextInput
                      accessibilityLabel={label} keyboardType="number-pad" selectTextOnFocus
                      value={parts[index]} maxLength={index === 0 ? 4 : 2}
                      onChangeText={(text) => setParts((old) =>
                        old.map((part, i) => i === index ? text.replace(/\D/g, '') : part))}
                      onSubmitEditing={() => date && onJump(date)}
                      maxFontSizeMultiplier={1.15} style={styles.input}
                    />
                    <Text style={styles.unit}>{unit}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={'减少一' + unit}
                    style={styles.button} onPress={() => step(index, -1)}>
                    <View style={styles.arrow} />
                  </Pressable>
                </View>
              ))}
            </View>
            <Text accessibilityLiveRegion="polite" style={[styles.preview, !date && styles.error]}>
              {!date ? errors[kind] : scope === 'day' ? dayLabel(date) : preview(scope, date)}
            </Text>
            {scope !== 'day' && (
              <View style={styles.shortcuts}>
                {scope === 'week' && (
                  <Pressable accessibilityRole="button" onPress={toggleWeekInput} style={styles.button}>
                    <Text style={styles.cancel}>{kind === 'week' ? '按日期选周' : '按周次选择'}</Text>
                  </Pressable>
                )}
                <Pressable accessibilityRole="button" onPress={() => onJump(new Date())} style={styles.button}>
                  <Text style={styles.confirm}>{current[scope]}</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30, 31, 27, 0.18)' },
  panel: {
    flexShrink: 1, width: '100%', maxWidth: 360, paddingHorizontal: 14, paddingTop: 6,
    borderRadius: 22, backgroundColor: colors.paper, elevation: 6,
    boxShadow: '0 8px 30px rgba(20, 27, 40, 0.09)',
  },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.ink, fontSize: 17, fontWeight: '600' },
  cancel: { color: colors.quiet, fontSize: 15 },
  confirm: { color: colors.favorite, fontWeight: '600', fontSize: 15 },
  disabled: { opacity: 0.4 },
  columns: { flexDirection: 'row', gap: 6, marginTop: 6 },
  yearOnly: { width: '60%', alignSelf: 'center' },
  shortcuts: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly',
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.rule, paddingVertical: 4,
  },
  column: { flex: 1 },
  year: { flex: 1.45 },
  button: { minHeight: layout.tapSize, minWidth: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  arrow: {
    width: 10, height: 10, borderBottomWidth: 1.6, borderRightWidth: 1.6,
    borderColor: colors.quiet, transform: [{ rotate: '45deg' }],
  },
  up: { transform: [{ rotate: '225deg' }] },
  value: {
    backgroundColor: colors.pressed, borderRadius: 12, paddingHorizontal: 7,
    flexDirection: 'row', alignItems: 'center',
  },
  input: {
    flex: 1, minWidth: 0, minHeight: 48, padding: 0, outlineWidth: 0, textAlign: 'center',
    fontSize: 21, color: colors.ink, fontVariant: ['tabular-nums'], fontWeight: '500',
  },
  unit: { color: colors.quiet, fontSize: 13 },
  preview: { color: colors.quiet, fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 6, marginBottom: 20 },
  error: { color: colors.danger },
});
