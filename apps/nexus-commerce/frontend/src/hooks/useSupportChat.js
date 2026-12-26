// apps/nexus-commerce/frontend/src/hooks/useSupportChat.js
import { useEffect, useRef, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  setActiveConversation,
  setUnreadCount,
  setTypingIndicator,
  setWidgetOpen,
  resetUnreadCount,
} from "../redux/slices/supportChatSlice";
import { supportApi } from "../lib/api/supportApi";
import { queryKeys } from "../lib/api/queryKeys";
import { useChatStream } from "./useRealTimeSubsystems";
import { useAuth } from "./useAuth";
import { getSocket } from "../services/socketClient";
import { playMessageAlert } from "../services/soundEffects";
import { toast } from "sonner";

const IS_PROD = import.meta.env.PROD;

export function useSupportChat() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, isStaff } = useAuth();

  const {
    activeConversationId,
    isTyping,
    typingUserName,
    unreadCount,
    isWidgetOpen,
  } = useSelector((state) => state.supportChat);

  const typingTimeoutRef = useRef(null);
  const receiveTypingTimerRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);

  const queryKey = queryKeys.support.conversation(user?.id || "guest");

  // 1. Check on mount if an existing conversation has unread messages
  const {
    data: convData,
    isLoading: isConversationLoading,
    refetch: refetchConversation,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const data = await supportApi.getOrCreateConversation({
        customerName: user?.name || "Shopper",
        customerEmail: user?.email || "guest@nexus.io",
      });

      if (data?.conversation?._id) {
        dispatch(setActiveConversation(data.conversation._id));

        // Set unread count badge on mount if the chat widget is currently closed
        if (
          !isWidgetOpen &&
          typeof data.conversation.unreadCountCustomer === "number"
        ) {
          dispatch(setUnreadCount(data.conversation.unreadCountCustomer));
        }
      }
      return data;
    },
    enabled: !isStaff, // Queries on mount for shoppers without writing empty records to DB
    staleTime: 30000,
  });

  const messages = convData?.messages || [];

  useEffect(() => {
    const prevLength = prevMessagesLengthRef.current;
    if (messages.length > prevLength) {
      const newest = messages[messages.length - 1];
      if (newest?.senderType === "admin") {
        playMessageAlert();
      }
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages.length, messages]);

  // 2. Real-Time Chat Stream
  const { isConnected } = useChatStream(activeConversationId, {
    onMessage: (msg) => {
      queryClient.setQueryData(queryKey, (old) =>
        old ? { ...old, messages: [...(old.messages || []), msg] } : old,
      );

      if (isWidgetOpen && msg.senderType === "admin") {
        supportApi.markConversationAsRead(activeConversationId);
      }
    },
    onTyping: (typingData) => {
      if (typingData.senderType === "admin") {
        dispatch(setTypingIndicator(typingData));

        if (receiveTypingTimerRef.current)
          clearTimeout(receiveTypingTimerRef.current);
        if (typingData.isTyping) {
          receiveTypingTimerRef.current = setTimeout(() => {
            dispatch(setTypingIndicator({ isTyping: false, senderName: "" }));
          }, 3500);
        }
      }
    },
    onRead: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Catch-up on SSE reconnect (Vercel function timeout → EventSource reconnect)
  const wasConnectedRef = useRef(false);
  useEffect(() => {
    if (isConnected && !wasConnectedRef.current && activeConversationId) {
      // Refetch active conversation messages to catch missed events
      queryClient.invalidateQueries({
        queryKey,
      });
    }
    wasConnectedRef.current = isConnected;
  }, [isConnected, activeConversationId, queryClient, queryKey]);

  // 3. Send Message Mutation
  const sendMessageMutation = useMutation({
    mutationFn: (payload) =>
      supportApi.sendMessage({
        ...payload,
        customerName: user?.name || "Shopper",
        customerEmail: user?.email || undefined,
      }),
    onSuccess: (data) => {
      const msg = data.message || data;
      const conv = data.conversation;

      if (conv?._id && !activeConversationId) {
        dispatch(setActiveConversation(conv._id));
      }

      queryClient.setQueryData(queryKey, (old) =>
        old ? { ...old, messages: [...(old.messages || []), msg] } : old,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to send message");
    },
  });

  // 4. Typing Indicator
  const emitTyping = useCallback(
    (typingState) => {
      if (!activeConversationId) return;

      // ⚡ Prod = SSE via REST; Dev = Socket.IO. Never both.
      if (IS_PROD) {
        supportApi.emitTyping({
          conversationId: activeConversationId,
          isTyping: typingState,
        });
      } else {
        const socket = getSocket();
        if (socket && socket.connected) {
          socket.emit("chat:typing", {
            conversationId: activeConversationId,
            isTyping: typingState,
          });
        }
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      if (typingState) {
        typingTimeoutRef.current = setTimeout(() => {
          if (IS_PROD) {
            supportApi.emitTyping({
              conversationId: activeConversationId,
              isTyping: false,
            });
          } else {
            const socket = getSocket();
            if (socket && socket.connected) {
              socket.emit("chat:typing", {
                conversationId: activeConversationId,
                isTyping: false,
              });
            }
          }
        }, 2500);
      }
    },
    [activeConversationId],
  );

  const openWidget = useCallback(() => {
    dispatch(setWidgetOpen(true));
    dispatch(resetUnreadCount());
    if (activeConversationId) {
      supportApi.markConversationAsRead(activeConversationId);
    }
  }, [dispatch, activeConversationId]);

  const closeWidget = useCallback(() => {
    dispatch(setWidgetOpen(false));
  }, [dispatch]);

  const toggleWidget = useCallback(() => {
    if (isWidgetOpen) {
      closeWidget();
    } else {
      openWidget();
    }
  }, [isWidgetOpen, openWidget, closeWidget]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (receiveTypingTimerRef.current)
        clearTimeout(receiveTypingTimerRef.current);
    };
  }, []);

  return {
    activeConversationId,
    messages,
    isTyping,
    typingUserName,
    unreadCount,
    isWidgetOpen,
    isConnected,
    isConversationLoading,
    openWidget,
    closeWidget,
    toggleWidget,
    sendMessage: (text, attachments) =>
      sendMessageMutation.mutate({
        conversationId: activeConversationId,
        text,
        attachments,
      }),
    isSendingMessage: sendMessageMutation.isPending,
    emitTyping,
    refetchConversation,
  };
}
