import { useState } from 'react';
import { C, s } from './theme.js';
import { UNITS, HFS, CAPABILITIES, PORTFOLIO_DECISIONS, unit, hf, unitsL2, glUnitId, boardColDef } from './org.js';
import { FORMAT_META, formatTitle, formatGremium } from './cadence.js';
import { addDays, formatShort, formatDate, monthOf, MONTH_SHORT, addMonths, makeISO, yearOf, monthKey, quarterLabel } from './config.js';
import { fmtNum } from './kpis.js';
import { initiativeProgress, hfProgress, goalProgress } from './rollup.js';
import { unitLoad, periodKey, pruefauftraege, DEP_TYPES } from './deps.js';
import { USE_CASES, PHASE_LABEL, phaseLabel, FORMAT_FLOWS, prepSummary, cycleEvents, nextFormat, daysUntil, sessionKey, sessionOutputs,
  INSTANCES, INSTANCE_LABEL, DECISION_TYPES, checkCompetence, competenceText, competenceLimits, requiredInstance, autonomyOf, ascentHint, EXPERT_DECISION_TYPES, SESSION_INSTANCE, TSREVIEW_META, TS_PHASE_DAYS } from './process.js';
import { iniMode } from './balance.js';
import { bottleneckOf } from './engpass.js';
import { MilestoneReviewStep, AnnualGoalsStep, BottleneckStep, PulseStep, NoListStep, HorizonReviewStep, ServesLine, BlockerStep } from './MainViews.jsx';
import { useBoard } from './ctx.js';
import { Panel, SegTabs, ProgressBar, PersonAvatar, IniStatusBadge } from './ui.jsx';
import { UnitChip, DependencyMatrix, DepAgendaPanel, UnitLoadPanel, CapacityConflicts, CapabilityHeatmap, DepList, TeilstrategienOverview, UnitView, useOpenItem } from './LevelViews.jsx';
import { buildBoardReport } from './report.js';
import { GatesStep, GateForm, PortfolioPanel, ExplorationStrand } from './PipelineViews.jsx';

const inp = { ...s.input, marginBottom:0 };
const sel = { ...inp, cursor:'pointer' };
export const PHASE_COLOR = { vorbereiten:'#5B7A99', beurteilen:'#7A68A6', ableiten:'#2F8F8A', abgeschlossen:'#8A9AAA' };
const GATE_FMT = { label:'Gate-Sitzung', icon:'🧪', question:'Weiter, zurück, halten, beenden oder umwandeln?' };
const fmeta = (t) => t === 'tsreview' ? { ...TSREVIEW_META, color:C.green, pale:C.greenP } : t === 'gate' ? { ...GATE_FMT, color:C.violet, pale:C.violetP } : FORMAT_META[t] || {};
const ftitle = (t) => t === 'tsreview' ? TSREVIEW_META.label : t === 'gate' ? GATE_FMT.label : formatTitle(t);

// ══ KLEINE BAUSTEINE ═════════════════════════════════════════════
export function UCChip({ uc, long }) {
  const B = useBoard();
  if (!uc || !B?.expert) return null;
  return <span title={`${uc} ${USE_CASES[uc].label}`} style={{...s.tag(C.slate,C.slateP),fontSize:9,whiteSpace:'nowrap'}}>{uc}{long?` · ${USE_CASES[uc].short}`:''}</span>;
}
export function PhaseChip({ phase, format }) {
  const c = PHASE_COLOR[phase] || C.textSoft;
  return <span style={{...s.tag(c,`${c}1A`),fontSize:9}}>{phaseLabel(phase, format)}</span>;
}
function Head({ title, sub, uc, right }) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12,flexWrap:'wrap'}}>
      <div style={{flex:1,minWidth:260}}>
        <div style={{fontSize:17,fontWeight:700,display:'flex',gap:8,alignItems:'center'}}>{title} {[].concat(uc||[]).map(u=><UCChip key={u} uc={u} long/>)}</div>
        {sub&&<div style={{fontSize:11,color:C.textMid,marginTop:2}}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}
export const dueLabel = (n) => n < 0 ? `überfällig seit ${-n} T.` : n === 0 ? 'heute' : `in ${n} Tagen`;
const ageLabel = (n) => n === 0 ? 'heute' : n === 1 ? 'seit 1 Tag' : `seit ${n} Tagen`;

