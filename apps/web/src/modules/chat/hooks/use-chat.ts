import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { chatApi } from "../api/chat.api";
import type { ChatInteractionResponse, ChatMessage } from "../types/chat.types";

type History = Awaited<ReturnType<typeof chatApi.history>>;
const emptyHistory: History = { messages: [], pending: null, screening: null };

export function useChat(userId: string | undefined) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef<AbortController | null>(null);
  const client = useQueryClient();
  const listKey = ["chat", userId, "list"] as const;
  const historyKey = (id: string | null) => ["chat", userId, "history", id] as const;

  const conversations = useQuery({
    queryKey: listKey,
    enabled: Boolean(userId),
    queryFn: ({ signal }) => chatApi.list(signal),
  });
  const history = useQuery({
    queryKey: historyKey(activeId),
    enabled: Boolean(userId && activeId),
    queryFn: ({ signal }) => chatApi.history(activeId!, signal),
    staleTime: 30_000,
  });

  useEffect(() => () => running.current?.abort(), []);
  const expiresAt = history.data?.pending?.expiresAt;
  const { refetch: refetchHistory } = history;
  useEffect(() => {
    if (!activeId || !expiresAt || busy) return;
    const delay = Math.max(0, Date.parse(expiresAt) - Date.now());
    if (!Number.isFinite(delay)) return;
    const timer = setTimeout(() => {
      void refetchHistory();
    }, delay + 100);
    return () => clearTimeout(timer);
  }, [activeId, expiresAt, busy, refetchHistory]);

  function select(id: string | null) {
    if (running.current) return;
    setActiveId(id);
    if (id) void client.invalidateQueries({ queryKey: historyKey(id) });
  }

  async function run(
    input:
      | { message: string; catId?: string }
      | { interactionId: string; response: ChatInteractionResponse },
  ) {
    if (!userId || running.current) return false;
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    let id = activeId;
    let accepted = false;
    const assistantId = crypto.randomUUID();
    try {
      if (!id && "message" in input) {
        const created = await chatApi.create(
          { catId: input.catId, title: input.message.slice(0, 100) },
          controller.signal,
        );
        id = created.id;
        client.setQueryData(listKey, [created, ...(conversations.data ?? [])]);
        client.setQueryData(historyKey(id), emptyHistory);
        setActiveId(id);
      }
      if (!id) return false;
      const key = historyKey(id);
      await client.cancelQueries({ queryKey: key });
      const update = (fn: (prev: History) => History) =>
        client.setQueryData<History>(key, (prev) => fn(prev ?? emptyHistory));
      const updateAssistant = (fn: (message: ChatMessage) => ChatMessage) =>
        update((prev) => ({
          ...prev,
          messages: prev.messages.map((message) =>
            message.id === assistantId ? fn(message) : message,
          ),
        }));
      const endpoint =
        "message" in input ? "messages" : `interactions/${encodeURIComponent(input.interactionId)}`;
      const body = "message" in input ? { message: input.message } : input.response;
      await chatApi.stream(id, endpoint, body, controller.signal, (event) => {
        switch (event.type) {
          case "run_start":
            if (accepted) break;
            accepted = true;
            update((prev) => ({
              ...prev,
              pending: null,
              messages: [
                ...prev.messages,
                ...("message" in input
                  ? [
                      {
                        id: crypto.randomUUID(),
                        role: "user" as const,
                        text: input.message,
                        parts: [],
                      },
                    ]
                  : []),
                { id: assistantId, role: "assistant", text: "", parts: [] },
              ],
            }));
            break;
          case "tool_start":
          case "tool_end":
            updateAssistant((message) => ({
              ...message,
              parts: [
                ...message.parts.filter((part) => part.id !== event.tool),
                {
                  id: event.tool,
                  type: "tool",
                  toolName: event.tool,
                  state:
                    event.type === "tool_start"
                      ? "running"
                      : event.success === false
                        ? "error"
                        : "output-available",
                },
              ],
            }));
            break;
          case "status":
          case "guardrail":
          case "error":
            if (accepted) updateAssistant((message) => ({ ...message, text: event.message }));
            else if (event.type === "error") toast.error(event.message);
            break;
          case "interaction":
            update((prev) => ({
              ...prev,
              pending: {
                id: event.interactionId,
                type: "tool-question",
                questions: event.questions,
                expiresAt: event.expiresAt,
              },
            }));
            break;
          case "result":
            updateAssistant((message) => ({
              ...message,
              text: event.data.message,
              result: event.data,
            }));
            if (event.data.type !== "TEXT" && event.data.persisted !== false) {
              update((prev) => ({ ...prev, screening: event.data }));
            }
            break;
          case "run_end":
            if (event.status === "FAILED" || event.status === "CANCELLED") {
              void client.invalidateQueries({ queryKey: key, refetchType: "none" });
            }
            break;
        }
      });
      return accepted;
    } catch (error) {
      if (!controller.signal.aborted) {
        const unavailable = isAxiosError(error) && error.response?.status === 503;
        toast.error(
          unavailable
            ? "Layanan konsultasi sedang tidak tersedia."
            : "Chat gagal dimuat atau dikirim. Silakan coba lagi.",
        );
      }
      if (id)
        void client.invalidateQueries({
          queryKey: historyKey(id),
          refetchType: accepted ? "none" : "active",
        });
      return accepted;
    } finally {
      if (id) {
        client.setQueryData<History>(
          historyKey(id),
          (previous) =>
            previous && {
              ...previous,
              messages: previous.messages
                .filter(
                  (message) => message.id !== assistantId || message.text || message.parts.length,
                )
                .map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        parts: message.parts.map((part) =>
                          part.type === "tool" && part.state === "running"
                            ? { ...part, state: "error" }
                            : part,
                        ),
                      }
                    : message,
                ),
            },
        );
      }
      running.current = null;
      setBusy(false);
      void client.invalidateQueries({ queryKey: listKey });
    }
  }

  return { activeId, conversations, history, busy, select, run };
}
