import { useState } from 'react';
import { C, s } from './theme.js';
import { UNITS, HFS, PERSONS, hf } from './org.js';
import { formatShort, addDays } from './config.js';
import { fmtNum } from './kpis.js';
import { INSTANCES, INSTANCE_LABEL, SESSION_INSTANCE } from './process.js';
import { V_PHASES, PHASE_META, GATE_META, GATE_DECISIONS, AMBITIONS, AMBITION_COLOR, DIMENSIONS, EVIDENCE_LEVELS, VERDICTS, VALUE_CRITERIA,
  gateFor, gateLabel, gateInstance, allowedDecisions, maturityChecks, leanMetrics, evidenceByDimension, portfolioBalance, explorationBudget, throughput, learningsValid, isLight } from './pipeline.js';
import { useBoard } from './ctx.js';
import { Panel, SegTabs, ProgressBar } from './ui.jsx';
import { UnitChip, ItemDepsSection } from './LevelViews.jsx';

const inp = { ...s.input, marginBottom:0 };
const sel = { ...inp, cursor:'pointer' };
const xBtn = { background:'none', border:`1px solid ${C.border}`, borderRadius:5, cursor:'pointer', color:C.textSoft, padding:'2px 8px' };
const STATUS_LABEL = { aktiv:'aktiv', gehalten:'gehalten', beendet:'beendet', umgewandelt:'umgewandelt' };
function UC({ uc }) { return <span style={{...s.tag(C.slate,C.slateP),fontSize:9}}>{uc}</span>; }
export function AmbitionChip({ a }) { return <span style={{...s.tag('white',AMBITION_COLOR[a]||C.slate),fontSize:9}}>{AMBITIONS[a]||a}</span>; }
export function PhaseTag({ p }) { return <span style={{...s.tag(C.navy,C.navyP),fontSize:9}}>{p} {PHASE_META[p]?.label}</span>; }

// Evidenzkarte: drei Spalten mit den kritischen Annahmen
export function EvidenceMap({ v, compact }) {
  const ev = evidenceByDimension(v);
  if (compact) return (
    <div style={{display:'flex',gap:3}} title="Höchste Evidenz der kritischen Annahmen: D / F / V">
      {Object.keys(DIMENSIONS).map(d=>(
        <div key={d} style={{flex:1}}>
          <div style={{height:5,background:C.border,borderRadius:3,overflow:'hidden'}}><div style={{height:'100%',width:`${ev[d].max/4*100}%`,background:ev[d].refuted?C.coral:ev[d].max>=3?C.green:C.amber}}/></div>
          <div style={{fontSize:8,color:ev[d].refuted?C.coral:C.textSoft,textAlign:'center'}}>{d[0].toUpperCase()}{ev[d].refuted?' ✗':''}</div>
        </div>
      ))}
    </div>
  );
  return (
    <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10}}>
      {Object.entries(DIMENSIONS).map(([d,l])=>(
        <div key={d} style={{background:C.bg,borderRadius:8,padding:8}}>
          <div style={{fontSize:11,fontWeight:700,marginBottom:6}}>{l}</div>
          {ev[d].crit.length===0&&<div style={{fontSize:10,color:C.textSoft}}>Keine kritische Annahme.</div>}
          {ev[d].crit.map(a=>(
            <div key={a.id} style={{marginBottom:6}}>
              <div style={{fontSize:11,color:a.status==='widerlegt'?C.coral:C.text,textDecoration:a.status==='widerlegt'?'line-through':'none'}}>{a.text}</div>
              <div style={{display:'flex',gap:2,marginTop:2}}>{[1,2,3,4].map(n=><div key={n} style={{flex:1,height:6,borderRadius:2,background:n<=a.evidenceLevel?(a.status==='widerlegt'?C.coral:a.evidenceLevel>=3?C.green:C.amber):C.border}}/>)}</div>
              <div style={{fontSize:9,color:C.textSoft}}>Stufe {EVIDENCE_LEVELS[a.evidenceLevel]} · {a.status}{a.lastTestedAt?` · getestet ${formatShort(a.lastTestedAt)}`:''}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ══ TAB PIPELINE ═════════════════════════════════════════════════
export function PipelineView() {
  const B = useBoard();
  const [sub, setSub] = useState(B.subNav.pipeline || 'trichter');
  return (
    <div style={{padding:'16px 24px',maxWidth:1380,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12,flexWrap:'wrap'}}>
        <div style={{flex:1,minWidth:260}}>
          <div style={{fontSize:17,fontWeight:700,display:'flex',gap:8,alignItems:'center'}}>🧪 Innovationspipeline <UC uc="UC2"/></div>
          <div style={{fontSize:11,color:C.textMid}}>Explorations-Strang neben der Umsetzungskaskade: Phasen und Gates, dosierte Finanzierung, Evidenz statt Business Case, ehrenhaftes Beenden.</div>
        </div>
        <SegTabs value={sub} onChange={setSub} size={11} tabs={[['trichter','Trichter'],['portfolio','Portfolio'],['erkenntnisse','Erkenntnisse']]}/>
        <button onClick={()=>B.setModal({type:'venture',ventureId:null})} style={s.btn(C.navy)}>Vorhaben aufnehmen</button>
      </div>
      {sub==='trichter'&&<Funnel/>}
      {sub==='portfolio'&&<PortfolioPanel/>}
      {sub==='erkenntnisse'&&<Learnings/>}
    </div>
  );
}

function Funnel() {
  const B = useBoard();
  const [showClosed, setShowClosed] = useState(false);
  const act = B.ventures.filter(v => ['aktiv','gehalten'].includes(v.status) && (!B.persp.unitId || v.ownerUnit === B.persp.unitId));
  const closed = B.ventures.filter(v => ['beendet','umgewandelt'].includes(v.status));
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:8}}>
        {V_PHASES.map(p=>(
          <div key={p} style={{background:C.bg,borderRadius:8,padding:8,minHeight:200}}>
            <div style={{...s.caps,color:C.navy}}>{p} {PHASE_META[p].label}</div>
            <div style={{fontSize:9,color:C.textSoft,marginBottom:8}}>{PHASE_META[p].question}</div>
            {act.filter(v=>v.phase===p).map(v=><VentureCard key={v.id} v={v}/>)}
          </div>
        ))}
      </div>
      <div style={{marginTop:12}}>
        <button onClick={()=>setShowClosed(!showClosed)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'4px 10px',fontSize:11}}>{showClosed?'▾':'▸'} Beendet und umgewandelt ({closed.length})</button>
        {showClosed&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:8,marginTop:8}}>{closed.map(v=><VentureCard key={v.id} v={v}/>)}</div>}
      </div>
    </div>
  );
}