// ══ ZYKLUS-BAND (Zone 1) ═════════════════════════════════════════
export function CycleBand({ compact }) {
  const B = useBoard();
  const units = unitsL2().map(u => u.id);
  const start = makeISO(yearOf(B.todayISO), monthOf(B.todayISO), 1);
  const months = Array.from({length:12},(_,i)=>addMonths(start,i));
  const ev = cycleEvents(B.cadence, B.todayISO, 12, units);
  const next = nextFormat(B.cadence, B.todayISO, B.persp, units, B.isDone);
  const sessOf = (e) => B.sessions.find(x => x.key === (e.type === 'tsreview' ? sessionKey('tsreview', e.date, e.unitId) : sessionKey(e.type, e.date)));
  const pos = (iso) => { const i = months.findIndex(m => monthKey(m) === monthKey(iso)); return i < 0 ? null : (i + (Number(iso.slice(8,10)) - 1) / 31) / 12 * 100; };
  const lanes = [['annual','halfyear','quarterly'],['tsreview','tsphase'],['monthly']];
  return (
    <div style={{position:'relative'}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',borderBottom:`1px solid ${C.border}`,marginBottom:6}}>
        {months.map(m=><div key={m} style={{fontSize:10,fontWeight:700,color:monthKey(m)===monthKey(B.todayISO)?C.coral:C.textSoft,padding:'2px 4px'}}>{MONTH_SHORT[monthOf(m)-1]} {String(yearOf(m)).slice(2)}</div>)}
      </div>
      <div style={{position:'relative',height:compact?92:118}}>
        <div style={{position:'absolute',left:`${pos(B.todayISO)}%`,top:0,bottom:0,width:2,background:C.coral,zIndex:2}} title={`Heute ${formatShort(B.todayISO)}`}/>
        {ev.map(e=>{
          const x = pos(e.date); if (x == null) return null;
          const lane = lanes.findIndex(l=>l.includes(e.type));
          const top = lane * (compact?30:38) + 4;
          if (e.type === 'tsphase') {
            const x2 = pos(e.end) ?? 100;
            return <div key={e.key} title="Teilstrategie-Phase: Bereiche überarbeiten ihre Teilstrategien" style={{position:'absolute',left:`${x}%`,width:`${Math.max(2,x2-x)}%`,top,height:24,background:C.greenP,border:`1px dashed ${C.green}`,borderRadius:6,fontSize:9,color:C.green,fontWeight:700,padding:'4px 6px',overflow:'hidden',whiteSpace:'nowrap'}}>🧩 Teilstrategie-Phase</div>;
          }
          const m = fmeta(e.type); const isNext = next && next.date === e.date && next.type === e.type; const sess = sessOf(e); const past = e.date < B.todayISO;
          if (e.type === 'tsreview' && e.unitId !== units[0]) return null;
          return (
            <button key={e.key} onClick={()=>B.openStation(e)} title={`${ftitle(e.type)} · ${formatDate(e.date)}${sess?` · ${PHASE_LABEL[sess.phase]}`:''}`}
              style={{position:'absolute',left:`calc(${x}% - 4px)`,top,height:compact?24:30,padding:'2px 7px',borderRadius:6,border:`${isNext?2:1}px solid ${m.color}`,background:isNext?m.color:past?C.bg:m.pale,color:isNext?'white':past?C.textSoft:m.color,fontSize:9,fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',fontFamily:'inherit',zIndex:isNext?3:1,boxShadow:isNext?'0 2px 8px rgba(0,0,0,.18)':'none'}}>
              {m.icon} {e.type==='tsreview'?'TS-Reviews':m.short}{sess?` · ${PHASE_LABEL[sess.phase]}`:''}{isNext?` · ${dueLabel(daysUntil(B.todayISO,e.date))}`:''}
            </button>
          );
        })}
      </div>
      <div style={{fontSize:10,color:C.textSoft}}>Weekly jede Woche · roter Strich = heute · Klick auf eine Station bereitet das Format vor</div>
    </div>
  );
}

// ══ CHECKLISTE (Phase Vorbereiten) ═══════════════════════════════
export function PrepChecklist({ checks, overrides = [], onOverride, compact }) {
  const B = useBoard();
  const sum = prepSummary(checks, overrides);
  const color = { erledigt:C.green, offen:C.amber, kritisch:C.coral };
  return (
    <div>
      {!compact&&<div style={{fontSize:12,marginBottom:8}}><strong>{sum.done} von {sum.total}</strong> erledigt{sum.critical?<span style={{color:C.coral,fontWeight:700}}> · {sum.critical} kritisch</span>:''}</div>}
      {checks.map(c=>{
        const ov = overrides.find(o=>o.checkId===c.id);
        return (
          <div key={c.id} style={{display:'flex',gap:8,alignItems:'center',padding:'6px 8px',borderRadius:6,marginBottom:4,background:c.status==='kritisch'&&!ov?C.coralP:C.bg,border:`1px solid ${c.status==='kritisch'&&!ov?`${C.coral}55`:C.border}`}}>
            <span style={{fontSize:13,color:color[c.status]}}>{c.status==='erledigt'?'✓':c.status==='kritisch'?'!':'○'}</span>
            <span style={{flex:1,fontSize:12,textDecoration:c.status==='erledigt'?'line-through':'none',color:c.status==='erledigt'?C.textSoft:C.text}}>{c.text}</span>
            {ov&&<span style={{...s.tag(C.amber,C.amberP)}}>übersteuert {formatShort(ov.at)}</span>}
            <UnitChip id={c.ownerUnit} small/>
            {c.status!=='erledigt'&&c.link&&<button onClick={()=>B.navigate(c.link)} style={{...s.btn(C.surface,C.text,`1px solid ${C.border}`),padding:'2px 8px',fontSize:10}}>{c.link.action==='tsreview'?'Review durchführen →':'Erledigen →'}</button>}
            {c.status==='kritisch'&&!ov&&onOverride&&<button onClick={()=>onOverride(c.id)} title="Wird protokolliert" style={{...s.btn(C.bg,C.coral,`1px solid ${C.coral}55`),padding:'2px 8px',fontSize:10}}>ohne Vorbereitung beurteilen</button>}
          </div>
        );
      })}
    </div>
  );
}

// ══ BESCHLUSSBEDARFE (Zone 3) ════════════════════════════════════
export function NeedsList({ needs, max, compact }) {
  const B = useBoard();
  const list = max ? needs.slice(0, max) : needs;
  if (!list.length) return <div style={{fontSize:12,color:C.textSoft,fontStyle:'italic'}}>Kein offener Beschlussbedarf. Nächste Prüfung im nächsten Format.</div>;
  return (
    <div>
      {list.map(n=>(
        <div key={n.id} style={{display:'flex',gap:8,alignItems:'center',padding:'7px 10px',border:`1px solid ${n.urgent||n.age>30?`${C.coral}66`:C.border}`,borderRadius:8,marginBottom:5,background:C.surface,flexWrap:compact?'wrap':'nowrap'}}>
          <UCChip uc={n.useCase}/>
          <div style={{flex:1,minWidth:200}}>
            <div style={{fontSize:12,fontWeight:600}}>{n.urgent?'⚡ ':''}{n.title}</div>
            <div style={{fontSize:10,color:C.textSoft}}>{n.source} · {ageLabel(n.age)} · zuständig {INSTANCE_LABEL[n.instance]||n.instance}{n.agenda?` · auf Agenda ${ftitle(n.agenda.format)} ${formatShort(n.agenda.date)}`:''}</div>
          </div>
          {n.age>30&&<span style={{...s.tag(C.coral,C.coralP)}}>{n.age} Tage</span>}
          <button onClick={()=>B.setModal(n.ventureId?{type:'gate',ventureId:n.ventureId,gateId:n.gateId,presetDecision:n.presetDecision,needId:n.id,instance:n.id.startsWith('vorlage:')?n.instance:undefined}:{type:'vorlage',need:n})} style={{...s.btn(C.navy),padding:'4px 10px',fontSize:11}}>{n.ventureId?'Gate-Vorlage öffnen':'Vorlage öffnen'}</button>
          {!n.agenda&&<button onClick={()=>B.putOnAgenda(n)} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),padding:'4px 10px',fontSize:11}}>Ins Format</button>}
        </div>
      ))}
      {max&&needs.length>max&&<button onClick={()=>B.setView('beschluesse')} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 10px',fontSize:11}}>Alle {needs.length} Beschlussbedarfe prüfen →</button>}
    </div>
  );
}

// ══ VORLAGE (8.2) mit Kompetenzprüfung (8.3) ═════════════════════
export function VorlageForm({ need, session, onDone }) {
  const B = useBoard();
  const ctx = need.context || {};
  const ini = ctx.itemId ? B.initiatives.find(i => i.id === ctx.itemId) || B.initiatives.find(i => i.id === B.cards.find(c => c.id === ctx.itemId)?.initiativeId) : null;
  const dep = ctx.dependencyId ? B.A.list.find(d => d.id === ctx.dependencyId) : null;
  const unitId = ctx.unitId || ini?.unitId || dep?.toUnit || need.unitId;
  const options = need.options?.length ? need.options : ini ? ['weiter', 'beschleunigen', 'pausieren', 'stoppen'].map(o => PORTFOLIO_DECISIONS.find(p => p.id === o).label) : ['zustimmen', 'ablehnen', 'vertagen'];
  const [f, setF] = useState({ type:need.type || 'sonstiges', amount:need.context?.amount ?? need.amount ?? '', proposalText:need.title, option:need.presetOption || options[0], decisionText:'', deviation:'', owner:unit(unitId).lead || 'CEO', dueDate:addDays(B.todayISO, 30), kind:'beschluss' });
  const up = (p) => setF(x => ({ ...x, ...p }));
  const instance = session ? SESSION_INSTANCE[session.type] : (B.persp.mode === 'unit' ? 'EINHEIT' : 'GL');
  const comp = checkCompetence(B.competence, instance, f.type, f.amount, unitId ? unit(unitId) : null);
  const ascent = f.type === 'autonomie' && unitId ? ascentHint({ unitId, goals:B.goals, deps:B.deps, kpis:B.kpis, today:B.todayISO }) : null;
  const goalIds = [...new Set([...(ctx.hf ? B.goals.filter(g => g.hf === ctx.hf).map(g => g.id) : []), ...(ini?.goalId ? [ini.goalId] : []), ...(dep?.from.goalIds || []), ...(ctx.proposalId ? (B.teilstrategien.find(t => t.unitId === unitId)?.contributions || []).map(c => c.goalId) : [])])];
  const per = periodKey(addMonths(B.todayISO, 3), B.rules.capPeriod);
  const load = unitId && unit(unitId).capacityFte ? unitLoad({ ...B.S, units:UNITS }, unitId, per, B.rules.capPeriod) : null;
  const zusagen = B.A.list.filter(d => d.active && (d.fromUnit === unitId || d.toUnit === unitId) && d.crossUnit).slice(0, 5);
  const save = () => { B.createDecision(need, { ...f, decisionText: f.decisionText || `${f.option}: ${need.title}` }, session, instance, comp); onDone?.(); };
  const sect = (t, children) => <div style={{marginBottom:10}}><div style={{...s.caps,fontSize:9,marginBottom:4}}>{t}</div>{children}</div>;
  return (
    <div>
      <div style={{background:C.navyP,borderRadius:8,padding:'8px 12px',marginBottom:12,fontSize:12}}>
        <div style={{fontWeight:700}}>Vorlage: {need.title}</div>
        <div style={{fontSize:10,color:C.textMid}}>{need.source} · {ageLabel(need.age||0)}{session?` · im ${ftitle(session.type)}`:''} · <UCChip uc="UC5" long/></div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
        <div>
          {sect('Antrag', <textarea style={{...inp,minHeight:50,fontSize:12}} value={f.proposalText} onChange={e=>up({proposalText:e.target.value})}/>)}
          {sect('Optionen', <div>{options.map(o=><label key={o} style={{display:'block',fontSize:12,marginBottom:3}}><input type="radio" checked={f.option===o} onChange={()=>up({option:o})}/> {o}</label>)}
            <label style={{display:'block',fontSize:12}}><input type="radio" checked={!options.includes(f.option)} onChange={()=>up({option:''})}/> andere: <input style={{...inp,display:'inline-block',width:220,padding:'2px 6px',fontSize:11}} value={options.includes(f.option)?'':f.option} onChange={e=>up({option:e.target.value})}/></label></div>)}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            <div><label style={s.label}>Beschlusstyp</label><select style={sel} value={f.type} onChange={e=>up({type:e.target.value})}>{Object.entries(DECISION_TYPES).filter(([k])=>B.expert||!EXPERT_DECISION_TYPES.includes(k)||k===f.type).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
            {f.type==='budget'?<div><label style={s.label}>Betrag (kCHF)</label><input type="number" style={inp} value={f.amount} onChange={e=>up({amount:e.target.value})}/></div>:<div/>}
          </div>
        </div>
        <div>
          {sect('Auswirkung auf Ziele', goalIds.length?goalIds.map(g=>{const goal=B.goals.find(x=>x.id===g); if(!goal) return null; const gp=goalProgress(goal,B.initiatives,B.cards); return <div key={g} style={{fontSize:11}}>🏁 {hf(goal.hf).short} · {goal.text} <span style={{color:C.textSoft}}>({gp.pct} % Aufgaben)</span></div>;}):<div style={{fontSize:11,color:C.textSoft}}>Kein direkter Zielbezug.</div>)}
          {ascent&&sect('Aufstiegsregel (Hinweis, keine Sperre)', <div data-ascent={ascent.ready?'erfuellt':'offen'}>{ascent.checks.map(c=><div key={c.id} style={{fontSize:11,color:c.ok?C.green:C.amber}}>{c.ok?'✓':'○'} {c.label} <span style={{color:C.textSoft}}>({c.detail})</span></div>)}</div>)}
          {sect('Auswirkung auf Kapazität', load?<div style={{fontSize:11,color:load.over?C.coral:C.text}}>{unit(unitId).short||unit(unitId).name} {per}: {fmtNum(load.total,1)} Stellen Bedarf bei {fmtNum(load.capacity,1)} Stellen{load.over?' · Überlast':''}</div>:<div style={{fontSize:11,color:C.textSoft}}>–</div>)}
          {sect('Betroffene Zusagen', zusagen.length?zusagen.map(d=><div key={d.id} style={{fontSize:11}}>{DEP_TYPES[d.type]?.icon} {unit(d.fromUnit).short||d.fromUnit} braucht von {d.toUnit===glUnitId()?'Leitung':unit(d.toUnit).short||d.toUnit}: {d.description||d.from.title} {d.neededBy?`· bis ${formatShort(d.neededBy)}`:''}</div>):<div style={{fontSize:11,color:C.textSoft}}>Keine.</div>)}
          {B.expert&&sect('Capability-Bezug', ini&&(ini.capabilities||[]).length?<div style={{fontSize:11}}>{ini.capabilities.map(c=>`${c.mode==='builds'?'baut':'nutzt'} ${CAPABILITIES.find(x=>x.id===c.capId)?.name||c.capId}`).join(' · ')}</div>:<div style={{fontSize:11,color:C.textSoft}}>–</div>)}
        </div>
      </div>
      <div style={{borderTop:`1px solid ${C.border}`,paddingTop:10,marginTop:4}}>
        <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:8,marginBottom:8}}>
          <div><label style={s.label}>Beschlusswortlaut</label><input style={inp} value={f.decisionText} placeholder={`${f.option}: ${need.title}`} onChange={e=>up({decisionText:e.target.value})}/></div>
          <div><label style={s.label}>Abweichung vom Antrag</label><input style={inp} value={f.deviation} onChange={e=>up({deviation:e.target.value})}/></div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 2fr',gap:8,alignItems:'end'}}>
          <div><label style={s.label}>Art</label><select style={sel} value={f.kind} onChange={e=>up({kind:e.target.value})}><option value="beschluss">Beschluss</option><option value="kenntnisnahme">Kenntnisnahme</option><option value="vertagt">vertagt</option></select></div>
          <div><label style={s.label}>Verantwortlich</label><input style={inp} value={f.owner} onChange={e=>up({owner:e.target.value})}/></div>
          <div><label style={s.label}>Umsetzung bis</label><input type="date" style={inp} value={f.dueDate} onChange={e=>up({dueDate:e.target.value})}/></div>
          <div data-competence={comp.ok?'ok':comp.required} style={{fontSize:11,padding:'6px 10px',borderRadius:6,background:comp.ok?C.greenP:C.amberP,color:comp.ok?C.green:C.amber,fontWeight:600}}>
            {comp.ok?'✓ ':'→ '}{competenceText(comp)}{unitId&&autonomyOf(unit(unitId))?<span style={{fontWeight:400}}> · {unit(unitId).name} auf Stufe {autonomyOf(unit(unitId))}</span>:null}
          </div>
        </div>
        <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:12}}>
          <button onClick={save} style={{...s.btn(comp.ok?C.navy:C.amber),fontWeight:700}}>{comp.ok?(f.kind==='beschluss'?'Beschliessen':f.kind==='kenntnisnahme'?'Zur Kenntnis nehmen':'Vertagen'):competenceText(comp)} →</button>
        </div>
      </div>
    </div>
  );
}

// ══ TAB STEUERUNG (Startseite) ═══════════════════════════════════
export function SteuerungView() {
  const B = useBoard();
  const units = unitsL2().map(u => u.id);
  const next = nextFormat(B.cadence, B.todayISO, B.persp, units, B.isDone);
  const nk = next ? sessionKey(next.type, next.date, next.type === 'monthly' || next.type === 'weekly' ? B.persp.unitId : next.unitId) : null;
  const sess = nk ? B.sessions.find(x => x.key === nk) : null;
  const checks = next ? B.prepFor(next.type, next, next.unitId || B.persp.unitId) : [];
  const sum = prepSummary(checks, sess?.overrides || []);
  const needs = B.needsForPersp;
  const followUps = B.sessions.flatMap(x => (x.followUps || []).map(f => ({ ...f, session:x }))).filter(f => f.status === 'offen' && (!B.persp.unitId || f.ownerUnit === B.persp.unitId));
  const m = next ? fmeta(next.type) : {};
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <Head title="🧭 Steuerung" sub={`Wo stehen wir im Steuerungszyklus, was ist vorzubereiten, was braucht einen Beschluss? ${B.persp.mode==='gl'?'Perspektive Leitung':B.persp.mode==='op'?'Perspektive Operativ':`Perspektive ${unit(B.persp.unitId).name}`}.`}/>
      <Panel title="Zyklus: die nächsten 12 Monate" sub="Formate als Stationen, Teilstrategie-Reviews vor und Teilstrategie-Phase nach dem Strategie-Quartal"><CycleBand/></Panel>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,alignItems:'start'}}>
        <Panel title={next?`Vorbereiten: ${ftitle(next.type)}${next.unitId?` ${unit(next.unitId).name}`:''}`:'Vorbereiten'} color={PHASE_COLOR.vorbereiten}
          sub={next?`${formatDate(next.date)} · ${dueLabel(daysUntil(B.todayISO,next.date))} · ${next.type==='tsreview'?'Bereichsleitung':formatGremium(next.type)}`:''}
          right={next&&<button onClick={()=>B.openRun(next)} style={{...s.btn(sum.ready?m.color||C.teal:PHASE_COLOR.vorbereiten),fontWeight:700}}>{sess&&sess.phase!=='vorbereiten'?'Format fortsetzen':sum.ready?'Format starten':'Vorbereitung fortsetzen'} →</button>}>
          {next?(<>
            <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>Vorbereitung {ftitle(next.type)}: {sum.done} von {sum.total} erledigt{sum.critical?<span style={{color:C.coral}}>, {sum.critical} kritisch</span>:''}</div>
            <PrepChecklist checks={checks} overrides={sess?.overrides||[]} compact/>
          </>):<div style={{fontSize:12,color:C.textSoft}}>Kein Format geplant.</div>}
          {followUps.length>0&&(<>
            <div style={{...s.caps,margin:'12px 0 6px'}}>Nachbereitung offen ({followUps.length})</div>
            {followUps.slice(0,6).map(f=>(
              <div key={f.id} style={{display:'flex',gap:6,alignItems:'center',fontSize:11,padding:'4px 0',borderBottom:`1px dashed ${C.border}`}}>
                <span style={{...s.tag(C.slate,C.slateP)}}>{f.kind}</span><span style={{flex:1}}>{f.text}</span><UnitChip id={f.ownerUnit} small/><span style={{color:C.textSoft}}>bis {formatShort(f.dueDate)}</span>
                <button onClick={()=>B.setFollowUpDone(f.session.id,f.id)} style={{...s.btn(C.bg,C.green,`1px solid ${C.green}55`),padding:'1px 6px',fontSize:10}}>Erledigt</button>
              </div>
            ))}
          </>)}
        </Panel>
        <Panel title={`Was einen Beschluss braucht (${needs.length})`} color={C.coral} sub="Mit Alter, Herkunft und zuständiger Instanz" right={<UCChip uc="UC5" long/>}>
          <NeedsList needs={needs} max={7} compact/>
        </Panel>
      </div>
    </div>
  );
}

