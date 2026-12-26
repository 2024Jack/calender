import { isRunningInExpoGo } from 'expo';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { initializeDatabase } from '@/data/database';
import { colors } from '@/theme';

// 让系统启动页覆盖数据库初始化。首屏布局或错误页就绪后立即放行。
if (!isRunningInExpoGo()) SplashScreen.setOptions({ duration: 0, fade: false });
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// 从日期链接直接打开应用时，返回仍然能到达月历。
export const unstable_settings = { anchor: 'index' };

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View onLayout={SplashScreen.hide}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}>
      <Text style={{ color: colors.ink }}>dayfold 暂时无法打开，已有记录会保留</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ padding: 18 }}>
        <Text style={{ color: colors.plan }}>重新加载</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.white }}>
      <StatusBar style="dark" />
      {Platform.OS === 'web' && (
        <View aria-hidden style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}>
          <Image source={require('../../assets/android-icon-foreground.png')} style={{ width: 184, height: 184 }} />
        </View>
      )}
      <SQLiteProvider databaseName="schedule.db" onInit={initializeDatabase}>
        <View style={{ flex: 1 }} onLayout={SplashScreen.hide}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
            <Stack.Screen name="index" options={{ title: 'dayfold' }} />
            <Stack.Screen name="daily" options={{ title: '每日清单' }} />
            <Stack.Screen name="favorites" options={{ title: '收藏日期' }} />
            <Stack.Screen name="day/[date]" options={{ title: '日详情' }} />
            <Stack.Screen name="period" options={{ title: '周期', animation: 'slide_from_bottom' }} />
          </Stack>
        </View>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