function VentureCard({ v }) {
  const B = useBoard();
  const g = gateFor(v);
  const open = g ? maturityChecks(v, g, B.pipeCtx).filter(c=>!c.ok) : [];
  const lm = leanMetrics(v, B.todayISO);
  const refuted = (v.assumptions||[]).some(a=>a.critical&&a.status==='widerlegt');
  return (
    <div onClick={()=>B.setModal({type:'venture',ventureId:v.id})} style={{...s.card(AMBITION_COLOR[v.ambition]),cursor:'pointer'}}>
      <div style={{display:'flex',gap:4,alignItems:'center',marginBottom:3,flexWrap:'wrap'}}>
        <AmbitionChip a={v.ambition}/><UnitChip id={v.ownerUnit} small/><span style={{fontSize:9,color:hf(v.hf).color,fontWeight:700}}>{hf(v.hf).short}</span>
        {v.pathType==='leicht'&&<span style={{...s.tag(C.slate,C.slateP),fontSize:8}}>leichter Pfad</span>}
        {v.status!=='aktiv'&&<span style={{...s.tag(v.status==='beendet'?C.violet:v.status==='umgewandelt'?C.navy:C.amber,C.bg),fontSize:8}}>{STATUS_LABEL[v.status]}{v.status==='gehalten'?` ${v.holdCount}×`:''}</span>}
      </div>
      <div style={{fontSize:11,fontWeight:600,lineHeight:1.35,marginBottom:5}}>{v.title}</div>
      <EvidenceMap v={v} compact/>
      {['aktiv','gehalten'].includes(v.status)&&<div style={{display:'flex',gap:4,alignItems:'center',marginTop:5,flexWrap:'wrap',fontSize:9}}>
        {g?<span style={{color:open.length?C.coral:C.green,fontWeight:700}}>{gateLabel(g,v).split(' ')[0]} {v.nextGateDue?formatShort(v.nextGateDue).slice(0,6):''}{open.length?` · ${open.length} Muss offen`:' · bereit'}</span>:<span style={{color:C.textSoft}}>kein Gate (leichter Pfad)</span>}
        <span title={`${lm.inPhase} von ${lm.norm} Tagen Richtwert`} style={{marginLeft:'auto',color:lm.overdue?C.coral:C.textSoft}}>⏱ {lm.inPhase}/{lm.norm} T.</span>
      </div>}
      {refuted&&['aktiv','gehalten'].includes(v.status)&&<div style={{fontSize:9,color:C.coral,fontWeight:700,marginTop:3}}>kritische Annahme widerlegt</div>}
      {v.status==='umgewandelt'&&<div style={{fontSize:9,color:C.navy,marginTop:3}}>→ Initiative {B.initiatives.find(i=>i.id===v.convertedToInitiativeId)?.title||v.convertedToInitiativeId}</div>}
    </div>
  );
}

// ══ PORTFOLIO-SICHT ══════════════════════════════════════════════
export function PortfolioPanel() {
  const B = useBoard();
  const b = portfolioBalance(B.ventures, B.pipelineSettings);
  const eb = explorationBudget(B.ventures, B.pipelineSettings, B.todayISO);
  const tp = throughput(B.ventures);
  const Bar = ({ k, val, tgt }) => (
    <div style={{display:'grid',gridTemplateColumns:'100px 1fr 90px',gap:8,alignItems:'center',marginBottom:4}}>
      <AmbitionChip a={k}/>
      <div style={{position:'relative',height:14,background:C.bg,borderRadius:4,border:`1px solid ${C.border}`}}>
        <div style={{height:'100%',width:`${val}%`,background:AMBITION_COLOR[k],borderRadius:3}}/>
        <div title={`Ziel ${tgt} %`} style={{position:'absolute',left:`${tgt}%`,top:-3,bottom:-3,width:2,background:C.text}}/>
      </div>
      <span style={{fontSize:11,fontWeight:700,color:Math.abs(val-tgt)>b.tolerance?C.coral:C.text}}>{val} % <span style={{fontWeight:400,color:C.textSoft}}>/ {tgt} %</span></span>
    </div>
  );
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
      <Panel title="Ambition: Ist gegen Ziel" sub={`Nach gebundenem Budget (${fmtNum(b.totalBudget)} kCHF freigegeben). Ziel ${b.target.kern}-${b.target.angrenzend}-${b.target.transformativ}, Toleranz ±${b.tolerance} Punkte.`} right={<UC uc="UC2"/>}>
        {Object.keys(AMBITIONS).map(k=><Bar key={k} k={k} val={b.byBudget[k]} tgt={b.target[k]}/>)}
        <div style={{fontSize:12,fontWeight:700,margin:'8px 0 4px'}}>Ist {b.byBudget.kern}-{b.byBudget.angrenzend}-{b.byBudget.transformativ} gegen Ziel {b.target.kern}-{b.target.angrenzend}-{b.target.transformativ}{b.deviation.length?<span style={{color:C.coral}}> · Abweichung bei {b.deviation.map(k=>AMBITIONS[k]).join(', ')}</span>:''}</div>
        <div style={{fontSize:11,color:C.textMid}}>Nach Anzahl ({b.count} aktive Vorhaben): {Object.keys(AMBITIONS).map(k=>`${AMBITIONS[k]} ${b.byCount[k]} %`).join(' · ')}</div>
        <div style={{fontSize:10,color:C.textSoft,marginTop:6}}>Hinweis: 70-20-10 ist ein Referenzwert aus Nagji und Tuff (HBR 2012) für grosse US-Unternehmen, keine Regel. Die Zielverteilung setzt die GL für die eigene Organisation (⚙ Admin › Pipeline).</div>
      </Panel>
      <Panel title="Geschütztes Explorationsbudget" sub="Reserve für P2 und P3, nicht durch Umsetzungsinitiativen beanspruchbar (letzte 12 Monate)" right={<UC uc="UC2"/>}>
        <ProgressBar pct={eb.pct} color={C.violet} height={12} label={`${fmtNum(eb.used)} von ${fmtNum(eb.reserve)} kCHF verbraucht · ${eb.pct} %`}/>
        <div style={{...s.caps,margin:'14px 0 6px'}}>Durchlaufzeit je Gate (Median, Tage)</div>
        <div style={{display:'flex',gap:12,fontSize:12}}>{Object.keys(GATE_META).map(g=><span key={g}><strong>{g}</strong> {tp.medianDays[g]??'–'}</span>)}</div>
        <div style={{...s.caps,margin:'14px 0 6px'}}>Beendet je Phase</div>
        <div style={{display:'flex',gap:12,fontSize:12}}>{V_PHASES.map(p=><span key={p}><strong>{p}</strong> {tp.endedByPhase[p]||0}</span>)}</div>
        <div style={{fontSize:10,color:C.textSoft,marginTop:4}}>Ein gesunder Trichter beendet früh, nicht spät.</div>
      </Panel>
    </div>
  );
}

