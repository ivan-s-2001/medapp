import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { House, CalendarDays, FolderOpen, Pill } from 'lucide-react-native';

import { Pressable } from '@/components/primitives/pressable';
import { VStack } from '@/components/primitives/vstack';
import { Box } from '@/components/primitives/box';
import { Text } from '@/components/primitives/text';
import { HStack } from '@/components/primitives/hstack';

const items = [
    { screen: 'index', title: 'today', href: '/', Icon: House },
    { screen: 'calendar', title: 'calendar', href: '/calendar', Icon: CalendarDays },
    { screen: 'records', title: 'records', href: '/records', Icon: FolderOpen },
    { screen: 'treatment', title: 'treatment', href: '/treatment', Icon: Pill },
] as const;

const styles = StyleSheet.create((theme, rt) => ({
    tabsContainer: {
        justifyContent: 'space-around',
        height: theme.space(16),
        paddingTop: theme.space(3),
        paddingHorizontal: theme.space(1),
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        backgroundColor:
            rt.themeName === 'dark' ? theme.colors.neutral[925] : theme.colors.background,
    },
    itemContainer: {
        flex: 1,
    },
    itemWrapper: {
        alignItems: 'center',
        gap: theme.space(0.25),
    },
    itemIconWrapper: {
        marginBottom: theme.space(1.5),
        height: theme.space(5),
        width: theme.space(5),
    },
    itemText: (focused: boolean) => ({
        color: theme.colors.typography,
        opacity: focused ? 1 : 0.6,
    }),
}));

type TabsProps = Pick<BottomTabBarProps, 'state'>;

export default function Tabs({ state }: TabsProps) {
    const { theme } = useUnistyles();
    const { t } = useTranslation('medical');

    return (
        <HStack style={styles.tabsContainer}>
            {items.map(({ screen, title, href, Icon }) => {
                const focused = state.routes[state.index].name === screen;
                return (
                    <Box key={screen} style={styles.itemContainer}>
                        <Pressable
                            accessibilityRole="tab"
                            accessibilityState={{ selected: focused }}
                            onPress={() => {
                                void Haptics.impactAsync(
                                    Haptics.ImpactFeedbackStyle.Light,
                                ).catch(() => undefined);
                                router.navigate(href);
                            }}
                        >
                            <VStack style={styles.itemWrapper}>
                                <Box style={styles.itemIconWrapper}>
                                    <Icon
                                        size={theme.space(5)}
                                        color={theme.colors.typography}
                                        opacity={focused ? 1 : 0.7}
                                    />
                                </Box>
                                <Text
                                    fontSize="xs"
                                    fontWeight={focused ? 'semibold' : 'medium'}
                                    style={styles.itemText(focused)}
                                >
                                    {t(title)}
                                </Text>
                            </VStack>
                        </Pressable>
                    </Box>
                );
            })}
        </HStack>
    );
}