// ══ ALIGNMENT-KASKADE (Tab Ausrichtung, Halbjahr) ════════════════
export function AlignmentNumbers({ small }) {
  const B = useBoard();
  const a = B.alignment;
  const box = (label, x) => (
    <div style={{...s.section,padding:small?'8px 10px':'10px 14px',flex:1,minWidth:150}}>
      <div style={{fontSize:small?18:24,fontWeight:700,color:x.ok===x.total?C.green:C.navy}}>{x.ok}<span style={{fontSize:12,color:C.textSoft}}> / {x.total}</span></div>
      <div style={{fontSize:10,color:C.textMid}}>{label}</div>
    </div>
  );
  return <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{B.expert&&box('Ziele mit Beitrag einer Teilstrategie',a.goals)}{B.expert&&box('Teilstrategien verabschiedet',a.ts)}{box('Vorhaben mit Aufgaben',a.inis)}</div>;
}

export function AlignmentCascade() {
  const B = useBoard();
  const a = B.alignment;
  const act = (g) => {
    if (g.kind === 'initiative') B.setModal({ type:'newThema', defaultIniId:g.id });
    else if (g.kind === 'beitrag') B.setModal({ type:'newInitiative', defaultUnit:g.unitId });
    else { B.setUnitTab(g.unitId === 'GL' ? (unitsL2()[0]?.id) : g.unitId); B.navigate({ view:'ausrichtung', sub:'teilstrategien' }); }
  };
  const goals = B.goals;
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'1.3fr 1fr 1.2fr 90px',gap:8,fontSize:11}}>
        {['Handlungsfelder & Ziele','Teilstrategien','Vorhaben','Aufgaben'].map(h=><div key={h} style={{...s.caps,fontSize:9}}>{h}</div>)}
        {HFS.map(h=>{
          const hg = goals.filter(g=>g.hf===h.id);
          return hg.map(g=>{
            const ts = B.teilstrategien.filter(t=>(t.contributions||[]).some(c=>c.goalId===g.id));
            const inis = B.initiatives.filter(i=>i.goalId===g.id&&!['gestoppt'].includes(i.status));
            const mn = B.cards.filter(c=>inis.some(i=>i.id===c.initiativeId)).length;
            return [
              <div key={g.id+'a'} style={{padding:'5px 8px',background:h.pale,borderLeft:`3px solid ${h.color}`,borderRadius:4}}><strong style={{color:h.color}}>{h.short}</strong> {g.text}</div>,
              <div key={g.id+'b'} style={{padding:'5px 8px',background:C.bg,borderRadius:4}}>{ts.length?ts.map(t=><span key={t.id} style={{marginRight:4}}><UnitChip id={t.unitId} small/><span style={{fontSize:9,color:t.status==='verabschiedet'?C.green:C.amber}}> {t.status}</span></span>):<span style={{...s.tag(C.coral,C.coralP)}}>ohne Beitrag</span>}</div>,
              <div key={g.id+'c'} style={{padding:'5px 8px',background:C.bg,borderRadius:4}}>{inis.length?inis.map(i=><div key={i.id} style={{fontSize:10}}>🚀 {i.title.slice(0,38)}</div>):<span style={{color:C.textSoft}}>–</span>}</div>,
              <div key={g.id+'d'} style={{padding:'5px 8px',background:C.bg,borderRadius:4,textAlign:'center',fontWeight:700,color:mn?C.text:C.coral}}>{mn}</div>,
            ];
          });
        })}
      </div>
      <div style={{...s.caps,margin:'14px 0 6px'}}>Lücken ({a.gaps.length})</div>
      {a.gaps.map(g=>(
        <div key={g.kind+g.id} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 8px',background:C.coralP,borderRadius:6,marginBottom:4,fontSize:12}}>
          <span style={{...s.tag(C.coral,'white')}}>{{ziel:'Ziel ohne Beitrag',ts:'Teilstrategie offen',initiative:'Vorhaben ohne Aufgaben',beitrag:'Beitrag ohne Vorhaben'}[g.kind]}</span>
          <span style={{flex:1}}>{g.text}</span><UnitChip id={g.unitId} small/>
          <button onClick={()=>act(g)} style={{...s.btn(C.coral),padding:'3px 10px',fontSize:11}}>{g.action} →</button>
        </div>
      ))}
    </div>
  );
}

function AssumptionsEditor({ withReason, onRate }) {
  const B = useBoard();
  const as = B.strategy.assumptions || [];
  const setA = (id, patch) => B.setStrategy(p => ({ ...p, assumptions:p.assumptions.map(a => a.id === id ? { ...a, ...patch, updatedAt:B.todayISO } : a) }));
  const ST = { gueltig:['gültig',C.green], wackelt:['wackelt',C.amber], widerlegt:['widerlegt',C.coral] };
  return (
    <div>
      {as.map(a=>(
        <div key={a.id} style={{display:'grid',gridTemplateColumns:withReason?'1fr 120px 70px 1fr':'1fr 120px 70px 90px',gap:6,alignItems:'center',marginBottom:5}}>
          <input style={{...inp,fontSize:12,padding:'5px 8px'}} value={a.text} onChange={e=>setA(a.id,{text:e.target.value})}/>
          <select value={a.status} onChange={e=>{setA(a.id,{status:e.target.value});onRate?.(a.id,{status:e.target.value});}} style={{...sel,padding:'4px 6px',fontSize:11,fontWeight:700,color:ST[a.status]?.[1]}}>{Object.entries(ST).map(([k,[l]])=><option key={k} value={k}>{l}</option>)}</select>
          <select value={a.owner||''} onChange={e=>setA(a.id,{owner:e.target.value})} title="Bearbeiter" style={{...sel,padding:'4px 6px',fontSize:11}}><option value="">–</option>{UNITS.map(u=><option key={u.id} value={u.lead}>{u.lead}</option>)}</select>
          {withReason?<input placeholder="Begründung" style={{...inp,fontSize:11,padding:'5px 8px'}} defaultValue={B.annualReviewRating?.(a.id)?.begruendung||''} onBlur={e=>onRate?.(a.id,{begruendung:e.target.value})}/>
            :<span style={{fontSize:10,color:C.textSoft}}>{a.updatedAt?formatShort(a.updatedAt):''}</span>}
        </div>
      ))}
    </div>
  );
}
function EnvironmentEditor() {
  const B = useBoard();
  const env = B.strategy.environment || {};
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
      {[['regulierung','⚖️ Regulierung'],['markt','📈 Markt'],['technologie','🔋 Technologie'],['eigentuemer','🏛 Eigentümer']].map(([k,l])=>(
        <div key={k}><label style={s.label}>{l}</label><textarea style={{...inp,minHeight:64,fontSize:11}} value={env[k]||''} onChange={e=>B.setStrategy(p=>({...p,environment:{...(p.environment||{}),[k]:e.target.value},environmentUpdatedAt:B.todayISO}))}/></div>
      ))}
      <div style={{fontSize:10,color:C.textSoft,gridColumn:'1/-1'}}>Zuletzt geändert {B.strategy.environmentUpdatedAt?formatShort(B.strategy.environmentUpdatedAt):'–'}</div>
    </div>
  );
}
function HfBilanzConfirm() {
  const B = useBoard();
  const conf = B.strategy.hfConfirmed || {};
  return (
    <div>{HFS.map(h=>{ const p = hfProgress(h.id, B.initiatives, B.cards); const goals = B.goals.filter(g=>g.hf===h.id);
      return (
        <div key={h.id} style={{display:'flex',gap:10,alignItems:'center',padding:'6px 8px',borderLeft:`3px solid ${h.color}`,background:h.pale,borderRadius:6,marginBottom:5}}>
          <strong style={{color:h.color,width:260}}>{h.label}</strong>
          <div style={{width:140}}><ProgressBar pct={p.pct} color={h.color} label={`${p.pct} % · ${p.done}/${p.total} Aufgaben`}/></div>
          <span style={{fontSize:11,flex:1,color:C.textMid}}>{goals.map(g=>`${g.text.slice(0,30)} (${g.status})`).join(' · ')}</span>
          <label style={{fontSize:11,whiteSpace:'nowrap'}}><input type="checkbox" checked={!!conf[h.id]} onChange={e=>B.setStrategy(x=>({...x,hfConfirmed:{...(x.hfConfirmed||{}),[h.id]:e.target.checked}}))}/> von HF-Verantwortlichen bestätigt</label>
        </div>); })}
    </div>
  );
}

export function AusrichtungView() {
  const B = useBoard();
  const [sub, setSub] = useState(B.subNav.ausrichtung || (B.persp.mode === 'unit' ? 'teilstrategien' : 'kaskade'));
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <Head title="🎯 Ausrichtung" uc={['UC1','UC3']} sub="Ist die Strategie über alle Ebenen heruntergebrochen? Teilen wir Annahmen und Umfeld?"
        right={<SegTabs value={sub} onChange={setSub} size={11} tabs={[['kaskade','Zielkette und Lücken'],['kontext','Annahmen & Umfeld'],['bilanz','Jahresbilanz'],['teilstrategien','Teilstrategien']]}/>}/>
      {sub!=='teilstrategien'&&<div style={{marginBottom:12}}><AlignmentNumbers/></div>}
      {sub==='kaskade'&&<><Panel title="Zielkette" sub="Handlungsfelder und Ziele → Teilstrategien → Vorhaben → Aufgaben. Jede Lücke hat eine schliessende Aktion." right={<UCChip uc="UC1" long/>}><AlignmentCascade/></Panel>
        <Panel title="Explorations-Strang je Handlungsfeld" sub="Vorhaben der Innovationspipeline, parallel zur Umsetzungskaskade" right={<UCChip uc="UC2" long/>}><ExplorationStrand/></Panel></>}
      {sub==='kontext'&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
        <Panel title="Strategische Annahmen" sub="Status und Bearbeiter je Annahme" right={<UCChip uc="UC3" long/>}><AssumptionsEditor/></Panel>
        <Panel title="Umfeld" sub="Gemeinsam bearbeitetes Bild, mit letzter Änderung" right={<UCChip uc="UC3" long/>}><EnvironmentEditor/></Panel>
      </div>}
      {sub==='bilanz'&&<Panel title="Jahresbilanz je Handlungsfeld" sub="Aus dem Fortschritts-Rollup erzeugt, von den HF-Verantwortlichen bestätigt" right={<UCChip uc="UC1" long/>}><HfBilanzConfirm/></Panel>}
      {sub==='teilstrategien'&&<><Panel title="Übersicht Teilstrategien"><TeilstrategienOverview/></Panel><div style={{margin:'0 -24px'}}><UnitView/></div></>}
    </div>
  );
}

