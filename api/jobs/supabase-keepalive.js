import { handleSchedule } from '@vercel/schedules';

export const POST = handleSchedule(async (metadata) => {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  if (!url || !key) {
    console.log(`[keepalive] skipped (${metadata.executionId}): Supabase env vars missing`);
    return;
  }
  const r = await fetch(`${url}/rest/v1/rk_snippets?select=id&limit=1`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });
  if (!r.ok) {
    throw new Error(`Supabase keepalive HTTP ${r.status}`);
  }
  console.log(`[keepalive] ok (${metadata.executionId}) scheduledAt=${metadata.scheduledAt.toISOString()}`);
});
