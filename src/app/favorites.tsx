import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';

import { ArrowButton } from '@/components/ArrowButton';
import { FavoriteIcon } from '@/components/FavoriteIcon';
import { Screen } from '@/components/Screen';
import { readFavorites, removeFavorite, writeFavoriteNote, type FavoriteDay } from '@/data/favorites';
import { createWriteQueue, type SaveStatus } from '@/data/saveQueue';
import { dayLabel, parseDayKey } from '@/domain/dates';
import { useSaveProtection } from '@/hooks/useSaveProtection';
import { colors, layout } from '@/theme';

export default function FavoritesPage() {
  const router = useRouter();
  const db = useSQLiteContext();
  const [days, setDays] = useState<FavoriteDay[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState<SaveStatus>('clean');
  const [queue] = useState(() => createWriteQueue(setStatus));
  const removing = useRef(new Set<string>());
  const [failedRemoval, setFailedRemoval] = useState<string | null>(null);
  useSaveProtection(status, queue.flush);

  useEffect(() => {
    let active = true;
    readFavorites(db).then((rows) => {
      if (active) setDays(rows);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [attempt, db]);

  function edit(date: string, note: string) {
    setDays((items) => items && items.map((item) => item.date === date ? { date, note } : item));
    queue.change(date, () => writeFavoriteNote(db, date, note));
  }

  async function remove(date: string) {
    if (removing.current.has(date)) return;
    removing.current.add(date);
    try {
      if (!await queue.flush()) return;
      await removeFavorite(db, date);
      setFailedRemoval(null);
      setDays((items) => items && items.filter((item) => item.date !== date));
    } catch {
      setFailedRemoval(date);
    } finally {
      removing.current.delete(date);
    }
  }

  function retry() {
    if (loadFailed) {
      setLoadFailed(false);
      setAttempt((value) => value + 1);
    } else if (status === 'failed') void queue.flush();
    else if (failedRemoval) void remove(failedRemoval);
  }

  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function open(date: string) {
    Keyboard.dismiss();
    if (await queue.flush()) {
      router.navigate({ pathname: '/day/[date]', params: { date, from: 'favorites' } });
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <ArrowButton direction="left" label="返回日历" onPress={close} />
          <Text style={styles.heading} accessibilityRole="header">收藏日期</Text>
          <View style={styles.button} />
        </View>
        {(loadFailed || status === 'failed' || failedRemoval) && (
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.warning} accessibilityLiveRegion="polite">
              {loadFailed ? '收藏读取失败' : status === 'failed' ? '批注未保存' : '取消收藏失败'}，点击重试
            </Text>
          </Pressable>
        )}
        {!days ? !loadFailed && <ActivityIndicator color={colors.quiet} /> : (
          <FlatList
            data={days}
            keyExtractor={(item) => item.date}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListEmptyComponent={
              <View style={styles.empty}>
                <FavoriteIcon />
                <Text style={styles.emptyTitle}>还没有收藏日期</Text>
                <Text style={styles.hint}>在月历上长按日期，就能收藏并添加批注</Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const year = item.date.slice(0, 4);
              const label = dayLabel(parseDayKey(item.date)!);
              return (
                <View>
                  {year !== days[index - 1]?.date.slice(0, 4) && (
                    <Text accessibilityRole="header" style={styles.year}>{year}年</Text>
                  )}
                  <View style={styles.row}>
                    <View style={styles.body}>
                      <Pressable accessibilityRole="button" accessibilityLabel={label}
                        onPress={() => open(item.date)} style={styles.dateButton}>
                        <View style={styles.diamond} />
                        <Text style={styles.date}>{label.slice(5)}</Text>
                      </Pressable>
                      <TextInput
                        accessibilityLabel={label + '的批注'}
                        value={item.note}
                        placeholder="添加批注"
                        placeholderTextColor={colors.placeholder}
                        onChangeText={(note) => edit(item.date, note)}
                        onBlur={() => { void queue.flush(); }}
                        selectionColor={colors.favorite}
                        style={styles.note}
                        multiline
                        scrollEnabled={false}
                      />
                    </View>
                    <Pressable
                      accessibilityRole="button" accessibilityLabel={'取消收藏' + label}
                      onPress={() => remove(item.date)} style={styles.button}>
                      <FavoriteIcon filled />
                    </Pressable>
                  </View>
                </View>
              );
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  heading: { fontSize: 21, fontWeight: '600', color: colors.ink },
  button: { width: layout.tapSize, minHeight: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  list: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 24 },
  year: { fontSize: 15, fontWeight: '500', color: colors.quiet, paddingTop: 22, paddingBottom: 8 },
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 6,
    borderBottomColor: colors.rule, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1 },
  dateButton: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42 },
  diamond: { width: 8, height: 8, borderRadius: 1.5, backgroundColor: colors.favorite, transform: [{ rotate: '45deg' }] },
  date: { flexShrink: 1, fontSize: 17, color: colors.ink, fontWeight: '500' },
  note: {
    fontSize: 16, color: colors.quiet, minHeight: 42, paddingTop: 2, paddingBottom: 10,
    marginLeft: 20, lineHeight: 24, paddingHorizontal: 0, outlineWidth: 0, textAlignVertical: 'top',
  },
  empty: { flex: 1, paddingBottom: 80, justifyContent: 'center', alignItems: 'center', gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '500', color: colors.ink },
  hint: { fontSize: 14, textAlign: 'center', color: colors.quiet },
  retry: { minHeight: layout.tapSize, justifyContent: 'center' },
  warning: { color: colors.danger, textAlign: 'center' },
});
