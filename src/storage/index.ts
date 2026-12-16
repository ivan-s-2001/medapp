import { createMMKV } from 'react-native-mmkv';

// Non-sensitive UI preferences only. Medical storage must use a separate encrypted database.
export const storage = createMMKV({ id: 'medapp.preferences' });
