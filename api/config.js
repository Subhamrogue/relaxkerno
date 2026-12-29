import { applyCors } from './_lib/rate-limit.js';

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return res.status(200).json({
    ok: true,
    cloudEnabled: Boolean(supabaseUrl && supabaseKey),
    supabaseUrl: supabaseUrl || null,
    supabaseKey: supabaseKey || null,
  });
}
