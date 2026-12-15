import { useState } from 'react';
import { C, s } from './theme.js';
import { useBoard } from './ctx.js';
import { unit, person, hf, UNITS, HFS, genId } from './org.js';
import { formatShort, quarterLabel, addMonths } from './config.js';
import { FORMAT_META, yearEvents, formatTitle, formatGremium, isSpecialQuarter, planningYear } from './cadence.js';
import { nextWeeklyFor, nextMonthlyFor, rhythmText, targetQuarter, DURATION } from './rhythm.js';
import { kpiStatus, fmtNum } from './kpis.js';
import { SegTabs, Panel } from './ui.jsx';
import { UnitChip } from './LevelViews.jsx';
import { heuteItems } from './today.js';
import { GOAL_STATUS } from './StrategyViews.jsx';
import { ENABLER_STATUS, HORIZON_QUESTIONS, HORIZON_MAX_DECISIONS, enablerProgress, horizonSwitchCheck, switchHorizon, servesLine } from './horizons.js';
import { PERSONS, glUnitId } from './org.js';
import { createBlocker, convertBlocker, zusageDraft } from './blockers.js';
import { OPTION_PHASES, optionPhase, nextOptionPhase, decideOption, optionDecisionType } from './options.js';
import { BOTTLENECK_TYPES, bottleneckOf, withBottleneck, addressing, bottleneckNotes } from './engpass.js';
import { balanceOf } from './balance.js';
import { PULSE_DIMENSIONS, PULSE_GROUPS, PULSE_SCALE, MIN_GROUP, ASSESS_LEVELS, GAP_NOTABLE, newPulse, addAnswer, means, discrepancy, setAssessment, upsertPulse, visible } from './pulse.js';
import { MILESTONE_STATUS, MILESTONE_ASSESS, calYear, calQuarter, quarterKey, milestonesOf, goalsOfYear, nextQuarterOf, setMilestone, canAddGoal, newGoal, milestonesOfQuarter, parseQuarterKey } from './goals.js';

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
  treffen:  { icon:'🗓', label:'Sitzung',   color:C.teal },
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
    <Page icon="📋" title="Pendenzen" question={`Was liegt bei mir? Perspektive ${PERSP_LABEL(B.persp)}.`}>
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

// ══ JAHRESZIELE MIT WEGMARKEN ════════════════════════════════════
// Kaskade: Handlungsfeld → Jahresziel → Vorhaben → Aufgabe. Die Quartale sind Wegmarken.
export const MS_COLOR = { offen:C.textSoft, erreicht:C.green, knapp:C.amber, verfehlt:C.coral };
export function MilestoneBar({ goal, today, compact }) {
  const cur = Number(goal.year) === calYear(today) ? calQuarter(today) : null;
  return (
    <div data-milestones={goal.id} style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:4,marginTop:6}}>
      {milestonesOf(goal).map((m, i) => { const c = MS_COLOR[m.status] || C.textSoft; const isCur = cur === i + 1; return (
        <div key={i} data-milestone={`${goal.id}:${i + 1}`} title={`${quarterKey(goal.year, i + 1)}: ${m.text || '–'} (${MILESTONE_STATUS[m.status]?.label || m.status})${m.note ? ` · ${m.note}` : ''}`}
          style={{border:`1px solid ${isCur ? C.navy : C.border}`,borderTop:`3px solid ${m.status === 'offen' ? C.border : c}`,borderRadius:6,padding:compact?'3px 6px':'5px 7px',background:isCur?C.navyP:C.surface,minWidth:0}}>
          <div style={{fontSize:9,fontWeight:700,color:isCur?C.navy:C.textSoft,display:'flex',gap:4}}><span>Q{i + 1}</span>{isCur&&<span>· jetzt</span>}<span style={{marginLeft:'auto',color:c}}>{m.status === 'offen' ? '' : MILESTONE_STATUS[m.status]?.label}</span></div>
          {!compact&&<div style={{fontSize:11,lineHeight:1.3,color:m.text?C.text:C.textSoft,overflow:'hidden',textOverflow:'ellipsis'}}>{m.text || '–'}</div>}
        </div>); })}
    </div>
  );
}

export function ZieleListe({ quarterNo }) {
  const B = useBoard();
  const Q = quarterLabel(B.todayISO);
  const Y = calYear(B.todayISO);
  const goals = goalsOfYear(B.goals, Y);
  const pastYears = [...new Set(B.goals.map(g => Number(g.year)).filter(y => y && y < Y))].sort().reverse();
  const nextYear = goalsOfYear(B.goals, Y + 1);
  const [showPast, setShowPast] = useState(false);
  const no = quarterNo?.[Q] || [];
  const stat = (id) => GOAL_STATUS.find(x => x.id === id) || GOAL_STATUS[0];
  const row = (g) => {
    const st = stat(g.status);
    const k = B.kpis.find(x => x.id === g.kpiId);
    const inis = B.initiatives.filter(i => i.goalId === g.id && !['gestoppt', 'abgeschlossen'].includes(i.status));
    const e = (B.strategy.enablers || []).find(x => x.id === g.enablerId);
    return (
      <div key={g.id} data-goal={g.id} style={{padding:'12px 14px',border:`1px solid ${C.border}`,borderLeft:`5px solid ${st.color}`,borderRadius:9,marginBottom:8,background:C.surface}}>
        <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
          <span style={{flex:1,minWidth:240}}>
            <span style={{display:'block',fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.05em'}}>{hf(g.hf).name}</span>
            <span style={{display:'block',fontSize:14,fontWeight:700}}>{g.text}</span>
            <span style={{display:'block',fontSize:11,color:C.textMid,marginTop:2}}>Zielwert Jahresende: {g.target || '–'} · {inis.length} {inis.length === 1 ? 'Vorhaben' : 'Vorhaben'}{inis.length ? `: ${inis.map(i => i.title).join(', ')}` : ''}</span>
            {e&&<span style={{display:'block',fontSize:10,color:C.violet,marginTop:2}}>◆ schafft Enabler «{e.text}» ({e.status})</span>}
          </span>
          {k&&<span style={{fontSize:11,textAlign:'right'}}><span style={{display:'block',color:C.textSoft}}>{k.label}</span><strong style={{color:{green:C.green,amber:C.amber,red:C.coral}[kpiStatus(k)]}}>{fmtNum(k.actual, k.decimals)} {k.unit}</strong></span>}
          <UnitChip id={g.ownerUnit || 'GL'}/>
          <span style={{...s.tag(st.color,`${st.color}18`)}}>{st.label}</span>
          {B.persp.mode!=='vr'&&<button data-goal-new-ini onClick={()=>B.setModal({ type:'newInitiative', defaultGoalId:g.id, defaultUnit:g.ownerUnit && g.ownerUnit !== 'GL' ? g.ownerUnit : undefined })} style={{...s.btn(C.bg,C.blue,`1px solid ${C.blue}55`),padding:'3px 8px',fontSize:10}}>+ Vorhaben</button>}
        </div>
        <MilestoneBar goal={g} today={B.todayISO}/>
      </div>
    );
  };
  const resting = HFS.filter(h => !goals.some(g => g.hf === h.id));
  return (<>
    <HorizonStrip/>
    <Panel title={`Jahresziele ${Y}`} sub="Ein Jahresziel je Handlungsfeld. Die Quartale sind Wegmarken auf dem Weg dorthin.">
      {goals.length ? goals.slice().sort((a, b) => a.hf.localeCompare(b.hf)).map(row) : <div style={{fontSize:12,color:C.textSoft}}>Für {Y} sind noch keine Jahresziele beschlossen. Sie entstehen im Strategie-Quartal.</div>}
      {resting.length>0&&goals.length>0&&<div style={{fontSize:11,color:C.textSoft,marginTop:4}}>Ruht in {Y}: {resting.map(h => h.name).join(', ')}</div>}
    </Panel>
    {nextYear.length>0&&<Panel title={`Jahresziele ${Y + 1}`} sub="Im Strategie-Quartal beschlossen, gelten ab Januar.">{nextYear.map(row)}</Panel>}
    <div style={{marginBottom:12}}><BottleneckCard qkey={Q}/></div>
    <Panel title="Nein-Liste" sub={`Was wir in ${Q} bewusst nicht tun`} color={C.slate}>
      {no.length ? <ul style={{margin:0,paddingLeft:18,fontSize:13}}>{no.map(x => <li key={x.id} style={{marginBottom:3}}>{x.text}</li>)}</ul> : <div style={{fontSize:12,color:C.textSoft}}>Noch keine Nein-Liste für dieses Quartal.</div>}
    </Panel>
    {pastYears.length>0&&<div style={{marginTop:4}}>
      <button onClick={()=>setShowPast(!showPast)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),fontSize:11}}>{showPast?'▾':'▸'} Frühere Jahre ({pastYears.length})</button>
      {showPast&&pastYears.map(y => <Panel key={y} title={`Jahresziele ${y}`}>{goalsOfYear(B.goals, y).map(row)}</Panel>)}
    </div>}
  </>);
}

