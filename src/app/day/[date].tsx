import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text } from 'react-native';

import { ArrowButton } from '@/components/ArrowButton';
import { EditorHeader } from '@/components/EditorHeader';
import { EntryEditor } from '@/components/EntryEditor';
import { Screen } from '@/components/Screen';
import { dayKey, dayLabel, initialMode, parseDayKey } from '@/domain/dates';
import { useEntryEditor } from '@/hooks/useEntryEditor';
import { colors } from '@/theme';

export default function DayPage() {
  const { date: key, from } = useLocalSearchParams<{ date: string; from?: string }>();
  const date = parseDayKey(key);
  const router = useRouter();
  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Screen>
      {date ? (
        <DayView key={key} date={date} onBack={close} fromFavorites={from === 'favorites'} />
      ) : (
        <>
          <ArrowButton label="返回日历" direction="left" onPress={close} />
          <Text style={styles.message}>日期无效，请返回日历重新选择</Text>
        </>
      )}
    </Screen>
  );
}

function DayView({ date, onBack, fromFavorites }: { date: Date; onBack: () => void; fromFavorites: boolean }) {
  const [mode, setMode] = useState(() => initialMode(date, new Date()));
  const editor = useEntryEditor({ scope: 'day', startDate: dayKey(date), mode });
  async function toggle() {
    if (await editor.flush()) setMode(mode === 'plan' ? 'review' : 'plan');
  }
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EditorHeader mode={mode} subtitle={dayLabel(date)} onBack={onBack} onToggle={toggle}
        backLabel={fromFavorites ? '返回收藏日期' : '返回日历'} />
      <EntryEditor editor={editor} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  message: { textAlign: 'center', color: colors.danger },
});
