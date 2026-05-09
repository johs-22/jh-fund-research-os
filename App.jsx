import { useEffect, useMemo, useState } from 'react';
import { TEAMS } from '../lib/prompts.js';

const TODAY = new Date().toISOString().split('T')[0];

function MD({ text }) {
  const html = String(text || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br/>');
  return <div className="md" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function App() {
  const [activeTeam, setActiveTeam] = useState('command');
  const [activeDate, setActiveDate] = useState(TODAY);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const team = TEAMS.find(t => t.id === activeTeam) || TEAMS[0];
  const currentLog = logs.find(l => l.team_id === activeTeam && l.date === activeDate);
  const allDates = useMemo(() => [...new Set([TODAY, ...logs.map(l => l.date)])].sort((a,b) => b.localeCompare(a)), [logs]);
  const todayDone = TEAMS.filter(t => logs.find(l => l.team_id === t.id && l.date === TODAY && l.status === 'done')).length;

  async function loadLogs() {
    setLoading(true);
    try {
      const res = await fetch('/api/logs');
      const data = await res.json();
      setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadLogs(); }, []);

  async function runTeam(teamId, date = activeDate) {
    setRunning(r => ({ ...r, [teamId]: true }));
    try {
      const res = await fetch('/api/run-team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId, date })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Run failed');
      await loadLogs();
    } catch (e) {
      alert(e.message);
    } finally {
      setRunning(r => ({ ...r, [teamId]: false }));
    }
  }

  async function runAllToday() {
    for (const t of TEAMS) await runTeam(t.id, TODAY);
  }

  async function deleteCurrent() {
    if (!currentLog) return;
    await fetch('/api/delete-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamId: activeTeam, date: activeDate })
    });
    await loadLogs();
  }

  return (
    <div className="app">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        .app { font-family: system-ui,-apple-system,sans-serif; background: #0f172a; min-height: 100vh; color: #f1f5f9; display: flex; flex-direction: column; }
        .top { background:#020617; border-bottom:1px solid #1e293b; padding:10px 20px; display:flex; justify-content:space-between; align-items:center; }
        .main { display:flex; flex:1; min-height:0; }
        .side { width:220px; background:#020617; border-right:1px solid #1e293b; overflow:auto; }
        .teamItem { padding:9px 14px; cursor:pointer; display:flex; align-items:center; gap:8px; border-left:3px solid transparent; color:#94a3b8; }
        .panel { flex:1; display:flex; flex-direction:column; min-width:0; }
        .panelHead { background:#020617; border-bottom:1px solid #1e293b; padding:14px 20px; display:flex; justify-content:space-between; align-items:center; }
        .content { flex:1; overflow:auto; padding:20px; }
        button { border:none; border-radius:8px; padding:8px 14px; font-weight:700; cursor:pointer; }
        button:disabled { opacity:.5; cursor:not-allowed; }
        select { width:100%; background:#1e293b; color:#f1f5f9; border:1px solid #334155; border-radius:6px; padding:6px 8px; }
        .card { background:white; color:#0f172a; border-radius:14px; padding:24px; box-shadow:0 10px 30px rgba(0,0,0,.12); }
        .empty { text-align:center; padding:70px 20px; color:#64748b; }
        .md { font-size:13.8px; line-height:1.7; color:#334155; }
        .md h1 { font-size:20px; color:#0f172a; }
        .md h2 { font-size:17px; color:#0f172a; border-bottom:1px solid #e2e8f0; padding-bottom:6px; }
        .md h3 { font-size:15px; color:#1e293b; }
        .md code { background:#f1f5f9; padding:2px 5px; border-radius:4px; color:#c026d3; }
      `}</style>

      <div className="top">
        <div style={{display:'flex', alignItems:'center', gap:12}}>
          <button onClick={() => setSidebarOpen(v => !v)} style={{background:'transparent', color:'#94a3b8', padding:'4px 8px'}}>☰</button>
          <div><b>📈 JH Fund</b> <span style={{color:'#64748b', fontSize:12}}>Research OS · DB Connected</span></div>
        </div>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <span style={{fontSize:12, color:'#94a3b8'}}>오늘 {todayDone}/{TEAMS.length} 완료</span>
          <button onClick={loadLogs} disabled={loading} style={{background:'#334155', color:'#fff'}}>↻ 새로고침</button>
          <button onClick={runAllToday} style={{background:'#1d4ed8', color:'#fff'}}>▶ Full Run</button>
        </div>
      </div>

      <div className="main">
        {sidebarOpen && <aside className="side">
          <div style={{padding:12, borderBottom:'1px solid #1e293b'}}>
            <div style={{fontSize:10, color:'#475569', marginBottom:6, fontWeight:700}}>DATE</div>
            <select value={activeDate} onChange={e => setActiveDate(e.target.value)}>
              {allDates.map(d => <option key={d} value={d}>{d === TODAY ? `오늘 (${d})` : d}</option>)}
            </select>
          </div>
          <div style={{padding:'8px 0'}}>
            {TEAMS.map(t => {
              const log = logs.find(l => l.team_id === t.id && l.date === activeDate);
              const isActive = activeTeam === t.id;
              return <div key={t.id} className="teamItem" onClick={() => setActiveTeam(t.id)} style={{background:isActive ? `${t.color}20` : 'transparent', borderLeftColor:isActive ? t.color : 'transparent'}}>
                <span>{t.icon}</span><span style={{flex:1, color:isActive ? t.color : '#94a3b8', fontSize:12, fontWeight:700}}>{t.short}</span>
                <span>{log?.status === 'done' ? '✓' : log?.status === 'error' ? '!' : '○'}</span>
              </div>
            })}
          </div>
        </aside>}

        <section className="panel">
          <div className="panelHead">
            <div>
              <div style={{fontWeight:800, fontSize:16}}>{team.icon} {team.name}</div>
              <div style={{fontSize:12, color:'#64748b'}}>{activeDate} · Supabase 저장 · 서버 API 실행</div>
            </div>
            <div style={{display:'flex', gap:8}}>
              {currentLog && <button onClick={deleteCurrent} style={{background:'#334155', color:'#cbd5e1'}}>🗑 삭제</button>}
              <button onClick={() => runTeam(activeTeam, activeDate)} disabled={running[activeTeam]} style={{background:team.color, color:'#fff'}}>{running[activeTeam] ? '⏳ 실행 중...' : `▶ ${team.short} 실행`}</button>
            </div>
          </div>
          <div className="content">
            {!currentLog && <div className="empty"><div style={{fontSize:48}}>{team.icon}</div><h3>{team.name}</h3><p>실행하면 서버 API가 웹검색 가능한 AI를 호출하고, 결과를 DB에 저장합니다.</p></div>}
            {currentLog && <div className="card"><MD text={currentLog.content} />{currentLog.created_at && <div style={{marginTop:20, paddingTop:12, borderTop:'1px solid #e2e8f0', color:'#94a3b8', fontSize:12}}>생성 시각: {new Date(currentLog.created_at).toLocaleString('ko-KR')}</div>}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