// ══ TAB VORHABEN (UC2) ═══════════════════════════════════════════
export function VorhabenView() {
  const B = useBoard();
  const openItem = useOpenItem();
  const [g, setG] = useState({});
  const quad = (i) => { const m = (B.strategy.portfolioMatrix || {})[i.id] || { wirkung:3, machbarkeit:3 }; return m.wirkung>=4&&m.machbarkeit>=4?'hoch':m.wirkung>=4?'strategisch':m.machbarkeit>=4?'Quick Win':'tief'; };
  const list = B.initiatives.filter(i => i.status !== 'abgeschlossen' && (B.persp.mode !== 'unit' || i.unitId === B.persp.unitId || (i.participatingUnits || []).includes(B.persp.unitId)));
  const addGuidance = (i) => { const text = (g[i.id] || '').trim(); if (!text) return; B.setInitiatives(p => p.map(x => x.id === i.id ? { ...x, guidance:[...(x.guidance || []), { date:B.todayISO, text, by:B.persp.mode === 'unit' ? B.persp.unitId : 'GL' }] } : x)); setG({ ...g, [i.id]:'' }); };
  return (
    <div style={{padding:'16px 24px',maxWidth:1380,margin:'0 auto'}}>
      <Head title="🚀 Vorhaben" uc="UC2" sub="Portfolio der Vorhaben. Freigabe und Stopp nur über Beschluss; Guidance sieht der Bereich auf der Karte."
        right={<button onClick={()=>B.setModal({type:'newInitiative'})} style={s.btn(C.blue)}>Vorhaben vorschlagen</button>}/>
      <div style={{...s.section}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead><tr style={{background:C.bg}}>{['Vorhaben','Bereich','Handlungsfeld','Art','Priorität','Fortschritt','Letzte Guidance (Datum, von)','Offene Beschlüsse',''].map(h=><th key={h} style={{textAlign:'left',padding:'7px 8px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
          <tbody>{list.map(i=>{
            const p = initiativeProgress(i, B.cards); const gl = (i.guidance||[]).at(-1);
            const openDec = B.decisions.filter(d=>d.itemId===i.id&&d.status==='offen').length + B.needs.filter(n=>n.context?.itemId===i.id).length;
            return (
              <tr key={i.id} style={{borderTop:`1px solid ${C.border}`,verticalAlign:'top'}}>
                <td style={{padding:'7px 8px',minWidth:220}}><span onClick={()=>openItem({kind:'initiative',id:i.id})} style={{fontWeight:600,cursor:'pointer',textDecoration:'underline dotted'}}>{i.title}</span> <IniStatusBadge status={i.status} small/>{!B.expert&&iniMode(i)==='morgen'&&<span data-ini-morgen style={{...s.tag(C.violet,C.violetP),marginLeft:4}}>Geschäft morgen</span>}{!B.expert&&(bottleneckOf(B.strategy, quarterLabel(B.todayISO))?.iniIds||[]).includes(i.id)&&<span data-ini-engpass style={{...s.tag(C.amber,C.amberP),marginLeft:4}}>wirkt auf den Engpass</span>}<ServesLine ini={i}/></td>
                <td style={{padding:'7px 8px'}}><UnitChip id={i.unitId}/></td>
                <td style={{padding:'7px 8px',color:hf(i.hf).color,fontWeight:700}}>{hf(i.hf).short}</td>
                <td style={{padding:'7px 8px',fontSize:11}}>{i.kind==='produkt'?`Produkt · ${i.gate}`:i.kind==='pruefung'?`Prüffeld · ${i.outcome}`:'intern'}</td>
                <td style={{padding:'7px 8px',fontSize:11}}>{quad(i)}</td>
                <td style={{padding:'7px 8px',width:110}}><ProgressBar pct={p.pct} color={C.blue} label={`${p.done}/${p.total}`}/></td>
                <td style={{padding:'7px 8px',minWidth:260}}>
                  {gl?<div style={{fontSize:11}}>🧭 {gl.text} <span style={{color:C.textSoft}}>({formatShort(gl.date)}, {gl.by})</span></div>:<div style={{fontSize:11,color:C.textSoft}}>Noch keine Guidance. Im nächsten Quartal festhalten.</div>}
                  <div style={{display:'flex',gap:4,marginTop:4}}><input placeholder="Guidance geben …" value={g[i.id]||''} onChange={e=>setG({...g,[i.id]:e.target.value})} style={{...inp,fontSize:11,padding:'3px 6px'}}/><button onClick={()=>addGuidance(i)} style={{...s.btn(C.teal),padding:'3px 8px',fontSize:10}}>Festhalten</button></div>
                </td>
                <td style={{padding:'7px 8px',textAlign:'center'}}>{openDec||'–'}</td>
                <td style={{padding:'7px 8px'}}><button onClick={()=>B.setModal({type:'vorlage',need:{id:`ini:${i.id}:${Date.now()}`,title:`Vorhaben «${i.title}»`,source:'Vorhaben',age:0,instance:'GL',unitId:i.unitId,type:i.status==='geplant'?'freigabe':'priorisierung',context:{itemId:i.id,unitId:i.unitId},useCase:'UC2',options:i.status==='geplant'?['freigeben','zurückstellen','ablehnen']:['weiter','beschleunigen','pausieren','stoppen'].map(o=>PORTFOLIO_DECISIONS.find(x=>x.id===o).label)}})} style={{...s.btn(C.navy),padding:'3px 8px',fontSize:10,whiteSpace:'nowrap'}}>Beschluss beantragen</button></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </div>
  );
}

// ══ TAB ZUSAGEN (UC4) ════════════════════════════════════════════
export function ZusagenView() {
  const B = useBoard();
  const [sub, setSub] = useState(B.subNav.zusagen || 'matrix');
  const flagged = CAPABILITIES.filter(c => { const l = B.initiatives.flatMap(i => (i.capabilities||[]).filter(x=>x.capId===c.id)); return l.filter(x=>x.mode==='uses').length >= (B.rules.capThreshold||2) && !l.some(x=>x.mode==='builds'); });
  const topics = B.strategy.capabilityTopics || [];
  const act = B.A.list.filter(d => d.active && d.crossUnit && (!B.persp.unitId || d.fromUnit === B.persp.unitId || d.toUnit === B.persp.unitId));
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <Head title="🤝 Zusagen" uc="UC4" sub="Abhängigkeiten und Vereinbarungen zwischen Bereichen, Kapazität, Capabilities"
        right={<SegTabs value={sub} onChange={setSub} size={11} tabs={[['matrix','Matrix & Zusagen'],['kapazitaet','Kapazität'],['capabilities','Capabilities']]}/>}/>
      {sub==='matrix'&&<>
        <Panel title="Abhängigkeitsmatrix" right={<UCChip uc="UC4" long/>}><DependencyMatrix initialMode={B.persp.mode==='gl'?'E1':'E2'}/></Panel>
        <Panel title={`Zusagen zwischen Bereichen (${act.length})`} sub="«Zusage einfordern» legt bei der liefernden Bereich einen Beschlussbedarf an"><DepList list={act} agree claim/></Panel>
      </>}
      {sub==='kapazitaet'&&<Panel title="Auslastung Bereiche"><UnitLoadPanel/><div style={{marginTop:8}}><CapacityConflicts/></div></Panel>}
      {sub==='capabilities'&&<Panel title="Capability-Heatmap" right={<UCChip uc="UC4" long/>}>
        <CapabilityHeatmap/>
        {flagged.length>0&&<div style={{marginTop:10}}>{flagged.map(c=><div key={c.id} style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginBottom:4}}>
          <span style={{flex:1}}>⚠ {c.name}: viele nutzen, keine baut auf</span>
          {topics.includes(c.id)?<span style={s.tag(C.green,C.greenP)}>als Thema erfasst</span>:<button onClick={()=>B.setStrategy(p=>({...p,capabilityTopics:[...(p.capabilityTopics||[]),c.id]}))} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),padding:'2px 8px',fontSize:10}}>Als Thema festhalten</button>}
        </div>)}</div>}
      </Panel>}
    </div>
  );
}

// ══ TAB BESCHLÜSSE (UC5) ═════════════════════════════════════════
export function BeschluesseView() {
  const B = useBoard();
  const [f, setF] = useState({ format:'alle', type:'alle', inst:'alle', status:'alle' });
  const needs = B.needs;
  const old = needs.filter(n => n.age > 30).length;
  const vr = B.decisions.filter(d => d.kind === 'vorlage_an' && d.forwardedTo === 'VR' && d.status === 'offen').length;
  const reg = B.decisions.filter(d => (f.format==='alle'||d.format===f.format)&&(f.type==='alle'||d.type===f.type)&&(f.inst==='alle'||d.decidedBy===f.inst||d.forwardedTo===f.inst)&&(f.status==='alle'||d.status===f.status)).sort((a,b)=>b.date.localeCompare(a.date));
  const up = (id, patch) => B.setDecisions(p => p.map(d => d.id === id ? { ...d, ...patch } : d));
  const fs = { ...sel, width:140, padding:'4px 6px', fontSize:11 };
  const KIND = { beschluss:['Beschluss',C.navy], kenntnisnahme:['Kenntnisnahme',C.slate], vertagt:['vertagt',C.amber], vorlage_an:['Vorlage an',C.violet] };
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <Head title="⚖️ Beschlüsse" uc="UC5" sub={`Offene Beschlussbedarfe: ${needs.length}, älter als 30 Tage: ${old}, Vorlagen an VR: ${vr}`}/>
      <Panel title={`Beschlussbedarfe (${needs.length})`} sub="Offen, mit Alter, Herkunft und zuständiger Instanz" color={C.coral}><NeedsList needs={needs}/></Panel>
      <Panel title={`Register (${reg.length})`} sub="Gefasste Beschlüsse mit Umsetzungsstatus" right={<div style={{display:'flex',gap:6}}>
        <select style={fs} value={f.format} onChange={e=>setF({...f,format:e.target.value})}><option value="alle">alle Formate</option>{['annual','halfyear','quarterly',...(B.expert?['tsreview']:[]),'monthly','weekly','adhoc'].map(k=><option key={k} value={k}>{k==='adhoc'?'ausserhalb Format':ftitle(k)}</option>)}</select>
        <select style={fs} value={f.type} onChange={e=>setF({...f,type:e.target.value})}><option value="alle">alle Typen</option>{Object.entries(DECISION_TYPES).filter(([k])=>B.expert||!EXPERT_DECISION_TYPES.includes(k)).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <select style={fs} value={f.inst} onChange={e=>setF({...f,inst:e.target.value})}><option value="alle">alle Instanzen</option>{INSTANCES.map(k=><option key={k} value={k}>{INSTANCE_LABEL[k]}</option>)}</select>
        <select style={fs} value={f.status} onChange={e=>setF({...f,status:e.target.value})}><option value="alle">alle Status</option><option value="offen">offen</option><option value="umgesetzt">umgesetzt</option></select>
      </div>}>
        {reg.length===0&&<div style={{fontSize:12,color:C.textSoft}}>Noch keine Beschlüsse. Beschlüsse entstehen in der Phase Ableiten eines Formats.</div>}
        {reg.map(d=>{ const k = KIND[d.kind]||KIND.beschluss; return (
          <div key={d.id} style={{display:'flex',gap:8,alignItems:'center',padding:'7px 10px',border:`1px solid ${C.border}`,borderLeft:`3px solid ${k[1]}`,borderRadius:7,marginBottom:5,flexWrap:'wrap'}}>
            <span style={s.tag(k[1],`${k[1]}18`)}>{k[0]}{d.kind==='vorlage_an'?` ${d.forwardedTo}`:''}</span>
            <span style={{fontSize:10,color:C.textSoft}}>{formatShort(d.date)} · {d.format==='adhoc'?'ausserhalb Format':ftitle(d.format)} · {INSTANCE_LABEL[d.decidedBy]||d.decidedBy}</span>
            <span style={{...s.tag(C.slate,C.slateP)}}>{DECISION_TYPES[d.type]||d.type}</span>
            <span style={{flex:1,fontSize:12,fontWeight:600,minWidth:240}}>{d.decisionText}{d.deviation?<span style={{fontWeight:400,color:C.textMid}}> · Abweichung: {d.deviation}</span>:''}</span>
            {d.amount?<span style={{fontSize:11}}>{fmtNum(d.amount)} kCHF</span>:null}
            <span style={{fontSize:10}}>👤 {d.owner||'–'}</span><span style={{fontSize:10,color:C.textSoft}}>bis {d.dueDate?formatShort(d.dueDate):'–'}</span>
            <select value={d.status} onChange={e=>up(d.id,{status:e.target.value})} style={{...sel,width:110,padding:'3px 6px',fontSize:10}}><option value="offen">offen</option><option value="umgesetzt">umgesetzt</option></select>
          </div>); })}
      </Panel>
      <Panel title="Wer entscheidet was" sub="Hängt von der Stufe des Bereichs ab. Grenzen unter ⚙ Admin › Kompetenzen."><CompetenceTable/></Panel>
    </div>
  );
}

// ══ TAB FORMATE: Stationen ═══════════════════════════════════════
export function FormateView({ renderWorkView }) {
  const B = useBoard();
  const units = unitsL2().map(u => u.id);
  const ev = cycleEvents(B.cadence, B.todayISO, 13, units).filter(e => e.date >= B.todayISO && e.type !== 'tsphase');
  const uid = B.persp.unitId;
  const pick = (t) => ev.find(e => e.type === t && (t !== 'tsreview' || e.unitId === (uid || units[0])));
  const wd = addDays(B.todayISO, ((3 - new Date(B.todayISO).getUTCDay() + 7) % 7));
  const stations = [pick('annual'), pick('halfyear'), pick('quarterly'), pick('tsreview'), pick('monthly'), { type:'weekly', date:wd }].filter(Boolean);
  const [selT, setSelT] = useState(B.subNav.formate || (B.persp.mode === 'op' ? 'weekly' : B.persp.mode === 'unit' ? 'monthly' : 'annual'));
  return (
    <div>
      <div style={{padding:'16px 24px 0',maxWidth:1380,margin:'0 auto'}}>
        <Head title="🗓 Formate" uc={['UC1','UC2','UC3','UC4','UC5','UC6']} sub="Die Formate als Stationen. Jede Station zeigt ihre Phase und genau eine nächste Aktion."/>
        <div style={{display:'grid',gridTemplateColumns:`repeat(${stations.length},1fr)`,gap:8,marginBottom:12}}>
          {stations.map(e=>{
            const m = fmeta(e.type); const u = e.type==='tsreview'?e.unitId:(['monthly','weekly'].includes(e.type)?uid:null);
            const sess = B.sessions.find(x=>x.key===sessionKey(e.type,e.date,u));
            const checks = B.prepFor(e.type, e, u); const sum = prepSummary(checks, sess?.overrides||[]);
            const phase = sess?.phase || 'vorbereiten';
            const action = phase==='abgeschlossen'?'Nachbereiten':phase==='vorbereiten'?(sum.ready?'Beurteilen starten':'Vorbereiten'):phase==='beurteilen'?'Beurteilen fortsetzen':`${phaseLabel('ableiten',e.type)} fortsetzen`;
            return (
              <div key={e.type} onClick={()=>setSelT(e.type)} style={{...s.section,padding:'10px 12px',cursor:'pointer',borderTop:`3px solid ${m.color}`,outline:selT===e.type?`2px solid ${m.color}`:'none'}}>
                <div style={{fontSize:12,fontWeight:700,color:m.color}}>{m.icon} {ftitle(e.type)}{u?` ${u}`:''}</div>
                <div style={{fontSize:10,color:C.textSoft}}>{formatShort(e.date)} · in {daysUntil(B.todayISO,e.date)} T. · für {(m.tiers||[]).map(t=>({1:'Leitung',2:'Bereiche',3:'Teams'})[t]).join(' und ')}</div>
                <div style={{fontSize:10,color:C.textMid,margin:'4px 0'}}>{e.type==='tsreview'?'Bereichsleitung':formatGremium(e.type)}</div>
                <div style={{display:'flex',gap:4,alignItems:'center',marginBottom:6}}><PhaseChip phase={phase} format={e.type}/><span style={{fontSize:10,color:sum.critical?C.coral:C.textSoft}}>{sum.done}/{sum.total}{sum.critical?` · ${sum.critical} kritisch`:''}</span></div>
                <button onClick={(ev2)=>{ev2.stopPropagation();B.openRun({...e,unitId:u||e.unitId});}} style={{...s.btn(m.color),width:'100%',padding:'5px 8px',fontSize:11}}>{action} →</button>
              </div>
            );
          })}
        </div>
        <div style={{fontSize:11,color:C.textSoft,marginBottom:6}}>Arbeitsansicht {ftitle(selT)}:</div>
      </div>
      {renderWorkView(selT)}
    </div>
  );
}

// ══ DURCHFÜHRUNGSMODUS ═══════════════════════════════════════════
export function GuidedRun() {
  const B = useBoard();
  const run = B.run;
  const session = B.sessions.find(x => x.id === run.sessionId);
  const flow = FORMAT_FLOWS[session.type].filter(st => !(st.glOnly && session.unitId) && !(st.expert && !B.expert));
  const [idx, setIdx] = useState(() => Math.max(0, flow.findIndex(st => !(session.completedSteps || []).includes(st.id))));
  const step = flow[idx];
  const checks = B.prepFor(session.type, { date:session.date, type:session.type, cycle:session.cycle }, session.unitId, { ventureId:session.ventureId, gateId:session.gateId });
  const sum = prepSummary(checks, session.overrides || []);
  const m = fmeta(session.type);
  const upS = (patch) => B.setSessions(p => p.map(x => x.id === session.id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x));
  const locked = (st) => st.phase !== 'vorbereiten' && !sum.ready;
  const go = (i) => { const st = flow[i]; if (!st || locked(st)) return; setIdx(i); upS(x => ({ phase: x.phase === 'abgeschlossen' ? x.phase : st.phase })); };
  const next = () => { upS(x => ({ completedSteps:[...new Set([...(x.completedSteps||[]), step.id])] })); go(idx + 1); };
  const outputs = sessionOutputs(session, B.decisions, B.tsReviews);
  const done = (session.completedSteps || []).length;
  return (
    <div style={{position:'fixed',inset:0,background:C.bg,zIndex:900,display:'flex',flexDirection:'column'}}>
      <div style={{background:m.color,color:'white',padding:'10px 18px',display:'flex',alignItems:'center',gap:12}}>
        <span style={{fontSize:18}}>{m.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:700,fontSize:14}}>Durchführung: {ftitle(session.type)}{session.unitId?` · ${unit(session.unitId).name}`:''} · {formatDate(session.date)}</div>
          <div style={{fontSize:11,opacity:.85}}>{session.type==='tsreview'?'Bereichsleitung':session.type==='gate'?(session.instance||'GL'):formatGremium(session.type)} · Phase {phaseLabel(session.phase, session.type)} · {done} von {flow.length} Schritten</div>
        </div>
        <button onClick={()=>B.setRun(null)} style={{...s.btn('rgba(255,255,255,.2)','white','1px solid rgba(255,255,255,.4)')}}>Unterbrechen</button>
      </div>
      <div style={{display:'flex',height:6,background:C.border}}>
        {flow.map((st,i)=><div key={st.id} style={{flex:1,background:(session.completedSteps||[]).includes(st.id)?PHASE_COLOR[st.phase]:i===idx?`${PHASE_COLOR[st.phase]}88`:C.border,borderRight:flow[i+1]&&flow[i+1].phase!==st.phase?'3px solid white':'1px solid white'}}/>)}
      </div>
      <div style={{flex:1,display:'grid',gridTemplateColumns:'300px 1fr',overflow:'hidden'}}>
        <div style={{background:C.surface,borderRight:`1px solid ${C.border}`,overflowY:'auto',padding:'12px 10px'}}>
          {['vorbereiten','beurteilen','ableiten'].map(ph=>(
            <div key={ph} style={{marginBottom:12}}>
              <div style={{...s.caps,color:PHASE_COLOR[ph],marginBottom:4,display:'flex',gap:6}}>{phaseLabel(ph, session.type)}{ph==='beurteilen'&&!sum.ready&&<span style={{color:C.coral}}>· gesperrt</span>}</div>
              {flow.map((st,i)=>st.phase!==ph?null:(
                <div key={st.id} onClick={()=>go(i)} style={{display:'flex',gap:6,alignItems:'center',padding:'6px 8px',borderRadius:6,marginBottom:2,cursor:locked(st)?'not-allowed':'pointer',opacity:locked(st)?.45:1,background:i===idx?`${PHASE_COLOR[ph]}1A`:'transparent',borderLeft:`3px solid ${i===idx?PHASE_COLOR[ph]:'transparent'}`}}>
                  <span style={{fontSize:12,color:(session.completedSteps||[]).includes(st.id)?C.green:C.textSoft}}>{(session.completedSteps||[]).includes(st.id)?'✓':i+1}</span>
                  <span style={{fontSize:12,flex:1,fontWeight:i===idx?700:400}}>{st.title}</span>
                  <UCChip uc={st.useCase}/>
                </div>
              ))}
            </div>
          ))}
          {(session.overrides||[]).length>0&&<div style={{fontSize:10,color:C.amber,padding:'6px 8px',background:C.amberP,borderRadius:6}}>Protokoll: {session.overrides.length} Vorbereitungspunkt(e) übersteuert ({session.overrides.map(o=>`«${o.text||o.checkId}» am ${formatShort(o.at)} durch ${o.by}`).join(', ')})</div>}
        </div>
        <div style={{overflowY:'auto',padding:'16px 22px'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
            <PhaseChip phase={step.phase} format={session.type}/><UCChip uc={step.useCase} long/>
            <div style={{fontSize:16,fontWeight:700,flex:1}}>{step.title}</div>
            {step.view!=='checkout'&&<button onClick={next} disabled={flow[idx+1]&&locked(flow[idx+1])} style={{...s.btn(PHASE_COLOR[step.phase]),fontWeight:700,opacity:flow[idx+1]&&locked(flow[idx+1])?.5:1}}>{step.phase==='vorbereiten'?(sum.ready?'Vorbereitung abschliessen, beurteilen':'Erst kritische Punkte erledigen'):'Schritt abschliessen'} →</button>}
          </div>
          <StepView step={step} session={session} checks={checks} upS={upS} outputs={outputs}/>
        </div>
      </div>
    </div>
  );
}

function StepView({ step, session, checks, upS, outputs }) {
  const B = useBoard();
  const v = step.view;
  const ar = B.annualReviews.find(r => r.sessionId === session.id);
  const tr = B.tsReviews.find(r => r.sessionId === session.id);
  const upAR = (fn) => B.setAnnualReviews(p => p.map(r => r.sessionId === session.id ? { ...r, ...fn(r) } : r));
  const upTR = (fn) => B.setTsReviews(p => p.map(r => r.sessionId === session.id ? { ...r, ...fn(r) } : r));
  const uid = session.unitId;
  if (v === 'milestoneReview') return <MilestoneReviewStep session={session}/>;
  if (v === 'annualGoals') return <AnnualGoalsStep session={session}/>;
  if (v === 'bottleneck') return <BottleneckStep session={session}/>;
  if (v === 'pulse') return <PulseStep session={session}/>;
  if (v === 'noList') return <NoListStep session={session}/>;
  if (v === 'horizonReview') return <HorizonReviewStep session={session}/>;
  if (v === 'prep') return <Panel title="Vorbereiten" sub="Beurteilt wird nur, was vorbereitet ist. Kritische Punkte sperren die Phase Beurteilen."><PrepChecklist checks={checks} overrides={session.overrides||[]} onOverride={(id)=>upS(x=>({overrides:[...(x.overrides||[]),{checkId:id,text:checks.find(c=>c.id===id)?.text,at:B.todayISO,by:B.persp.mode==='unit'?uid:'GL'}]}))}/></Panel>;
  if (v === 'checkin') return <Panel title="Check-in" sub="Mit welcher Erwartung sind wir hier? Was muss am Ende geklärt sein?"><button onClick={()=>B.setModal({type:'scoreInput',sessionType:session.type})} style={s.btn(C.teal)}>Ziel-Abfrage zum Leitgedanken erfassen</button></Panel>;
  if (v === 'assumptions') return <>
    <Panel title="Annahmen gemeinsam bewerten" sub="Status setzen, mit Begründung. Wird im Review-Protokoll festgehalten." right={<UCChip uc="UC3" long/>}>
      <AssumptionsEditorRated ar={ar} upAR={upAR}/>
    </Panel>
    <Panel title="Umfeld" right={<UCChip uc="UC3" long/>}><EnvironmentEditor/></Panel>
  </>;
  if (v === 'hfBilanz') return <Panel title="Jahresbilanz je Handlungsfeld" right={<UCChip uc="UC1" long/>}>
    {HFS.map(h=>{ const p = hfProgress(h.id, B.initiatives, B.cards); const r = (ar?.hfRatings||[]).find(x=>x.hf===h.id) || { hf:h.id, zielerreichung:p.pct, einschaetzung:'bestaetigen', kommentar:'' };
      const set = (patch) => upAR(x=>({ hfRatings:[...(x.hfRatings||[]).filter(y=>y.hf!==h.id), { ...r, ...patch }] }));
      return (
        <div key={h.id} style={{display:'grid',gridTemplateColumns:'260px 150px 90px 150px 1fr',gap:8,alignItems:'center',padding:'6px 0',borderBottom:`1px solid ${C.border}`}}>
          <strong style={{color:h.color}}>{h.label}</strong>
          <ProgressBar pct={p.pct} color={h.color} label={`Rollup ${p.pct} %`}/>
          <div><label style={s.label}>Zielerr. %</label><input type="number" style={{...inp,padding:'3px 6px'}} value={r.zielerreichung} onChange={e=>set({zielerreichung:Number(e.target.value)})}/></div>
          <select value={r.einschaetzung} onChange={e=>set({einschaetzung:e.target.value})} style={{...sel,padding:'4px 6px'}}><option value="bestaetigen">bestätigen</option><option value="anpassen">anpassen</option><option value="beenden">beenden</option></select>
          <input placeholder="Kommentar" style={{...inp,padding:'4px 8px',fontSize:11}} value={r.kommentar} onChange={e=>set({kommentar:e.target.value})}/>
        </div>); })}
  </Panel>;
  if (v === 'tsAppraisal') return <Panel title="Teilstrategie-Reviews der Bereiche würdigen" sub="Einschätzungen der Bereiche und ihre Vorschläge an die Leitung" right={<UCChip uc="UC1" long/>}>
    {unitsL2().map(u=>{ const r = B.tsReviews.filter(x=>x.unitId===u.id&&x.completedAt).sort((a,b)=>b.completedAt.localeCompare(a.completedAt))[0];
      const note = (ar?.tsAppraisals||[]).find(x=>x.unitId===u.id)?.note || '';
      return (
        <div key={u.id} style={{border:`1px solid ${C.border}`,borderLeft:`3px solid ${u.color}`,borderRadius:8,padding:10,marginBottom:8}}>
          <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:6}}><UnitChip id={u.id}/><strong>{u.name}</strong>{r?<span style={{fontSize:10,color:C.textSoft}}>Review vom {formatShort(r.completedAt)}</span>:<span style={s.tag(C.coral,C.coralP)}>kein Review</span>}</div>
          {r&&<>
            <div style={{fontSize:11,color:C.textMid,marginBottom:4}}>Segment: {r.segmentChange||'–'}</div>
            <div style={{fontSize:11,marginBottom:4}}>{(r.contributionRatings||[]).map(c=>`${B.goals.find(g=>g.id===c.goalId)?.text?.slice(0,32)||c.goalId}: Wirkung ${c.wirkung}/4, Relevanz ${c.relevanz}/4`).join(' · ')}</div>
            <div style={{fontSize:11,marginBottom:6}}>{(r.initiativeRatings||[]).map(c=>`${B.initiatives.find(i=>i.id===c.initiativeId)?.title?.slice(0,28)}: ${c.einschaetzung}`).join(' · ')}</div>
            {(r.proposals||[]).map(p=>(
              <div key={p.id} style={{display:'grid',gridTemplateColumns:'1fr 150px 1fr',gap:6,alignItems:'center',background:C.bg,borderRadius:6,padding:'5px 8px',marginBottom:4}}>
                <span style={{fontSize:12}}>💡 {p.text} <span style={{fontSize:10,color:C.textSoft}}>({p.kind})</span></span>
                <select value={p.status} onChange={e=>B.setTsReviews(q=>q.map(x=>x.id===r.id?{...x,proposals:x.proposals.map(y=>y.id===p.id?{...y,status:e.target.value}:y)}:x))} style={{...sel,padding:'3px 6px',fontSize:11,fontWeight:700,color:{offen:C.textSoft,angenommen:C.green,abgelehnt:C.coral,veraendert:C.amber}[p.status]}}>
                  <option value="offen">offen</option><option value="angenommen">angenommen</option><option value="veraendert">verändert</option><option value="abgelehnt">abgelehnt</option>
                </select>
                <input placeholder="Notiz der Leitung" defaultValue={p.glNote} onBlur={e=>B.setTsReviews(q=>q.map(x=>x.id===r.id?{...x,proposals:x.proposals.map(y=>y.id===p.id?{...y,glNote:e.target.value}:y)}:x))} style={{...inp,padding:'3px 6px',fontSize:11}}/>
              </div>
            ))}
          </>}
          <input placeholder={`Würdigung der Leitung für ${u.id}`} defaultValue={note} onBlur={e=>upAR(x=>({tsAppraisals:[...(x.tsAppraisals||[]).filter(y=>y.unitId!==u.id),{unitId:u.id,note:e.target.value}]}))} style={{...inp,padding:'4px 8px',fontSize:11,marginTop:4}}/>
        </div>); })}
  </Panel>;
  if (v === 'deps') return !B.expert && ['weekly', 'monthly'].includes(session.type) ? <BlockerStep session={session}/> : <DepsStep session={session}/>;
  if (v === 'portfolioPriority') return <PortfolioPriority/>;
  if (v === 'portfolioReview') return <PortfolioReview session={session} upS={upS}/>;
  if (v === 'alignment') return <><div style={{marginBottom:10}}><AlignmentNumbers small/></div><Panel title="Lücken in der Zielkette" right={<UCChip uc="UC1" long/>}><AlignmentCascade/></Panel></>;
  if (v === 'capacity') return <><Panel title="Kapazität der Bereiche" right={<UCChip uc="UC4" long/>}><UnitLoadPanel/><div style={{marginTop:8}}><CapacityConflicts/></div></Panel><Panel title="Zusagen und Abhängigkeiten"><DepAgendaPanel format="halfyear"/></Panel></>;
  if (v === 'decisions') return <DecisionsStep session={session}/>;
  if (v === 'gates') return <GatesStep session={session}/>;
  if (v === 'balance') return <PortfolioPanel/>;
  if (v === 'gate') return <Panel title="Gate-Entscheid" sub="Genau ein Entscheid, protokolliert als Beschluss"><GateForm ventureId={session.ventureId} gateId={session.gateId} session={session}/></Panel>;
  if (v === 'expectations') return <ExpectationsStep session={session} ar={ar} upAR={upAR} upS={upS}/>;
  if (v === 'auftraege') return <AuftraegeStep session={session} upS={upS}/>;
  if (v === 'unitStatus') return <UnitStatusStep session={session}/>;
  if (v === 'agreements') return <Panel title="Zusagen vereinbaren" sub="Abhängigkeiten zwischen Bereichen auf «vereinbart» setzen oder eskalieren" right={<UCChip uc="UC6" long/>}><DepAgendaPanel format={session.type==='monthly'?'monthly':'quarterly'} unitFilter={uid} agreeAll/></Panel>;
  if (v === 'tsContrib') { const ts = B.teilstrategien.find(t=>t.unitId===uid);
    return <Panel title="Beiträge zu Jahreszielen bewerten" sub="Wirkung und Relevanz je 1 bis 4" right={<UCChip uc="UC1" long/>}>
      {(ts?.contributions||[]).map(c=>{ const r = (tr?.contributionRatings||[]).find(x=>x.goalId===c.goalId) || { goalId:c.goalId, wirkung:0, relevanz:0, kommentar:'' };
        const set = (patch) => upTR(x=>({ contributionRatings:[...(x.contributionRatings||[]).filter(y=>y.goalId!==c.goalId), { ...r, ...patch }] }));
        const Scale = ({k}) => <div style={{display:'flex',gap:2}}>{[1,2,3,4].map(n=><button key={n} onClick={()=>set({[k]:n})} style={{width:24,height:24,borderRadius:4,border:`1px solid ${r[k]===n?C.green:C.border}`,background:r[k]===n?C.green:C.surface,color:r[k]===n?'white':C.textMid,cursor:'pointer',fontSize:11}}>{n}</button>)}</div>;
        return (
          <div key={c.goalId} style={{display:'grid',gridTemplateColumns:'1fr 120px 120px 1fr',gap:8,alignItems:'center',padding:'6px 0',borderBottom:`1px solid ${C.border}`}}>
            <span style={{fontSize:12}}>🏁 {B.goals.find(g=>g.id===c.goalId)?.text}<div style={{fontSize:10,color:C.textSoft}}>{c.contributionText}</div></span>
            <div><div style={{fontSize:9,color:C.textSoft}}>Wirkung</div><Scale k="wirkung"/></div>
            <div><div style={{fontSize:9,color:C.textSoft}}>Relevanz</div><Scale k="relevanz"/></div>
            <input placeholder="Kommentar" defaultValue={r.kommentar} onBlur={e=>set({kommentar:e.target.value})} style={{...inp,padding:'4px 8px',fontSize:11}}/>
          </div>); })}
    </Panel>; }
  if (v === 'tsInitiatives') { const ts = B.teilstrategien.find(t=>t.unitId===uid); const inis = B.initiatives.filter(i=>ts&&i.tsId===ts.id);
    return <Panel title="Vorhaben einschätzen" right={<UCChip uc="UC1" long/>}>
      {inis.map(i=>{ const r = (tr?.initiativeRatings||[]).find(x=>x.initiativeId===i.id) || { initiativeId:i.id, einschaetzung:'', kommentar:'' }; const p = initiativeProgress(i, B.cards);
        const set = (patch) => upTR(x=>({ initiativeRatings:[...(x.initiativeRatings||[]).filter(y=>y.initiativeId!==i.id), { ...r, ...patch }] }));
        return (
          <div key={i.id} style={{display:'grid',gridTemplateColumns:'1fr 110px 260px 1fr',gap:8,alignItems:'center',padding:'6px 0',borderBottom:`1px solid ${C.border}`}}>
            <span style={{fontSize:12}}>🚀 {i.title} <IniStatusBadge status={i.status} small/></span>
            <ProgressBar pct={p.pct} color={C.blue} label={`${p.done}/${p.total}`}/>
            <div style={{display:'flex',gap:3}}>{['wirkt','unklar','wirkt nicht'].map(o=><button key={o} onClick={()=>set({einschaetzung:o})} style={{...s.btn(r.einschaetzung===o?({wirkt:C.green,unklar:C.amber,'wirkt nicht':C.coral}[o]):C.surface,r.einschaetzung===o?'white':C.textMid,`1px solid ${C.border}`),padding:'3px 8px',fontSize:10}}>{o}</button>)}</div>
            <input placeholder="Kommentar" defaultValue={r.kommentar} onBlur={e=>set({kommentar:e.target.value})} style={{...inp,padding:'4px 8px',fontSize:11}}/>
          </div>); })}
    </Panel>; }
  if (v === 'tsSegment') return <Panel title="Was hat sich im Segment verändert?" right={<UCChip uc="UC3" long/>}><textarea defaultValue={tr?.segmentChange||''} onBlur={e=>upTR(()=>({segmentChange:e.target.value}))} style={{...inp,minHeight:100}}/></Panel>;
  if (v === 'tsProposals') return <TsProposals session={session} tr={tr} upTR={upTR}/>;
  if (v === 'checkout') return <Checkout session={session} upS={upS} outputs={outputs} ar={ar} tr={tr} upAR={upAR} upTR={upTR}/>;
  return null;
}

function AssumptionsEditorRated({ ar, upAR }) {
  const B = useBoard();
  const rate = (id, patch) => upAR(x => { const old = (x.assumptionRatings || []).find(y => y.assumptionId === id) || { assumptionId:id, status:(B.strategy.assumptions.find(a=>a.id===id)||{}).status, begruendung:'' }; return { assumptionRatings:[...(x.assumptionRatings || []).filter(y => y.assumptionId !== id), { ...old, ...patch }] }; });
  const ctx = { ...B, annualReviewRating:(id) => (ar?.assumptionRatings || []).find(y => y.assumptionId === id) };
  return <AssumptionsWith ctx={ctx} rate={rate}/>;
}
function AssumptionsWith({ ctx, rate }) {
  // AssumptionsEditor liest Bewertungen über den Kontext; hier mit Begründung
  const B = ctx;
  const as = B.strategy.assumptions || [];
  const ST = { gueltig:['gültig',C.green], wackelt:['wackelt',C.amber], widerlegt:['widerlegt',C.coral] };
  const setA = (id, patch) => B.setStrategy(p => ({ ...p, assumptions:p.assumptions.map(a => a.id === id ? { ...a, ...patch, updatedAt:B.todayISO } : a) }));
  return <div>{as.map(a=>(
    <div key={a.id} style={{display:'grid',gridTemplateColumns:'1fr 120px 1fr',gap:6,alignItems:'center',marginBottom:5}}>
      <span style={{fontSize:12}}>{a.text}<div style={{fontSize:10,color:C.textSoft}}>Bearbeiter {a.owner||'–'}</div></span>
      <select value={a.status} onChange={e=>{setA(a.id,{status:e.target.value});rate(a.id,{status:e.target.value});}} style={{...sel,padding:'4px 6px',fontSize:11,fontWeight:700,color:ST[a.status]?.[1]}}>{Object.entries(ST).map(([k,[l]])=><option key={k} value={k}>{l}</option>)}</select>
      <input placeholder="Begründung" defaultValue={B.annualReviewRating(a.id)?.begruendung||''} onBlur={e=>rate(a.id,{begruendung:e.target.value})} style={{...inp,fontSize:11,padding:'5px 8px'}}/>
    </div>))}</div>;
}

function DepsStep({ session }) {
  const B = useBoard();
  const [from, setFrom] = useState(HFS[2]?.id || HFS[0]?.id);
  const fmt = session.type === 'tsreview' ? 'monthly' : session.type;
  return <>
    <Panel title="Abhängigkeitsmatrix" right={<UCChip uc="UC4" long/>}><DependencyMatrix initialMode={['annual','halfyear','quarterly'].includes(session.type)?'E1':'E2'}/></Panel>
    {['annual','halfyear','quarterly'].includes(session.type)&&<Panel title="Strategische Abhängigkeit erfassen" sub="Zwischen Handlungsfeldern (Typ «wirkt auf» oder «benötigt Ressource»). Erzeugt Prüfaufträge in den Teilstrategien."
      right={<div style={{display:'flex',gap:6}}><select value={from} onChange={e=>setFrom(e.target.value)} style={{...sel,width:220,padding:'4px 6px',fontSize:11}}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select><button onClick={()=>B.setModal({type:'newDep',fromId:from})} style={{...s.btn(C.navy),padding:'4px 10px',fontSize:11}}>Abhängigkeit erfassen</button></div>}>
      <div style={{fontSize:11,color:C.textMid}}>Ausgangs-Handlungsfeld wählen, dann Ziel und Typ im Dialog.</div>
    </Panel>}
    <Panel title="Agendapunkt Abhängigkeiten"><DepAgendaPanel format={fmt} unitFilter={session.unitId}/></Panel>
  </>;
}

function PortfolioPriority() {
  const B = useBoard();
  const mx = B.strategy.portfolioMatrix || {};
  const setMx = (id, k, v) => B.setStrategy(p => ({ ...p, portfolioMatrix:{ ...(p.portfolioMatrix || {}), [id]:{ wirkung:3, machbarkeit:3, ...((p.portfolioMatrix || {})[id] || {}), [k]:v } } }));
  return <Panel title="Portfolio grob priorisieren" sub="Wirkung und Machbarkeit je 1 bis 5" right={<UCChip uc="UC2" long/>}>
    {B.initiatives.filter(i=>i.status!=='abgeschlossen').map(i=>{ const m = { wirkung:3, machbarkeit:3, ...(mx[i.id]||{}) };
      return <div key={i.id} style={{display:'grid',gridTemplateColumns:'1fr 60px 150px 150px',gap:8,alignItems:'center',padding:'4px 0',borderBottom:`1px solid ${C.border}`}}>
        <span style={{fontSize:12}}>{i.title}</span><UnitChip id={i.unitId}/>
        {['wirkung','machbarkeit'].map(k=><div key={k} style={{display:'flex',gap:2,alignItems:'center'}}><span style={{fontSize:9,color:C.textSoft,width:44}}>{k}</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setMx(i.id,k,n)} style={{width:20,height:20,borderRadius:3,border:`1px solid ${m[k]===n?C.teal:C.border}`,background:m[k]===n?C.teal:C.surface,color:m[k]===n?'white':C.textMid,fontSize:9,cursor:'pointer'}}>{n}</button>)}</div>)}
      </div>; })}
  </Panel>;
}

