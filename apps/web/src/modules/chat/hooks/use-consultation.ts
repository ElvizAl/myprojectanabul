import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { chatApi } from "../api/chat.api";
import type { ChatInteractionResponse } from "../types/chat.types";

type History = Awaited<ReturnType<typeof chatApi.history>>;
const emptyHistory: History = { messages: [], pending: null, screening: null };

export function useConsultation(userId: string | undefined) {
  const [changing, setChanging] = useState(false);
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
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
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
  }

  async function run(
    input:
      | { message: string; catId?: string }
      | { interactionId: string; response: ChatInteractionResponse },
  ) {
    if (!userId || changing || running.current) return false;
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    let id = activeId;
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
      controller.signal.throwIfAborted();
      const result = await chatApi.submit(id, input, controller.signal);
      controller.signal.throwIfAborted();
      client.setQueryData<History>(key, (previous) => {
        const prev = previous ?? emptyHistory;
        const messages = [...prev.messages];
        if ("message" in input)
          messages.push({ id: crypto.randomUUID(), role: "user", text: input.message, parts: [] });
        if (result.type === "interaction") {
          return {
            ...prev,
            messages,
            pending: {
              id: result.interactionId,
              type: "tool-question",
              questions: result.questions,
              expiresAt: result.expiresAt,
            },
          };
        }
        const data = result.type === "result" ? result.data : undefined;
        messages.push({
          id: crypto.randomUUID(),
          role: "assistant",
          text: result.type === "error" ? result.message : result.data.message,
          parts: [],
          result: data,
        });
        return {
          messages,
          pending: null,
          screening:
            data && data.type !== "TEXT" && data.persisted !== false ? data : prev.screening,
        };
      });
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        const unavailable = isAxiosError(error) && error.response?.status === 503;
        toast.error(
          unavailable
            ? "Layanan konsultasi sedang tidak tersedia."
            : "Chat gagal dimuat atau dikirim. Silakan coba lagi.",
        );
      }
      return false;
    } finally {
      running.current = null;
      setBusy(false);
      void client.invalidateQueries({ queryKey: listKey });
    }
  }

  async function change(id: string, title?: string) {
    if (running.current || changing) return false;
    setChanging(true);
    try {
      await chatApi.change(id, title);
      if (title === undefined) {
        if (id === activeId) setActiveId(null);
        client.removeQueries({ queryKey: historyKey(id) });
      }
      await client.invalidateQueries({ queryKey: listKey });
      return true;
    } catch {
      toast.error("Perubahan chat gagal disimpan.");
      return false;
    } finally {
      setChanging(false);
    }
  }
  return {
    activeId,
    conversations,
    history,
    busy,
    select,
    run,
    change,
    changing,
    stop: busy ? () => running.current?.abort() : undefined,
  };
}
