import { Tabs, router } from 'expo-router';
import { Settings2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Menu } from '@/components/overlays/menu';
import { Pressable } from '@/components/primitives/pressable';
import { useScreen } from '@/hooks/use-screen';

const styles = StyleSheet.create((theme) => ({
    settings: {
        width: theme.space(11),
        height: theme.space(11),
        alignItems: 'center',
        justifyContent: 'center',
    },
}));

function SettingsButton() {
    const { theme } = useUnistyles();
    const { t } = useTranslation('medical');

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings')}
            onPress={() => router.push('/settings')}
            style={styles.settings}
        >
            <Settings2 color={theme.colors.typography} size={theme.space(6)} />
        </Pressable>
    );
}

export default function TabLayout() {
    const { options } = useScreen();

    return (
        <Tabs
            tabBar={(props) => <Menu {...props} />}
            screenOptions={{
                ...options,
                headerTransparent: true,
                headerTitle: () => null,
                headerLeft: () => null,
                headerRight: SettingsButton,
            }}
        >
            <Tabs.Screen name="index" />
            <Tabs.Screen name="calendar" />
            <Tabs.Screen name="records" />
            <Tabs.Screen name="treatment" />
        </Tabs>
    );
}
