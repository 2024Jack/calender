import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ArrowButton } from '@/components/ArrowButton';
import type { Mode } from '@/domain/entry';
import { periodTitle, type PeriodScope } from '@/domain/periods';
import { colors, layout } from '@/theme';

const fade = FadeIn.duration(layout.fadeMs);

type Props = {
  mode: Mode;
  subtitle: React.ReactNode;
  scope?: PeriodScope;
  expanded?: boolean;
  backLabel?: string;
  onBack: () => void;
  onToggle: () => void;
};

export function EditorHeader({ mode, subtitle, scope, expanded, backLabel, onBack, onToggle }: Props) {
  const title = scope ? periodTitle(scope, mode) : mode === 'plan' ? '计划' : '总结';
  return (
    <View style={[styles.header, scope && styles.periodHeader]}>
      <View style={styles.row}>
        <ArrowButton label={backLabel ?? '返回日历'} direction="left" onPress={onBack} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityHint={scope ? '选择周度、月度或年度的计划及总结' : mode === 'plan' ? '切换到总结' : '切换到计划'}
          aria-expanded={expanded}
          onPress={onToggle}
          style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
          <Animated.Text key={title} entering={fade} style={styles.title}>{title}</Animated.Text>
          {scope ? (
            <View style={[styles.caret, { borderColor: colors[mode] }, expanded && styles.open]} />
          ) : (
            <Text style={[styles.symbol, { color: colors[mode] }]}>⇄</Text>
          )}
        </Pressable>
        <View style={styles.balance} />
      </View>
      {typeof subtitle === 'string' ? <Text style={styles.subtitle}>{subtitle}</Text> : subtitle}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 10, paddingHorizontal: 12, paddingBottom: 18 },
  periodHeader: { paddingTop: 0, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balance: { width: layout.tapSize },
  toggle: {
    minHeight: layout.tapSize,
    paddingHorizontal: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: { opacity: 0.55 },
  title: { color: colors.ink, fontSize: 21, fontWeight: '600', letterSpacing: 1 },
  symbol: { position: 'absolute', right: 4, fontSize: 16 },
  caret: {
    position: 'absolute', right: 8, width: 8, height: 8, borderBottomWidth: 1.6,
    borderRightWidth: 1.6, transform: [{ translateY: -2 }, { rotate: '45deg' }],
  },
  open: { transform: [{ translateY: 2 }, { rotate: '225deg' }] },
  subtitle: { textAlign: 'center', fontSize: 14, color: colors.quiet, marginTop: 4 },
});
