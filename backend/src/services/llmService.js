import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { SYSTEM_PROMPT, buildAnalysisPrompt } from './promptTemplates.js';

dotenv.config();

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';

/**
 * Sends the code snippet to the LLM for security + structural analysis.
 * Returns a parsed JS object matching the schema described in promptTemplates.js.
 */
export async function analyzeCode({ language, code, fileName }) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      'ANTHROPIC_API_KEY is not set. Add it to backend/.env before running an analysis.'
    );
  }

  const prompt = buildAnalysisPrompt({ language, code, fileName });

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock) {
    throw new Error('LLM response did not contain a text block.');
  }

  const parsed = safeParseJson(textBlock.text);
  return { parsed, raw: textBlock.text, model: MODEL };
}

/**
 * The model is instructed to return raw JSON, but this strips markdown code
 * fences defensively in case they slip in, then parses.
 */
function safeParseJson(text) {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/```\s*$/, '');

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new Error(`Failed to parse LLM response as JSON: ${err.message}`);
  }
}