function Learnings() {
  const B = useBoard();
  const [q, setQ] = useState('');
  const list = B.ventures.filter(v => ['beendet','umgewandelt'].includes(v.status) && v.learnings).filter(v => !q || JSON.stringify([v.title, v.learnings]).toLowerCase().includes(q.toLowerCase()));
  return (
    <Panel title="Erkenntnisse" sub="Learnings beendeter und umgewandelter Vorhaben, über Handlungsfelder hinweg durchsuchbar" right={<input placeholder="Suchen …" value={q} onChange={e=>setQ(e.target.value)} style={{...inp,width:240,padding:'4px 8px',fontSize:12}}/>}>
      {list.length===0&&<div style={{fontSize:12,color:C.textSoft}}>Keine Treffer.</div>}
      {list.map(v=>(
        <div key={v.id} style={{borderLeft:`3px solid ${v.status==='beendet'?C.violet:C.navy}`,padding:'6px 10px',marginBottom:8,background:C.bg,borderRadius:6}}>
          <div style={{fontSize:12,fontWeight:700}}>{v.title} <span style={{fontSize:10,color:C.textSoft,fontWeight:400}}>{STATUS_LABEL[v.status]} in {v.endedInPhase||v.phase} · {hf(v.hf).short} · {v.ownerUnit} · {formatShort(v.endedAt||v.convertedAt)}</span></div>
          <div style={{fontSize:11}}><strong>Bestätigt:</strong> {v.learnings.confirmed||'–'}</div>
          <div style={{fontSize:11}}><strong>Widerlegt:</strong> {v.learnings.refuted||'–'}</div>
          <div style={{fontSize:11}}><strong>Anders machen:</strong> {v.learnings.wouldDoDifferently||'–'}</div>
        </div>
      ))}
    </Panel>
  );
}

