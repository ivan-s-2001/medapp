import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Box } from '@/components/primitives/box';
import { VStack } from '@/components/primitives/vstack';
import { HStack } from '@/components/primitives/hstack';
import { Text } from '@/components/primitives/text';
import { Pressable } from '@/components/primitives/pressable';
import { ScrollView } from '@/components/primitives/scrollview';
import { Title } from '@/components/typography/title';
import { Separator } from '@/components/layout/separator';

const styles = StyleSheet.create((theme) => ({
    container: { flex: 1, backgroundColor: theme.colors.background },
    content: {
        ...theme.screenContentPadding('root'),
        paddingHorizontal: theme.space(4),
        gap: theme.space(5),
    },
    month: { alignItems: 'center', justifyContent: 'space-between' },
    arrow: {
        width: theme.space(11),
        height: theme.space(11),
        justifyContent: 'center',
        alignItems: 'center',
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: '14.2857%', alignItems: 'center', paddingVertical: theme.space(1) },
    day: (selected: boolean) => ({
        width: theme.space(10),
        height: theme.space(10),
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.full,
        backgroundColor: selected ? theme.colors.typography : 'transparent',
    }),
    number: (selected: boolean) => ({
        color: selected ? theme.colors.background : theme.colors.typography,
    }),
    muted: { opacity: 0.6 },
}));

export default function CalendarRoute() {
    const { theme } = useUnistyles();
    const { t, i18n } = useTranslation('medical');
    const [selected, setSelected] = useState(() => new Date());
    const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const offset = (month.getDay() + 6) % 7;
    const days = new Date(year, monthIndex + 1, 0).getDate();
    const changeMonth = (delta: number) => {
        const next = new Date(year, monthIndex + delta, 1);
        setMonth(next);
        setSelected(next);
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Title type="h1">{t('calendar')}</Title>
            <HStack style={styles.month}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('previousMonth')}
                    style={styles.arrow}
                    onPress={() => changeMonth(-1)}
                >
                    <ChevronLeft color={theme.colors.typography} />
                </Pressable>
                <Title type="h5">
                    {month.toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' })}
                </Title>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('nextMonth')}
                    style={styles.arrow}
                    onPress={() => changeMonth(1)}
                >
                    <ChevronRight color={theme.colors.typography} />
                </Pressable>
            </HStack>
            <Box style={styles.grid}>
                {Array.from({ length: 7 }, (_, index) => (
                    <Box style={styles.cell} key={index}>
                        <Text fontSize="xs" style={styles.muted}>
                            {new Date(2026, 0, 5 + index).toLocaleDateString(i18n.language, {
                                weekday: 'short',
                            })}
                        </Text>
                    </Box>
                ))}
                {Array.from({ length: offset + days }, (_, index) => {
                    const day = index - offset + 1;
                    const active =
                        day === selected.getDate() &&
                        monthIndex === selected.getMonth() &&
                        year === selected.getFullYear();

                    return (
                        <Box key={index} style={styles.cell}>
                            {day > 0 && (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: active }}
                                    accessibilityLabel={new Date(
                                        year,
                                        monthIndex,
                                        day,
                                    ).toLocaleDateString(i18n.language)}
                                    onPress={() => setSelected(new Date(year, monthIndex, day))}
                                    style={styles.day(active)}
                                >
                                    <Text style={styles.number(active)}>{day}</Text>
                                </Pressable>
                            )}
                        </Box>
                    );
                })}
            </Box>
            <Separator />
            <VStack>
                <Title type="h5">
                    {selected.toLocaleDateString(i18n.language, { dateStyle: 'full' })}
                </Title>
                <Text style={styles.muted}>{t('emptyCalendar')}</Text>
            </VStack>
        </ScrollView>
    );
}
