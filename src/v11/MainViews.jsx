import { useState } from 'react';
import { C, s } from './theme.js';
import { useBoard } from './ctx.js';
import { unit, person, hf, UNITS } from './org.js';
import { formatShort, quarterLabel, addMonths } from './config.js';
import { kpiStatus, fmtNum } from './kpis.js';
import { SegTabs, Panel } from './ui.jsx';
import { UnitChip } from './LevelViews.jsx';
import { heuteItems } from './today.js';
import { GOAL_STATUS } from './StrategyViews.jsx';

// ══ SEITENRAHMEN: Titel, Leitfrage, Unterseiten ══════════════════
export function Page({ icon, title, question, tabs, sub, setSub, right, children }) {
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'flex-end',gap:12,marginBottom:14,flexWrap:'wrap'}}>
        <div style={{flex:1,minWidth:260}}>
          <div style={{fontSize:19,fontWeight:800,display:'flex',gap:8,alignItems:'center'}}><span>{icon}</span>{title}</div>
          <div style={{fontSize:12,color:C.textMid,marginTop:2}}>{question}</div>
        </div>
        {right}
        {tabs&&tabs.length>1&&<SegTabs value={sub} onChange={setSub} size={12} tabs={tabs}/>}
      </div>
      <div className="lc-sub">{children}</div>
    </div>
  );
}

export const PERSP_LABEL = (persp) => persp.mode === 'gl' ? 'Leitung'
  : persp.mode === 'unit' ? `Bereich ${unit(persp.unitId).name}`
  : persp.mode === 'person' ? person(persp.personId).name
  : persp.mode === 'vr' ? 'Verwaltungsrat' : 'Operativ';

const KIND_META = {
  beschluss:{ icon:'⚖️', label:'Beschluss', color:C.coral },
  blocker:  { icon:'⛔', label:'Blocker',   color:C.coral },
  zusage:   { icon:'🤝', label:'Zusage',    color:C.amber },
  aufgabe:  { icon:'🔧', label:'Aufgabe',   color:C.blue },
  treffen:  { icon:'🗓', label:'Treffen',   color:C.teal },
};

