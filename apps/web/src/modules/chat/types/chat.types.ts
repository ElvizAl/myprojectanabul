import type { PublicResultData } from "../api/consultation-response";

export type ChatConversation = {
  id: string;
  title: string;
  updatedAt: string;
  catId: string | null;
  catName: string | null;
};

export type ChatToolPart = {
  id: string;
  type: "tool";
  toolName: string;
  state: "running" | "output-available" | "error";
  output?: unknown;
};

export type ChatTextPart = {
  id?: string;
  type: "text";
  text: string;
};

export type ChatMessagePart = ChatToolPart | ChatTextPart;

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  parts: ReadonlyArray<ChatMessagePart>;
  result?: PublicResultData;
};

export type ChatInteractionQuestion = {
  id: string;
  text: string;
  choices?: ReadonlyArray<{ label: string; value: string }>;
  allowCustom?: boolean;
};

export type ChatInteractionRequest = {
  id: string;
  type: "tool-question";
  questions: ReadonlyArray<ChatInteractionQuestion>;
  expiresAt?: string;
};

export type ChatInteractionResponse = {
  type: "tool-question";
  answers: ReadonlyArray<{ questionId: string; value: string }>;
};
