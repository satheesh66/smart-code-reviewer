import Anthropic from '@anthropic-ai/sdk';
import { buildPrompt } from '../prompt/buildPrompt.js';

async function callClaude(systemPrompt, userPrompt, apiKey) {
  const client = new Anthropic({ apiKey });
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });
  return JSON.parse(response.content[0].text);
}

export async function reviewCode(code, language, apiKey) {
  const { systemPrompt, userPrompt } = buildPrompt(code, language);
  return callClaude(systemPrompt, userPrompt, apiKey);
}

export async function reviewWithPrompt(systemPrompt, userPrompt, apiKey) {
  return callClaude(systemPrompt, userPrompt, apiKey);
}
