import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { Task } from '@/domain/entry';
import type { UpdateDraft } from '@/hooks/useEntryEditor';
import { colors, layout } from '@/theme';

type Props = { tasks: Task[]; update: UpdateDraft; accent?: string };
type Removed = { task: Task; index: number };

export function TaskList({ tasks, update, accent = colors.plan }: Props) {
  const [removed, setRemoved] = useState<Removed | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const inputs = useRef(new Map<string, React.ComponentRef<typeof TextInput>>());
  const openRow = useRef<SwipeableMethods | null>(null);

  useEffect(() => {
    if (!removed) return;
    const id = setTimeout(() => setRemoved(null), 4500);
    return () => clearTimeout(id);
  }, [removed]);

  function add() {
    openRow.current?.close();
    const blank = tasks.find((item) => !item.title.trim());
    if (blank) {
      inputs.current.get(blank.id)?.focus();
      return;
    }
    const task = { id: randomUUID(), title: '', done: false };
    setEditing(task.id);
    update((draft) => ({ ...draft, tasks: [...draft.tasks, task] }));
  }

  function edit(id: string, patch: Partial<Pick<Task, 'title' | 'done'>>) {
    update((draft) => ({
      ...draft,
      tasks: draft.tasks.map((task) => task.id === id ? { ...task, ...patch } : task),
    }), patch.done !== undefined);
  }

  function remove(task: Task, index: number) {
    setEditing(null);
    if (task.title.trim()) setRemoved({ task, index });
    update((draft) => ({
      ...draft, tasks: draft.tasks.filter((item) => item.id !== task.id),
    }), true);
  }

  function undo() {
    if (!removed) return;
    update((draft) => {
      if (draft.tasks.some((item) => item.id === removed.task.id)) return draft;
      const restored = draft.tasks.slice();
      restored.splice(removed.index, 0, removed.task);
      return { ...draft, tasks: restored };
    }, true);
    setRemoved(null);
  }

  return (
    <View>
      {tasks.map((task, index) => (
        <SwipeRow
          key={task.id}
          onOpen={(row) => {
            if (openRow.current !== row) openRow.current?.close();
            openRow.current = row;
          }}
          onDelete={() => remove(task, index)}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={task.title || '空白事项'}
            aria-checked={task.done}
            accessibilityActions={[{ name: 'delete', label: '删除事项' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === 'delete') remove(task, index);
            }}
            disabled={!task.title.trim()}
            onPress={() => edit(task.id, { done: !task.done })}
            style={styles.checkTarget}>
            <TaskCheck done={task.done} accent={accent} />
          </Pressable>
          <TextInput
            ref={(input) => {
              if (input) inputs.current.set(task.id, input);
              else inputs.current.delete(task.id);
            }}
            accessibilityLabel={`事项 ${index + 1}`}
            autoFocus={editing === task.id}
            onFocus={() => {
              openRow.current?.close();
              setEditing(task.id);
            }}
            onBlur={() => {
              update((draft) => {
                const item = draft.tasks.find((t) => t.id === task.id);
                if (!item || item.title.trim()) return draft;
                return { ...draft, tasks: draft.tasks.filter((t) => t.id !== task.id) };
              });
            }}
            selectionColor={accent}
            placeholder="写下要做的事"
            placeholderTextColor={colors.placeholder}
            multiline={Platform.OS !== 'web'}
            scrollEnabled={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={add}
            value={task.title}
            onChangeText={(title) => edit(task.id, { title })}
            style={[styles.input, task.done && styles.completed]}
          />
          {editing === task.id ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`删除事项 ${index + 1}`}
              onPress={() => remove(task, index)}
              style={styles.checkTarget}>
              <Text style={styles.remove}>×</Text>
            </Pressable>
          ) : <View style={styles.checkTarget} />}
        </SwipeRow>
      ))}
      <View style={styles.controls}>
        <Pressable accessibilityRole="button" accessibilityLabel="添加事项"
          onPress={add} style={styles.add}>
          <Text style={[styles.plus, { color: accent }]}>＋</Text>
          <Text style={styles.addLabel}>添加事项</Text>
        </Pressable>
        {removed && (
          <Pressable accessibilityRole="button" onPress={undo} style={styles.undo}>
            <Text accessibilityLiveRegion="polite" style={[styles.undoText, { color: accent }]}>撤销删除</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

type RowProps = {
  children: React.ReactNode;
  onOpen: (row: SwipeableMethods) => void;
  onDelete: () => void;
};

export function TaskCheck({ done, accent = colors.plan }: { done: boolean; accent?: string }) {
  return (
    <View style={[styles.check, { borderColor: accent }, done && { backgroundColor: accent }]}>
      {done && <View style={styles.tick} />}
    </View>
  );
}

export function SwipeRow({ children, onOpen, onDelete }: RowProps) {
  const ref = useRef<SwipeableMethods>(null);
  const [revealed, setRevealed] = useState(false);
  return (
    <Swipeable
      ref={ref}
      rightThreshold={34}
      overshootRight={false}
      onSwipeableWillOpen={() => { if (ref.current) onOpen(ref.current); }}
      onSwipeableOpen={() => setRevealed(true)}
      onSwipeableWillClose={() => setRevealed(false)}
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          aria-hidden={!revealed}
          disabled={!revealed}
          onPress={onDelete}
          style={styles.delete}>
          <Text style={styles.deleteText}>删除</Text>
        </Pressable>
      )}>
      <View style={styles.row}>{children}</View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.paper,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.rule,
    minHeight: 58,
  },
  checkTarget: { width: layout.tapSize, minHeight: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  check: { width: 21, height: 21, borderRadius: 11, borderColor: colors.plan, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 6, height: 10, borderRightWidth: 1.8, borderBottomWidth: 1.8, borderColor: colors.white, transform: [{ translateY: -1 }, { rotate: '45deg' }] },
  input: { flex: 1, minHeight: layout.tapSize, paddingVertical: 12, fontSize: 17, lineHeight: 24, color: colors.ink, outlineWidth: 0 },
  completed: { color: colors.quiet, textDecorationLine: 'line-through' },
  remove: { fontSize: 20, color: colors.placeholder },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  add: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingRight: 12 },
  plus: { width: layout.tapSize, color: colors.plan, textAlign: 'center', fontSize: 22 },
  addLabel: { fontSize: 16, color: colors.quiet },
  undo: { minHeight: layout.tapSize, justifyContent: 'center', paddingHorizontal: 10 },
  undoText: { fontSize: 14, color: colors.plan },
  delete: { width: 76, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.danger },
  deleteText: { color: colors.white, fontSize: 15 },
});
