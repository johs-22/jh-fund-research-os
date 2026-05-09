import { createClient } from '@supabase/supabase-js';
import { SYSTEM_PROMPT, TEAM_PROMPTS, TEAMS, TODAY } from '../lib/prompts.js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { teamId, date } = req.body || {};
  const runDate = date || TODAY();
  const team = TEAMS.find(t => t.id === teamId);
  if (!team) return res.status(400).json({ error: 'Invalid teamId' });

  try {
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
        max_tokens: 2200,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: TEAM_PROMPTS[teamId](runDate) }],
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      throw new Error(`Anthropic API error: ${anthropicRes.status} ${errText}`);
    }

    const data = await anthropicRes.json();
    const searches = data.content?.filter(c => c.type === 'tool_use' && c.name === 'web_search').map(c => c.input?.query || '') || [];
    const textParts = data.content?.filter(c => c.type === 'text').map(c => c.text || '').filter(Boolean) || [];
    const content = textParts.join('\n\n') || '응답 없음. 다시 시도 필요.';

    const row = {
      date: runDate,
      team_id: teamId,
      team_name: team.name,
      title: `${team.name} - ${runDate}`,
      content,
      searches,
      status: 'done',
      tags: [team.short, runDate],
      created_at: new Date().toISOString(),
    };

    const { data: saved, error } = await supabase
      .from('team_logs')
      .upsert(row, { onConflict: 'date,team_id' })
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({ ok: true, log: saved });
  } catch (e) {
    const row = {
      date: runDate,
      team_id: teamId,
      team_name: team.name,
      title: `${team.name} - ${runDate}`,
      content: `❌ 오류: ${e.message}`,
      searches: [],
      status: 'error',
      tags: [team.short, runDate, 'Error'],
      created_at: new Date().toISOString(),
    };

    await supabase.from('team_logs').upsert(row, { onConflict: 'date,team_id' });
    return res.status(500).json({ ok: false, error: e.message });
  }
}