// ══ ZUSAGEN: wer wartet auf wen ══════════════════════════════════
// Gefährdete zuerst, mit Geber, Nehmer und Termin (Story 4). Blocker stehen ganz oben.
export function ZusagenListe() {
  const B = useBoard();
  const [conv, setConv] = useState(null);
  const ro = B.persp.mode === 'vr';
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
        : <select disabled={ro} value={d.status} onChange={e=>setStatus(d.id, e.target.value)} style={{...s.input,marginBottom:0,padding:'3px 6px',fontSize:11,color:st[1],fontWeight:700}}>{Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v[0]}</option>)}</select>}
      {blocker && !ro ? <button onClick={()=>setConv(conv===d.id?null:d.id)} style={{...s.btn(C.navy),padding:'5px 10px',fontSize:11,whiteSpace:'nowrap'}}>In Zusage umwandeln</button> : <span/>}
    </div>); };
  return (<>
    {blockers.length>0&&<Panel title={`Blocker (${blockers.length})`} sub="Wer wartet gerade auf wen" color={C.coral}>{blockers.map(d=><div key={d.id}><Row d={d} blocker/>{conv===d.id&&<ConvertToZusage dep={d} onDone={()=>setConv(null)}/>}</div>)}</Panel>}
    <Panel title={`Zusagen (${zusagen.length})`} sub="Gefährdete zuerst. Geber liefert an Nehmer bis zum Termin."
      right={<label style={{fontSize:11,display:'flex',gap:5,alignItems:'center'}}><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> erledigte zeigen</label>}>
      {zusagen.length ? zusagen.map(d=><Row key={d.id} d={d}/>) : <div style={{fontSize:12,color:C.textSoft}}>Keine offenen Zusagen.</div>}
    </Panel>
  </>);
}

// Aus einem Blocker wird eine Zusage: Wer, Was, Bis wann (Paket H)
export function ConvertToZusage({ dep, onDone }) {
  const B = useBoard();
  const [f, setF] = useState(() => zusageDraft(dep, B.todayISO, (uid) => unit(uid).lead));
  const [err, setErr] = useState('');
  const fs = { ...s.input, marginBottom:0, padding:'6px 8px', fontSize:12 };
  const save = () => {
    const owner = PERSONS.find(p => p.id === f.ownerPerson);
    const r = convertBlocker(B.deps, dep.id, { ...f, ownerUnit: owner?.gl ? glUnitId() : (owner?.unitId || dep.toId) }, B.todayISO);
    if (!r.ok) { setErr(r.error); return; }
    B.setDeps(r.deps); onDone?.(r.zusage);
  };
  return (
    <div data-convert={dep.id} style={{border:`1px solid ${C.navy}44`,background:C.navyP,borderRadius:8,padding:10,margin:'-2px 0 8px'}}>
      <div style={{fontSize:12,fontWeight:700,marginBottom:6}}>Zusage festhalten</div>
      <div style={{display:'grid',gridTemplateColumns:'minmax(140px,1fr) minmax(200px,2fr) 150px auto',gap:6,alignItems:'end'}}>
        <label style={{fontSize:10,color:C.textSoft}}>Wer sagt zu?<select aria-label="Wer sagt zu?" value={f.ownerPerson} onChange={e=>setF({...f,ownerPerson:e.target.value})} style={fs}><option value="">wählen</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label style={{fontSize:10,color:C.textSoft}}>Was?<input aria-label="Was wird zugesagt?" value={f.text} onChange={e=>setF({...f,text:e.target.value})} style={fs}/></label>
        <label style={{fontSize:10,color:C.textSoft}}>Bis wann?<input aria-label="Bis wann?" type="date" value={f.neededBy} onChange={e=>setF({...f,neededBy:e.target.value})} style={fs}/></label>
        <button onClick={save} style={s.btn(C.navy)}>Zusage festhalten</button>
      </div>
      {err&&<div role="alert" style={{fontSize:11,color:C.coral,marginTop:4}}>{err}</div>}
    </div>
  );
}

