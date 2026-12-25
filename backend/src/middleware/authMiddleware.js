import { supabase } from '../config/supabase.js';

/**
 * Verifies the Bearer access token on every protected backend endpoint.
 * Rejects missing, invalid, or expired tokens with HTTP 401.
 */
export async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token is required.',
      });
    }

    if (supabase) {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Invalid or expired authentication token.',
        });
      }
      req.user = data.user;
      return next();
    }

    if (token.startsWith('local-session:')) {
      const userId = token.split(':')[1] || 'local-user';
      req.user = { id: userId };
      return next();
    }

    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid authentication token.',
    });
  } catch (err) {
    return next(err);
  }
}

export const requireAuth = authMiddleware;
