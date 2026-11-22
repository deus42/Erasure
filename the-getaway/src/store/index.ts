import { configureStore } from '@reduxjs/toolkit';
import settings from './settingsSlice';
import level0Runtime from './level0RuntimeSlice';

export const store = configureStore({ reducer: { settings, level0Runtime } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