// Weekly: Was blockiert? Zwei Klicks: «+ Blocker», Text, Empfänger anklicken (Paket H)
export function BlockerStep({ session }) {
  const B = useBoard();
  const uid = session.unitId || glUnitId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const myCards = B.cards.filter(c => c.unitId === uid && c.col !== 'done');
  const [fromId, setFromId] = useState(myCards[0]?.id || B.cards[0]?.id || '');
  const [conv, setConv] = useState(null);
  const [last, setLast] = useState(null);
  const targets = UNITS.filter(u => u.status !== 'geplant' && u.id !== uid);
  const add = (toUnit) => {
    if (!text.trim()) return;
    const b = createBlocker(B.deps, { text, fromId, fromUnit:uid, toUnit, today:B.todayISO });
    B.setDeps(p => [...p, b]); setLast(b.id); setText(''); setOpen(false);
  };
  const mine = B.deps.filter(d => d.type === 'blockiert' && d.status !== 'erledigt' && (B.cards.find(c => c.id === d.fromId)?.unitId === uid || d.fromUnitHint === uid || d.toId === uid));
  return (<>
    <Panel title="Was blockiert?" sub="Text eingeben und anklicken, wer den Blocker lösen kann." right={!open&&<button onClick={()=>setOpen(true)} style={s.btn(C.coral)}>+ Blocker</button>}>
      {open&&<div data-blocker-form style={{marginBottom:10}}>
        <input autoFocus aria-label="Was blockiert?" placeholder="Was blockiert?" value={text} onChange={e=>setText(e.target.value)} style={{...s.input,marginBottom:6,fontSize:13}}/>
        <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
          <span style={{fontSize:11,color:C.textSoft}}>Wer kann es lösen?</span>
          {targets.map(u=><button key={u.id} disabled={!text.trim()} onClick={()=>add(u.id)} style={{...s.btn(text.trim()?u.color:C.border),padding:'5px 12px',fontSize:12}}>{u.level===1?'Leitung':u.short||u.name}</button>)}
        </div>
        {myCards.length>0&&<div style={{fontSize:10,color:C.textSoft,marginTop:6}}>Betrifft <select aria-label="Betrifft Aufgabe" value={fromId} onChange={e=>setFromId(e.target.value)} style={{...s.input,display:'inline-block',width:'auto',marginBottom:0,padding:'2px 6px',fontSize:10}}>{myCards.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></div>}
      </div>}
      {mine.length===0&&!open&&<div style={{fontSize:12,color:C.textSoft}}>Keine offenen Blocker.</div>}
      {mine.map(d=><div key={d.id}>
        <div data-blocker={d.id} style={{display:'flex',gap:10,alignItems:'center',padding:'8px 10px',border:`1px solid ${C.coral}55`,borderLeft:`4px solid ${C.coral}`,borderRadius:8,marginBottom:6,background:last===d.id?C.coralP:C.surface}}>
          <span style={{flex:1,fontSize:13,fontWeight:600}}>⛔ {d.description}</span>
          <span style={{fontSize:11,color:C.textMid}}>liegt bei {d.toId===glUnitId()?'Leitung':unit(d.toId).name}</span>
          <button onClick={()=>setConv(conv===d.id?null:d.id)} style={{...s.btn(C.navy),padding:'5px 10px',fontSize:11}}>In Zusage umwandeln</button>
        </div>
        {conv===d.id&&<ConvertToZusage dep={d} onDone={()=>setConv(null)}/>}
      </div>)}
    </Panel>
  </>);
}

// ══ OPTIONEN: drei Phasen, ein Entscheidpunkt (Paket H) ══════════
export function OptionenSimple() {
  const B = useBoard();
  const ro = B.persp.mode === 'vr';
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ title:'', lead:PERSONS.find(p => p.gl)?.id || PERSONS[0]?.id, nextGateDue:'' });
  const list = (B.ventures || []).filter(v => v.status !== 'beendet');
  const decide = (v, decision) => {
    const nv = decideOption(v, decision, { today:B.todayISO, note });
    B.setVentures(p => p.map(x => x.id === v.id ? nv : x));
    const nx = nextOptionPhase(v);
    const label = decision === 'weiter' ? (nx?.id === 'bereich' ? 'wird Bereich' : `weiter zu ${nx?.label}`) : decision;
    B.setDecisions(p => [...p, { id:genId(), date:B.todayISO, sessionId:null, format:'adhoc', tier:1, unitId:glUnitId(), itemId:v.id, ventureId:v.id, dependencyId:null, proposalId:null, needId:null,
      kind:'beschluss', decidedBy:'GL', type: decision === 'weiter' ? optionDecisionType(v) : 'sonstiges', proposalText:'', decisionText:`Option «${v.title}»: ${label}`, deviation:'', owner:v.lead || '', dueDate:null, status:'umgesetzt', forwardedTo:null, option:decision, note }]);
    setOpen(null); setNote('');
  };
  const add = () => {
    if (!f.title.trim()) return;
    const v = { id:`v${genId()}`, title:f.title.trim(), lead:f.lead, sponsor:f.lead, ownerUnit:glUnitId(), hf:HFS[0]?.id, phase:'P1', phaseSince:B.todayISO, nextGateDue:f.nextGateDue || null, status:'aktiv',
      ambition:'angrenzend', pathType:'leicht', plannedDevBudget:0, assumptions:[], capabilities:[], capacityNeeds:[], statements:[], gates:[], funding:[], holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, manualChecks:{}, goalId:'' };
    B.setVentures(p => [...(p || []), v]); setF({ ...f, title:'', nextGateDue:'' }); setAdding(false);
  };
  const fs = { ...s.input, marginBottom:0, padding:'6px 8px', fontSize:12 };
  return (<>
    {!ro&&<div style={{display:'flex',justifyContent:'flex-end',marginBottom:8}}>{!adding?<button onClick={()=>setAdding(true)} style={s.btn(C.teal)}>+ Option</button>:
      <div data-new-option style={{display:'grid',gridTemplateColumns:'2fr 1fr 150px auto auto',gap:6,width:'100%'}}>
        <input autoFocus aria-label="Welche Option?" placeholder="Welche Option?" value={f.title} onChange={e=>setF({...f,title:e.target.value})} style={fs}/>
        <select aria-label="Wer treibt sie?" value={f.lead} onChange={e=>setF({...f,lead:e.target.value})} style={fs}>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <input aria-label="Nächster Entscheid" type="date" value={f.nextGateDue} onChange={e=>setF({...f,nextGateDue:e.target.value})} style={fs}/>
        <button onClick={add} style={s.btn(C.teal)}>Aufnehmen</button><button onClick={()=>setAdding(false)} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
      </div>}</div>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:12}}>
      {OPTION_PHASES.map(ph => { const items = list.filter(v => optionPhase(v) === ph.id);
        return <div key={ph.id} data-option-phase={ph.id} style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:10,padding:10}}>
          <div style={{fontSize:14,fontWeight:800}}>{ph.label} <span style={{fontSize:11,color:C.textSoft,fontWeight:400}}>({items.length})</span></div>
          <div style={{fontSize:11,color:C.textSoft,marginBottom:8}}>{ph.question}</div>
          {items.map(v => { const nx = nextOptionPhase(v); const due = v.nextGateDue;
            return <div key={v.id} data-option={v.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:'8px 10px',marginBottom:6}}>
              <div style={{fontSize:13,fontWeight:700}}>{v.title}</div>
              <div style={{fontSize:10,color:C.textSoft}}>{v.lead?person(v.lead).name:'ohne Verantwortung'}{v.targetUnitId?` · wird Bereich ${unit(v.targetUnitId).name}`:''}{v.status==='gehalten'?' · gehalten':''}</div>
              {nx&&<div style={{fontSize:11,marginTop:4,color:due&&due<=B.todayISO?C.coral:C.textMid}}>Nächster Entscheid: {due?formatShort(due):'offen'} · {nx.id==='bereich'?'Wird es ein Bereich?':`Weiter zu ${nx.label}?`}</div>}
              {nx&&!ro&&(open===v.id?<div style={{marginTop:6}}>
                <input aria-label="Notiz zum Entscheid" placeholder="Notiz (freiwillig)" value={note} onChange={e=>setNote(e.target.value)} style={{...fs,marginBottom:4}}/>
                <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                  <button onClick={()=>decide(v,'weiter')} style={{...s.btn(C.teal),padding:'4px 10px',fontSize:11}}>{nx.id==='bereich'?'Wird Bereich':`Weiter zu ${nx.label}`}</button>
                  <button onClick={()=>decide(v,'halten')} style={{...s.btn(C.amber),padding:'4px 10px',fontSize:11}}>Halten</button>
                  <button onClick={()=>decide(v,'beenden')} style={{...s.btn(C.coral),padding:'4px 10px',fontSize:11}}>Beenden</button>
                </div></div>
                :<button onClick={()=>{setOpen(v.id);setNote('');}} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),padding:'3px 10px',fontSize:11,marginTop:6}}>Entscheiden</button>)}
            </div>; })}
          {items.length===0&&<div style={{fontSize:11,color:C.textSoft}}>Keine.</div>}
        </div>; })}
    </div>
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

// Story 2: Etappe und nächster Schritt auf einen Blick. Etappe = laufender Horizont,
// nächster Schritt = Horizontwechsel, sobald die Enabler des nächsten Horizonts geschaffen sind.
export function HorizonStrip() {
  const B = useBoard();
  const hs = B.strategy.horizons || [];
  const run = hs.find(h => h.status === 'laufend'); const nx = hs.find(h => h.status === 'naechster');
  if (!run) return null;
  const pr = nx ? enablerProgress(B.strategy.enablers, nx.id) : null;
  return (
    <div data-horizon-strip onClick={()=>B.navigate?.({ view:'ziele', sub:'horizonte' })} style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',padding:'10px 14px',background:C.tealP,border:`1px solid ${C.teal}44`,borderRadius:9,marginBottom:10,cursor:'pointer',fontSize:12}}>
      <span><strong>Etappe:</strong> Horizont {run.name} ({run.period})</span>
      {nx&&<span><strong>Nächster Schritt:</strong> {nx.name}, Enabler geschaffen {pr.done} von {pr.total}</span>}
      {nx&&<span style={{flex:1,minWidth:120,height:6,background:C.border,borderRadius:3,overflow:'hidden'}}><span style={{display:'block',height:'100%',width:`${pr.total?pr.done/pr.total*100:0}%`,background:C.green}}/></span>}
    </div>
  );
}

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
            {<button onClick={()=>setOpen(open===h.id?null:h.id)} style={{width:'100%',textAlign:'left',background:'none',border:'none',padding:0,cursor:'pointer',fontFamily:'inherit',color:C.text}}>
              <div style={{fontSize:11,fontWeight:700,marginBottom:3}}>Enabler geschaffen: {done} von {mine.length}{mine.some(e=>e.status==='in Arbeit')?` · ${mine.filter(e=>e.status==='in Arbeit').length} in Arbeit`:''} {open===h.id?'▾':'▸'}</div>
              <div style={{height:6,background:C.border,borderRadius:3,overflow:'hidden'}}><div style={{height:'100%',width:`${mine.length?done/mine.length*100:0}%`,background:C.green}}/></div>
            </button>}
            {open===h.id&&<div style={{marginTop:8}}>{mine.map(e => <EnablerRow key={e.id} e={e} readOnly={B.persp.mode==='vr'}/>)}
              {B.persp.mode!=='vr'&&<button onClick={()=>B.setStrategy(p=>({...p,enablers:[...(p.enablers||[]),{id:genId(),forHorizon:h.id,text:'Neuer Enabler',owner:null,status:'offen',updatedAt:B.todayISO}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'3px 10px',fontSize:11,marginTop:4}}>+ Enabler</button>}
            </div>}
          </div>
        );
      })}
    </div>
  );
}

