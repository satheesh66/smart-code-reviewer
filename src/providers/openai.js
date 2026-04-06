import OpenAI from 'openai';
import { buildPrompt } from '../prompt/buildPrompt.js';

async function callGPT(systemPrompt, userPrompt, apiKey) {
  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
  return JSON.parse(response.choices[0].message.content);
}

export async function reviewCode(code, language, apiKey) {
  const { systemPrompt, userPrompt } = buildPrompt(code, language);
  return callGPT(systemPrompt, userPrompt, apiKey);
}

export async function reviewWithPrompt(systemPrompt, userPrompt, apiKey) {
  return callGPT(systemPrompt, userPrompt, apiKey);
}
