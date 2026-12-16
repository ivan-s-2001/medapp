import 'react-native-reanimated';
import { Suspense, useEffect } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useUnistyles } from 'react-native-unistyles';

import '@/locale/i18n';
import { Stack } from '@/navigators/stack';
import { useScreen } from '@/hooks/use-screen';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { initialRouteName: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

function App() {
    const { options } = useScreen();
    const { rt } = useUnistyles();

    return (
        <BottomSheetModalProvider>
            <StatusBar style={rt.themeName === 'dark' ? 'light' : 'dark'} />
            <Stack screenOptions={{ ...options, headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="settings" />
            </Stack>
        </BottomSheetModalProvider>
    );
}

export default function RootLayout() {
    const [fontsLoaded, fontsError] = useFonts({
        InterRegular: require('../../assets/fonts/Inter-Regular.ttf'),
        InterMedium: require('../../assets/fonts/Inter-Medium.ttf'),
        InterSemibold: require('../../assets/fonts/Inter-SemiBold.ttf'),
        InterBold: require('../../assets/fonts/Inter-Bold.ttf'),
        InterExtraBold: require('../../assets/fonts/Inter-ExtraBold.ttf'),
        InterBlack: require('../../assets/fonts/Inter-Black.ttf'),
    });

    useEffect(() => {
        if (fontsError) throw fontsError;
        if (fontsLoaded) void SplashScreen.hideAsync();
    }, [fontsLoaded, fontsError]);

    if (!fontsLoaded) return null;

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
                <Suspense fallback={null}>
                    <App />
                </Suspense>
            </KeyboardProvider>
        </GestureHandlerRootView>
    );
}
