import { WS_CHANNELS } from "./wsChannels.js";
import { publishEvent } from "#services/pubSubService.js";
import { logger } from "#config/logger.js";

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

  await publishEvent(trackingRoom, {
    type: WS_CHANNELS.EVENT_COURIER_LOCATION,
    data: payload,
  });
};

export const broadcastChatMessage = async (conversationId, message) => {
  const chatRoom = `${WS_CHANNELS.CHAT_ROOM_PREFIX}${conversationId}`;

  await publishEvent(chatRoom, {
    type: WS_CHANNELS.EVENT_CHAT_MESSAGE,
    data: message,
  });
};
