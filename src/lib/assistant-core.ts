/**
 * Pure assistant helpers shared by the chat UI and its Node test.
 * No React, browser or environment imports: safe to run anywhere.
 */

export const ASSISTANT_MAX_MESSAGE_LENGTH = 2_000;
export const ASSISTANT_MAX_HISTORY_TURNS = 16;

export type AssistantRole = 'user' | 'assistant';

export interface AssistantHistoryEntry {
  role: AssistantRole;
  content: string;
}

/** Keeps only real turns, caps the context and never mutates the input. */
export function toAssistantHistory(
  messages: readonly AssistantHistoryEntry[],
): AssistantHistoryEntry[] {
  return messages
    .filter((message) => message.content.trim().length > 0)
    .slice(-ASSISTANT_MAX_HISTORY_TURNS)
    .map((message) => ({ role: message.role, content: message.content }));
}

export interface AssistantErrorInfo {
  message: string;
  canRetry: boolean;
  /**
   * Server-provided backoff for rate limits. The chat UI keeps Retry and Send
   * disabled for this many seconds; when absent the server did not say.
   */
  retryAfterSeconds?: number;
}

interface ErrorLike {
  status?: unknown;
  code?: unknown;
  details?: unknown;
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function readRetryAfterSeconds(details: unknown): number | undefined {
  if (typeof details !== 'object' || details === null) {
    return undefined;
  }
  const value = readNumber((details as { retryAfterSeconds?: unknown }).retryAfterSeconds);
  return value !== undefined && value > 0 ? Math.ceil(value) : undefined;
}

/**
 * Maps API/network failures to friendly copy. Raw server messages are never
 * shown: only the stable status/code pair decides the text.
 */
export function describeAssistantError(error: unknown): AssistantErrorInfo {
  const candidate = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike;
  const status = readNumber(candidate.status);
  const code = readString(candidate.code);

  if (code === 'ASSISTANT_NOT_CONFIGURED') {
    return {
      message:
        'The recycling assistant is not available right now. Please use the dashboard pages for your account records.',
      canRetry: false,
    };
  }

  if (code === 'ASSISTANT_QUOTA_EXCEEDED') {
    return {
      message:
        'The assistant has reached its usage limit right now. Please try again later.',
      canRetry: false,
    };
  }

  if (code === 'ASSISTANT_MODEL_UNAVAILABLE') {
    return {
      message: 'The assistant model is unavailable right now. Please try again later.',
      canRetry: false,
    };
  }

  if (status === 429 || code === 'ASSISTANT_RATE_LIMITED') {
    const retryAfter = readRetryAfterSeconds(candidate.details);
    return {
      message:
        retryAfter !== undefined
          ? `The assistant is busy right now. Try again in ${retryAfter} second${retryAfter === 1 ? '' : 's'}.`
          : 'The assistant is busy right now. Wait a moment and try again.',
      canRetry: true,
      ...(retryAfter !== undefined ? { retryAfterSeconds: retryAfter } : {}),
    };
  }

  if (status === 504 || code === 'ASSISTANT_TIMEOUT') {
    return {
      message: 'The assistant took too long to answer. Please try again.',
      canRetry: true,
    };
  }

  if (status === 502 || code === 'ASSISTANT_PROVIDER_ERROR') {
    return {
      message: 'The assistant is temporarily unavailable. Please try again.',
      canRetry: true,
    };
  }

  if (status === 401) {
    return {
      message: 'Your session expired. Sign in again to keep chatting.',
      canRetry: false,
    };
  }

  if (status === 400) {
    return {
      message: 'That message could not be sent. Shorten it and try again.',
      canRetry: false,
    };
  }

  if (status === undefined) {
    return {
      message: 'Could not reach the assistant. Check your connection and try again.',
      canRetry: true,
    };
  }

  return {
    message: 'Something went wrong while contacting the assistant. Please try again.',
    canRetry: true,
  };
}
