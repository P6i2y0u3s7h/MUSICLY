import Groq from 'groq-sdk';
import { env } from './env.js';

/**
 * Groq SDK client for future AI-powered music recommendations.
 * Returns null when GROQ_API_KEY is not yet configured.
 */
export const groq = env.groqApiKey
  ? new Groq({ apiKey: env.groqApiKey })
  : null;
