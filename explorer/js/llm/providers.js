// Calls to the LLM chosen by the reader, directly from the browser with the reader's own key.
// The key stays in memory only and is never stored or sent anywhere else.

import { LLM_DEFAULT_ENDPOINT, LLM_DEFAULT_MODELS } from '../config.js';

export const llmConfig = {
  provider: 'anthropic',
  model: LLM_DEFAULT_MODELS.anthropic,
  apiKey: '',
  endpoint: '',
};

export function hasCredentials() {
  return Boolean(llmConfig.apiKey) || llmConfig.provider === 'local';
}

export function callLLM(prompt) {
  return llmConfig.provider === 'anthropic' ? callAnthropic(prompt) : callOpenAICompatible(prompt);
}

async function callAnthropic(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': llmConfig.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: llmConfig.model,
      max_tokens: 64000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.content?.[0]?.text || '(empty response)';
}

async function callOpenAICompatible(prompt) {
  const baseUrl = llmConfig.provider === 'local'
    ? (llmConfig.endpoint || LLM_DEFAULT_ENDPOINT)
    : 'https://api.openai.com/v1';
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${llmConfig.apiKey || 'none'}`,
    },
    body: JSON.stringify({ model: llmConfig.model, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content || '(empty response)';
}
