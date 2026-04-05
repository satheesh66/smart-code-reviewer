import OpenAI from 'openai';
import { buildPrompt } from '../prompt/buildPrompt.js';

export async function reviewCode(code, language, apiKey) {
  const client = new OpenAI({ apiKey });
  const { systemPrompt, userPrompt } = buildPrompt(code, language);

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  const text = response.choices[0].message.content;
  return JSON.parse(text);
}
