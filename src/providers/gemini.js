import { GoogleGenAI } from '@google/genai';
import { buildPrompt, geminiSchema } from '../prompt/buildPrompt.js';

export async function reviewCode(code, language, apiKey) {
  const ai = new GoogleGenAI({ apiKey });
  const { systemPrompt, userPrompt } = buildPrompt(code, language);

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      responseSchema: geminiSchema,
    },
  });

  return JSON.parse(response.text);
}
