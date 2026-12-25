import { WS_CHANNELS } from "./wsChannels.js";
import { publishEvent } from "#services/pubSubService.js";
import { logger } from "#config/logger.js";

let ioInstance = null;

export const setSocketIOInstance = (io) => {
  ioInstance = io;
};

export const getSocketIOInstance = () => ioInstance;

export const broadcastNewOrder = async (order) => {
  const payload = {
    orderId: order._id,
    orderNumber: order.orderNumber,
    customerName: order.shippingAddress?.recipientName,
    total: order.pricing?.total,
    currency: order.pricing?.currency,
    paymentMethod: order.paymentMethod,
    city: order.shippingAddress?.city,
    createdAt: order.createdAt,
  };

  if (ioInstance) {
    ioInstance
      .to(WS_CHANNELS.ADMIN_ORDERS_ROOM)
      .emit(WS_CHANNELS.EVENT_NEW_ORDER, payload);
  }

  await publishEvent(WS_CHANNELS.ADMIN_ORDERS_ROOM, {
    type: WS_CHANNELS.EVENT_NEW_ORDER,
    data: payload,
  });

  logger.info({
    msg: "Broadcast: New order dispatched to admin stream",
    orderNumber: order.orderNumber,
  });
};

export const broadcastOrderStatusUpdate = async (
  orderId,
  status,
  timeline,
  paymentStatus,
) => {
  const trackingRoom = `${WS_CHANNELS.TRACKING_ROOM_PREFIX}${orderId}`;
  const payload = {
    orderId,
    status,
    timeline,
    ...(paymentStatus && { paymentStatus }),
  };

  if (ioInstance) {
    ioInstance.to(trackingRoom).emit(WS_CHANNELS.EVENT_ORDER_STATUS, payload);
    ioInstance
      .to(WS_CHANNELS.ADMIN_ORDERS_ROOM)
      .emit(WS_CHANNELS.EVENT_ORDER_STATUS, payload);
  }

  // Await both publishes so the Lambda does not freeze before Redis confirms
  await Promise.all([
    publishEvent(trackingRoom, {
      type: WS_CHANNELS.EVENT_ORDER_STATUS,
      data: payload,
    }),
    publishEvent(WS_CHANNELS.ADMIN_ORDERS_ROOM, {
      type: WS_CHANNELS.EVENT_ORDER_STATUS,
      data: payload,
    }),
  ]);
};

export const broadcastStockDrop = async (productId, variantId, newStock) => {
  const stockRoom = `${WS_CHANNELS.STOCK_ROOM_PREFIX}${productId}`;
  const payload = { productId, variantId, newStock };

  if (ioInstance) {
    ioInstance.to(stockRoom).emit(WS_CHANNELS.EVENT_STOCK_UPDATE, payload);
  }

  await publishEvent(stockRoom, {
    type: WS_CHANNELS.EVENT_STOCK_UPDATE,
    data: payload,
  });
};

export const broadcastCourierLocation = async (
  orderId,
  coordinates,
  statusLabel,
) => {
  const trackingRoom = `${WS_CHANNELS.TRACKING_ROOM_PREFIX}${orderId}`;
  const payload = {
    orderId,
    coordinates,
    statusLabel,
    timestamp: new Date().toISOString(),
  };

  if (ioInstance) {
    ioInstance
      .to(trackingRoom)
      .emit(WS_CHANNELS.EVENT_COURIER_LOCATION, payload);
  }

  await publishEvent(trackingRoom, {
    type: WS_CHANNELS.EVENT_COURIER_LOCATION,
    data: payload,
  });
};

export const broadcastChatMessage = async (conversationId, message) => {
  const chatRoom = `${WS_CHANNELS.CHAT_ROOM_PREFIX}${conversationId}`;

  if (ioInstance) {
    ioInstance.to(chatRoom).emit(WS_CHANNELS.EVENT_CHAT_MESSAGE, message);
  }

  await publishEvent(chatRoom, {
    type: WS_CHANNELS.EVENT_CHAT_MESSAGE,
    data: message,
  });
};