// ══ VORHABEN-DETAIL ══════════════════════════════════════════════
export function VentureDetail({ ventureId, onClose }) {
  const B = useBoard();
  const existing = B.ventures.find(v => v.id === ventureId);
  const [draftNew, setDraftNew] = useState(() => existing ? null : { id:`v${Date.now().toString(36)}`, title:'', hf:HFS[0]?.id, goalId:'', ownerUnit:B.persp.unitId || UNITS.find(u=>u.level===2)?.id, sponsor:'CEO', lead:'', ambition:'kern', phase:'P1', pathType:'voll', phaseSince:B.todayISO, plannedDevBudget:0, problem:'', solutionHypothesis:'', assumptions:[], capabilities:[], capacityNeeds:[], statements:[], gates:[], funding:[], nextGateDue:addDays(B.todayISO, 42), holdCount:0, postLaunch:{ kpis:[] }, learnings:{}, status:'aktiv', manualChecks:{} });
  const v = existing || draftNew;
  const up = (patch) => existing ? B.setVentures(p => p.map(x => x.id === v.id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)) : setDraftNew(x => ({ ...x, ...(typeof patch === 'function' ? patch(x) : patch) }));
  const g = gateFor(v);
  const checks = g ? maturityChecks(v, g, B.pipeCtx) : [];
  const lm = leanMetrics(v, B.todayISO);
  const reviewers = (B.pipeCtx.reviewers || {})[g] || [];
  const active = ['aktiv','gehalten'].includes(v.status);
  const setA = (id, patch) => up(x => ({ assumptions:x.assumptions.map(a => a.id === id ? { ...a, ...patch, lastTestedAt:('evidenceLevel' in patch || 'status' in patch) ? B.todayISO : a.lastTestedAt } : a) }));
  const setSt = (fn, patch) => up(x => { const old = (x.statements||[]).find(s2 => s2.gateId === g && s2.function === fn) || { gateId:g, function:fn, person:'', verdict:'ok', note:'', date:B.todayISO };
    return { statements:[...(x.statements||[]).filter(s2 => !(s2.gateId === g && s2.function === fn)), { ...old, ...patch, date:B.todayISO }] }; });
  const create = () => { if (!v.title.trim()) return; const nv = { ...v, pathType: isLight(v, B.pipelineSettings) ? 'leicht' : 'voll', phase: isLight(v, B.pipelineSettings) ? 'P2' : 'P1' }; B.setVentures(p => [...p, nv]); onClose(); };
  const sect = (t, children, right) => <div style={{marginBottom:14}}><div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}><div style={{...s.caps,flex:1}}>{t}</div>{right}</div>{children}</div>;
  return (
    <div>
      <div style={{display:'flex',gap:6,alignItems:'center',marginBottom:10,flexWrap:'wrap'}}>
        <PhaseTag p={v.phase}/><AmbitionChip a={v.ambition}/>{v.pathType==='leicht'&&<span style={s.tag(C.slate,C.slateP)}>leichter Pfad</span>}
        <span style={s.tag(C.textMid,C.bg)}>{STATUS_LABEL[v.status]}</span>
        {v.convertedToInitiativeId&&<span style={s.tag(C.navy,C.navyP)}>umgewandelt in Initiative {B.initiatives.find(i=>i.id===v.convertedToInitiativeId)?.title}</span>}
        <span style={{flex:1}}/>
        {existing&&active&&g&&<button onClick={()=>B.setModal({type:'gate',ventureId:v.id,gateId:g})} style={{...s.btn(C.navy),fontWeight:700}}>{gateLabel(g,v)} entscheiden →</button>}
        {existing&&active&&g&&<button disabled={checks.some(c=>!c.ok)} title={checks.some(c=>!c.ok)?'Ad-hoc-Gate erst, wenn alle Muss-Kriterien erfüllt sind':''} onClick={()=>B.openRun({type:'gate',date:B.todayISO,ventureId:v.id,gateId:g,unitId:null})} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),opacity:checks.some(c=>!c.ok)?.5:1}}>Ad-hoc-Gate beantragen</button>}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr',gap:8,marginBottom:10}}>
        <div><label style={s.label}>Vorhaben</label><input style={inp} value={v.title} onChange={e=>up({title:e.target.value})}/></div>
        <div><label style={s.label}>Handlungsfeld</label><select style={sel} value={v.hf} onChange={e=>up({hf:e.target.value})}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></div>
        <div><label style={s.label}>Einheit</label><select style={sel} value={v.ownerUnit} onChange={e=>up({ownerUnit:e.target.value})}>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id} · {u.name}</option>)}</select></div>
        <div><label style={s.label}>Ambition</label><select style={sel} value={v.ambition} onChange={e=>up({ambition:e.target.value})}>{Object.entries(AMBITIONS).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></div>
        <div><label style={s.label}>Jahresziel (optional)</label><select style={sel} value={v.goalId||''} onChange={e=>up({goalId:e.target.value})}><option value="">–</option>{B.goals.filter(x=>x.hf===v.hf).map(x=><option key={x.id} value={x.id}>{x.text.slice(0,50)}</option>)}</select></div>
        <div><label style={s.label}>Sponsor</label><select style={sel} value={v.sponsor||''} onChange={e=>up({sponsor:e.target.value})}><option value="">–</option>{PERSONS.filter(p=>p.gl).map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select></div>
        <div><label style={s.label}>Leitung</label><select style={sel} value={v.lead||''} onChange={e=>up({lead:e.target.value})}><option value="">–</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select></div>
        <div><label style={s.label}>Geplantes Entwicklungsbudget (kCHF)</label><input type="number" style={inp} value={v.plannedDevBudget||0} onChange={e=>up({plannedDevBudget:Number(e.target.value)||0})}/></div>
      </div>
      {!existing&&<div style={{fontSize:11,color:C.textMid,marginBottom:10}}>Pfad: {isLight(v, B.pipelineSettings)?'leichter Pfad (Kern unter Schwelle): Start in P2, G1 und G2 fallen zusammen, G4 entfällt, die Einheitsleitung entscheidet bis G3':'voller Pfad: Start in P1'}</div>}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:14}}>
        <div><label style={s.label}>Problem oder Chance (ein Satz)</label><textarea style={{...inp,minHeight:50}} value={v.problem} onChange={e=>up({problem:e.target.value})}/></div>
        <div><label style={s.label}>Lösungshypothese</label><textarea style={{...inp,minHeight:50}} value={v.solutionHypothesis} onChange={e=>up({solutionHypothesis:e.target.value})}/></div>
      </div>
      {!existing?<div style={{display:'flex',justifyContent:'flex-end'}}><button onClick={create} disabled={!v.title.trim()} style={s.btn(C.navy)}>Vorhaben aufnehmen →</button></div>:<>
      {sect('Evidenzkarte', <EvidenceMap v={v}/>)}
      {sect('Annahmen', <div>
        {(v.assumptions||[]).map(a=>(
          <div key={a.id} style={{display:'grid',gridTemplateColumns:'1fr 120px 60px 180px 110px 26px',gap:6,alignItems:'center',marginBottom:4}}>
            <input style={{...inp,fontSize:11,padding:'4px 6px'}} value={a.text} onChange={e=>setA(a.id,{text:e.target.value})}/>
            <select style={{...sel,fontSize:10,padding:'3px 4px'}} value={a.dimension} onChange={e=>setA(a.id,{dimension:e.target.value})}>{Object.keys(DIMENSIONS).map(d=><option key={d} value={d}>{d}</option>)}</select>
            <label style={{fontSize:10}}><input type="checkbox" checked={!!a.critical} onChange={e=>setA(a.id,{critical:e.target.checked})}/> krit.</label>
            <select style={{...sel,fontSize:10,padding:'3px 4px'}} value={a.evidenceLevel} onChange={e=>setA(a.id,{evidenceLevel:Number(e.target.value)})}>{EVIDENCE_LEVELS.map((l,i)=><option key={i} value={i}>{l}</option>)}</select>
            <select style={{...sel,fontSize:10,padding:'3px 4px',color:a.status==='widerlegt'?C.coral:a.status==='bestaetigt'?C.green:C.text}} value={a.status} onChange={e=>setA(a.id,{status:e.target.value})}><option value="offen">offen</option><option value="bestaetigt">bestätigt</option><option value="widerlegt">widerlegt</option></select>
            <button style={xBtn} onClick={()=>up(x=>({assumptions:x.assumptions.filter(y=>y.id!==a.id)}))}>×</button>
          </div>
        ))}
      </div>, <button onClick={()=>up(x=>({assumptions:[...(x.assumptions||[]),{id:`as${Date.now()}`,text:'',dimension:'desirability',critical:true,evidenceLevel:0,status:'offen',lastTestedAt:null,evidenceNote:''}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'2px 8px',fontSize:10}}>+ Annahme</button>)}
      {active&&g&&sect(`Nächstes Gate: ${gateLabel(g,v)} · fällig ${v.nextGateDue?formatShort(v.nextGateDue):'–'} · entscheidet ${INSTANCE_LABEL[gateInstance(v,g,B.competence)]}`, <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
        <div>
          <div style={{fontSize:11,fontWeight:700,marginBottom:4}}>Muss-Kriterien</div>
          {checks.map(c=><div key={c.id} style={{fontSize:11,display:'flex',gap:6,alignItems:'center',marginBottom:3,color:c.ok?C.green:C.coral}}>{c.ok?'✓':'✗'} <span style={{flex:1,color:C.text}}>{c.text}</span>{c.rule==='manuell'&&<input type="checkbox" checked={!!(v.manualChecks||{})[c.id]} onChange={e=>up(x=>({manualChecks:{...(x.manualChecks||{}),[c.id]:e.target.checked}}))}/>}{c.rule==='abhaengig'&&!c.ok&&<label style={{fontSize:10}}><input type="checkbox" checked={!!v.noDependencies} onChange={e=>up({noDependencies:e.target.checked})}/> keine nötig</label>}</div>)}
          <div style={{fontSize:11,fontWeight:700,margin:'10px 0 4px'}}>Scorecard-Vorschlag (1 bis 5)</div>
          {((B.pipeCtx.criteria||{})[g]?.value||[]).map(k=><div key={k} style={{display:'flex',gap:4,alignItems:'center',fontSize:10,marginBottom:2}}><span style={{flex:1}}>{VALUE_CRITERIA[k]}</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>up(x=>({scoreDraft:{...(x.scoreDraft||{}),[g]:{...((x.scoreDraft||{})[g]||{}),[k]:n}}}))} style={{width:18,height:18,borderRadius:3,border:`1px solid ${C.border}`,background:((v.scoreDraft||{})[g]||{})[k]===n?C.navy:C.surface,color:((v.scoreDraft||{})[g]||{})[k]===n?'white':C.textMid,fontSize:9,cursor:'pointer'}}>{n}</button>)}</div>)}
        </div>
        <div>
          <div style={{fontSize:11,fontWeight:700,marginBottom:4}}>Stellungnahmen der Pflichtprüfer {reviewers.length?'':'(keine für dieses Gate)'}</div>
          {reviewers.map(fn=>{ const st = (v.statements||[]).find(x=>x.gateId===g&&x.function===fn);
            return <div key={fn} style={{display:'grid',gridTemplateColumns:'150px 70px 120px 1fr',gap:4,alignItems:'center',marginBottom:3}}>
              <span style={{fontSize:11,color:st?C.text:C.coral,fontWeight:st?400:700}}>{fn}{st?'':' fehlt'}</span>
              <select style={{...sel,fontSize:10,padding:'2px 4px'}} value={st?.person||''} onChange={e=>setSt(fn,{person:e.target.value})}><option value="">–</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select>
              <select style={{...sel,fontSize:10,padding:'2px 4px'}} value={st?.verdict||''} onChange={e=>setSt(fn,{verdict:e.target.value})}><option value="" disabled>Urteil</option>{Object.entries(VERDICTS).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>
              <input placeholder="Notiz" style={{...inp,fontSize:10,padding:'2px 6px'}} defaultValue={st?.note||''} onBlur={e=>st&&setSt(fn,{note:e.target.value})}/>
            </div>; })}
          {g==='G3'&&<><div style={{fontSize:11,fontWeight:700,margin:'10px 0 4px'}}>Kapazitätsbedarf je Einheit (FTE, wird erst ab G3 gebunden)</div>
            {(v.capacityNeeds||[]).map((c,i)=><div key={i} style={{display:'flex',gap:4,marginBottom:3}}><select style={{...sel,width:90,fontSize:11,padding:'2px 4px'}} value={c.unitId} onChange={e=>up(x=>({capacityNeeds:x.capacityNeeds.map((y,j)=>j===i?{...y,unitId:e.target.value}:y)}))}>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select><input type="number" step="0.1" style={{...inp,width:70,fontSize:11,padding:'2px 4px'}} value={c.fte} onChange={e=>up(x=>({capacityNeeds:x.capacityNeeds.map((y,j)=>j===i?{...y,fte:Number(e.target.value)}:y)}))}/><button style={xBtn} onClick={()=>up(x=>({capacityNeeds:x.capacityNeeds.filter((_,j)=>j!==i)}))}>×</button></div>)}
            <button onClick={()=>up(x=>({capacityNeeds:[...(x.capacityNeeds||[]),{unitId:'NE',fte:0.5}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'2px 8px',fontSize:10}}>+ Einheit</button>
            <div style={{fontSize:11,fontWeight:700,margin:'10px 0 4px'}}>Wirtschaftlichkeit (Grössenordnung)</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 90px 1fr',gap:4}}><input placeholder="Deckungsbeitrag" style={{...inp,fontSize:11,padding:'3px 6px'}} value={v.economics?.db||''} onChange={e=>up(x=>({economics:{...(x.economics||{}),db:e.target.value}}))}/><input type="number" placeholder="Invest." style={{...inp,fontSize:11,padding:'3px 6px'}} value={v.economics?.investment||''} onChange={e=>up(x=>({economics:{...(x.economics||{}),investment:Number(e.target.value)}}))}/><input placeholder="Amortisation" style={{...inp,fontSize:11,padding:'3px 6px'}} value={v.economics?.payback||''} onChange={e=>up(x=>({economics:{...(x.economics||{}),payback:e.target.value}}))}/></div>
          </>}
        </div>
      </div>)}
      {sect('Lernkennzahlen', <div style={{display:'flex',gap:16,fontSize:12,flexWrap:'wrap'}}>
        <span>Kritische Annahmen <strong>{lm.critical}</strong>, davon mit Evidenz ab Stufe 3 <strong>{lm.critical3}</strong></span>
        <span>Letzter Test vor <strong>{lm.daysSinceTest??'–'}</strong> Tagen</span>
        <span>Budget <strong>{fmtNum(lm.spent)}</strong> von <strong>{fmtNum(lm.approved)}</strong> kCHF</span>
        <span style={{color:lm.overdue?C.coral:C.text}}>In Phase seit <strong>{lm.inPhase}</strong> Tagen (Richtwert {lm.norm})</span>
      </div>)}
      {v.phase==='P5'&&sect('Post-Launch-KPIs', <div>{(v.postLaunch?.kpis||[]).map((k,i)=><div key={i} style={{fontSize:12,color:k.actual!=null&&k.actual<k.target?C.coral:C.text}}>{k.period}: {k.label} {k.actual??'–'} (Ziel {k.target})</div>)}</div>)}
      {sect('Finanzierung je Phase', <div style={{fontSize:12}}>{(v.funding||[]).map((f,i)=><div key={i}>{f.phase} {PHASE_META[f.phase]?.label}: {fmtNum(f.approved)} kCHF freigegeben, {fmtNum(f.spent)} verbraucht{f.at?` · ${formatShort(f.at)}`:''}</div>)}{(v.funding||[]).length===0&&<span style={{color:C.textSoft}}>Noch keine Freigabe (Eigenzeit).</span>}</div>)}
      {sect('Gate-Historie', <div>{(v.gates||[]).slice().reverse().map((x,i)=><div key={i} style={{fontSize:12,marginBottom:3}}><strong>{x.gateId}</strong> {formatShort(x.date)}: <span style={{color:GATE_DECISIONS[x.decision]?.color,fontWeight:700}}>{GATE_DECISIONS[x.decision]?.label}</span>{Object.keys(x.score||{}).length?` · Score Ø ${(Object.values(x.score).reduce((a,b)=>a+b,0)/Object.values(x.score).length).toFixed(1)}`:''}{x.note?` · ${x.note}`:''}{(x.reviewerStatements||[]).length?` · ${x.reviewerStatements.length} Stellungnahmen`:''}{(x.overrides||[]).length?<span style={{color:C.amber}}> · übersteuert: {x.overrides.join(', ')}</span>:''}</div>)}{(v.gates||[]).length===0&&<span style={{fontSize:12,color:C.textSoft}}>Noch kein Gate.</span>}</div>)}
      {(v.status==='beendet'||v.status==='umgewandelt')&&sect('Was wir gelernt haben', <div style={{fontSize:12}}><div><strong>Bestätigt:</strong> {v.learnings?.confirmed}</div><div><strong>Widerlegt:</strong> {v.learnings?.refuted}</div><div><strong>Anders machen:</strong> {v.learnings?.wouldDoDifferently}</div></div>)}
      <ItemDepsSection itemId={v.id}/>
      </>}
    </div>
  );
}

// ══ GATE-ENTSCHEID (Vorlage, Kompetenzprüfung, Protokoll) ════════
export function GateForm({ ventureId, gateId, presetDecision, session, onDone, needId, instanceOverride }) {
  const B = useBoard();
  const v = B.ventures.find(x => x.id === ventureId);
  const g = gateId || (v && gateFor(v));
  const checks = v && g ? maturityChecks(v, g, B.pipeCtx) : [];
  const opts = v && g ? allowedDecisions(v, g) : [];
  const valueKeys = ((B.pipeCtx.criteria || {})[g]?.value) || [];
  const [f, setF] = useState(() => ({ decision: opts.includes(presetDecision) ? presetDecision : opts[0], score:{ ...((v?.scoreDraft || {})[g] || {}) }, budget:'', nextGateDue:addDays(B.todayISO, 90), note:'', learnings:{ confirmed:'', refuted:'', wouldDoDifferently:'' }, overrides:[] }));
  if (!v || !g) return <div>Kein offenes Gate.</div>;
  const up = (p) => setF(x => ({ ...x, ...p }));
  const required = gateInstance(v, g, B.competence);
  const instance = instanceOverride ? instanceOverride : session ? (session.type === 'gate' ? (session.instance || required) : SESSION_INSTANCE[session.type]) : (B.persp.mode === 'unit' ? 'EINHEIT' : 'GL');
  const competent = INSTANCES.indexOf(instance) >= INSTANCES.indexOf(required);
  const open = checks.filter(c => !c.ok);
  const blocked = open.some(c => !f.overrides.includes(c.id));
  const needLearn = f.decision === 'beenden';
  const okLearn = !needLearn || learningsValid(f.learnings);
  const okBack = f.decision !== 'zurueck' || f.note.trim();
  const canSave = (!blocked || !competent) && okLearn && okBack;
  const scoreVals = Object.values(f.score).filter(Boolean);
  const save = () => { if (!canSave) return; B.applyGate(v.id, g, f.decision, { ...f, overrides:f.overrides.map(id => checks.find(c => c.id === id)?.text || id), needId }, session, instance, { ok:competent, required }); onDone?.(); };
  return (
    <div>
      <div style={{background:C.navyP,borderRadius:8,padding:'8px 12px',marginBottom:12,fontSize:12}}>
        <div style={{fontWeight:700}}>{gateLabel(g, v)}: {v.title}</div>
        <div style={{fontSize:10,color:C.textMid}}>{v.phase} {PHASE_META[v.phase].label} → {GATE_META[g].to ? `${GATE_META[g].to} ${PHASE_META[GATE_META[g].to]?.label}` : 'Skalierung oder Rückbau'} · gibt frei: {GATE_META[g].releases} · <UC uc="UC2"/> <UC uc="UC5"/></div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
        <div>
          <div style={{...s.caps,marginBottom:4}}>Reifekriterien (Muss)</div>
          {checks.map(c=>(
            <div key={c.id} style={{display:'flex',gap:6,alignItems:'center',fontSize:11,marginBottom:3}}>
              <span style={{color:c.ok?C.green:C.coral}}>{c.ok?'✓':'✗'}</span><span style={{flex:1}}>{c.text}</span>
              {!c.ok&&competent&&<label title="Übersteuerung wird im Protokoll festgehalten" style={{fontSize:10,color:C.amber}}><input type="checkbox" checked={f.overrides.includes(c.id)} onChange={e=>up({overrides:e.target.checked?[...f.overrides,c.id]:f.overrides.filter(x=>x!==c.id)})}/> übersteuern</label>}
            </div>
          ))}
          {blocked&&competent&&<div style={{fontSize:11,color:C.coral,margin:'4px 0'}}>Gate blockiert: offenes Muss-Kriterium. Übersteuern nur protokolliert durch die zuständige Instanz.</div>}
          <div style={{...s.caps,margin:'12px 0 4px'}}>Wertkriterien (Scorecard 1 bis 5) {scoreVals.length?`· Ø ${(scoreVals.reduce((a,b)=>a+b,0)/scoreVals.length).toFixed(1)}`:''}</div>
          {valueKeys.map(k=><div key={k} style={{display:'flex',gap:4,alignItems:'center',fontSize:11,marginBottom:2}}><span style={{flex:1}}>{VALUE_CRITERIA[k]}</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>up({score:{...f.score,[k]:n}})} style={{width:20,height:20,borderRadius:3,border:`1px solid ${C.border}`,background:f.score[k]===n?C.navy:C.surface,color:f.score[k]===n?'white':C.textMid,fontSize:10,cursor:'pointer'}}>{n}</button>)}</div>)}
          <div style={{fontSize:10,color:C.textSoft}}>Entscheidungshilfe, kein Automat: Die Instanz entscheidet.</div>
          <div style={{...s.caps,margin:'12px 0 4px'}}>Evidenz</div>
          <EvidenceMap v={v} compact/>
        </div>
        <div>
          <div style={{...s.caps,marginBottom:4}}>Entscheid (genau einer)</div>
          {Object.entries(GATE_DECISIONS).map(([k,d])=>{ const allowed = opts.includes(k);
            return <label key={k} style={{display:'block',fontSize:12,marginBottom:3,color:allowed?C.text:C.textSoft}}><input type="radio" disabled={!allowed} checked={f.decision===k} onChange={()=>up({decision:k})}/> <strong style={{color:allowed?d.color:C.textSoft}}>{d.label}</strong>
              {k==='halten'&&!allowed&&' (bereits zweimal gehalten)'}{k==='umwandeln'&&!allowed&&' (nur an G3 oder G5)'}{k==='zurueck'&&' – eine Phase zurück, kein Scheitern'}{k==='beenden'&&' – ehrenhafter Ausstieg'}</label>; })}
          {f.decision==='weiter'&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginTop:6}}><div><label style={s.label}>Freigabe nächste Phase (kCHF)</label><input type="number" style={inp} value={f.budget} onChange={e=>up({budget:e.target.value})}/></div><div><label style={s.label}>Nächstes Gate</label><input type="date" style={inp} value={f.nextGateDue} onChange={e=>up({nextGateDue:e.target.value})}/></div></div>}
          {['zurueck','halten'].includes(f.decision)&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginTop:6}}><div><label style={s.label}>{f.decision==='halten'?'Wiedervorlage':'Nächstes Gate'}</label><input type="date" style={inp} value={f.nextGateDue} onChange={e=>up({nextGateDue:e.target.value})}/></div></div>}
          {f.decision==='umwandeln'&&<div style={{marginTop:6}}><label style={s.label}>Budget der Initiative (kCHF)</label><input type="number" style={inp} value={f.budget} onChange={e=>up({budget:e.target.value})}/><div style={{fontSize:10,color:C.textSoft}}>Wird Initiative in der Umsetzungskaskade der Einheit {v.ownerUnit}, mit Rückverweis.</div></div>}
          <div style={{marginTop:6}}><label style={s.label}>{f.decision==='zurueck'?'Grund und neue Annahme *':'Begründung'}</label><textarea style={{...inp,minHeight:44,fontSize:12}} value={f.note} onChange={e=>up({note:e.target.value})}/></div>
          {(needLearn||f.decision==='umwandeln')&&<div style={{marginTop:6}}>
            <div style={{fontSize:11,fontWeight:700,marginBottom:3}}>Was wir gelernt haben{needLearn?' (Pflicht)':''}</div>
            {[['confirmed','Bestätigte Annahmen'],['refuted','Widerlegte Annahmen'],['wouldDoDifferently','Was wir anders machen würden']].map(([k,l])=><textarea key={k} placeholder={l} style={{...inp,minHeight:34,fontSize:11,marginBottom:4}} value={f.learnings[k]} onChange={e=>up({learnings:{...f.learnings,[k]:e.target.value}})}/>)}
          </div>}
          <div style={{fontSize:11,padding:'6px 10px',borderRadius:6,background:competent?C.greenP:C.amberP,color:competent?C.green:C.amber,fontWeight:600,margin:'8px 0'}}>
            {competent?`✓ Kompetenz: ${INSTANCE_LABEL[instance]} (zuständig ${INSTANCE_LABEL[required]})`:`Ausserhalb der Kompetenz von ${INSTANCE_LABEL[instance]}: wird Vorlage an ${INSTANCE_LABEL[required]}`}
          </div>
          <div style={{display:'flex',justifyContent:'flex-end'}}>
            <button onClick={save} disabled={!canSave} style={{...s.btn(canSave?(competent?C.navy:C.amber):C.border),fontWeight:700,opacity:canSave?1:.5}}>{competent?`${GATE_DECISIONS[f.decision]?.label} beschliessen`:`Vorlegen an ${INSTANCE_LABEL[required]}`} →</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══ Schritt «Gates» im Durchführungsmodus ════════════════════════