function PortfolioReview({ session, upS }) {
  const B = useBoard();
  const pp = session.portfolioProposals || {};
  return <Panel title="Portfolio beurteilen" sub="Fortschritt, Gate, Wirkung. Vorschlag je Vorhaben wird im Schritt Beschlüsse als Vorlage geöffnet." right={<UCChip uc="UC2" long/>}>
    {B.initiatives.filter(i=>!['abgeschlossen'].includes(i.status)).map(i=>{ const p = initiativeProgress(i, B.cards); const rating = B.tsReviews.flatMap(r=>r.initiativeRatings||[]).find(r=>r.initiativeId===i.id);
      return <div key={i.id} style={{display:'grid',gridTemplateColumns:'1fr 60px 110px 120px 260px',gap:8,alignItems:'center',padding:'5px 0',borderBottom:`1px solid ${C.border}`}}>
        <span style={{fontSize:12}}>{i.title} <IniStatusBadge status={i.status} small/></span><UnitChip id={i.unitId}/>
        <ProgressBar pct={p.pct} color={C.blue} label={`${p.done}/${p.total}`}/>
        <span style={{fontSize:10,color:C.textMid}}>{i.kind==='produkt'?`Gate ${i.gate}`:i.kind}{rating?` · Bereich: ${rating.einschaetzung}`:''}</span>
        <div style={{display:'flex',gap:2}}>{PORTFOLIO_DECISIONS.map(d=><button key={d.id} onClick={()=>upS(x=>({portfolioProposals:{...(x.portfolioProposals||{}),[i.id]:d.id}}))} style={{...s.btn(pp[i.id]===d.id?d.color:C.surface,pp[i.id]===d.id?'white':d.color,`1px solid ${d.color}55`),padding:'2px 6px',fontSize:9}}>{d.label}</button>)}</div>
      </div>; })}
  </Panel>;
}