// Enabler nach dem Muster der Annahmen: Text, Verantwortung, Status, letzte Aktualisierung
function EnablerRow({ e, readOnly }) {
  const B = useBoard();
  const set = (patch) => B.setStrategy(p => ({ ...p, enablers:(p.enablers || []).map(x => x.id === e.id ? { ...x, ...patch, updatedAt:B.todayISO } : x) }));
  const goalsE = B.goals.filter(g => g.enablerId === e.id); const inisE = B.initiatives.filter(i => i.enablerId === e.id);
  const ec = e.status === 'geschaffen' ? C.green : e.status === 'in Arbeit' ? C.amber : C.coral;
  const fs = { ...s.input, marginBottom:0, padding:'3px 6px', fontSize:11 };
  return <div data-enabler={e.id} style={{borderLeft:`3px solid ${ec}`,padding:'4px 8px',marginBottom:6,fontSize:12}}>
    {readOnly ? <div style={{fontWeight:600}}>{e.text} <span style={{...s.tag(ec,`${ec}18`),fontSize:9}}>{e.status}</span></div>
      : <div style={{display:'grid',gridTemplateColumns:'1fr',gap:4}}>
        <input aria-label="Enabler" value={e.text} onChange={ev=>set({text:ev.target.value})} style={{...fs,fontWeight:600,fontSize:12}}/>
        <div style={{display:'flex',gap:4}}>
          <select aria-label="Verantwortung" value={e.owner||''} onChange={ev=>set({owner:ev.target.value||null})} style={{...fs,flex:1}}><option value="">ohne Verantwortung</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <select aria-label="Status" value={e.status} onChange={ev=>set({status:ev.target.value})} style={{...fs,width:100,color:ec,fontWeight:700}}>{ENABLER_STATUS.map(x=><option key={x} value={x}>{x}</option>)}</select>
        </div>
      </div>}
    <div style={{fontSize:10,color:C.textSoft}}>{e.owner ? person(e.owner).name : 'ohne Verantwortung'} · aktualisiert {e.updatedAt ? formatShort(e.updatedAt) : '–'}</div>
    {[...goalsE.map(g=>`Ziel: ${g.text}`), ...inisE.map(i=>`Vorhaben: ${i.title}`)].map(x=><div key={x} style={{fontSize:10,color:C.textMid}}>↳ {x}</div>)}
  </div>;
}

// Eine Zeile je Vorhaben: Horizont oder Enabler
export function ServesLine({ ini }) {
  const B = useBoard();
  const l = servesLine(ini, B.strategy, B.goals);
  const c = l.kind === 'enabler' ? C.violet : l.kind === 'laufend' ? C.teal : C.textSoft;
  return <div data-serves={l.kind} style={{fontSize:10,color:c,marginTop:2}}>{l.kind === 'enabler' ? '◆' : '●'} {l.text}</div>;
}

// ══ STRATEGIE-QUARTAL: HORIZONT-ABGLEICH ═════════════════════════
// Je Horizont drei Fragen. Ergebnis sind höchstens drei Beschlüsse, darunter ggf. der Horizontwechsel.
const ANSWERS = [['ja','ja',C.green],['teilweise','teilweise',C.amber],['nein','nein',C.coral]];
export function HorizonReviewStep({ session }) {
  const B = useBoard();
  const rv = session.horizonReview || {};
  // Ein im Abgleich abgeschlossener Horizont bleibt mit seinen Antworten sichtbar
  const hs = (B.strategy.horizons || []).filter(h => h.status !== 'abgeschlossen' || (rv.answers || {})[h.id]);
  const setRv = (fn) => B.setSessions(p => p.map(x => x.id === session.id ? { ...x, horizonReview:fn(x.horizonReview || {}) } : x));
  const answer = (hid, q, patch) => setRv(r => ({ ...r, answers:{ ...(r.answers || {}), [hid]:{ ...((r.answers || {})[hid] || {}), [q]:{ ...(((r.answers || {})[hid] || {})[q] || {}), ...patch } } } }));
  const mine = B.decisions.filter(d => d.sessionId === session.id && d.step === 'horizonte');
  const left = HORIZON_MAX_DECISIONS - mine.length;
  const chk = horizonSwitchCheck(B.strategy);
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const decide = (decisionText, extra = {}) => B.setDecisions(p => [...p, { id:genId(), date:B.todayISO, sessionId:session.id, format:session.type, tier:1, unitId:'GL', itemId:null, dependencyId:null, proposalId:null, needId:null,
    kind:'beschluss', decidedBy:'GL', type:'sonstiges', proposalText:'', decisionText, deviation:'', owner:'CEO', dueDate:null, status:'offen', forwardedTo:null, step:'horizonte', ...extra }]);
  const addFree = () => { if (!text.trim() || left <= 0) return; decide(text.trim()); setText(''); };
  const doSwitch = () => {
    if (left <= 0) return;
    const r = switchHorizon(B.strategy, { reason });
    if (!r.ok) { setErr(r.error === 'Begründung fehlt' ? `Begründung nötig: ${chk.missing.length} Enabler für ${chk.next.name} sind noch nicht geschaffen.` : r.error); return; }
    B.setStrategy(r.strategy);
    decide(`Horizont ${chk.next.name} beginnt`, { type:'horizont', status:'umgesetzt', deviation: reason.trim() ? `Begründung: ${reason.trim()}` : '' });
    setErr(''); setReason('');
  };
  const fs = { ...s.input, marginBottom:0, padding:'6px 8px', fontSize:12 };
  return (<>
    {hs.map(h => { const st = HORIZON_STATUS[h.status] || HORIZON_STATUS.spaeter; const nx = hs.find(x => x.status === (h.status === 'laufend' ? 'naechster' : 'spaeter'));
      const pr = nx ? enablerProgress(B.strategy.enablers, nx.id) : null;
      return <Panel key={h.id} title={`${h.name} (${st[0]})`} sub={`${h.challenge} · Ambition: ${h.ambition}`}>
        {HORIZON_QUESTIONS.map(q => { const a = ((rv.answers || {})[h.id] || {})[q.id] || {};
          return <div key={q.id} data-hq={`${h.id}:${q.id}`} style={{display:'grid',gridTemplateColumns:'minmax(200px,1.2fr) auto 1fr',gap:8,alignItems:'center',marginBottom:6}}>
            <span style={{fontSize:12,fontWeight:600}}>{q.text}{q.id==='enabler'&&pr?<span style={{fontWeight:400,color:C.textSoft}}> ({nx.name}: {pr.done} von {pr.total} geschaffen)</span>:null}</span>
            <div style={{display:'flex',gap:4}}>{ANSWERS.map(([v,l,c])=><button key={v} onClick={()=>answer(h.id,q.id,{value:v})} style={{...s.btn(a.value===v?c:C.bg,a.value===v?'#fff':C.textMid,`1px solid ${a.value===v?c:C.border}`),padding:'3px 10px',fontSize:11}}>{l}</button>)}</div>
            <input aria-label={`Notiz ${q.text}`} placeholder="Notiz" value={a.note||''} onChange={e=>answer(h.id,q.id,{note:e.target.value})} style={fs}/>
          </div>; })}
      </Panel>; })}
    <Panel title="Beschlüsse aus dem Horizont-Abgleich" sub={`Höchstens ${HORIZON_MAX_DECISIONS}. Noch ${left} möglich.`}>
      {mine.map((d, i) => <div key={d.id} data-hdecision style={{fontSize:12,marginBottom:4}}><strong>{i + 1}.</strong> {d.decisionText}{d.deviation?<span style={{color:C.textSoft}}> · {d.deviation}</span>:null}</div>)}
      {left > 0 && <div style={{display:'grid',gridTemplateColumns:'1fr auto',gap:6,marginTop:6}}>
        <input aria-label="Beschluss" placeholder="Was beschliessen wir?" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addFree()} style={fs}/>
        <button onClick={addFree} style={s.btn(C.navy)}>Beschliessen</button>
      </div>}
      {left > 0 && chk.possible && <div style={{marginTop:10,padding:10,border:`1px solid ${C.border}`,borderRadius:8,background:C.bg}}>
        <div style={{fontSize:12,fontWeight:700,marginBottom:4}}>Horizont wechseln: {chk.next.name} beginnt</div>
        <div style={{fontSize:11,color:chk.needsReason?C.amber:C.green,marginBottom:6}}>{chk.needsReason ? `Noch nicht geschaffen: ${chk.missing.map(e => e.text).join(', ')}. Der Beschluss braucht eine Begründung.` : 'Alle Enabler sind geschaffen.'}</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr auto',gap:6}}>
          <input aria-label="Begründung" placeholder={chk.needsReason ? 'Begründung (Pflicht)' : 'Begründung (freiwillig)'} value={reason} onChange={e=>setReason(e.target.value)} style={fs}/>
          <button onClick={doSwitch} style={s.btn(C.teal)}>Wechsel beschliessen</button>
        </div>
        {err && <div role="alert" style={{fontSize:11,color:C.coral,marginTop:4}}>{err}</div>}
      </div>}
    </Panel>
  </>);
}