export function GatesStep({ session }) {
  const B = useBoard();
  const [open, setOpen] = useState(null);
  const gates = session.type === 'quarterly' ? ['G2', 'G4'] : session.type === 'halfyear' ? ['G3', 'G5'] : session.type === 'annual' ? ['G3', 'G5'] : ['G4'];
  const horizon = session.type === 'monthly' ? addDays(B.todayISO, 30) : addDays(session.date, 45);
  const due = B.ventures.filter(v => ['aktiv','gehalten'].includes(v.status) && gates.includes(gateFor(v)) && v.pathType !== 'leicht' && (!v.nextGateDue || v.nextGateDue <= horizon));
  const resubmit = session.type === 'monthly' ? B.ventures.filter(v => v.status === 'gehalten' && v.nextGateDue && v.nextGateDue <= horizon && !due.includes(v)) : [];
  const light = session.type === 'quarterly' ? B.decisions.filter(d => d.type === 'gate' && d.decidedBy === 'EINHEIT' && d.date >= addDays(B.todayISO, -92)) : [];
  const own = B.decisions.filter(d => d.sessionId === session.id && d.type === 'gate');
  const rows = [...due, ...resubmit];
  return (
    <div style={{display:'grid',gridTemplateColumns:open?'380px 1fr':'1fr',gap:14}}>
      <Panel title={`Gates in diesem Format: ${gates.join(', ')}`} sub="Jeder Gate-Entscheid ist ein Beschluss mit Vorlage und Kompetenzprüfung" right={<span><UC uc="UC2"/> <UC uc="UC5"/></span>}>
        {rows.length===0&&<div style={{fontSize:12,color:C.textSoft}}>Kein Gate fällig.</div>}
        {rows.map(v=>{ const g = gateFor(v); const o = maturityChecks(v, g, B.pipeCtx).filter(c=>!c.ok);
          return <div key={v.id} onClick={()=>setOpen(v.id)} style={{padding:'6px 8px',border:`1px solid ${open===v.id?C.navy:C.border}`,borderRadius:6,marginBottom:4,cursor:'pointer',background:open===v.id?C.navyP:C.surface}}>
            <div style={{fontSize:12,fontWeight:600}}>{gateLabel(g,v)} · {v.title}</div>
            <div style={{fontSize:10,color:o.length?C.coral:C.green}}>{v.status==='gehalten'?`Wiedervorlage (${v.holdCount}× gehalten) · `:''}{o.length?`${o.length} Muss-Kriterium offen`:'alle Muss-Kriterien erfüllt'} · fällig {formatShort(v.nextGateDue)}</div>
          </div>; })}
        {light.length>0&&<><div style={{...s.caps,margin:'10px 0 4px'}}>Leichte Pfade zur Kenntnis</div>{light.map(d=><div key={d.id} style={{fontSize:11}}>{formatShort(d.date)} {d.decisionText} ({d.unitId})</div>)}</>}
        <div style={{...s.caps,margin:'10px 0 4px'}}>Gate-Beschlüsse dieser Session ({own.length})</div>
        {own.map(d=><div key={d.id} style={{fontSize:11}}>{d.kind==='vorlage_an'?`➜ Vorlage an ${d.forwardedTo}: `:'✓ '}{d.decisionText}</div>)}
      </Panel>
      {open&&<Panel title="Gate-Vorlage"><GateForm key={open} ventureId={open} session={session} onDone={()=>setOpen(null)}/></Panel>}
    </div>
  );
}

