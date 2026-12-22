import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseAssistantMarkdown,
  parseInlineMarkdown,
} from '../src/lib/assistant-format.ts';

test('parses bold and inline code without leaving raw markers', () => {
  const tokens = parseInlineMarkdown('Use **clean plastic** and `recycle` it.');

  assert.deepEqual(tokens, [
    { type: 'text', value: 'Use ' },
    { type: 'bold', value: 'clean plastic' },
    { type: 'text', value: ' and ' },
    { type: 'code', value: 'recycle' },
    { type: 'text', value: ' it.' },
  ]);
});

test('parses headings, paragraphs, lists and code fences into blocks', () => {
  const blocks = parseAssistantMarkdown(
    [
      '### Quick answer',
      '',
      'Rinse bottles before sorting.',
      '',
      '- Keep **caps** on',
      '- Use `cold water`',
      '',
      '1. Collect',
      '2. Drop off',
      '',
      '```',
      'const note = "sorted";',
      '```',
    ].join('\r\n'),
  );

  assert.deepEqual(blocks, [
    { type: 'heading', level: 3, text: 'Quick answer' },
    { type: 'paragraph', text: 'Rinse bottles before sorting.' },
    { type: 'bullets', items: ['Keep **caps** on', 'Use `cold water`'] },
    { type: 'numbered', items: ['Collect', 'Drop off'] },
    { type: 'code', text: 'const note = "sorted";' },
  ]);
});

test('keeps plain text and unknown markdown as readable paragraphs', () => {
  const blocks = parseAssistantMarkdown('Just one line.\nAnd a second line.');

  assert.deepEqual(blocks, [
    { type: 'paragraph', text: 'Just one line. And a second line.' },
  ]);
  assert.deepEqual(parseAssistantMarkdown('   '), []);
});