function DecisionsStep({ session }) {
  const B = useBoard();
  const [open, setOpen] = useState(null);
  const inst = SESSION_INSTANCE[session.type];
  const own = B.decisions.filter(d => d.sessionId === session.id);
  const decidedNeeds = new Set(B.decisions.map(d => d.needId).filter(Boolean));
  let cand = B.needs.filter(n => inst === 'GL' ? ['GL', 'CEO'].includes(n.instance) : (n.unitId === session.unitId));
  const extra = [];
  if (session.type === 'annual') {
    extra.push({ id:`hf:${session.id}`, title:'Handlungsfelder bestätigen bzw. anpassen', source:'Jahresbilanz', type:'teilstrategie', instance:'GL', useCase:'UC5', options:['bestätigen wie beurteilt','mit Anpassungen bestätigen'] });
    extra.push({ id:`ziele:${session.id}`, title:'Ziele für das Planungsjahr verabschieden', source:'Strategie-Quartal', type:'ziel', instance:'GL', useCase:'UC5', options:['verabschieden','mit Änderungen verabschieden'] });
    extra.push({ id:`leit:${session.id}`, title:`Leitgedanke «${B.strategy.leitgedanke}»`, source:'Strategie-Quartal', type:'sonstiges', instance:'GL', useCase:'UC5', options:['beibehalten','neu formulieren'] });
    (B.strategy.budgetRequests || []).forEach(b => extra.push({ id:`budget:${b.id}:${session.id}`, title:`Budgetantrag ${b.title} (${fmtNum(b.amount)} kCHF)`, source:`Budgetanträge ${hf(b.hf).short}`, type:'budget', amount:b.amount, context:{ amount:b.amount, hf:b.hf }, instance:'GL', useCase:'UC5', options:['in den Budgetprozess übergeben','kürzen','zurückstellen'] }));
    B.tsReviews.flatMap(r => (r.proposals || []).filter(p => ['angenommen','veraendert'].includes(p.status)).map(p => ({ r, p }))).forEach(({ r, p }) => extra.push({ id:`propumsetzen:${p.id}`, title:`Vorschlag ${r.unitId} umsetzen: ${p.text}`, source:`Teilstrategie-Review ${r.unitId}`, type: p.kind === 'ressource' ? 'ressource' : p.kind === 'initiative' ? 'freigabe' : 'teilstrategie', instance:'GL', unitId:r.unitId, useCase:'UC1', context:{ proposalId:p.id, unitId:r.unitId }, options:['umsetzen','umsetzen mit Änderungen'] }));
  }
  Object.entries(session.portfolioProposals || {}).forEach(([iniId, dec]) => { const i = B.initiatives.find(x => x.id === iniId); if (i) extra.push({ id:`pf:${iniId}:${session.id}`, title:`Vorhaben «${i.title}»: ${PORTFOLIO_DECISIONS.find(d=>d.id===dec)?.label}`, source:'Portfolio-Beurteilung', type: dec === 'stoppen' ? 'stopp' : 'priorisierung', instance:'GL', unitId:i.unitId, useCase:'UC2', context:{ itemId:iniId, unitId:i.unitId }, presetOption:PORTFOLIO_DECISIONS.find(d=>d.id===dec)?.label, options:PORTFOLIO_DECISIONS.map(d=>d.label) }); });
  cand = [...extra.filter(n => !decidedNeeds.has(n.id)).map(n => ({ age:0, ...n })), ...cand];
  cand.sort((a, b) => (b.agenda?.key === session.key) - (a.agenda?.key === session.key));
  return (
    <div style={{display:'grid',gridTemplateColumns:open?'360px 1fr':'1fr',gap:14}}>
      <Panel title={`Beschlussbedarfe (${cand.length})`} sub={`Zuständige Instanz der Session: ${INSTANCE_LABEL[inst]}`} right={<UCChip uc="UC5" long/>}>
        {cand.map(n=>(
          <div key={n.id} onClick={()=>setOpen(n)} style={{padding:'6px 8px',border:`1px solid ${open?.id===n.id?C.navy:C.border}`,borderRadius:6,marginBottom:4,cursor:'pointer',background:open?.id===n.id?C.navyP:C.surface}}>
            <div style={{fontSize:12,fontWeight:600}}>{n.agenda?.key===session.key?'📌 ':''}{n.title}</div>
            <div style={{fontSize:10,color:C.textSoft}}>{n.source}{n.age?` · ${ageLabel(n.age)}`:''}</div>
          </div>
        ))}
        <div style={{...s.caps,margin:'12px 0 6px'}}>Protokoll dieser Session ({own.length})</div>
        {own.map(d=><div key={d.id} style={{fontSize:11,marginBottom:3}}>{d.kind==='vorlage_an'?`➜ Vorlage an ${d.forwardedTo}`:d.kind==='beschluss'?'✓ Beschluss':d.kind}: {d.decisionText}</div>)}
        {own.length===0&&<div style={{fontSize:11,color:C.textSoft}}>Noch kein Beschluss. Mindestens ein Beschluss, eine Kenntnisnahme oder ein Auftrag ist für den Abschluss nötig.</div>}
      </Panel>
      {open&&<Panel title={open.ventureId?'Gate-Vorlage':'Vorlage'}>{open.ventureId?<GateForm key={open.id} ventureId={open.ventureId} gateId={open.gateId} presetDecision={open.presetDecision} needId={open.id} session={session} onDone={()=>setOpen(null)}/>:<VorlageForm key={open.id} need={open} session={session} onDone={()=>setOpen(null)}/>}</Panel>}
    </div>
  );
}

