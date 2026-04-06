import { GoogleGenAI } from '@google/genai';
import { buildPrompt, geminiSchema } from '../prompt/buildPrompt.js';

async function callGemini(systemPrompt, userPrompt, apiKey, schema = null) {
  const ai = new GoogleGenAI({ apiKey });
  const config = {
    systemInstruction: systemPrompt,
    responseMimeType: 'application/json',
  };
  if (schema) config.responseSchema = schema;

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: userPrompt,
    config,
  });
  return JSON.parse(response.text);
}

export async function reviewCode(code, language, apiKey) {
  const { systemPrompt, userPrompt } = buildPrompt(code, language);
  return callGemini(systemPrompt, userPrompt, apiKey, geminiSchema);
}

export async function reviewWithPrompt(systemPrompt, userPrompt, apiKey) {
  // For PR reviews, we rely on prompt instructions for JSON shape
  // since the schema varies between batch and synthesis calls
  return callGemini(systemPrompt, userPrompt, apiKey);
}