// ══ RHYTHMUS: KALENDER ═══════════════════════════════════════════
// Drei sichtbare Formate: Quartal (mit Sonderausgaben Portfolio und Strategie), Monthly, Weekly.
export function RhythmusKalender() {
  const B = useBoard();
  const T = B.todayISO;
  const fy = Number(T.slice(0, 4));
  const quarters = [...yearEvents(B.cadence, fy - 1), ...yearEvents(B.cadence, fy), ...yearEvents(B.cadence, fy + 1)].filter(e => e.date >= addMonths(T, -2)).slice(0, 4);
  const units = UNITS.filter(u => u.status !== 'geplant');
  const scope = B.persp.unitId ? units.filter(u => u.id === B.persp.unitId) : units;
  const openRun = (e) => B.openRun(e);
  const card = (e, title, sub, extra) => (
    <div key={`${e.type}:${e.date}:${e.unitId || ''}`} data-event={e.type} style={{display:'flex',gap:12,alignItems:'center',padding:'10px 12px',border:`1px solid ${C.border}`,borderLeft:`4px solid ${FORMAT_META[e.type]?.color || C.teal}`,borderRadius:8,marginBottom:6,background:C.surface,flexWrap:'wrap'}}>
      <span style={{width:92,fontWeight:700,fontSize:12}}>{formatShort(e.date)}</span>
      <span style={{flex:1,minWidth:200}}><span style={{display:'block',fontSize:13,fontWeight:700}}>{title} {extra}</span><span style={{display:'block',fontSize:11,color:C.textMid}}>{sub}</span></span>
      {e.date >= T && <button onClick={()=>openRun(e)} style={{...s.btn(C.bg,C.teal,`1px solid ${C.teal}66`),padding:'5px 10px',fontSize:11}}>Vorbereiten →</button>}
    </div>
  );
  return (<>
    <Panel title="Quartal" sub="Vier Termine im Jahr. Zwei davon sind Sonderausgaben mit eigenem Schwerpunkt.">
      {quarters.map(e => card(e, formatTitle(e.type), `${FORMAT_META[e.type].duration} · ${formatGremium(e.type)} · ${FORMAT_META[e.type].question}`,
        isSpecialQuarter(e.type) ? <span style={{...s.tag(C.violet,C.violetP),fontSize:9,marginLeft:6}}>Sonderausgabe</span> : null))}
    </Panel>
    <Panel title="Monthly und Weekly je Bereich" sub={`Monthly ${DURATION.monthly}, Weekly ${DURATION.weekly}. Jeder Bereich hat seinen eigenen Wochentag.`}>
      <div style={{display:'grid',gridTemplateColumns:'minmax(180px,1.4fr) 1fr 1fr',gap:6,fontSize:12}}>
        <span style={{...s.caps,fontSize:9}}>Bereich</span><span style={{...s.caps,fontSize:9}}>Weekly</span><span style={{...s.caps,fontSize:9}}>Monthly</span>
        {scope.map(u => { const rt = rhythmText(u); const w = nextWeeklyFor(u, T); const m = nextMonthlyFor(u, T); return [
          <span key={`${u.id}n`} style={{fontWeight:700,color:u.color}}>{u.name}</span>,
          <button key={`${u.id}w`} data-weekly={u.id} onClick={()=>openRun({ type:'weekly', date:w, unitId:u.id })} style={{...s.btn(C.bg,C.text,`1px solid ${C.border}`),textAlign:'left',fontSize:11,padding:'5px 8px'}}>{rt.weekly}<span style={{display:'block',color:C.textSoft,fontSize:10}}>nächstes {formatShort(w)}</span></button>,
          <button key={`${u.id}m`} data-monthly={u.id} onClick={()=>openRun({ type:'monthly', date:m, unitId:u.id })} style={{...s.btn(C.bg,C.text,`1px solid ${C.border}`),textAlign:'left',fontSize:11,padding:'5px 8px'}}>{rt.monthly}<span style={{display:'block',color:C.textSoft,fontSize:10}}>nächstes {formatShort(m)}</span></button>,
        ]; })}
      </div>
      <div style={{fontSize:10,color:C.textSoft,marginTop:8}}>Wochentag und Zeit je Bereich unter ⚙ Admin › Rhythmus.</div>
    </Panel>
  </>);
}

// ══ DURCHFÜHRUNG: WEGMARKEN BEURTEILEN (jedes Quartal) ═══════════
// Je Jahresziel eine Frage: Ist die Wegmarke dieses Quartals erreicht? Danach die
// nächste Wegmarke bestätigen oder anpassen. Das Jahresziel ändert sich nicht.
export function MilestoneReviewStep({ session }) {
  const B = useBoard();
  const Y = calYear(session.date), q = calQuarter(session.date);
  const nq = nextQuarterOf(session.date);
  const cur = goalsOfYear(B.goals, Y);
  const nxt = goalsOfYear(B.goals, nq.year);
  const upGoals = (fn) => B.setStrategy(p => ({ ...p, goals:fn(p.goals || []) }));
  const fs = { ...s.input, marginBottom:0, padding:'5px 8px', fontSize:12 };
  return (<>
    <Panel title={`Wegmarken ${quarterKey(Y, q)} beurteilen`} sub="Je Jahresziel eine Frage: Ist die Wegmarke erreicht? Bei «verfehlt» entscheidet ihr, ob ihr Kurs haltet, die nächste Wegmarke anpasst oder ein Vorhaben ändert.">
      {cur.length === 0 && <div style={{fontSize:12,color:C.textSoft}}>Für {Y} sind keine Jahresziele beschlossen.</div>}
      {cur.map(g => { const m = milestonesOf(g)[q - 1]; return (
        <div key={g.id} data-review={g.id} style={{borderBottom:`1px solid ${C.border}`,padding:'8px 0'}}>
          <div style={{fontSize:10,color:C.textSoft,fontWeight:700}}>{hf(g.hf).name} · {g.text}</div>
          <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:3}}>
            <span style={{flex:1,minWidth:220,fontSize:13,fontWeight:600}}>Wegmarke {quarterKey(Y, q)}: {m.text || '–'}</span>
            {MILESTONE_ASSESS.map(st => <button key={st} data-assess={st} onClick={()=>upGoals(gs => setMilestone(gs, g.id, q, { status:st }))}
              style={{...s.btn(m.status === st ? MS_COLOR[st] : C.bg, m.status === st ? '#fff' : MS_COLOR[st], `1px solid ${MS_COLOR[st]}66`),padding:'4px 10px',fontSize:11}}>{MILESTONE_STATUS[st].label}</button>)}
          </div>
          {m.status !== 'offen' && <input aria-label="Bemerkung zur Wegmarke" placeholder="Bemerkung (freiwillig)" value={m.note || ''} onChange={e=>upGoals(gs => setMilestone(gs, g.id, q, { note:e.target.value }))} style={{...fs,marginTop:5,width:'100%'}}/>}
          {m.status === 'verfehlt' && <div style={{fontSize:11,color:C.coral,marginTop:4}}>Verfehlt: Passt unten die nächste Wegmarke an oder haltet im Schritt «Beschlüsse» fest, was sich ändert.</div>}
          <div style={{display:'flex',gap:6,alignItems:'center',marginTop:5,fontSize:11,color:C.textMid}}>Ampel des Jahresziels
            <select aria-label="Ampel des Jahresziels" value={g.status} onChange={e=>upGoals(gs => gs.map(x => x.id === g.id ? { ...x, status:e.target.value } : x))} style={{...fs,width:130}}>{GOAL_STATUS.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select>
          </div>
        </div>); })}
    </Panel>
    <Panel title={`Nächste Wegmarke ${quarterKey(nq.year, nq.q)}`} sub="Bestätigen oder anpassen. Die Wegmarke im vierten Quartal ist das Jahresziel selbst.">
      {nxt.length === 0 && <div style={{fontSize:12,color:C.textSoft}}>Für {nq.year} sind noch keine Jahresziele beschlossen. Das geschieht im Strategie-Quartal.</div>}
      {nxt.map(g => { const m = milestonesOf(g)[nq.q - 1]; return (
        <div key={g.id} data-next-milestone={g.id} style={{display:'flex',gap:8,alignItems:'center',marginBottom:6,flexWrap:'wrap'}}>
          <span style={{width:200,fontSize:11,color:C.textMid}}>{hf(g.hf).name}</span>
          <input aria-label={`Wegmarke ${quarterKey(nq.year, nq.q)} ${hf(g.hf).name}`} value={m.text} disabled={nq.q === 4} onChange={e=>upGoals(gs => setMilestone(gs, g.id, nq.q, { text:e.target.value }))} style={{...fs,flex:1,minWidth:220}}/>
        </div>); })}
    </Panel>
  </>);
}

