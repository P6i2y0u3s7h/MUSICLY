import { groq } from '../config/groq.js';
import { env } from '../config/env.js';

export async function askGroqMusicCurator({ systemPrompt, userContext }) {
  if (!groq) return null;

  const completion = await groq.chat.completions.create({
    model: env.groqModel,
    temperature: 0.6,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContext },
    ],
  });

  const rawContent = completion.choices?.[0]?.message?.content || '{}';
  try {
    return JSON.parse(rawContent);
  } catch {
    return {};
  }
}
