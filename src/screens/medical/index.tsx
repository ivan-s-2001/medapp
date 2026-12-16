import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native-unistyles';

import { Box } from '@/components/primitives/box';
import { VStack } from '@/components/primitives/vstack';
import { Text } from '@/components/primitives/text';
import { Title } from '@/components/typography/title';

const empty = {
    today: ['emptyToday', 'emptyTodayHint'],
    records: ['emptyRecords', 'emptyRecordsHint'],
    treatment: ['emptyTreatment', 'emptyTreatmentHint'],
} as const;

const styles = StyleSheet.create((theme, rt) => ({
    container: {
        flex: 1,
        ...theme.screenContentPadding('root'),
        backgroundColor: theme.colors.background,
    },
    header: {
        paddingHorizontal: theme.space(4),
    },
    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: theme.space(8),
        paddingBottom: rt.insets.bottom + theme.space(5),
        gap: theme.space(2),
    },
    description: {
        opacity: 0.6,
        textAlign: 'center',
    },
    title: {
        textAlign: 'center',
    },
    notice: {
        paddingHorizontal: theme.space(4),
        opacity: 0.6,
        textAlign: 'center',
    },
}));

export function MedicalScreen({ kind }: { kind: keyof typeof empty }) {
    const { t, i18n } = useTranslation('medical');
    const [title, description] = empty[kind];

    return (
        <VStack style={styles.container}>
            <Box style={styles.header}>
                <Title type="h1">{t(kind)}</Title>
                {kind === 'today' && (
                    <Text fontSize="sm" style={styles.description}>
                        {new Date().toLocaleDateString(i18n.language, { dateStyle: 'full' })}
                    </Text>
                )}
            </Box>
            <VStack style={styles.empty}>
                <Title type="h4" style={styles.title}>
                    {t(title)}
                </Title>
                <Text style={styles.description}>{t(description)}</Text>
            </VStack>
            <Text fontSize="xs" style={styles.notice}>
                {t('development')}
            </Text>
        </VStack>
    );
}
