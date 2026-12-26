import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { TaskList } from '@/components/TaskList';
import type { Draft, Mode } from '@/domain/entry';
import type { UpdateDraft, useEntryEditor } from '@/hooks/useEntryEditor';
import { colors, layout } from '@/theme';

type Props = { mode: Mode; draft: Draft; update: UpdateDraft; isPeriod: boolean };
const fade = FadeIn.duration(layout.fadeMs);

export function EntryEditor({ editor }: { editor: ReturnType<typeof useEntryEditor> }) {
  const { mode, scope, draft, update, status, failedRead, retry } = editor;
  return (
    <>
      {(failedRead || status === 'failed') && (
        <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
          <Text accessibilityLiveRegion="polite" style={styles.message}>
            {failedRead ? '记录读取失败，点击重试' : '未保存，点击重试'}
          </Text>
        </Pressable>
      )}
      {draft ? (
        <EditorContent key={mode} mode={mode} draft={draft} update={update} isPeriod={scope !== 'day'} />
      ) : !failedRead && <ActivityIndicator accessibilityLabel="正在读取记录" color={colors.quiet} />}
    </>
  );
}

function EditorContent({ mode, draft, update, isPeriod }: Props) {
  const [expanded, setExpanded] = useState(false);
  const setText = (text: string) => update((current) => ({ ...current, text }));
  const count = draft.tasks.filter((task) => task.title.trim()).length;
  const completed = draft.tasks.filter((task) => task.done && task.title.trim()).length;
  return (
    <Animated.View entering={fade} style={styles.body}>
      {mode === 'plan' ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="never">
          <TaskList tasks={draft.tasks} update={update} />
          <View style={styles.notes}>
            <Text style={styles.label}>备注</Text>
            <TextInput
              accessibilityLabel="计划备注"
              multiline
              selectionColor={colors.plan}
              placeholder="补充几句话…"
              placeholderTextColor={colors.placeholder}
              value={draft.text}
              onChangeText={setText}
              style={[styles.text, styles.noteInput]}
            />
          </View>
        </ScrollView>
      ) : isPeriod ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.review}
          contentInsetAdjustmentBehavior="never">
          <TextInput
            accessibilityLabel="总结正文"
            multiline
            selectionColor={colors.review}
            placeholder="写下这段时间的回顾…"
            placeholderTextColor={colors.placeholder}
            value={draft.text}
            onChangeText={setText}
            style={[styles.text, styles.periodText]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="回顾清单"
            aria-expanded={expanded}
            onPress={() => setExpanded((value) => !value)}
            style={styles.disclosure}>
            <Text style={styles.label}>回顾清单</Text>
            {count > 0 && <Text style={styles.progress}>{completed} / {count}</Text>}
            <View style={[styles.chevron, expanded && styles.up]} />
          </Pressable>
          {expanded && <TaskList tasks={draft.tasks} update={update} accent={colors.review} />}
        </ScrollView>
      ) : (
        <TextInput
          accessibilityLabel="总结正文"
          multiline
          selectionColor={colors.review}
          placeholder="记下这一天…"
          placeholderTextColor={colors.placeholder}
          value={draft.text}
          onChangeText={setText}
          style={[styles.text, styles.journal]}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  retry: { minHeight: layout.tapSize, justifyContent: 'center' },
  message: { textAlign: 'center', color: colors.danger },
  review: { flexGrow: 1, paddingHorizontal: layout.gutter, paddingBottom: 24 },
  periodText: { minHeight: 190, marginHorizontal: 12, fontSize: 17, lineHeight: 29 },
  disclosure: {
    flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 10,
    marginHorizontal: 12, borderTopColor: colors.rule, borderTopWidth: StyleSheet.hairlineWidth,
  },
  progress: { color: colors.review, fontSize: 13 },
  chevron: {
    width: 8, height: 8, marginLeft: 'auto', marginRight: 5, borderColor: colors.quiet,
    borderRightWidth: 1.5, borderBottomWidth: 1.5, transform: [{ rotate: '45deg' }],
  },
  up: { transform: [{ rotate: '225deg' }] },
  content: { flexGrow: 1, paddingVertical: 12, paddingHorizontal: layout.gutter },
  notes: { marginTop: 24, marginHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.rule, paddingTop: 20 },
  label: { fontSize: 14, color: colors.quiet, fontWeight: '500' },
  text: { color: colors.ink, textAlignVertical: 'top', paddingHorizontal: 0, paddingVertical: 10, outlineWidth: 0 },
  noteInput: { minHeight: 132, fontSize: 16, lineHeight: 26 },
  journal: { flex: 1, marginHorizontal: 26, paddingTop: 14, paddingBottom: 24, fontSize: 17, lineHeight: 31 },
});
