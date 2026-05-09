import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { date, teamId } = req.body || {};
  if (!date || !teamId) return res.status(400).json({ error: 'date and teamId required' });

  const { error } = await supabase.from('team_logs').delete().eq('date', date).eq('team_id', teamId);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}