const dueText = (today, iso) => {
  const n = Math.round((Date.parse(iso) - Date.parse(today)) / 86400000);
  return n < 0 ? `überfällig seit ${-n} Tagen` : n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`;
};

// ══ HEUTE ════════════════════════════════════════════════════════
export function HeuteView({ nextMeeting }) {
  const B = useBoard();
  const items = heuteItems({ persp:B.persp, needs:B.needs, deps:B.deps, cards:B.cards, nextMeeting, today:B.todayISO });
  const open = (it) => {
    if (it.kind === 'treffen') { B.openRun(it.event); return; }
    B.navigate({ ...it.link });
    if (it.kind === 'aufgabe') B.setModal({ type:'viewCard', cardId:it.card.id });
  };
  return (
    <Page icon="☀️" title="Heute" question={`Was ist für mich dran? Perspektive ${PERSP_LABEL(B.persp)}.`}>
      {items.length === 0 && <Panel title="Nichts offen">Für diese Perspektive steht heute nichts an.</Panel>}
      <div style={{display:'flex',flexDirection:'column',gap:8,maxWidth:860}}>
        {items.map((it, i) => { const m = KIND_META[it.kind]; return (
          <button key={it.id} onClick={() => open(it)} data-heute={it.kind}
            style={{display:'flex',gap:12,alignItems:'center',textAlign:'left',padding:'14px 16px',background:C.surface,border:`1px solid ${it.urgent?m.color:C.border}`,borderLeft:`4px solid ${m.color}`,borderRadius:10,cursor:'pointer',fontFamily:'inherit',color:C.text}}>
            <span style={{fontSize:20,width:28,textAlign:'center'}}>{m.icon}</span>
            <span style={{flex:1,minWidth:0}}>
              <span style={{display:'block',fontSize:14,fontWeight:700}}>{it.title}</span>
              <span style={{display:'block',fontSize:11,color:C.textMid,marginTop:2}}>
                {m.label} · {dueText(B.todayISO, it.due)}{it.sub ? ` · ${unit(it.sub).name}` : ''}{it.kind === 'beschluss' && it.need ? ` · ${instanceText(it.need.instance)}` : ''}
              </span>
            </span>
            <span style={{fontSize:11,fontWeight:700,color:m.color,whiteSpace:'nowrap'}}>{i + 1} / {items.length} →</span>
          </button>); })}
      </div>
      <div style={{fontSize:11,color:C.textSoft,marginTop:12}}>Höchstens fünf Punkte, nach Fälligkeit. Ein Klick führt zum Ziel.</div>
    </Page>
  );
}
export const instanceText = (inst) => inst === 'EINHEIT' ? 'entscheidet der Bereich' : inst === 'CEO' ? 'entscheidet der CEO' : inst === 'VR' ? 'entscheidet der Verwaltungsrat' : 'entscheidet die Leitung';

// ══ ZIELE DES QUARTALS ═══════════════════════════════════════════
export function ZieleListe({ quarterNo }) {
  const B = useBoard();
  const Q = quarterLabel(B.todayISO);
  const goals = B.goals.filter(g => !g.quarter || g.quarter === Q);
  const past = [...new Set(B.goals.filter(g => g.quarter && g.quarter !== Q).map(g => g.quarter))].sort().reverse();
  const [showPast, setShowPast] = useState(false);
  const no = quarterNo?.[Q] || [];
  const stat = (id) => GOAL_STATUS.find(x => x.id === id) || GOAL_STATUS[0];
  const row = (g) => {
    const st = stat(g.status);
    const k = B.kpis.find(x => x.id === g.kpiId);
    const inis = B.initiatives.filter(i => i.goalId === g.id && !['gestoppt', 'abgeschlossen'].includes(i.status));
    return (
      <div key={g.id} data-goal={g.id} style={{display:'flex',gap:12,alignItems:'center',padding:'12px 14px',border:`1px solid ${C.border}`,borderLeft:`5px solid ${st.color}`,borderRadius:9,marginBottom:8,background:C.surface,flexWrap:'wrap'}}>
        <span title={st.label} style={{width:14,height:14,borderRadius:'50%',background:st.color,flexShrink:0}}/>
        <span style={{flex:1,minWidth:240}}>
          <span style={{display:'block',fontSize:14,fontWeight:700}}>{g.text}</span>
          <span style={{display:'block',fontSize:11,color:C.textMid,marginTop:2}}>{hf(g.hf).name} · Ziel: {g.target || '–'} · {inis.length} Vorhaben</span>
        </span>
        {k&&<span style={{fontSize:11,textAlign:'right'}}><span style={{display:'block',color:C.textSoft}}>{k.label}</span><strong style={{color:{green:C.green,amber:C.amber,red:C.coral}[kpiStatus(k)]}}>{fmtNum(k.actual, k.decimals)} {k.unit}</strong></span>}
        <UnitChip id={g.ownerUnit || 'GL'}/>
        <span style={{...s.tag(st.color,`${st.color}18`)}}>{st.label}</span>
      </div>
    );
  };
  return (<>
    <Panel title={`Ziele ${Q}`} sub="Drei Ziele je Quartal, mit Ampel und Kennzahl">{goals.length ? goals.map(row) : <div style={{fontSize:12,color:C.textSoft}}>Für dieses Quartal sind noch keine Ziele festgelegt. Sie entstehen im Quartal (Schritt Ableiten).</div>}</Panel>
    <Panel title="Nein-Liste" sub={`Was wir in ${Q} bewusst nicht tun`} color={C.slate}>
      {no.length ? <ul style={{margin:0,paddingLeft:18,fontSize:13}}>{no.map(x => <li key={x.id} style={{marginBottom:3}}>{x.text}</li>)}</ul> : <div style={{fontSize:12,color:C.textSoft}}>Noch keine Nein-Liste für dieses Quartal.</div>}
    </Panel>
    {past.length>0&&<div style={{marginTop:4}}>
      <button onClick={()=>setShowPast(!showPast)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),fontSize:11}}>{showPast?'▾':'▸'} Frühere Quartale ({past.length})</button>
      {showPast&&past.map(q => <Panel key={q} title={`Ziele ${q}`}>{B.goals.filter(g => g.quarter === q).map(row)}</Panel>)}
    </div>}
  </>);
}

// ══ ZUSAGEN: wer wartet auf wen ══════════════════════════════════
// Gefährdete zuerst, mit Geber, Nehmer und Termin (Story 4). Blocker stehen ganz oben.
export function ZusagenListe({ onConvert }) {
  const B = useBoard();
  const all = B.A.list.filter(d => d.type !== 'wirkt_auf');
  const mine = (d) => !B.persp.unitId || d.fromUnit === B.persp.unitId || d.toUnit === B.persp.unitId || d.ownerUnit === B.persp.unitId;
  const [showDone, setShowDone] = useState(false);
  const list = all.filter(mine).filter(d => showDone || d.status !== 'erledigt');
  const blockers = list.filter(d => d.type === 'blockiert' && d.status !== 'erledigt');
  const rank = { gefaehrdet:0, offen:1, vereinbart:2, erledigt:3 };
  const zusagen = list.filter(d => d.type !== 'blockiert').sort((a, b) => (rank[a.status] - rank[b.status]) || String(a.neededBy || '9').localeCompare(String(b.neededBy || '9')));
  const ST = { gefaehrdet:['gefährdet',C.coral], offen:['offen',C.amber], vereinbart:['vereinbart',C.teal], erledigt:['erledigt',C.green] };
  const setStatus = (id, status) => B.setDeps(p => p.map(x => x.id === id ? { ...x, status } : x));
  const giverText = (d) => d.ownerPerson ? `${person(d.ownerPerson).name}${d.ownerUnit ? ` (${unit(d.ownerUnit).short})` : ''}` : d.toKind === 'unit' ? unit(d.toId).name : unit(d.toUnit).name;
  const Row = ({ d, blocker }) => { const st = ST[d.status] || ST.offen; return (
    <div data-dep={d.id} style={{display:'grid',gridTemplateColumns:'minmax(220px,2fr) minmax(140px,1fr) minmax(140px,1fr) 90px 110px auto',gap:10,alignItems:'center',padding:'9px 12px',border:`1px solid ${blocker||d.status==='gefaehrdet'?C.coral+'66':C.border}`,borderLeft:`4px solid ${blocker?C.coral:st[1]}`,borderRadius:8,marginBottom:6,background:C.surface}}>
      <span style={{fontSize:13,fontWeight:600}}>{blocker?'⛔ ':''}{d.description || d.from?.title}<span style={{display:'block',fontSize:10,color:C.textSoft,fontWeight:400}}>für: {d.from?.title}</span></span>
      <span style={{fontSize:11}}><span style={{color:C.textSoft,display:'block',fontSize:9}}>{blocker?'liegt bei':'Geber'}</span>{giverText(d)}</span>
      <span style={{fontSize:11}}><span style={{color:C.textSoft,display:'block',fontSize:9}}>{blocker?'blockiert':'Nehmer'}</span>{unit(d.fromUnit).name}</span>
      <span style={{fontSize:11}}><span style={{color:C.textSoft,display:'block',fontSize:9}}>Termin</span>{d.neededBy ? formatShort(d.neededBy) : '–'}</span>
      {blocker ? <span style={s.tag(C.coral,C.coralP)}>Blocker</span>
        : <select value={d.status} onChange={e=>setStatus(d.id, e.target.value)} style={{...s.input,marginBottom:0,padding:'3px 6px',fontSize:11,color:st[1],fontWeight:700}}>{Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v[0]}</option>)}</select>}
      {blocker && onConvert ? <button onClick={()=>onConvert(d)} style={{...s.btn(C.navy),padding:'5px 10px',fontSize:11,whiteSpace:'nowrap'}}>In Zusage umwandeln</button> : <span/>}
    </div>); };
  return (<>
    {blockers.length>0&&<Panel title={`Blocker (${blockers.length})`} sub="Wer wartet gerade auf wen" color={C.coral}>{blockers.map(d=><Row key={d.id} d={d} blocker/>)}</Panel>}
    <Panel title={`Zusagen (${zusagen.length})`} sub="Gefährdete zuerst. Geber liefert an Nehmer bis zum Termin."
      right={<label style={{fontSize:11,display:'flex',gap:5,alignItems:'center'}}><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> erledigte zeigen</label>}>
      {zusagen.length ? zusagen.map(d=><Row key={d.id} d={d}/>) : <div style={{fontSize:12,color:C.textSoft}}>Keine offenen Zusagen.</div>}
    </Panel>
  </>);
}

// ══ BEREICHE (Übersicht für Leitung und Verwaltungsrat) ══════════
export function BereicheMini() {
  return (
    <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
      {UNITS.filter(u => u.level === 2).map(u => <span key={u.id} style={{...s.tag(u.status === 'geplant' ? C.textSoft : u.color, u.status === 'geplant' ? C.bg : `${u.color}18`),fontSize:10}}>{u.name}{u.status === 'geplant' ? ' (geplant)' : u.autonomy ? ` · Stufe ${u.autonomy}` : ''}</span>)}
    </div>
  );
}

export const prevQuarter = (iso) => quarterLabel(addMonths(iso, -3));

// ══ HORIZONTE ════════════════════════════════════════════════════
export const HORIZON_STATUS = { laufend:['läuft',C.teal], naechster:['nächster',C.blue], spaeter:['später',C.slate], abgeschlossen:['abgeschlossen',C.green] };
export function HorizontePage() {
  const B = useBoard();
  const hs = B.strategy.horizons || [];
  const en = B.strategy.enablers || [];
  const [open, setOpen] = useState(null);
  if (!hs.length) return <Panel title="Horizonte">Noch keine Horizonte erfasst.</Panel>;
  return (
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12}}>
      {hs.map(h => {
        const mine = en.filter(e => e.forHorizon === h.id);
        const done = mine.filter(e => e.status === 'geschaffen').length;
        const st = HORIZON_STATUS[h.status] || HORIZON_STATUS.spaeter;
        return (
          <div key={h.id} data-horizon={h.id} style={{background:C.surface,border:`1px solid ${h.status==='laufend'?C.teal:C.border}`,borderTop:`4px solid ${st[1]}`,borderRadius:10,padding:14}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
              <span style={{fontSize:15,fontWeight:800,flex:1}}>{h.name}</span>
              <span style={{...s.tag(st[1],`${st[1]}18`)}}>{st[0]}</span>
            </div>
            <div style={{fontSize:11,color:C.textSoft,marginBottom:8}}>{h.period}</div>
            <div style={{...s.caps,fontSize:9}}>Herausforderung</div>
            <div style={{fontSize:12,marginBottom:8}}>{h.challenge}</div>
            <div style={{...s.caps,fontSize:9}}>Ambition</div>
            <div style={{fontSize:12,marginBottom:8}}>{h.ambition}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:10}}>
              {(h.kpiIds || []).map(id => { const k = B.kpis.find(x => x.id === id); if (!k) return null; const c = {green:C.green,amber:C.amber,red:C.coral}[kpiStatus(k)]; return <span key={id} style={{...s.tag(c,`${c}14`),fontSize:10}}>{k.label}: {fmtNum(k.actual,k.decimals)} {k.unit}</span>; })}
            </div>
            {mine.length>0&&<button onClick={()=>setOpen(open===h.id?null:h.id)} style={{width:'100%',textAlign:'left',background:'none',border:'none',padding:0,cursor:'pointer',fontFamily:'inherit',color:C.text}}>
              <div style={{fontSize:11,fontWeight:700,marginBottom:3}}>Enabler geschaffen: {done} von {mine.length} {open===h.id?'▾':'▸'}</div>
              <div style={{height:6,background:C.border,borderRadius:3,overflow:'hidden'}}><div style={{height:'100%',width:`${mine.length?done/mine.length*100:0}%`,background:C.green}}/></div>
            </button>}
            {open===h.id&&<div style={{marginTop:8}}>{mine.map(e => {
              const goalsE = B.goals.filter(g => g.enablerId === e.id); const inisE = B.initiatives.filter(i => i.enablerId === e.id);
              const ec = e.status === 'geschaffen' ? C.green : e.status === 'in Arbeit' ? C.amber : C.coral;
              return <div key={e.id} style={{borderLeft:`3px solid ${ec}`,padding:'4px 8px',marginBottom:5,fontSize:12}}>
                <div style={{fontWeight:600}}>{e.text} <span style={{...s.tag(ec,`${ec}18`),fontSize:9}}>{e.status}</span></div>
                <div style={{fontSize:10,color:C.textSoft}}>{e.owner ? person(e.owner).name : 'ohne Verantwortung'} · aktualisiert {formatShort(e.updatedAt)}</div>
                {[...goalsE.map(g=>`Ziel: ${g.text}`), ...inisE.map(i=>`Vorhaben: ${i.title}`)].map(x=><div key={x} style={{fontSize:10,color:C.textMid}}>↳ {x}</div>)}
              </div>; })}</div>}
          </div>
        );
      })}
    </div>
  );
}
