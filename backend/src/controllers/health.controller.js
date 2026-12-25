import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { groq } from '../config/groq.js';

export function getHealthStatus(_req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'spotify-api',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    integrations: {
      supabaseConfigured: Boolean(supabase),
      groqConfigured: Boolean(groq),
    },
  });
}
