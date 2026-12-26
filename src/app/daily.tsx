import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ArrowButton } from '@/components/ArrowButton';
import { Screen } from '@/components/Screen';
import { SwipeRow, TaskCheck } from '@/components/TaskList';
import {
  deleteDailyTask, isDoneToday, readDailyTasks, saveDailyTask, type DailyTask,
} from '@/data/dailyTasks';
import { createWriteQueue, type SaveStatus } from '@/data/saveQueue';
import { dayKey, dayLabel } from '@/domain/dates';
import { useSaveProtection } from '@/hooks/useSaveProtection';
import { useToday } from '@/hooks/useToday';
import { colors, layout } from '@/theme';

export default function DailyPage() {
  const router = useRouter();
  const db = useSQLiteContext();
  const today = useToday();
  const date = dayKey(today);
  const [tasks, setTasks] = useState<DailyTask[] | null>(null);
  const [input, setInput] = useState('');
  const [managing, setManaging] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState<SaveStatus>('clean');
  const [queue] = useState(() => createWriteQueue(setStatus));
  const openRow = useRef<SwipeableMethods | null>(null);
  const list = useRef<FlatList<DailyTask>>(null);
  const adding = useRef(false);
  useSaveProtection(status, queue.flush);

  useEffect(() => {
    let active = true;
    readDailyTasks(db).then((items) => {
      if (active) setTasks(items);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [db, attempt]);

  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function add() {
    const title = input.trim();
    if (!title || !tasks) return;
    const task = { id: randomUUID(), title, completedOn: null };
    setTasks([...tasks, task]);
    setInput('');
    adding.current = true;
    queue.change(task.id, () => saveDailyTask(db, task), true);
  }

  function toggle(task: DailyTask) {
    openRow.current?.close();
    const now = dayKey(new Date());
    const next = { ...task, completedOn: isDoneToday(task, now) ? null : now };
    setTasks((items) => items && items.map((item) => item.id === task.id ? next : item));
    queue.change(task.id, () => saveDailyTask(db, next), true);
  }

  function remove(id: string) {
    if (tasks?.length === 1) setManaging(false);
    setTasks((items) => items && items.filter((item) => item.id !== id));
    queue.change(id, () => deleteDailyTask(db, id), true);
  }

  function retry() {
    if (loadFailed) {
      setLoadFailed(false);
      setAttempt((count) => count + 1);
    } else void queue.flush();
  }

  const doneCount = tasks?.filter((item) => isDoneToday(item, date)).length ?? 0;
  return (
    <Screen>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <ArrowButton direction="left" label="返回日历" onPress={close} />
          <Text accessibilityRole="header" style={styles.heading}>每日清单</Text>
          <Pressable accessibilityRole="button" disabled={!tasks?.length} style={styles.button}
            onPress={() => {
              Keyboard.dismiss();
              openRow.current?.close();
              setManaging(!managing);
            }}>
            {!!tasks?.length && <Text style={styles.action}>{managing ? '完成' : '管理'}</Text>}
          </Pressable>
        </View>
        <Text style={styles.subtitle} accessibilityLiveRegion="polite">
          {dayLabel(today)}{!!tasks?.length && `  ·  已完成 ${doneCount}/${tasks.length}`}
        </Text>
        {(loadFailed || status === 'failed') && (
          <Pressable accessibilityRole="button" style={styles.retry} onPress={retry}>
            <Text style={styles.danger} accessibilityLiveRegion="polite">
              {loadFailed ? '清单读取失败' : '清单未保存'}，点击重试
            </Text>
          </Pressable>
        )}
        {!tasks ? !loadFailed && <ActivityIndicator color={colors.quiet} /> : (
          <>
            <FlatList
              ref={list}
              data={tasks}
              keyExtractor={(item) => item.id}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              onContentSizeChange={() => {
                if (!adding.current) return;
                adding.current = false;
                list.current?.scrollToEnd();
              }}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.prompt}>每天想坚持做什么？</Text>
                  <Text style={styles.hint}>事项会一直保留，每天零点清除勾选</Text>
                </View>
              }
              renderItem={({ item }) => {
                const done = isDoneToday(item, date);
                return (
                  <SwipeRow onDelete={() => remove(item.id)} onOpen={(row) => {
                    if (openRow.current !== row) openRow.current?.close();
                    openRow.current = row;
                  }}>
                    <Pressable accessibilityRole="checkbox" aria-checked={done}
                      accessibilityLabel={item.title} onPress={() => toggle(item)}
                      style={styles.task} disabled={managing}>
                      <View style={styles.button}><TaskCheck done={done} /></View>
                      <Text style={[styles.title, done && styles.done]}>{item.title}</Text>
                    </Pressable>
                    {managing && (
                      <Pressable accessibilityRole="button" accessibilityLabel={'删除' + item.title}
                        onPress={() => remove(item.id)} style={styles.button}>
                        <Text style={styles.danger}>删除</Text>
                      </Pressable>
                    )}
                  </SwipeRow>
                );
              }}
            />
            {!managing && (
              <View style={styles.composer}>
                <TextInput accessibilityLabel="新事项" placeholder="添加每日事项"
                  placeholderTextColor={colors.placeholder} selectionColor={colors.plan}
                  style={styles.input} value={input} onChangeText={setInput}
                  onFocus={() => openRow.current?.close()}
                  onSubmitEditing={add} returnKeyType="done" submitBehavior="submit" />
                <Pressable accessibilityRole="button" accessibilityLabel="添加事项"
                  style={styles.button} disabled={!input.trim()} onPress={add}>
                  <Text style={[styles.plus, !input.trim() && styles.inactive]}>＋</Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: layout.gutter },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10 },
  heading: { fontSize: 21, fontWeight: '600', color: colors.ink, letterSpacing: 1 },
  button: { minWidth: layout.tapSize, minHeight: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  action: { color: colors.plan, fontSize: 15 },
  subtitle: { marginTop: 4, marginBottom: 18, fontSize: 14, color: colors.quiet, textAlign: 'center' },
  list: { flexGrow: 1, paddingBottom: 16 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 24 },
  prompt: { fontSize: 17, color: colors.ink },
  hint: { fontSize: 14, color: colors.quiet, textAlign: 'center' },
  task: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 58 },
  title: { flex: 1, fontSize: 17, lineHeight: 24, paddingVertical: 12, color: colors.ink },
  done: { color: colors.quiet, textDecorationLine: 'line-through' },
  retry: { minHeight: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  danger: { color: colors.danger, fontSize: 15 },
  composer: {
    flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.rule, paddingVertical: 8, paddingLeft: 10,
  },
  input: { flex: 1, minWidth: 0, minHeight: layout.tapSize, fontSize: 17, color: colors.ink, outlineWidth: 0 },
  plus: { color: colors.plan, fontSize: 26 },
  inactive: { color: colors.adjacent },
});