function ExpectationsStep({ session, ar, upAR, upS }) {
  const B = useBoard();
  const pa = pruefauftraege({ ...B.S, units:UNITS }, B.A);
  const started = ar?.tsPhaseStartedAt;
  const start = () => {
    upAR(() => ({ tsPhaseStartedAt:B.todayISO }));
    B.setTeilstrategien(p => p.map(t => unitsL2().some(u => u.id === t.unitId) ? { ...t, status:'entwurf' } : t));
    upS(x => ({ followUps:[...(x.followUps || []), ...unitsL2().map(u => ({ id:`fu-ts-${u.id}-${Date.now()}`, kind:'auftrag', text:`Teilstrategie gemäss Beschlüssen und Prüfaufträgen überarbeiten und vorlegen`, ownerUnit:u.id, owner:u.lead, dueDate:addDays(session.date, TS_PHASE_DAYS), status:'offen' }))] }));
  };
  return <>
    <Panel title="Erwartungen je Bereich" sub="«Was wir von Bereich X im nächsten Jahr erwarten» – erscheint als Kopfzeile ihrer Teilstrategie" right={<UCChip uc="UC6" long/>}>
      {unitsL2().map(u=>{ const e = (ar?.expectations||[]).find(x=>x.unitId===u.id)?.text || '';
        return <div key={u.id} style={{display:'grid',gridTemplateColumns:'60px 1fr',gap:8,alignItems:'center',marginBottom:6}}><UnitChip id={u.id}/>
          <input placeholder={`Was wir von ${u.name} im nächsten Jahr erwarten`} defaultValue={e} onBlur={ev=>upAR(x=>({expectations:[...(x.expectations||[]).filter(y=>y.unitId!==u.id),{unitId:u.id,text:ev.target.value}]}))} style={{...inp,fontSize:12}}/></div>; })}
    </Panel>
    <Panel title={`Prüfaufträge an Bereiche (${pa.length})`} sub="Entstehen aus strategischen Abhängigkeiten. Die Bereiche verknüpfen betroffene Vorhaben in ihrer Teilstrategie.">
      {pa.length===0&&<div style={{fontSize:11,color:C.textSoft}}>Keine. Strategische Abhängigkeiten im Schritt «Abhängigkeiten» erfassen.</div>}
      {pa.map(p=><div key={p.dep.id+p.unitId} style={{fontSize:12,marginBottom:3}}><UnitChip id={p.unitId}/> Strategische Abhängigkeit zu «{p.other.title}» ({DEP_TYPES[p.dep.type]?.label}) · {p.open?<span style={{color:C.coral}}>offen</span>:<span style={{color:C.green}}>bearbeitet</span>}</div>)}
    </Panel>
    <Panel title="Teilstrategie-Phase" sub={`4 bis 6 Wochen nach dem Strategie-Quartal: Bereiche überarbeiten ihre Teilstrategien (bis ${formatShort(addDays(session.date, TS_PHASE_DAYS))})`}>
      {started?<div style={{fontSize:12,color:C.green}}>✓ Gestartet am {formatShort(started)}. Aufträge an alle Bereiche erzeugt.</div>
        :<button onClick={start} style={{...s.btn(C.green),fontWeight:700}}>Teilstrategie-Phase starten und Bereiche beauftragen</button>}
    </Panel>
  </>;
}