// ══ Exploration je Handlungsfeld (Ausrichtung) ═══════════════════
export function ExplorationStrand() {
  const B = useBoard();
  return (
    <div>{HFS.map(h=>{ const l = B.ventures.filter(v=>v.hf===h.id&&['aktiv','gehalten'].includes(v.status));
      return <div key={h.id} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 8px',borderLeft:`3px solid ${h.color}`,background:h.pale,borderRadius:4,marginBottom:4,flexWrap:'wrap'}}>
        <strong style={{color:h.color,width:220,fontSize:12}}>{h.label}</strong>
        {l.length===0&&<span style={{fontSize:11,color:C.textSoft}}>keine Exploration</span>}
        {l.map(v=><span key={v.id} onClick={()=>B.setModal({type:'venture',ventureId:v.id})} style={{cursor:'pointer',fontSize:11,display:'inline-flex',gap:3,alignItems:'center',background:'white',borderRadius:5,padding:'2px 6px',border:`1px solid ${C.border}`}}><PhaseTag p={v.phase}/> {v.title}</span>)}
      </div>; })}
    </div>
  );
}

// ══ Post-Launch im Cockpit ═══════════════════════════════════════
export function PostLaunchBlock() {
  const B = useBoard();
  const l = B.ventures.filter(v => (v.phase === 'P5' || v.status === 'umgewandelt') && (v.postLaunch?.kpis || []).length);
  if (!l.length) return null;
  return (
    <div style={{...s.section,padding:'10px 14px',marginBottom:14}}>
      <div style={{fontSize:13,fontWeight:700,marginBottom:6}}>Post-Launch aus der Pipeline</div>
      {l.map(v=>{ const k = v.postLaunch.kpis.at(-1); const below = k.actual != null && k.actual < k.target;
        return <div key={v.id} style={{display:'flex',gap:8,fontSize:12,alignItems:'center',marginBottom:3}}><span style={{flex:1}}>{v.title}{v.status==='umgewandelt'?' (Initiative)':''}</span><span>{k.label}: <strong style={{color:below?C.coral:C.green}}>{k.actual}</strong> / Ziel {k.target} · {k.period}</span></div>; })}
    </div>
  );
}

