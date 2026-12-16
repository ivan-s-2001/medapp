import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, UnistylesRuntime, useUnistyles } from 'react-native-unistyles';
import { Check } from 'lucide-react-native';

import { BackButton } from '@/components/buttons/back';
import { Box } from '@/components/primitives/box';
import { HStack } from '@/components/primitives/hstack';
import { Text } from '@/components/primitives/text';
import { VStack } from '@/components/primitives/vstack';
import { Pressable } from '@/components/primitives/pressable';
import { ScrollView } from '@/components/primitives/scrollview';
import { Title } from '@/components/typography/title';
import { Separator } from '@/components/layout/separator';
import { storage } from '@/storage';

const styles = StyleSheet.create((theme, rt) => ({
    container: { flex: 1, backgroundColor: theme.colors.background },
    content: {
        paddingHorizontal: theme.space(4),
        paddingTop: rt.insets.top + theme.space(4),
        paddingBottom: rt.insets.bottom + theme.space(5),
        gap: theme.space(6),
    },
    group: { backgroundColor: theme.colors.foreground, borderRadius: theme.radius['2xl'] },
    row: {
        padding: theme.space(4),
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    muted: { opacity: 0.6 },
    header: { gap: theme.space(3) },
}));

export default function SettingsRoute() {
    const { theme, rt } = useUnistyles();
    const { t } = useTranslation('medical');

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <VStack style={styles.header}>
                <Box>
                    <BackButton onPressHandler={() => router.back()} />
                </Box>
                <Title type="h1">{t('settings')}</Title>
            </VStack>
            <Title type="h5">{t('appearance')}</Title>
            <VStack style={styles.group}>
                {(['light', 'dark'] as const).map((value, index) => (
                    <Box key={value}>
                        {index > 0 && <Separator />}
                        <Pressable
                            accessibilityRole="radio"
                            accessibilityState={{ checked: rt.themeName === value }}
                            onPress={() => {
                                storage.set('medapp.theme', value);
                                UnistylesRuntime.setTheme(value);
                            }}
                        >
                            <HStack style={styles.row}>
                                <Text>{t(value)}</Text>
                                {rt.themeName === value && (
                                    <Check color={theme.colors.typography} />
                                )}
                            </HStack>
                        </Pressable>
                    </Box>
                ))}
            </VStack>
            <VStack>
                <Title type="h5">{t('local')}</Title>
                <Text style={styles.muted}>{t('localHint')}</Text>
            </VStack>
            <Text fontSize="sm" style={styles.muted}>
                {t('development')}
            </Text>
        </ScrollView>
    );
}
