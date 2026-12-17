import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/data/local/schema';
import { AutoBackup } from '@/presentation/components/AutoBackup';
import { AutoHealthImport } from '@/presentation/components/AutoHealthImport';
import { AppDataProvider } from '@/presentation/providers/AppDataProvider';
import { colors, typography } from '@/presentation/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Suspense fallback={<DatabaseLoading />}>
          <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded} useSuspense>
            <AppDataProvider>
              <AutoHealthImport />
              <AutoBackup />
              <StatusBar style="light" />
              <Stack
                // Android can crash removing a screen whose text field still has focus, even
                // with the keyboard already hidden, so the field lets go before the screen leaves.
                screenListeners={{ beforeRemove: () => Keyboard.dismiss() }}
                screenOptions={{
                  headerStyle: { backgroundColor: colors.background },
                  headerShadowVisible: false,
                  headerTitleStyle: { ...typography.heading, color: colors.textPrimary },
                  headerTintColor: colors.accent,
                  contentStyle: { backgroundColor: colors.background },
                }}>
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="onboarding" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="measurement/new"
                  options={{ presentation: 'modal', title: 'Nueva medición' }}
                />
                <Stack.Screen
                  name="measurement/[id]"
                  options={{ presentation: 'modal', title: 'Editar medición' }}
                />
                <Stack.Screen
                  name="food/add"
                  options={{ presentation: 'modal', title: 'Agregar alimento' }}
                />
                <Stack.Screen name="food/[id]" options={{ title: 'Editar registro' }} />
                <Stack.Screen name="my-foods/index" options={{ title: 'Mis alimentos' }} />
                <Stack.Screen
                  name="my-foods/new"
                  options={{ presentation: 'modal', title: 'Nuevo alimento' }}
                />
                <Stack.Screen
                  name="my-foods/[id]"
                  options={{ presentation: 'modal', title: 'Editar alimento' }}
                />
                <Stack.Screen name="glossary" options={{ title: 'Diccionario' }} />
              </Stack>
            </AppDataProvider>
          </SQLiteProvider>
        </Suspense>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function DatabaseLoading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
