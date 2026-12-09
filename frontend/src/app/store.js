import { configureStore } from '@reduxjs/toolkit';
import systemReducer from '../features/systemSlice.js';
import themeReducer from '../features/themeSlice.js';

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: {
      theme: themeReducer,
      system: systemReducer,
    },
    preloadedState,
  });
}

export const store = createAppStore();
