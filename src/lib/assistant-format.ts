export type AssistantInlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string };

export type AssistantBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'numbered'; items: string[] }
  | { type: 'code'; text: string };

const INLINE_PATTERN = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
const BULLET_PATTERN = /^\s*[-*•]\s+/;
const NUMBERED_PATTERN = /^\s*\d+[.)]\s+/;
const HEADING_PATTERN = /^(#{1,6})\s+(.*)$/;
const FENCE_PATTERN = /^```/;

/** Splits one line into plain text, **bold** and `inline code` tokens. */
export function parseInlineMarkdown(text: string): AssistantInlineToken[] {
  const tokens: AssistantInlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, index) });
    }

    const raw = match[0];
    tokens.push(
      raw.startsWith('**')
        ? { type: 'bold', value: raw.slice(2, -2) }
        : { type: 'code', value: raw.slice(1, -1) },
    );
    lastIndex = index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

function startsBlock(line: string): boolean {
  return (
    HEADING_PATTERN.test(line) ||
    BULLET_PATTERN.test(line) ||
    NUMBERED_PATTERN.test(line) ||
    FENCE_PATTERN.test(line.trim())
  );
}

/**
 * Small, dependency-free Markdown block parser for assistant replies.
 * Supports headings, paragraphs, bullet/numbered lists and fenced code so the
 * UI never shows raw `###` or `**` markers.
 */
export function parseAssistantMarkdown(markdown: string): AssistantBlock[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: AssistantBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();

    if (trimmed === '') {
      index += 1;
      continue;
    }

    if (FENCE_PATTERN.test(trimmed)) {
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !FENCE_PATTERN.test((lines[index] ?? '').trim())) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      blocks.push({ type: 'code', text: code.join('\n') });
      continue;
    }

    const heading = HEADING_PATTERN.exec(line);
    if (heading) {
      const level = Math.min((heading[1] ?? '').length, 3) as 1 | 2 | 3;
      const text = (heading[2] ?? '').trim();
      if (text.length > 0) {
        blocks.push({ type: 'heading', level, text });
      }
      index += 1;
      continue;
    }

    if (BULLET_PATTERN.test(line)) {
      const items: string[] = [];
      while (index < lines.length && BULLET_PATTERN.test(lines[index] ?? '')) {
        items.push((lines[index] ?? '').replace(BULLET_PATTERN, '').trim());
        index += 1;
      }
      blocks.push({ type: 'bullets', items });
      continue;
    }

    if (NUMBERED_PATTERN.test(line)) {
      const items: string[] = [];
      while (index < lines.length && NUMBERED_PATTERN.test(lines[index] ?? '')) {
        items.push((lines[index] ?? '').replace(NUMBERED_PATTERN, '').trim());
        index += 1;
      }
      blocks.push({ type: 'numbered', items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const candidate = lines[index] ?? '';
      if (candidate.trim() === '' || (paragraph.length > 0 && startsBlock(candidate))) {
        break;
      }
      paragraph.push(candidate.trim());
      index += 1;
    }

    const text = paragraph.join(' ').trim();
    if (text.length > 0) {
      blocks.push({ type: 'paragraph', text });
    }
  }

  return blocks;
}
