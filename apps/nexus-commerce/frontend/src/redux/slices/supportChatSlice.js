// apps/nexus-commerce/frontend/src/redux/slices/supportChatSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  activeConversationId: null,
  isTyping: false,
  typingUserName: "",
  unreadCount: 0,
  isWidgetOpen: false,
};

export const supportChatSlice = createSlice({
  name: "supportChat",
  initialState,
  reducers: {
    setActiveConversation: (state, action) => {
      state.activeConversationId = action.payload;
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = Number(action.payload) || 0;
    },
    setTypingIndicator: (state, action) => {
      state.isTyping = Boolean(action.payload.isTyping);
      state.typingUserName = action.payload.senderName || "";
    },
    setWidgetOpen: (state, action) => {
      state.isWidgetOpen = action.payload;
      if (action.payload) state.unreadCount = 0;
    },
    resetUnreadCount: (state) => {
      state.unreadCount = 0;
    },
  },
});

export const {
  setActiveConversation,
  setUnreadCount,
  setTypingIndicator,
  setWidgetOpen,
  resetUnreadCount,
} = supportChatSlice.actions;

export default supportChatSlice.reducer;