// ══ Admin: Pipeline ══════════════════════════════════════════════
export function PipelineAdmin({ draft, setDraft }) {
  const p = draft;
  const set = (patch) => setDraft(x => ({ ...x, ...patch }));
  const setCrit = (g, patch) => set({ criteria:{ ...p.criteria, [g]:{ ...p.criteria[g], ...patch } } });
  return (
    <div>
      <div style={{fontSize:12,color:C.textMid,marginBottom:10}}>Zielverteilung der Ambition, geschütztes Explorationsbudget, Schwelle für den leichten Pfad, Kriterien und Pflichtprüfer je Gate.</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:8,marginBottom:6}}>
        {Object.keys(AMBITIONS).map(k=><div key={k}><label style={s.label}>Ziel {AMBITIONS[k]} %</label><input type="number" style={inp} value={p.target[k]} onChange={e=>set({target:{...p.target,[k]:Number(e.target.value)||0}})}/></div>)}
        <div><label style={s.label}>Toleranz ± Punkte</label><input type="number" style={inp} value={p.tolerance} onChange={e=>set({tolerance:Number(e.target.value)||0})}/></div>
        <div><label style={s.label}>Explorationsreserve kCHF</label><input type="number" style={inp} value={p.reserve} onChange={e=>set({reserve:Number(e.target.value)||0})}/></div>
        <div><label style={s.label}>Leichter Pfad unter kCHF</label><input type="number" style={inp} value={p.lightThreshold} onChange={e=>set({lightThreshold:Number(e.target.value)||0})}/></div>
      </div>
      <div style={{fontSize:10,color:C.textSoft,marginBottom:12}}>Referenz 70-20-10 nach Nagji und Tuff (HBR 2012), Stichprobe grosser US-Unternehmen. Für ein regionales EVU ist ein höherer Kernanteil plausibel; die GL setzt die Verteilung bewusst und prüft sie halbjährlich.</div>
      {Object.keys(GATE_META).map(g=>(
        <div key={g} style={{border:`1px solid ${C.border}`,borderRadius:8,padding:8,marginBottom:8}}>
          <div style={{fontSize:12,fontWeight:700,marginBottom:4}}>{g} {GATE_META[g].label}</div>
          {(p.criteria[g]?.must||[]).map((c,i)=>(
            <div key={c.id} style={{display:'flex',gap:6,marginBottom:3}}>
              <select style={{...sel,width:220,fontSize:11,padding:'3px 6px'}} value={c.rule} onChange={e=>setCrit(g,{must:p.criteria[g].must.map((x,j)=>j===i?{...x,rule:e.target.value}:x)})}>{Object.entries(RULE_LABELS).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>
              {c.rule==='manuell'&&<input style={{...inp,fontSize:11,padding:'3px 6px'}} value={c.text||''} placeholder="Text des manuellen Kriteriums" onChange={e=>setCrit(g,{must:p.criteria[g].must.map((x,j)=>j===i?{...x,text:e.target.value}:x)})}/>}
              <button style={xBtn} onClick={()=>setCrit(g,{must:p.criteria[g].must.filter((_,j)=>j!==i)})}>×</button>
            </div>
          ))}
          <button onClick={()=>setCrit(g,{must:[...(p.criteria[g]?.must||[]),{id:`${g.toLowerCase()}${Date.now().toString(36)}`,rule:'manuell',text:''}]})} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'2px 8px',fontSize:10}}>+ Muss-Kriterium</button>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',fontSize:10,margin:'6px 0'}}>Wertkriterien: {Object.entries(VALUE_CRITERIA).map(([k,l])=><label key={k}><input type="checkbox" checked={(p.criteria[g]?.value||[]).includes(k)} onChange={e=>setCrit(g,{value:e.target.checked?[...(p.criteria[g]?.value||[]),k]:(p.criteria[g]?.value||[]).filter(x=>x!==k)})}/> {l}</label>)}</div>
          <div style={{display:'flex',gap:6,alignItems:'center'}}><span style={{fontSize:11}}>Pflichtprüfer:</span><input style={{...inp,fontSize:11,padding:'3px 6px'}} value={(p.reviewers[g]||[]).join(', ')} onChange={e=>set({reviewers:{...p.reviewers,[g]:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)}})} placeholder="z. B. Betrieb, Recht"/></div>
        </div>
      ))}
    </div>
  );
}
const RULE_LABELS = { problem:'Problem formuliert', hf:'Handlungsfeld', sponsor:'Sponsor', ambition:'Ambition', annahmen:'Kernannahmen gelistet', hypothese:'Lösungshypothese', evidenz3:'Evidenz Stufe 3 je Dimension', pruefer:'Stellungnahmen Pflichtprüfer', kapazitaet:'Kapazitätsbedarf beziffert', abhaengig:'Abhängigkeiten erfasst', wirtschaft:'Wirtschaftlichkeit grob', postlaunch:'Post-Launch zwei Perioden', manuell:'manuelles Kriterium' };

