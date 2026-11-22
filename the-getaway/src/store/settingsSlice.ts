import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_LOCALE, type Locale } from '../content/locales';

const settingsSlice = createSlice({
  name: 'settings',
  initialState: { locale: DEFAULT_LOCALE as Locale },
  reducers: {
    setLocale(state, action: PayloadAction<Locale>) {
      state.locale = action.payload;
    },
  },
});

export const { setLocale } = settingsSlice.actions;
export default settingsSlice.reducer;