// ══ DURCHFÜHRUNG: JAHRESZIELE SETZEN (Strategie-Quartal) ═════════
// Höchstens ein Jahresziel je Handlungsfeld; ein Handlungsfeld darf ruhen.
// Je Ziel vier Wegmarken, die vierte ist das Jahresziel.
export function AnnualGoalsStep({ session }) {
  const B = useBoard();
  const PY = planningYear(B.cadence, session.date);
  const goals = goalsOfYear(B.goals, PY);
  const [draft, setDraft] = useState({});
  const upGoals = (fn) => B.setStrategy(p => ({ ...p, goals:fn(p.goals || []) }));
  const fs = { ...s.input, marginBottom:0, padding:'5px 8px', fontSize:12 };
  const add = (h) => { const d = draft[h.id] || {}; if (!d.text?.trim() || !canAddGoal(B.goals, PY, h.id)) return;
    upGoals(gs => [...gs, newGoal({ id:genId(), year:PY, hf:h.id, text:d.text.trim(), ownerUnit:d.ownerUnit || 'GL', owner:unit(d.ownerUnit || 'GL').lead })]); setDraft(p => ({ ...p, [h.id]:{} })); };
  return (
    <Panel title={`Jahresziele ${PY}`} sub="Höchstens ein Jahresziel je Handlungsfeld. Ein Handlungsfeld darf ein Jahr ruhen. Je Ziel vier Wegmarken, die vierte ist das Jahresziel.">
      {HFS.map(h => { const g = goals.find(x => x.hf === h.id); const d = draft[h.id] || {}; return (
        <div key={h.id} data-annual-goal={h.id} style={{borderBottom:`1px solid ${C.border}`,padding:'8px 0'}}>
          <div style={{fontSize:11,fontWeight:700,color:C.textMid,marginBottom:4}}>{h.name}</div>
          {g ? (<>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <input aria-label={`Jahresziel ${h.name}`} value={g.text} onChange={e=>upGoals(gs => setMilestone(gs.map(x => x.id === g.id ? { ...x, text:e.target.value } : x), g.id, 4, { text:e.target.value }))} style={{...fs,flex:1,fontWeight:600}}/>
              <UnitChip id={g.ownerUnit || 'GL'}/>
              <button aria-label="Jahresziel entfernen" onClick={()=>upGoals(gs => gs.filter(x => x.id !== g.id))} style={{...s.btn(C.bg,C.coral,`1px solid ${C.border}`),padding:'2px 8px'}}>×</button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6,marginTop:6}}>
              {[1, 2, 3].map(q => <input key={q} aria-label={`Wegmarke Q${q} ${h.name}`} placeholder={`Wegmarke Q${q}`} value={milestonesOf(g)[q - 1].text} onChange={e=>upGoals(gs => setMilestone(gs, g.id, q, { text:e.target.value }))} style={fs}/>)}
            </div>
          </>) : (
            <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}}>
              <input aria-label={`Neues Jahresziel ${h.name}`} placeholder="Was soll Ende Jahr erreicht sein? (leer lassen: Handlungsfeld ruht)" value={d.text || ''} onChange={e=>setDraft(p => ({ ...p, [h.id]:{ ...d, text:e.target.value } }))} onKeyDown={e=>e.key==='Enter'&&add(h)} style={{...fs,flex:1,minWidth:240}}/>
              <select aria-label={`Bereich ${h.name}`} value={d.ownerUnit || 'GL'} onChange={e=>setDraft(p => ({ ...p, [h.id]:{ ...d, ownerUnit:e.target.value } }))} style={{...fs,width:200}}>{UNITS.filter(u=>u.status!=='geplant').map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
              <button onClick={()=>add(h)} style={{...s.btn(C.teal),padding:'5px 10px',fontSize:11}}>Jahresziel setzen</button>
            </div>
          )}
        </div>); })}
    </Panel>
  );
}

// ══ ENGPASS DES QUARTALS ═════════════════════════════════════════
export const BN_COLOR = { operativ:C.blue, strukturell:C.amber, kulturell:C.violet };
export function BottleneckCard({ qkey, compact }) {
  const B = useBoard();
  const b = bottleneckOf(B.strategy, qkey);
  const inis = addressing(b, B.initiatives);
  const notes = bottleneckNotes(b, B.initiatives);
  if (!b) return <div data-bottleneck="leer" style={{...s.section,padding:'10px 14px',fontSize:12,color:C.textSoft}}>Engpass {qkey}: noch nicht benannt. Er wird im Quartal festgelegt.</div>;
  const t = BOTTLENECK_TYPES[b.type] || BOTTLENECK_TYPES.operativ; const col = BN_COLOR[b.type] || C.blue;
  return (
    <div data-bottleneck={b.type} style={{...s.section,padding:'10px 14px',borderLeft:`4px solid ${col}`}}>
      <div style={{display:'flex',gap:8,alignItems:'baseline',flexWrap:'wrap'}}>
        <span style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.05em'}}>Engpass {qkey}</span>
        <span style={{...s.tag(col,`${col}18`)}}>{t.label}</span>
      </div>
      <div style={{fontSize:14,fontWeight:700,margin:'3px 0'}}>{b.text}</div>
      {b.evidence&&<div style={{fontSize:11,color:C.textMid}}>Woran wir ihn sehen: {b.evidence}</div>}
      {!compact&&<div style={{fontSize:11,color:C.textMid,marginTop:3}}>{t.hint}</div>}
      <div style={{fontSize:11,marginTop:4}}><span style={{color:C.textSoft}}>Wirkt darauf: </span>{inis.length ? inis.map(i => i.title).join(', ') : <span style={{color:C.coral}}>kein laufendes Vorhaben</span>}</div>
      {!compact&&notes.filter(n => n.id === 'vorrang').map(n => <div key={n.id} style={{fontSize:11,color:col,marginTop:3}}>{n.text}</div>)}
    </div>
  );
}

