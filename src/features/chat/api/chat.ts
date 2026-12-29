import {
  apiPath,
  apiRequest,
} from "@/features/auth/lib/api-client";

export type ChatSource = {
  id: string; citation: number; documentId: string; version: number; title: string;
  sectionPath: string[]; sourceUrl: string; snapshotUrl: string; chunkHash: string;
};
export type RagDetails = {
  status?: "answered" | "partial" | "no_knowledge" | "unsupported_dynamic" | "needs_clarification" | "unavailable";
  sources?: ChatSource[]; sourceSupportPercent?: number;
  generationMode?: "grounded_synthesis" | "system_notice" | "introduction";
  unansweredParts?: string[];
};
export type ChatMessage = RagDetails & {
  id: string;
  role: "user" | "assistant";
  kind: "knowledge" | "first_aid" | "report_guide" | "report_status" | "community_reports" | "small_talk" | "action" | "fallback" | "legacy";
  content: string;
  createdAt: string | null;
};

export type ChatAction = {
  id: string;
  status: "collecting" | "awaiting_confirmation" | "completed" | "cancelled";
  intent?: string;
};

export type ChatSession = {
  sessionId: string;
  title: string;
  createdAt: string | null;
  updatedAt: string;
};

export type ChatPage<T> = {
  items: T[];
  nextCursor: string | null;
};

export type ChatMessagesPage = ChatPage<ChatMessage> & {
  session: ChatSession;
  pendingAction?: ChatAction | null;
};

export type ChatReply = RagDetails & { answer: string; sessionId: string; action?: ChatAction };

export class ChatApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "ChatApiError";
    this.statusCode = statusCode;
  }
}

async function requestJson<T>(path: string, fallback: string): Promise<T> {
  const response = await apiRequest(apiPath(path), {
    cache: "no-store",
    headers: { "Cache-Control": "no-cache" },
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: string | string[] }
      | null;
    const message = Array.isArray(payload?.message)
      ? payload.message.join(" ")
      : payload?.message || fallback;
    throw new ChatApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

async function requestHistory<T extends ChatPage<unknown>>(path: string, fallback: string): Promise<T> {
  const page = await requestJson<T>(path, fallback);
  if (!Array.isArray(page?.items) || page.items.some(item => !item || typeof item !== "object")) {
    throw new Error(fallback);
  }
  return page;
}

export async function getChatSessions(cursor?: string): Promise<ChatPage<ChatSession>> {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) params.set("cursor", cursor);
  return requestHistory<ChatPage<ChatSession>>(`/chat/sessions?${params.toString()}`, "Không tải được lịch sử hội thoại.");
}

export async function getChatMessages(
  sessionId: string,
  cursor?: string,
): Promise<ChatMessagesPage> {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) params.set("cursor", cursor);
  return requestHistory<ChatMessagesPage>(
    `/chat/sessions/${encodeURIComponent(sessionId)}/messages?${params.toString()}`,
    "Không tải được tin nhắn.",
  );
}

export async function sendChatMessage(
  message: string,
  sessionId?: string,
  decision?: { actionId: string; actionDecision: "confirm" | "cancel" },
  options?: { latitude?: number; longitude?: number; clearLocation?: boolean; files?: File[] },
): Promise<ChatReply> {
  const body = options?.files?.length
    ? (() => {
        const form = new FormData();
        form.append("message", message);
        if (sessionId) form.append("sessionId", sessionId);
        if (decision?.actionId) form.append("actionId", decision.actionId);
        if (decision?.actionDecision) form.append("actionDecision", decision.actionDecision);
        if (options.latitude !== undefined) form.append("latitude", String(options.latitude));
        if (options.longitude !== undefined) form.append("longitude", String(options.longitude));
        if (options.clearLocation) form.append("clearLocation", "true");
        options.files?.forEach((file) => form.append("files", file));
        return form;
      })()
    : JSON.stringify({
        message,
        ...(sessionId ? { sessionId } : {}),
        ...decision,
        ...(options?.latitude !== undefined ? { latitude: options.latitude } : {}),
        ...(options?.longitude !== undefined ? { longitude: options.longitude } : {}),
        ...(options?.clearLocation ? { clearLocation: true } : {}),
      });
  const response = await apiRequest(apiPath("/chat"), {
    method: "POST",
    cache: "no-store",
    headers: {
      ...(options?.files?.length ? {} : { "Content-Type": "application/json" }),
      "Cache-Control": "no-cache",
    },
    body,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: string | string[] }
      | null;
    const messageText = Array.isArray(payload?.message)
      ? payload.message.join(" ")
      : payload?.message || "Không gửi được tin nhắn.";
    throw new ChatApiError(response.status, messageText);
  }
  return response.json() as Promise<ChatReply>;
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  const response = await apiRequest(
    apiPath(`/chat/sessions/${encodeURIComponent(sessionId)}`),
    { method: "DELETE", cache: "no-store" },
  );
  if (response.status === 204) return;
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { message?: string | string[] }
      | null;
    const message = Array.isArray(payload?.message)
      ? payload.message.join(" ")
      : payload?.message || "Không thể xóa hội thoại.";
    throw new ChatApiError(response.status, message);
  }
}

export type SourceSnapshot = { documentId: string; version: number; title: string; text: string; sourceUrl: string; active?: boolean };
export function getSourceSnapshot(documentId: string, version: number): Promise<SourceSnapshot> {
  return requestJson(`/chat/sources/${encodeURIComponent(documentId)}/versions/${version}`, "Không tải được bản tài liệu nguồn.");
}
