import { ROUTINES, TODAY } from '../lib/prompts.js';

function shouldRunToday(routine, now = new Date()) {
  const day = now.getUTCDay(); // 0 Sun, 1 Mon ... 6 Sat
  const map = {
    source: [1,2,3,4,5],
    macro: [1,3,5],
    equity: [2],
    quant: [3],
    risk: [4],
    ops: [0],
    command: [0],
  };
  return (map[routine.teamId] || []).includes(day);
}

export default async function handler(req, res) {
  const secret = req.headers['x-cron-secret'] || req.query.secret;
  if (secret !== process.env.CRON_SECRET) return res.status(401).json({ error: 'Unauthorized' });

  const baseUrl = process.env.PUBLIC_APP_URL;
  const date = TODAY();
  const runnable = ROUTINES.filter(r => shouldRunToday(r));
  const results = [];

  for (const routine of runnable) {
    const response = await fetch(`${baseUrl}/api/run-team`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamId: routine.teamId, date }),
    });
    results.push({ routine: routine.name, teamId: routine.teamId, ok: response.ok });
  }

  return res.status(200).json({ date, results });
}