// Durchführung: im Quartal den Engpass für das nächste Quartal benennen
export function BottleneckStep({ session }) {
  const B = useBoard();
  const CQ = quarterLabel(session.date), TQ = targetQuarter(session.date);
  const b = B.strategy?.bottlenecks?.[TQ] || { text:'', type:'operativ', evidence:'', iniIds:[] };
  const set = (patch) => B.setStrategy(p => withBottleneck(p, TQ, { setAt:session.date, ...patch }));
  const act = B.initiatives.filter(i => ['aktiv', 'geplant'].includes(i.status));
  const fs = { ...s.input, marginBottom:0, padding:'6px 8px', fontSize:12 };
  return (<>
    <Panel title={`Engpass ${CQ}`} sub="Besteht er noch? Wenn ja, unten übernehmen.">
      <BottleneckCard qkey={CQ}/>
    </Panel>
    <Panel title={`Engpass ${TQ}`} sub="Genau ein Engpass: die Stelle, an der die Wertschöpfung am langsamsten ist. Sie bestimmt das Tempo des Ganzen.">
      <div style={{display:'flex',gap:6,marginBottom:8,flexWrap:'wrap'}}>
        <input aria-label="Engpass" placeholder="Was bremst uns am stärksten?" value={b.text} onChange={e=>set({ text:e.target.value })} style={{...fs,flex:1,minWidth:260}}/>
        {!b.text && bottleneckOf(B.strategy, CQ) && <button onClick={()=>{ const c = bottleneckOf(B.strategy, CQ); set({ text:c.text, type:c.type, evidence:c.evidence, iniIds:c.iniIds }); }} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Aus {CQ} übernehmen</button>}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6,marginBottom:8}}>
        {Object.entries(BOTTLENECK_TYPES).map(([k, t]) => <button key={k} data-bn-type={k} onClick={()=>set({ type:k })} style={{textAlign:'left',border:`2px solid ${b.type === k ? BN_COLOR[k] : C.border}`,background:b.type === k ? `${BN_COLOR[k]}12` : C.surface,borderRadius:8,padding:'6px 9px',cursor:'pointer',fontFamily:'inherit'}}>
          <div style={{fontSize:12,fontWeight:700,color:BN_COLOR[k]}}>{t.label}</div><div style={{fontSize:10,color:C.textMid}}>{t.what}</div></button>)}
      </div>
      <div style={{fontSize:11,color:C.textMid,marginBottom:8}}>{(BOTTLENECK_TYPES[b.type] || BOTTLENECK_TYPES.operativ).hint}</div>
      <input aria-label="Woran wir ihn sehen" placeholder="Woran wir ihn sehen (Beleg)" value={b.evidence || ''} onChange={e=>set({ evidence:e.target.value })} style={{...fs,width:'100%',marginBottom:8}}/>
      <div style={{fontSize:11,fontWeight:700,color:C.textMid,marginBottom:4}}>Welche Vorhaben wirken auf den Engpass?</div>
      <div style={{display:'flex',gap:10,flexWrap:'wrap',fontSize:12}}>{act.map(i => <label key={i.id} data-bn-ini={i.id}><input type="checkbox" checked={(b.iniIds || []).includes(i.id)} onChange={e=>set({ iniIds: e.target.checked ? [...(b.iniIds || []), i.id] : (b.iniIds || []).filter(x => x !== i.id) })}/> {i.title}</label>)}</div>
      {b.text && bottleneckNotes(bottleneckOf(withBottleneck(B.strategy, TQ, {}), TQ), B.initiatives).map(n => <div key={n.id} style={{fontSize:11,color:n.id === 'ohne' ? C.coral : C.amber,marginTop:6}}>{n.text}</div>)}
    </Panel>
  </>);
}

// ══ BALANCE HEUTE UND MORGEN ═════════════════════════════════════
export function BalanceCard() {
  const B = useBoard();
  const bal = balanceOf({ initiatives:B.initiatives, cards:B.cards, strategy:B.strategy });
  const canSet = B.persp.mode === 'gl' || (B.persp.mode === 'person' && B.persp.isGl);
  const Bar = ({ label, v }) => { const ok = v.pct >= bal.target; return (
    <div style={{marginBottom:6}}>
      <div style={{display:'flex',fontSize:11,marginBottom:2}}><span style={{flex:1,color:C.textMid}}>{label}</span><strong style={{color:ok?C.green:C.coral}}>{v.pct} % morgen</strong></div>
      <div style={{position:'relative',height:8,background:C.border,borderRadius:4,overflow:'hidden'}}>
        <div style={{height:'100%',width:`${Math.min(100, v.pct)}%`,background:ok?C.violet:C.coral}}/>
        <div title={`Zielquote ${bal.target} %`} style={{position:'absolute',top:0,bottom:0,left:`${Math.min(100, bal.target)}%`,width:2,background:C.text}}/>
      </div>
    </div>); };
  return (
    <div data-balance={bal.below ? 'unter' : 'ok'} style={{...s.section,padding:'10px 14px',borderLeft:`4px solid ${bal.below ? C.coral : C.violet}`}}>
      <div style={{display:'flex',gap:8,alignItems:'baseline',marginBottom:6,flexWrap:'wrap'}}>
        <span style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.05em',flex:1}}>Balance Geschäft heute und morgen</span>
        <span style={{fontSize:11,color:C.textMid}}>Zielquote morgen {canSet ? <input aria-label="Zielquote morgen" type="number" min="0" max="100" value={bal.target} onChange={e=>B.setStrategy(p => ({ ...p, balanceTarget:Math.max(0, Math.min(100, Number(e.target.value) || 0)) }))} style={{...s.input,width:56,marginBottom:0,padding:'2px 6px',display:'inline-block'}}/> : bal.target} %</span>
      </div>
      <Bar label={`Budget der laufenden Vorhaben (${bal.budget.morgen} von ${bal.budget.total} kCHF)`} v={bal.budget}/>
      <Bar label={`Offene Aufgaben (${bal.work.morgen} von ${bal.work.total} Tagen)`} v={bal.work}/>
      <div style={{fontSize:11,color:C.textMid}}>Geschäft morgen: {bal.morgen.length ? bal.morgen.map(i => i.title).join(', ') : '–'}</div>
      {bal.below&&<div style={{fontSize:11,color:C.coral,marginTop:4}}>Unter der Zielquote: Die Leitung entscheidet, ob sie die Zukunft schützt oder die Quote bewusst senkt.</div>}
      <div style={{fontSize:10,color:C.textSoft,marginTop:4}}>Budget und Modus eines Vorhabens «Geschäft morgen» sinken nur über einen Beschluss der Leitung.</div>
    </div>
  );
}

