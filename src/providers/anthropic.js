import Anthropic from '@anthropic-ai/sdk';
import { buildPrompt, reviewSchema } from '../prompt/buildPrompt.js';

export async function reviewCode(code, language, apiKey) {
  const client = new Anthropic({ apiKey });
  const { systemPrompt, userPrompt } = buildPrompt(code, language);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const text = response.content[0].text;
  return JSON.parse(text);
}
