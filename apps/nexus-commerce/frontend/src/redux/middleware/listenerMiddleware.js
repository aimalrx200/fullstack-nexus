// apps/nexus-commerce/frontend/src/redux/middleware/listenerMiddleware.js

import { createListenerMiddleware } from "@reduxjs/toolkit";
import { setTheme, toggleTheme, applyThemeToDOM } from "../slices/themeSlice";
import { setCurrency, toggleCurrency } from "../slices/currencySlice";
import { STORAGE_KEYS, THEMES } from "../../config/constants";

export const listenerMiddleware = createListenerMiddleware();

// 1. Synchronize Theme to DOM & LocalStorage
listenerMiddleware.startListening({
  actionCreator: setTheme,
  effect: (action) => {
    const theme = action.payload;
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    applyThemeToDOM(theme);
  },
});

listenerMiddleware.startListening({
  actionCreator: toggleTheme,
  effect: (_action, listenerApi) => {
    const current = listenerApi.getState().theme.currentTheme;
    const next = current === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK;
    listenerApi.dispatch(setTheme(next));
  },
});

// 2. Synchronize Currency to LocalStorage
listenerMiddleware.startListening({
  actionCreator: setCurrency,
  effect: (action) => {
    localStorage.setItem(STORAGE_KEYS.CURRENCY, action.payload);
  },
});

listenerMiddleware.startListening({
  actionCreator: toggleCurrency,
  effect: (_action, listenerApi) => {
    const current = listenerApi.getState().currency.activeCurrency;
    localStorage.setItem(STORAGE_KEYS.CURRENCY, current);
  },
});
