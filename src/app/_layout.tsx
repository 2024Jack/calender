import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initializeDatabase } from '@/data/database';
import { colors } from '@/theme';

// 从日期链接直接打开应用时，返回仍然能到达月历。
export const unstable_settings = { anchor: 'index' };

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}>
      <Text style={{ color: colors.ink }}>日序暂时无法打开，已有记录会保留</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ padding: 18 }}>
        <Text style={{ color: colors.plan }}>重新加载</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.paper }}>
      <StatusBar style="dark" />
      <SQLiteProvider databaseName="schedule.db" onInit={initializeDatabase}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
          <Stack.Screen name="index" options={{ title: '日序' }} />
          <Stack.Screen name="favorites" options={{ title: '收藏日期' }} />
          <Stack.Screen name="day/[date]" options={{ title: '日详情' }} />
          <Stack.Screen name="period" options={{ title: '周期', animation: 'slide_from_bottom' }} />
        </Stack>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
