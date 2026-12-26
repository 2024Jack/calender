import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ArrowButton } from '@/components/ArrowButton';
import { DateJump } from '@/components/DateJump';
import { EditorHeader } from '@/components/EditorHeader';
import { EntryEditor } from '@/components/EntryEditor';
import { PeriodMenu } from '@/components/PeriodMenu';
import { PullHandle } from '@/components/PullHandle';
import { Screen } from '@/components/Screen';
import {
  describePeriod, jumpPeriod, movePeriod, parsePeriod, periodParams, reference, scopeNames, selectPeriod,
  type PeriodView,
} from '@/domain/periods';
import { useEntryEditor } from '@/hooks/useEntryEditor';
import { colors } from '@/theme';

export default function PeriodPage() {
  const params = useLocalSearchParams();
  const view = parsePeriod(params, new Date());
  const period = describePeriod(view);
  return (
    <Screen>
      <PeriodContent key={view.scope + period.startDate} view={view} period={period} />
    </Screen>
  );
}

type Props = { view: PeriodView; period: ReturnType<typeof describePeriod> };

function PeriodContent({ view, period }: Props) {
  const { scope, mode } = view;
  const { startDate, label, range } = period;
  const editor = useEntryEditor({ scope, startDate, mode });
  const router = useRouter();
  const [menu, setMenu] = useState<'scope' | 'jump' | null>(null);
  const changing = useRef(false);
  const unit = scopeNames[scope];

  usePreventRemove(menu !== null, () => setMenu(null));

  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function change(next: PeriodView) {
    if (changing.current) return;
    changing.current = true;
    setMenu(null);
    try {
      // 在替换当前页面参数前写完上一期，避免未保存的输入被新一期覆盖。
      if (await editor.flush()) router.setParams(periodParams(next));
    } finally {
      changing.current = false;
    }
  }

  async function showMenu(kind: 'scope' | 'jump') {
    if (changing.current) return;
    if (await editor.flush()) setMenu(kind);
  }

  const navigation = (
    <View style={styles.navigation}>
      <ArrowButton
        label={scope === 'month' ? '上个月' : '上一' + unit}
        direction="left" onPress={() => change(movePeriod(view, -1))}
      />
      <Pressable accessibilityRole="button" accessibilityLiveRegion="polite"
        accessibilityLabel={label + '，跳转' + (scope === 'week' ? '周次' : unit + '份')}
        onPress={() => showMenu('jump')}
        style={({ pressed }) => [styles.center, pressed && styles.pressed]}>
        <View style={styles.dateRow}>
          <Text style={styles.label}>{label}</Text>
          <View style={styles.chevron} />
        </View>
        {range && <Text style={styles.range}>{range}</Text>}
      </Pressable>
      <ArrowButton
        label={scope === 'month' ? '下个月' : '下一' + unit}
        direction="right" onPress={() => change(movePeriod(view, 1))}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PullHandle direction="down" onTrigger={close} />
      <EditorHeader
        scope={scope} mode={mode} expanded={menu === 'scope'}
        subtitle={navigation} onBack={close} onToggle={() => showMenu('scope')}
      />
      <EntryEditor editor={editor} />
      {menu === 'jump' && (
        <DateJump scope={scope} initial={reference(view)} onClose={() => setMenu(null)}
          onJump={(date) => change(jumpPeriod(view, date))} />
      )}
      {menu === 'scope' && (
        <PeriodMenu
          scope={scope} mode={mode}
          onDismiss={() => setMenu(null)}
          onSelect={(dimension, kind) => change(selectPeriod(view, dimension, kind))}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  navigation: {
    width: '100%', maxWidth: 374, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', marginTop: 8,
  },
  center: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, gap: 6 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chevron: {
    width: 7, height: 7, marginBottom: 3, borderRightWidth: 1.3, borderBottomWidth: 1.3,
    borderColor: colors.quiet, transform: [{ rotate: '45deg' }],
  },
  pressed: { opacity: 0.55 },
  label: { fontSize: 16, color: colors.ink, textAlign: 'center', fontWeight: '500' },
  range: { fontSize: 13, color: colors.quiet, textAlign: 'center' },
});
