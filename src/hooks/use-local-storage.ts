import { useState, useEffect, useCallback } from "react";
import { Conversation } from "@/types/chat";

const STORAGE_KEY = "roi_conversations";
const EXPIRY_KEY = "roi_conversations_expiry";
const EXPIRY_HOURS = 24;

function isExpired(): boolean {
  const expiry = localStorage.getItem(EXPIRY_KEY);
  if (!expiry) return true;
  return Date.now() > parseInt(expiry, 10);
}

function clearExpired() {
  if (isExpired()) {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(EXPIRY_KEY);
  }
}

function resetExpiry() {
  localStorage.setItem(EXPIRY_KEY, String(Date.now() + EXPIRY_HOURS * 60 * 60 * 1000));
}

export function useLocalConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    clearExpired();
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      return parsed.map((c: any) => ({
        ...c,
        createdAt: new Date(c.createdAt),
        messages: c.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })),
      }));
    } catch {
      return [];
    }
  });

  // Save to localStorage whenever conversations change
  useEffect(() => {
    try {
      if (conversations.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
        resetExpiry();
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // localStorage might be full
    }
  }, [conversations]);

  // Check expiry periodically (every 5 min)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isExpired()) {
        setConversations([]);
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(EXPIRY_KEY);
      }
    }, 5 * 60 * 1000);
    return () => {
      clearInterval(interval);
    };
  }, []);

  const updateConversations = useCallback((updater: (prev: Conversation[]) => Conversation[]) => {
    setConversations(updater);
  }, []);

  return { conversations, setConversations: updateConversations };
}