function AuftraegeStep({ session, upS }) {
  const B = useBoard();
  const [f, setF] = useState({ text:'', ownerUnit:session.unitId || unitsL2()[0]?.id, dueDate:addDays(B.todayISO, 30) });
  const list = (session.followUps || []).filter(x => x.kind === 'auftrag');
  const add = () => { if (!f.text.trim()) return; upS(x => ({ followUps:[...(x.followUps || []), { id:`fu${Date.now()}`, kind:'auftrag', text:f.text.trim(), ownerUnit:f.ownerUnit, owner:unit(f.ownerUnit).lead, dueDate:f.dueDate, status:'offen' }] })); setF({ ...f, text:'' }); };
  const report = () => {
    const txt = buildBoardReport({ period:`${ftitle(session.type)} ${formatShort(session.date)}`, todayISO:B.todayISO, annualStrategy:B.strategy, initiatives:B.initiatives, cards:B.cards, kpis:B.kpis, review:null, ressorts:B.ressorts, scores:[] });
    B.createDecision({ id:`bericht:${session.id}`, title:'Halbjahresbericht an den Verwaltungsrat', source:'Portfolio-Quartal', type:'sonstiges' }, { type:'sonstiges', proposalText:txt.slice(0, 400), decisionText:'Halbjahresbericht an den VR freigegeben', option:'freigeben', owner:'CEO', dueDate:addDays(B.todayISO, 14), kind:'beschluss', deviation:'' }, session, 'GL', { ok:true });
  };
  return <Panel title="Aufträge festhalten" sub="Jeder Auftrag mit Verantwortung und Datum" right={<UCChip uc="UC6" long/>}>
    <div style={{display:'grid',gridTemplateColumns:'1fr 90px 140px 110px',gap:6,marginBottom:10}}>
      <input placeholder="Auftrag (Verb + Ergebnis)" value={f.text} onChange={e=>setF({...f,text:e.target.value})} style={inp}/>
      <select value={f.ownerUnit} onChange={e=>setF({...f,ownerUnit:e.target.value})} style={sel}>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select>
      <input type="date" value={f.dueDate} onChange={e=>setF({...f,dueDate:e.target.value})} style={inp}/>
      <button onClick={add} style={s.btn(C.teal)}>Beauftragen</button>
    </div>
    {list.map(a=><div key={a.id} style={{fontSize:12,marginBottom:3}}>📋 {a.text} <UnitChip id={a.ownerUnit} small/> bis {formatShort(a.dueDate)}</div>)}
    {list.length===0&&<div style={{fontSize:11,color:C.textSoft}}>Noch keine Aufträge.</div>}
    {session.type==='halfyear'&&<div style={{marginTop:12}}><button onClick={report} disabled={B.decisions.some(d=>d.needId===`bericht:${session.id}`)} style={s.btn(C.navy)}>{B.decisions.some(d=>d.needId===`bericht:${session.id}`)?'✓ Bericht an den VR freigegeben':'Bericht an den VR freigeben'}</button></div>}
  </Panel>;
}

function UnitStatusStep({ session }) {
  const B = useBoard();
  const openItem = useOpenItem();
  const [g, setG] = useState({});
  const units = session.unitId ? [unit(session.unitId)] : unitsL2();
  const add = (i) => { const text = (g[i.id] || '').trim(); if (!text) return; B.setInitiatives(p => p.map(x => x.id === i.id ? { ...x, guidance:[...(x.guidance || []), { date:B.todayISO, text, by:SESSION_INSTANCE[session.type] === 'GL' ? 'GL' : session.unitId }] } : x)); setG({ ...g, [i.id]:'' }); };
  if (['monthly', 'weekly'].includes(session.type)) {
    const cards = B.cards.filter(c => c.col !== 'done' && (!session.unitId || c.unitId === session.unitId));
    return <Panel title="Stand der Aufgaben" right={<span style={{display:'flex',gap:6,alignItems:'center'}}><button data-step-new-task onClick={()=>B.setModal({type:'newThema',defaultUnit:session.unitId})} style={{...s.btn(C.teal),padding:'3px 10px',fontSize:11}}>+ Aufgabe</button>{B.expert&&<UCChip uc="UC2" long/>}</span>}>
      {cards.map(c=><div key={c.id} onClick={()=>openItem({kind:'massnahme',id:c.id})} style={{display:'flex',gap:8,alignItems:'center',padding:'4px 0',borderBottom:`1px solid ${C.border}`,cursor:'pointer',fontSize:12}}>
        <PersonAvatar id={c.owner} size={18}/><span style={{flex:1}}>{c.title}</span><span style={{fontSize:10,color:C.textSoft}}>{boardColDef(c.col,B.expert)?.label||c.col}</span>
        {B.A.delay.delayed.has(c.id)&&<span style={s.tag(C.coral,C.coralP)}>⏰ verzögert</span>}{B.A.delay.affected.has(c.id)&&<span style={s.tag(C.amber,C.amberP)}>⚠ betroffen</span>}
        <span style={{fontSize:10,color:c.dueDate<B.todayISO?C.coral:C.textSoft}}>bis {formatShort(c.dueDate)}</span></div>)}
    </Panel>;
  }
  return <>{units.map(u=>{ const r = B.ressorts[u.id] || {}; const inis = B.initiatives.filter(i=>i.unitId===u.id&&!['abgeschlossen','gestoppt'].includes(i.status));
    return <Panel key={u.id} title={`${u.name}`} sub={`Bereichsbericht: ${r.highlights||'–'}`} color={u.color} right={<UCChip uc="UC2" long/>}>
      {inis.map(i=>{ const p = initiativeProgress(i, B.cards); const gl = (i.guidance||[]).at(-1);
        return <div key={i.id} style={{display:'grid',gridTemplateColumns:'1fr 100px 1fr 1fr 80px',gap:6,alignItems:'center',padding:'4px 0',borderBottom:`1px solid ${C.border}`}}>
          <span style={{fontSize:12}}>{i.title}</span><ProgressBar pct={p.pct} color={C.blue} label={`${p.done}/${p.total}`}/>
          <span style={{fontSize:10,color:C.textMid}}>{gl?`🧭 ${gl.text} (${formatShort(gl.date)})`:'keine Guidance'}</span>
          <input placeholder="Guidance geben" value={g[i.id]||''} onChange={e=>setG({...g,[i.id]:e.target.value})} style={{...inp,padding:'3px 6px',fontSize:11}}/>
          <button onClick={()=>add(i)} style={{...s.btn(C.teal),padding:'3px 6px',fontSize:10}}>Festhalten</button>
        </div>; })}
    </Panel>; })}</>;
}

function TsProposals({ session, tr, upTR }) {
  const B = useBoard();
  const [f, setF] = useState({ kind:'beitrag', text:'' });
  const out = B.A.list.filter(d => d.active && d.fromUnit === session.unitId && d.crossUnit);
  const add = (p) => upTR(x => ({ proposals:[...(x.proposals || []), { id:`pr-${session.unitId}-${Date.now()}`, status:'offen', glNote:'', ...p }] }));
  const KINDS = { beitrag:'Beitrag anpassen', initiative:'Vorhaben stoppen oder neu', ressource:'Ressourcenbedarf', abhaengigkeit:'Abhängigkeit eskalieren' };
  return <Panel title="Vorschläge an die Leitung" sub="Werden im Strategie-Quartal im Schritt «Teilstrategie-Reviews würdigen» angezeigt und erhalten dort einen Status" right={<UCChip uc="UC1" long/>}>
    <div style={{display:'grid',gridTemplateColumns:'200px 1fr 110px',gap:6,marginBottom:10}}>
      <select value={f.kind} onChange={e=>setF({...f,kind:e.target.value})} style={sel}>{Object.entries(KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <input placeholder="Vorschlag" value={f.text} onChange={e=>setF({...f,text:e.target.value})} style={inp}/>
      <button onClick={()=>{if(f.text.trim()){add({kind:f.kind,text:f.text.trim()});setF({...f,text:''});}}} style={s.btn(C.green)}>Vorschlagen</button>
    </div>
    {out.length>0&&<div style={{marginBottom:10}}><div style={{...s.caps,fontSize:9,marginBottom:4}}>Abhängigkeiten nach aussen eskalieren</div>
      {out.map(d=><div key={d.id} style={{display:'flex',gap:6,alignItems:'center',fontSize:11,marginBottom:3}}><span style={{flex:1}}>{DEP_TYPES[d.type]?.icon} {unit(d.fromUnit).short||d.fromUnit} braucht von {d.toUnit===glUnitId()?'Leitung':unit(d.toUnit).short||d.toUnit}: {d.description||d.from.title}</span>
        <button onClick={()=>add({kind:d.type==='benoetigt_ressource'?'ressource':'abhaengigkeit',text:`${d.type==='benoetigt_ressource'?'Ressource':'Leistung'} von ${unit(d.toUnit).name} eskalieren: ${d.description||d.from.title}`,dependencyId:d.id})} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),padding:'2px 8px',fontSize:10}}>Eskalieren</button></div>)}</div>}
    {(tr?.proposals||[]).map(p=><div key={p.id} style={{fontSize:12,marginBottom:3}}>💡 {p.text} <span style={{fontSize:10,color:C.textSoft}}>({KINDS[p.kind]||p.kind} · {p.status})</span></div>)}
  </Panel>;
}

function Checkout({ session, upS, outputs, ar, tr, upAR, upTR }) {
  const B = useBoard();
  const [openTxt, setOpenTxt] = useState('');
  const canClose = outputs.count > 0;
  const close = () => {
    const fus = [
      ...outputs.dec.map(d => ({ id:`fu-${d.id}`, kind: d.kind === 'vorlage_an' ? 'vorlage' : 'beschluss', text:d.decisionText, ownerUnit:d.unitId || 'GL', owner:d.owner, dueDate:d.dueDate, status: d.kind === 'kenntnisnahme' ? 'erledigt' : 'offen', refId:d.id })),
      ...openTxt.split('\n').map(t => t.trim()).filter(Boolean).map((t, i) => ({ id:`fu-o${Date.now()}${i}`, kind:'offen', text:t, ownerUnit:session.unitId || 'GL', owner:'', dueDate:addDays(B.todayISO, 30), status:'offen' })),
    ];
    upS(x => ({ phase:'abgeschlossen', completedAt:B.todayISO, completedSteps:[...new Set([...(x.completedSteps || []), 'checkout'])], followUps:[...(x.followUps || []), ...fus] }));
    if (tr) upTR(() => ({ completedAt:B.todayISO }));
    if (ar) upAR(() => ({ completedAt:B.todayISO }));
    B.setRun(null);
  };
  return <Panel title="Check-out und Abschluss" sub="Die Nachbereitungsliste entsteht aus Beschlüssen, Aufträgen, Zusagen und offen gelassenen Punkten.">
    <div style={{display:'flex',gap:10,marginBottom:10,fontSize:12}}>
      <span>Beschlüsse/Kenntnisnahmen: <strong>{outputs.dec.length}</strong></span><span>Aufträge: <strong>{outputs.auftraege.length}</strong></span>{session.type==='tsreview'&&<span>Vorschläge: <strong>{outputs.proposals.length}</strong></span>}
    </div>
    <label style={s.label}>Offen gelassen (eine Zeile je Punkt)</label>
    <textarea value={openTxt} onChange={e=>setOpenTxt(e.target.value)} style={{...inp,minHeight:60,marginBottom:10}}/>
    <div style={{display:'flex',gap:8,alignItems:'center'}}>
      <button onClick={()=>B.setModal({type:'scoreInput',sessionType:session.type})} style={s.btn(C.bg,C.teal,`1px solid ${C.tealM}`)}>Check-out-Score erfassen</button>
      <span style={{flex:1}}/>
      {!canClose&&<span style={{fontSize:11,color:C.coral}}>Abschluss erst mit mindestens einem Beschluss, einer Kenntnisnahme{session.type==='tsreview'?', einem Vorschlag':''} oder einem Auftrag.</span>}
      <button onClick={close} disabled={!canClose} style={{...s.btn(canClose?C.navy:C.border),fontWeight:700,opacity:canClose?1:.5}}>{session.type==='tsreview'?'Review abschliessen':'Session abschliessen'} →</button>
    </div>
  </Panel>;
}

// Tabelle «Wer entscheidet was» nach Stufe (Paket E)
export function CompetenceTable() {
  const B = useBoard();
  const lim = competenceLimits(B.competence);
  const rows = [
    ['Aufgaben, Zusagen', 'aufgabe'], ['Priorisierung, Freigabe eines Vorhabens', 'priorisierung'], ['Stopp eines Vorhabens, Besetzung im Bereich', 'stopp'],
    ['Budget', 'budget'], ['Quartalsziel, Einstellung, Option wird Bereich, Aufstieg der Stufe', 'ziel'],
  ];
  const lbl = (i) => (i === 'EINHEIT' ? 'Bereich' : INSTANCE_LABEL[i]);
  const cell = (type, lvl) => type === 'budget' ? (lvl === 1 ? 'Leitung' : `Bereich bis ${lvl === 2 ? lim.budgetL2 : lim.budgetL3} kCHF, darüber Leitung`) : lbl(requiredInstance(B.competence, type, 0, { id:'X', level:2, autonomy:lvl }));
  const td = { padding:'5px 8px', borderBottom:`1px solid ${C.border}`, fontSize:11 };
  return (
    <table style={{borderCollapse:'collapse',width:'100%'}}>
      <thead><tr>{['Entscheidtyp', 'Stufe 1', 'Stufe 2', 'Stufe 3'].map(h => <th key={h} style={{...td,textAlign:'left',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
      <tbody>
        {rows.map(([label, type]) => <tr key={type}><td style={{...td,fontWeight:600}}>{label}</td>{[1, 2, 3].map(l => <td key={l} style={td}>{cell(type, l)}</td>)}</tr>)}
        <tr><td style={{...td,fontWeight:600}}>Budget über {lim.budgetVR} kCHF</td>{[1, 2, 3].map(l => <td key={l} style={td}>Verwaltungsrat</td>)}</tr>
      </tbody>
    </table>
  );
}
