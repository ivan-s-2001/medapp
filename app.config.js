module.exports = {
    name: 'MedApp',
    version: process.env.APP_VERSION || '0.1.0',
    slug: 'medapp',
    scheme: 'medapp',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    experiments: {
        typedRoutes: true,
        reactCompiler: true,
    },
    android: {
        versionCode: Number(process.env.APP_BUILD_NUMBER) || 1,
        package: process.env.APP_BUNDLE_IDENTIFIER || 'com.medapp.local',
        softwareKeyboardLayoutMode: 'pan',
        allowBackup: false,
        blockedPermissions: [
            'android.permission.health.WRITE_EXERCISE',
            'android.permission.health.READ_HEART_RATE',
            'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
            'android.permission.health.READ_BASAL_METABOLIC_RATE',
            'android.permission.health.READ_STEPS',
            'android.permission.health.READ_DISTANCE',
            'android.permission.health.READ_WEIGHT',
            'android.permission.health.READ_BODY_FAT',
            'android.permission.health.READ_LEAN_BODY_MASS',
            'android.permission.health.READ_BONE_MASS',
            'android.permission.health.READ_BODY_WATER_MASS',
        ],
    },
    ios: {
        buildNumber: process.env.APP_BUILD_NUMBER || '1',
        bundleIdentifier: process.env.APP_BUNDLE_IDENTIFIER || 'com.medapp.local',
        supportsTablet: true,
    },
    locales: {
        en: './src/locale/translations/meta/en.json',
        ru: './src/locale/translations/meta/ru.json',
    },
    plugins: [
        ['expo-sqlite', { useSQLCipher: true }],
        'expo-asset',
        'expo-image',
        [
            'react-native-edge-to-edge',
            {
                android: {
                    parentTheme: 'Default',
                    enforceNavigationBarContrast: false,
                },
            },
        ],
        '@react-native-community/datetimepicker',
        [
            'expo-build-properties',
            {
                android: {
                    compileSdkVersion: 36,
                    targetSdkVersion: 36,
                    minSdkVersion: 26,
                },
            },
        ],
        ['expo-router', { root: './src/routes' }],
        [
            'expo-localization',
            { supportedLocales: { ios: ['en', 'ru'], android: ['en', 'ru'] } },
        ],
        [
            'expo-font',
            {
                fonts: [
                    './assets/fonts/Inter-Black.ttf',
                    './assets/fonts/Inter-Bold.ttf',
                    './assets/fonts/Inter-Medium.ttf',
                    './assets/fonts/Inter-Regular.ttf',
                    './assets/fonts/Inter-SemiBold.ttf',
                ],
            },
        ],
        'expo-splash-screen',
    ],
    updates: { enabled: false },
};
