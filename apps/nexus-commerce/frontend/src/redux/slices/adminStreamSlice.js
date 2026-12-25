// apps/nexus-commerce/frontend/src/redux/slices/adminStreamSlice.js

import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  liveOrders: [],
  soundAlertsEnabled: true,
  lastReceivedOrder: null,
};

export const adminStreamSlice = createSlice({
  name: "adminStream",
  initialState,
  reducers: {
    pushLiveOrder: (state, action) => {
      const newOrder = action.payload;

      // ⚡ Dedupe — the SSE backend can deliver the same `order:new` event
      // twice on the same Lambda instance (localBus emit + Redis pub/sub
      // echo in pubSubService.js). Ignore duplicates by orderId.
      //
      // This is the primary fix for the "1 order → 2 cards" bug.
      // LiveOrderStream.jsx also has a defensive component-level dedupe.
      const incomingId = newOrder?.orderId;
      if (
        incomingId &&
        state.liveOrders.some((o) => String(o?.orderId) === String(incomingId))
      ) {
        return;
      }

      // Prepend to feed and retain the last 50 entries
      state.liveOrders = [newOrder, ...state.liveOrders.slice(0, 49)];
      state.lastReceivedOrder = newOrder;
    },

    updateLiveOrderStatus: (state, action) => {
      const { orderId, status } = action.payload;
      const order = state.liveOrders.find(
        (o) => String(o?.orderId) === String(orderId),
      );
      if (order) {
        order.fulfillmentStatus = status;
      }
    },

    toggleSoundAlerts: (state) => {
      state.soundAlertsEnabled = !state.soundAlertsEnabled;
    },

    clearLiveStream: (state) => {
      state.liveOrders = [];
      state.lastReceivedOrder = null;
    },
  },
});

export const {
  pushLiveOrder,
  updateLiveOrderStatus,
  toggleSoundAlerts,
  clearLiveStream,
} = adminStreamSlice.actions;

export default adminStreamSlice.reducer;
