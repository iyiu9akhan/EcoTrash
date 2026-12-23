import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ASSISTANT_MAX_HISTORY_TURNS,
  describeAssistantError,
  toAssistantHistory,
} from '../src/lib/assistant-core.ts';

test('toAssistantHistory keeps real turns, caps context and copies entries', () => {
  const messages = Array.from({ length: ASSISTANT_MAX_HISTORY_TURNS + 4 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: `turn ${index}`,
  }));
  messages.push({ role: 'user', content: '   ' });

  const history = toAssistantHistory(messages);

  assert.equal(history.length, ASSISTANT_MAX_HISTORY_TURNS);
  assert.equal(history.at(-1)?.content, `turn ${messages.length - 2}`);
  assert.notEqual(history[0], messages.at(-ASSISTANT_MAX_HISTORY_TURNS - 1));
});

test('describeAssistantError maps retryable provider states without raw messages', () => {
  const rateLimited = describeAssistantError({ status: 429, message: 'raw provider quota' });
  assert.equal(rateLimited.canRetry, true);
  assert.match(rateLimited.message, /busy/i);
  assert.doesNotMatch(rateLimited.message, /raw provider quota/);

  const withRetryAfter = describeAssistantError({
    status: 429,
    details: { retryAfterSeconds: 30 },
  });
  assert.match(withRetryAfter.message, /30 seconds/);
  assert.equal(withRetryAfter.retryAfterSeconds, 30);
  assert.equal(rateLimited.retryAfterSeconds, undefined);

  const roundedRetryAfter = describeAssistantError({
    status: 429,
    details: { retryAfterSeconds: 12.2 },
  });
  assert.equal(roundedRetryAfter.retryAfterSeconds, 13);

  assert.equal(describeAssistantError({ status: 504 }).canRetry, true);
  assert.equal(describeAssistantError({ status: 502 }).canRetry, true);
  assert.equal(describeAssistantError(new Error('network down')).canRetry, true);

  const notConfigured = describeAssistantError({ code: 'ASSISTANT_NOT_CONFIGURED' });
  assert.equal(notConfigured.canRetry, false);
  assert.match(notConfigured.message, /not available/i);

  const quota = describeAssistantError({ code: 'ASSISTANT_QUOTA_EXCEEDED' });
  assert.equal(quota.canRetry, false);
  assert.match(quota.message, /usage limit/i);

  const model = describeAssistantError({ code: 'ASSISTANT_MODEL_UNAVAILABLE' });
  assert.equal(model.canRetry, false);
  assert.match(model.message, /model is unavailable/i);

  const unauthorized = describeAssistantError({ status: 401 });
  assert.equal(unauthorized.canRetry, false);
  assert.match(unauthorized.message, /sign in/i);

  const badRequest = describeAssistantError({ status: 400 });
  assert.equal(badRequest.canRetry, false);
});

test('describeAssistantError never echoes a server error message', () => {
  const info = describeAssistantError({
    status: 500,
    code: 'SOMETHING_INTERNAL',
    message: 'stack trace with sk-live-secret',
  });

  assert.equal(info.canRetry, true);
  assert.doesNotMatch(info.message, /sk-live-secret|stack trace|SOMETHING_INTERNAL/);
});
