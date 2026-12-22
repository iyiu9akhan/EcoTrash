import { API_ROUTES, apiFetch } from './api-client';
import type { AssistantHistoryEntry } from './assistant-core';

export interface AssistantChatResponse {
  reply: string;
}

/**
 * Calls the server-side assistant. The browser never sees a Gemini key or
 * model name: the backend owns configuration and provider access.
 */
export function sendAssistantMessage(
  message: string,
  history: readonly AssistantHistoryEntry[],
  signal?: AbortSignal,
): Promise<AssistantChatResponse> {
  return apiFetch<AssistantChatResponse>(API_ROUTES.assistantChat, {
    method: 'POST',
    body: JSON.stringify({ message, history }),
    ...(signal ? { signal } : {}),
  });
}