// ══ PULSE ════════════════════════════════════════════════════════
const AMP = { green:C.green, amber:C.amber, red:C.coral };
export function PulseTable({ pulse, editable, onAssess }) {
  const l = means(pulse, 'leitung'), o = means(pulse, 'organisation'), g = discrepancy(pulse);
  const nO = pulse.groups?.organisation?.n || 0, nL = pulse.groups?.leitung?.n || 0;
  const td = { padding:'6px 8px', borderTop:`1px solid ${C.border}`, verticalAlign:'top' };
  return (
    <div data-pulse-table style={{overflowX:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
        <thead><tr style={{background:C.bg}}>{['Dimension',`Leitung (${nL})`,`Organisation (${nO})`,'Differenz','Einschätzung der Beratung'].map(h=><th key={h} style={{textAlign:'left',padding:'6px 8px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
        <tbody>{PULSE_DIMENSIONS.map(d => { const a = pulse.assessment?.[d.id] || {}; const lv = ASSESS_LEVELS[a.level]; const gap = g?.[d.id]; return (
          <tr key={d.id} data-pulse-dim={d.id}>
            <td style={td}><strong>{d.name}</strong><div style={{fontSize:10,color:C.textSoft}}>«{d.statement}»</div></td>
            <td style={td}>{l ? l[d.id] : '–'}</td>
            <td style={td}>{o ? o[d.id] : <span style={{color:C.textSoft}}>{nO ? `ab ${MIN_GROUP} Antworten` : '–'}</span>}</td>
            <td style={{...td,fontWeight:700,color: gap == null ? C.textSoft : Math.abs(gap) >= GAP_NOTABLE ? C.amber : C.textMid}}>{gap == null ? '–' : `${gap > 0 ? '+' : ''}${gap}`}</td>
            <td style={td}>{editable
              ? <div><div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{Object.entries(ASSESS_LEVELS).map(([k, v]) => <button key={k} data-assess-dim={`${d.id}:${k}`} onClick={()=>onAssess(d.id, { level:k })} style={{...s.btn(a.level === k ? AMP[v.status] : C.bg, a.level === k ? '#fff' : AMP[v.status], `1px solid ${AMP[v.status]}66`),padding:'3px 8px',fontSize:10}}>{v.label}</button>)}</div>
                  <input aria-label={`Beobachtung ${d.name}`} placeholder="Beobachtung" value={a.note || ''} onChange={e=>onAssess(d.id, { note:e.target.value })} style={{...s.input,marginBottom:0,marginTop:4,padding:'3px 6px',fontSize:11}}/></div>
              : lv ? <span><span style={{color:AMP[lv.status],fontWeight:700}}>{lv.label}</span>{a.note ? <span style={{display:'block',fontSize:10,color:C.textMid}}>{a.note}</span> : null}</span> : <span style={{color:C.textSoft}}>–</span>}</td>
          </tr>); })}</tbody>
      </table>
      <div style={{fontSize:10,color:C.textSoft,marginTop:6}}>Skala 1 ({PULSE_SCALE.labels[1]}) bis 5 ({PULSE_SCALE.labels[5]}). Differenz: Leitung minus Organisation, positiv heisst, die Leitung sieht es besser. Die Organisation erscheint erst ab {MIN_GROUP} Antworten. Gespeichert werden nur Summen je Gruppe, keine einzelnen Antworten. Führend ist die Einschätzung der Beratung, die Befragung ist ein Hinweis.</div>
    </div>
  );
}

// Durchführung im Strategie-Quartal: Antworten erfassen (anonym), Einschätzung der Beratung
export function PulseStep({ session }) {
  const B = useBoard();
  const id = `pulse-${session.date}`;
  const pulse = (B.strategy?.pulses || []).find(p => p.id === id);
  const prev = [...(B.strategy?.pulses || [])].filter(p => p.id !== id && p.date < session.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const [group, setGroup] = useState('organisation');
  const [ans, setAns] = useState(() => Object.fromEntries(PULSE_DIMENSIONS.map(d => [d.id, 3])));
  const save = (p) => B.setStrategy(st => upsertPulse(st, p));
  if (!pulse) return (
    <Panel title="Pulse" sub="Kurze Befragung entlang von sechs Dimensionen, getrennt nach Leitung und Organisation. Gezeigt wird, wo die Sicht auseinandergeht.">
      <button data-pulse-start onClick={()=>save(newPulse({ id, date:session.date }))} style={s.btn(C.teal)}>Pulse für dieses Strategie-Quartal anlegen</button>
      {prev&&<div style={{marginTop:12}}><div style={{fontSize:11,fontWeight:700,color:C.textMid,marginBottom:4}}>Letzter Pulse ({formatShort(prev.date)})</div><PulseTable pulse={prev}/></div>}
    </Panel>);
  return (<>
    <Panel title={`Pulse ${formatShort(pulse.date)}: Antworten erfassen`} sub="Jede Antwort wird anonym zu den Summen ihrer Gruppe gezählt. Einzelne Antworten werden nicht gespeichert und lassen sich nicht zurücknehmen.">
      <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8,flexWrap:'wrap'}}>
        <span style={{fontSize:12,color:C.textMid}}>Gruppe</span>
        {Object.entries(PULSE_GROUPS).map(([k, v]) => <button key={k} data-pulse-group={k} onClick={()=>setGroup(k)} style={{...s.btn(group === k ? C.navy : C.bg, group === k ? '#fff' : C.textMid, `1px solid ${C.border}`),padding:'4px 10px',fontSize:11}}>{v}</button>)}
        <span style={{fontSize:11,color:C.textSoft}}>Bisher: Leitung {pulse.groups.leitung.n}, Organisation {pulse.groups.organisation.n}{!visible(pulse, 'organisation') ? ` (sichtbar ab ${MIN_GROUP})` : ''}</span>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:6}}>
        {PULSE_DIMENSIONS.map(d => <label key={d.id} style={{display:'flex',gap:8,alignItems:'center',fontSize:12}}>
          <span style={{flex:1}}>{d.statement}</span>
          <select aria-label={`Antwort ${d.name}`} value={ans[d.id]} onChange={e=>setAns(a => ({ ...a, [d.id]:Number(e.target.value) }))} style={{...s.input,marginBottom:0,width:64,padding:'3px 6px'}}>{[1, 2, 3, 4, 5].map(v => <option key={v} value={v}>{v}</option>)}</select>
        </label>)}
      </div>
      <button data-pulse-add onClick={()=>save(addAnswer(pulse, group, ans))} style={{...s.btn(C.teal),marginTop:8}}>Antwort aufnehmen</button>
    </Panel>
    <Panel title="Ergebnis und Einschätzung" sub="Soziale Tragfähigkeit zuerst: Solange sie nicht trägt, wirken operative Verbesserungen kaum nachhaltig.">
      <PulseTable pulse={pulse} editable onAssess={(dim, patch)=>save(setAssessment(pulse, dim, patch))}/>
    </Panel>
  </>);
}

export function NoListStep({ session }) {
  const B = useBoard();
  const TQ = targetQuarter(session.date);
  const list = B.quarterNo?.[TQ] || [];
  const [txt, setTxt] = useState('');
  const set = (l) => B.setQuarterNo(p => ({ ...p, [TQ]: l }));
  const add = () => { if (!txt.trim()) return; set([...list, { id:genId(), text:txt.trim() }]); setTxt(''); };
  const prev = B.quarterNo?.[quarterLabel(session.date)] || [];
  return (
    <Panel title={`Nein-Liste ${TQ}`} sub="Was wir im nächsten Quartal bewusst nicht tun. Steht danach unter Strategie und im Verlauf.">
      {list.map(x => <div key={x.id} data-no-item style={{display:'flex',gap:8,alignItems:'center',marginBottom:5}}>
        <span style={{color:C.coral,fontWeight:800}}>✕</span><span style={{flex:1,fontSize:13}}>{x.text}</span>
        <button onClick={()=>set(list.filter(y=>y.id!==x.id))} aria-label="Eintrag entfernen" style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'2px 8px'}}>×</button>
      </div>)}
      <div style={{display:'flex',gap:6,marginTop:6}}>
        <input aria-label="Nein-Liste Eintrag" placeholder="Wir tun im nächsten Quartal nicht …" value={txt} onChange={e=>setTxt(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} style={{...s.input,marginBottom:0,flex:1}}/>
        <button onClick={add} style={s.btn(C.teal)}>Aufnehmen</button>
        {!list.length && prev.length>0 && <button onClick={()=>set(prev.map(x=>({ ...x, id:genId() })))} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Aus {quarterLabel(session.date)} übernehmen</button>}
      </div>
    </Panel>
  );
}

// ══ VERLAUF JE QUARTAL: Wegmarken, Nein-Liste, Beschlüsse ═══════
export function QuarterHistory() {
  const B = useBoard();
  const assessed = B.goals.flatMap(g => milestonesOf(g).map((m, i) => ({ m, key:quarterKey(g.year, i + 1) })).filter(x => x.m.status !== 'offen').map(x => x.key));
  const qs = [...new Set([...assessed, ...Object.keys(B.quarterNo || {}), ...B.decisions.map(d => quarterLabel(d.date))])]
    .sort((a, b) => { const [qa, ya] = a.split(' '); const [qb, yb] = b.split(' '); return (yb - ya) || qb.localeCompare(qa); });
  return qs.map(k => {
    const pq = parseQuarterKey(k);
    const ms = pq ? milestonesOfQuarter(B.goals, pq.year, pq.q).filter(x => x.status !== 'offen') : [];
    const no = B.quarterNo?.[k] || [];
    const dec = B.decisions.filter(d => quarterLabel(d.date) === k && d.kind !== 'kenntnisnahme').sort((a, b) => b.date.localeCompare(a.date));
    return (
      <Panel key={k} title={k} sub={`${ms.length} Wegmarken beurteilt · ${no.length} auf der Nein-Liste · ${dec.length} Beschlüsse`}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:14}}>
          <div data-history-ms={k}><div style={{...s.caps,fontSize:9,marginBottom:4}}>Wegmarken</div>{ms.length ? ms.map(x => <div key={x.goal.id} style={{fontSize:12,marginBottom:3}}><span style={{color:MS_COLOR[x.status],fontWeight:800}}>●</span> {x.text} <span style={{color:C.textSoft}}>({MILESTONE_STATUS[x.status]?.label}{x.note ? `: ${x.note}` : ''})</span></div>) : <div style={{fontSize:11,color:C.textSoft}}>–</div>}</div>
          <div data-history-no={k}><div style={{...s.caps,fontSize:9,marginBottom:4}}>Nein-Liste</div>{no.length ? no.map(x => <div key={x.id} style={{fontSize:12,marginBottom:3}}>✕ {x.text}</div>) : <div style={{fontSize:11,color:C.textSoft}}>–</div>}</div>
          <div><div style={{...s.caps,fontSize:9,marginBottom:4}}>Beschlüsse</div>{dec.length ? dec.map(d => <div key={d.id} style={{fontSize:12,marginBottom:3}}>⚖️ {d.decisionText} <span style={{color:C.textSoft}}>({formatShort(d.date)}, {instanceName(d.decidedBy)})</span></div>) : <div style={{fontSize:11,color:C.textSoft}}>–</div>}</div>
        </div>
      </Panel>
    );
  });
}
const instanceName = (i) => i === 'EINHEIT' ? 'Bereich' : i === 'GL' ? 'Leitung' : i === 'VR' ? 'Verwaltungsrat' : i || 'Leitung';
