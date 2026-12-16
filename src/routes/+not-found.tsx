import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native-unistyles';

import { VStack } from '@/components/primitives/vstack';
import { Title } from '@/components/typography/title';
import { Button } from '@/components/buttons/base';

const styles = StyleSheet.create((theme) => ({
    container: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: theme.space(8),
        gap: theme.space(4),
        backgroundColor: theme.colors.background,
    },
}));

export default function NotFound() {
    const { t } = useTranslation('medical');

    return (
        <VStack style={styles.container}>
            <Title type="h3">{t('notFound')}</Title>
            <Button title={t('home')} onPress={() => router.replace('/')} />
        </VStack>
    );
}
