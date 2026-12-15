import { useState, useContext } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";

import { CONFIG, getTodayISO, setTodayOverride, hasTodayOverride, isoWeek, quarterOf, quarterLabel, monthName, monthKey, formatDate, formatShort, formatMonthYear, mondayOf, addDays, addMonths, MONTH_SHORT, MONTH_NAMES, weekdayShort, monthOf, isValidISO } from './v11/config.js';
import { C, s, AMPEL } from './v11/theme.js';
import { load, save, usePersisted, resetAll, ensureSchema, getScenario, setScenario, SCENARIOS } from './v11/storage.js';
import {
  PERSONS, HFS, UNITS, CAPABILITIES, SWIMLANES, AKT_STATUS, Q_ITEMS, INI_STATUS, KASKADE_META, CAPACITY_LIMITS, HIDDEN_INI_STATUS, PORTFOLIO_DECISIONS,
  RT, DEFAULT_ORG, glUnitId, person, INI_KINDS, GATES, applyOrg, applyRuntime, genId, hf, unit, glMembers, personsOfUnit, shareOf, unitsL2, colsFor, nextColFor, boardCol, boardColDef, CLOSE_QUESTIONS, colDef, swimDef, allAktDone, allMassnahmenDone, capacityFor, capacityDays, usedDays,
} from './v11/org.js';
import { analyze, VIEW_FORMAT, nextDepId } from './v11/deps.js';
import { PipelineView, VentureDetail, GateForm, PostLaunchBlock } from './v11/PipelineViews.jsx';
import { applyGateDecision, gateLabel, GATE_DECISIONS, DEFAULT_GATE_CRITERIA, DEFAULT_REVIEWERS, DEFAULT_PIPELINE_SETTINGS } from './v11/pipeline.js';
import { BoardCtx, parsePerspective, FOREGROUND } from './v11/ctx.js';
import { DependencyDialog, ItemDepsSection, DepAgendaPanel, UnitView, RessortUnitCard, DecisionRegister, PerspectiveSelect, UnitChip, TierChip, UnitLoadPanel, DependencyMatrix } from './v11/LevelViews.jsx';
import { PREP_CHECKS, decisionNeeds, alignment as computeAlignment, normalizeDecision, nextFormat, cycleEvents, sessionKey, DEFAULT_COMPETENCE, hasLever, prepSummary, daysUntil, TS_REVIEW_LEAD_DAYS } from './v11/process.js';
import { HeuteView, Page, ZieleListe, ZusagenListe, HorizontePage, RhythmusKalender, QuarterHistory, OptionenSimple, HorizonStrip } from './v11/MainViews.jsx';
import { COCKPIT_SECTIONS, COCKPIT_TREND_KPIS, isLeitung, sectionKpis, cockpitSignals, buildUp, perspectives } from './v11/cockpit.js';
import { calYear, currentMilestone, goalsOfYear, goalsOnTrack } from './v11/goals.js';
import { MilestoneBar, BottleneckCard, BalanceCard, PulseTable } from './v11/MainViews.jsx';
import { latestPulse } from './v11/pulse.js';
import { MODES, iniMode, protectedChange } from './v11/balance.js';
import { nextWeeklyFor, nextMonthlyFor } from './v11/rhythm.js';
import { SteuerungView, AusrichtungView, VorhabenView, ZusagenView, BeschluesseView, FormateView, GuidedRun, VorlageForm, AlignmentNumbers, UCChip } from './v11/ProcessViews.jsx';
import { normalizeKpis, kpiStatus, kpiDelta, kpiTargetLabel, fmtNum } from './v11/kpis.js';
import { DEFAULT_CADENCE, FORMAT_META, FORMAT_ORDER, normalizeCadence, formatTitle, replacedBy, nextEvent, planningYear } from './v11/cadence.js';
import { agendaFor, withTimes, totalMinutes } from './v11/agendas.js';
import { initiativeProgress, hfProgress } from './v11/rollup.js';
import { buildDemoData } from './v11/demoData.js';
import { PersonAvatar, PrioTag, QualityProgress, BlockingIndicator, IniStatusBadge, Sparkline, SegTabs, ProgressBar, AgendaList, ScoreChart, CadenceCalendar } from './v11/ui.jsx';
import { YearView, HalfYearView, GOAL_STATUS } from './v11/StrategyViews.jsx';
import { AdminModal, INIT_ADMIN, normalizeAdmin } from './v11/AdminModal.jsx';

// ══ START: Schema prüfen, Demo-Datum laden (keine Migration aus v10) ══
ensureSchema();
setTodayOverride(load('demoToday', null));
const today = () => getTodayISO();
const useBoardCtx = () => useContext(BoardCtx);

// ══ KAPAZITÄT ════════════════════════════════════════════════════
function CapacitySidebar({ capacity, cards, mk, onEdit, persons }) {
  const cap = capacityFor(capacity, mk);
  const list = persons || glMembers();
  return (
    <div style={{padding:'14px 16px', borderBottom:`1px solid ${C.border}`}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
        <div style={{...s.caps,fontSize:9}}>Kapazität · {monthName(`${mk}-01`)}</div>
        <button onClick={onEdit} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),padding:'3px 8px',fontSize:9}}>✏ Anpassen</button>
      </div>
      {list.map(p => {
        const pc = cap[p.id];
        const days = capacityDays(pc);
        const usedBS = usedDays(cards, p.id, 'bereichsspezifisch');
        const usedG  = usedDays(cards, p.id, 'gemeinsam');
        const usedCEO = usedDays(cards, p.id, 'ceo');
        return (
          <div key={p.id} style={{marginBottom:10,background:C.bg,borderRadius:8,padding:'9px 10px',border:`1px solid ${C.border}`}}>
            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
              <PersonAvatar id={p.id} size={20} />
              <div style={{flex:1}}>
                <div style={{fontSize:11,fontWeight:700,color:p.color}}>{p.id} · {p.role}</div>
                <div style={{fontSize:9,color:C.textSoft}}>{pc.totalDays} AT gesamt · {days.available} AT verfügbar</div>
              </div>
            </div>
            <div style={{height:8,borderRadius:4,overflow:'hidden',display:'flex',marginBottom:6,gap:1}}>
              <div style={{width:`${pc.intern}%`,background:C.border,flexShrink:0}} />
              <div style={{width:`${pc.bereichsspezifisch}%`,background:C.blue,flexShrink:0}} />
              <div style={{width:`${pc.gemeinsam}%`,background:C.teal,flexShrink:0}} />
              {pc.ceo>0&&<div style={{width:`${pc.ceo}%`,background:C.amber,flexShrink:0}} />}
            </div>
            {[
              {key:'bs',label:'Bereich',avail:days.bs,used:usedBS,color:C.blue},
              {key:'g',label:'Gemeinsam',avail:days.gemeinsam,used:usedG,color:C.teal},
              ...(days.ceo>0||usedCEO>0?[{key:'ceo',label:'CEO-Entsch.',avail:days.ceo,used:usedCEO,color:C.amber}]:[]),
            ].map(({key,label,avail,used,color})=>{
              const pct = avail>0?Math.min(100,Math.round(used/avail*100)):used>0?100:0;
              const over = used>avail;
              return (
                <div key={key} style={{display:'flex',alignItems:'center',gap:5,marginBottom:2}}>
                  <span style={{fontSize:9,color:C.textSoft,width:62,flexShrink:0}}>{label}</span>
                  <div style={{flex:1,height:4,background:`${color}20`,borderRadius:2,overflow:'hidden'}}>
                    <div style={{height:'100%',width:`${pct}%`,background:over?C.coral:color,borderRadius:2}} />
                  </div>
                  <span style={{fontSize:9,fontWeight:700,color:over?C.coral:color,minWidth:52}}>{used}/{avail} AT {over&&'⚠️'}</span>
                </div>
              );
            })}
            <div style={{fontSize:9,color:C.textSoft,marginTop:4,paddingTop:4,borderTop:`1px solid ${C.border}`}}>🔒 Intern: <strong>{days.blocked} AT</strong> ({pc.intern}%)</div>
          </div>
        );
      })}
    </div>
  );
}

function CapacityModal({ capacity, mk, onSave, onClose, persons }) {
  const PL = persons || glMembers();
  const [vals, setVals] = useState(() => JSON.parse(JSON.stringify(capacityFor(capacity, mk))));
  const upd=(pid,key,rawVal)=>{const max=key==='totalDays'?31:100;const val=Math.max(0,Math.min(max,parseInt(rawVal)||0));setVals(prev=>({...prev,[pid]:{...prev[pid],[key]:val}}));};
  const sum=(v)=>(v.intern||0)+(v.bereichsspezifisch||0)+(v.gemeinsam||0)+(v.ceo||0);
  const valid=(pid)=>{const v=vals[pid];return sum(v)===100&&Object.entries(CAPACITY_LIMITS).every(([k,max])=>max==null||(v[k]||0)<=max);};
  const allValid=PL.every(p=>valid(p.id));
  const ROWS=[
    {key:'intern',label:'1) Bereichsintern (blockiert)',max:CAPACITY_LIMITS.intern,color:C.slate},
    {key:'bereichsspezifisch',label:'2) Bereichsthemen',max:CAPACITY_LIMITS.bereichsspezifisch,color:C.blue},
    {key:'gemeinsam',label:'3) Gemeinsame Themen',max:CAPACITY_LIMITS.gemeinsam,color:C.teal},
    {key:'ceo',label:'4) CEO-Entscheidungen',max:CAPACITY_LIMITS.ceo,color:C.amber},
  ];
  const cellH={padding:'8px 10px',background:C.bg,borderBottom:`2px solid ${C.border}`,textAlign:'center',minWidth:96};
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:12}}>{formatMonthYear(`${mk}-01`)} · Summe der 4 Kategorien je Person exakt 100 %.</p>
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead>
            <tr>
              <th style={{...cellH,textAlign:'left',minWidth:200,fontSize:10,color:C.textSoft}}>Kategorie</th>
              {PL.map(p=><th key={p.id} style={cellH}><div style={{display:'flex',justifyContent:'center'}}><PersonAvatar id={p.id} size={24}/></div><div style={{fontSize:9,fontWeight:700,color:p.color,marginTop:3}}>{p.id}</div></th>)}
            </tr>
            <tr>
              <td style={{padding:'6px 10px',background:C.bg,borderBottom:`1px solid ${C.border}`,fontSize:11,fontWeight:600}}>Arbeitstage</td>
              {PL.map(p=><td key={p.id} style={{padding:'4px 8px',background:C.bg,borderBottom:`1px solid ${C.border}`,textAlign:'center'}}><input type="number" min="1" max="31" value={vals[p.id]?.totalDays??20} onChange={e=>upd(p.id,'totalDays',e.target.value)} style={{...s.input,textAlign:'center',width:60,padding:'5px 6px',fontSize:13,fontWeight:700}}/></td>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row,ri)=>(
              <tr key={row.key} style={{background:ri%2===0?C.surface:'#FAFBFC'}}>
                <td style={{padding:'8px 10px',borderBottom:`1px solid ${C.border}`}}><div style={{display:'flex',alignItems:'center',gap:6}}><div style={{width:10,height:10,borderRadius:2,background:row.color}}/><div><div style={{fontSize:12,fontWeight:600}}>{row.label}</div><div style={{fontSize:10,color:C.textSoft}}>{row.max?`Max ${row.max}%`:''}</div></div></div></td>
                {PL.map(p=>{const val=vals[p.id]?.[row.key]||0;const over=row.max&&val>row.max;return(
                  <td key={p.id} style={{padding:'6px 8px',borderBottom:`1px solid ${C.border}`,textAlign:'center'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:2}}><input type="number" min="0" max="100" value={val} onChange={e=>upd(p.id,row.key,e.target.value)} style={{...s.input,textAlign:'center',width:54,padding:'5px 4px',fontSize:13,fontWeight:700,borderColor:over?C.coral:C.border,color:over?C.coral:C.text}}/><span style={{fontSize:11,color:C.textSoft}}>%</span></div>
                    <span style={{fontSize:9,color:C.textSoft}}>{parseFloat(((vals[p.id]?.totalDays||20)*val/100).toFixed(1))} AT</span>
                  </td>);})}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{background:C.bg}}>
              <td style={{padding:'8px 10px',fontWeight:700,fontSize:12}}>Summe</td>
              {PL.map(p=>{const v=sum(vals[p.id]||{});const ok=v===100;return(<td key={p.id} style={{padding:'8px',textAlign:'center'}}><div style={{fontSize:16,fontWeight:800,color:ok?C.green:C.coral}}>{v}%</div><div style={{fontSize:9,color:ok?C.green:C.coral}}>{ok?'✓ OK':'≠ 100'}</div></td>);})}
            </tr>
          </tfoot>
        </table>
      </div>
      {!allValid&&<div style={{background:C.coralP,border:`1px solid ${C.coral}`,borderRadius:8,padding:'10px 14px',marginTop:12,fontSize:12,color:C.coral}}>⚠ Summe je Person = 100 %, Bereichsintern ≤ 80 %, Bereichsthemen ≤ 20 %, Gemeinsame Themen ≤ 80 %.</div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>{if(allValid)onSave(Object.fromEntries(PL.map(p=>[p.id,vals[p.id]])));}} style={{...s.btn(allValid?C.teal:C.border),opacity:allValid?1:.5}}>Speichern →</button>
      </div>
    </>
  );
}

// ══ INITIATIVE ERFASSEN / BEARBEITEN (Ebene 2) ══════════════════
function InitiativeModal({ ini, defaultHf, defaultUnit, defaultGoalId, goals, teilstrategien, year, onSave, onClose }) {
  const T = today();
  const CY = calYear(T);
  const Bx = useBoardCtx(); const ex = !!Bx?.expert;
  const [more, setMore] = useState(ex || !!ini);
  const [f,setF]=useState(()=>ini?{capabilities:[],participatingUnits:[],kind:'intern',...ini}:{
    id:genId(), title:'', desc:'', ergebnis:'', unitId:defaultUnit||unitsL2()[0]?.id, tsId:'', goalId:defaultGoalId||'', hf:defaultHf||HFS[0]?.id, owner:'', status:'geplant',
    from:monthKey(addMonths(T,1)), to:Bx?.expert?monthKey(addMonths(T,9)):`${goals.find(g=>g.id===defaultGoalId)?.year||CY}-12`, budget:0, kind:'intern', gate:null, outcome:null, postLaunchKpi:null,
    capabilities:[], participatingUnits:[], nachhaltigkeit:false, nachhaltigkeitBezug:'', verzoegert:false, created:T, completed:null });
  const up=(patch)=>setF(p=>({...p,...patch}));
  const unitTs = teilstrategien.filter(t=>t.unitId===f.unitId).sort((a,b)=>Math.abs(a.year-year)-Math.abs(b.year-year));
  const ts = teilstrategien.find(t=>t.id===f.tsId) || unitTs[0];
  const contribGoals = (ts?.contributions||[]).map(c=>goals.find(g=>g.id===c.goalId)).filter(Boolean);
  const goal = goals.find(g=>g.id===f.goalId);
  const unitPersons = personsOfUnit(f.unitId);
  const inp={...s.input,marginBottom:0}; const sel={...inp,cursor:'pointer'};
  // Ohne Expertenmodus gibt es keine Teilstrategie: Jedes Vorhaben dient einem Jahresziel
  // (laufendes oder nächstes Jahr) und erbt dessen Handlungsfeld.
  const goalChoices = ex ? contribGoals : goals.filter(g=>(Number(g.year)===CY||Number(g.year)===CY+1)&&g.status!=='erreicht'&&g.status!=='verfehlt'||g.id===f.goalId);
  const guard = protectedChange(ini, f);
  const valid = f.title.trim() && (ex ? !!ts : !!goal) && !guard;
  const save=()=>{ if(!valid) return; onSave({...f, title:f.title.trim(), tsId:ts?.id||'', goalId:goalChoices.some(g=>g.id===f.goalId)?f.goalId:'', hf:goal?.hf||f.hf, owner:f.owner||unitPersons[0]?.id||unit(f.unitId).lead,
    gate:f.kind==='produkt'?(f.gate||'exploration'):null, outcome:f.kind==='pruefung'?(f.outcome||'offen'):null,
    postLaunchKpi:f.kind==='produkt'?(f.postLaunchKpi||{label:'',target:0,periods:[]}):null }); };
  const setCap=(i,patch)=>up({capabilities:f.capabilities.map((c,j)=>j===i?{...c,...patch}:c)});
  return (
    <>
      {!ex&&<div data-new-initiative style={{display:'grid',gridTemplateColumns:'2fr 2fr 1fr 1fr',gap:10,marginBottom:10}}>
        <div><label style={s.label}>Was? *</label><input autoFocus aria-label="Was soll das Vorhaben erreichen?" style={inp} value={f.title} onChange={e=>up({title:e.target.value})} placeholder="Was soll das Vorhaben erreichen?"/></div>
        <div><label style={s.label}>Wozu? (Jahresziel) *</label><select aria-label="Wozu? (Jahresziel)" style={{...sel,borderColor:goal?C.border:C.coral}} value={f.goalId||''} onChange={e=>{const g=goals.find(x=>x.id===e.target.value); up({goalId:e.target.value,...(g&&!ini?{to:`${g.year}-12`}:{})});}}><option value="">Jahresziel wählen</option>{goalChoices.map(g=><option key={g.id} value={g.id}>{hf(g.hf).name}: {g.text.slice(0,60)}{Number(g.year)!==CY?` (${g.year})`:''}</option>)}</select></div>
        <div><label style={s.label}>Wer?</label><select aria-label="Wer?" style={sel} value={f.owner||''} onChange={e=>{const pu=PERSONS.find(p=>p.id===e.target.value);up({owner:e.target.value,...(pu&&!pu.gl?{unitId:pu.unitId}:{})});}}><option value="">Leitung des Bereichs</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div><label style={s.label}>Bis wann?</label><input aria-label="Bis wann?" type="month" style={inp} value={f.to} onChange={e=>up({to:e.target.value})}/></div>
      </div>}
      {!more&&<button onClick={()=>setMore(true)} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 12px',fontSize:11}}>Mehr: Bereich, Beschreibung, Budget, heute oder morgen</button>}
      {more&&<>
      {ex&&<div style={{background:C.blueP,border:`1px solid ${C.blue}30`,borderRadius:8,padding:'10px 14px',marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,color:C.blue,marginBottom:2}}>🚀 Vorhaben · Ebene E2 · Zeithorizont 3–12 Monate</div>
        <div style={{fontSize:11,color:C.textMid}}>Hängt an der Teilstrategie des federführenden Bereichs und dient einem ihrer Beiträge zu einem Ziel.</div>
      </div>}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:12}}>
        {(ex||ini)&&<div style={{gridColumn:'1/-1'}}><label style={s.label}>Bezeichnung *</label><input style={inp} value={f.title} onChange={e=>up({title:e.target.value})} placeholder="Was soll das Vorhaben konkret erreichen?"/></div>}
        <div style={{gridColumn:'1/-1'}}><label style={s.label}>Ziel & Beschreibung</label><textarea style={{...inp,resize:'vertical',minHeight:44}} value={f.desc||''} onChange={e=>up({desc:e.target.value})}/></div>
        <div><label style={s.label}>Federführender Bereich</label><select style={sel} value={f.unitId} onChange={e=>up({unitId:e.target.value,tsId:'',goalId:'',owner:''})}>{UNITS.filter(u=>ex||u.status!=='geplant').map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        {ex&&<div><label style={s.label}>Teilstrategie *</label><select style={{...sel,borderColor:ts?C.border:C.coral}} value={ts?.id||''} onChange={e=>up({tsId:e.target.value,goalId:''})}>{unitTs.length===0&&<option value="">— keine Teilstrategie —</option>}{unitTs.map(t=><option key={t.id} value={t.id}>{t.id}</option>)}</select>{!ts&&<div style={{fontSize:10,color:C.coral}}>Zuerst in der Ansicht «Bereich» eine Teilstrategie anlegen.</div>}</div>}
        {ex&&<div><label style={s.label}>Beitrag zu Ziel</label><select style={sel} value={f.goalId||''} onChange={e=>up({goalId:e.target.value})}><option value="">ohne Zielbezug</option>{goalChoices.map(g=><option key={g.id} value={g.id}>{g.year?`${g.year} · `:''}{g.text.slice(0,50)}</option>)}</select></div>}
        {ex&&!goal&&<div><label style={s.label}>Handlungsfeld</label><select style={sel} value={f.hf} onChange={e=>up({hf:e.target.value})}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></div>}
        {(ex||ini)&&<div><label style={s.label}>Verantwortlich</label><select style={sel} value={f.owner||''} onChange={e=>up({owner:e.target.value})}><option value="">Leitung des Bereichs</option>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
        <div><label style={s.label}>Status</label><select style={sel} value={f.status} onChange={e=>up({status:e.target.value})}>{INI_STATUS.filter(st=>!['pausiert','gestoppt'].includes(st.id)||st.id===f.status).map(st=><option key={st.id} value={st.id}>{st.label}</option>)}</select><div style={{fontSize:9,color:C.textSoft}}>Pausieren und Stoppen nur über Beschluss</div></div>
        <div><label style={s.label}>Von</label><input type="month" style={inp} value={f.from} onChange={e=>up({from:e.target.value})}/></div>
        {(ex||ini)&&<div><label style={s.label}>Bis</label><input type="month" style={inp} value={f.to} onChange={e=>up({to:e.target.value})}/></div>}
        <div><label style={s.label}>Budget (kCHF)</label><input type="number" min={ini&&iniMode(ini)==='morgen'?Number(ini.budget)||0:0} style={inp} value={f.budget||0} onChange={e=>up({budget:Number(e.target.value)||0})}/></div>
        {!ex&&<div><label style={s.label}>Geschäft heute oder morgen?</label><select aria-label="Geschäft heute oder morgen?" style={sel} value={iniMode(f)} disabled={!!ini&&iniMode(ini)==='morgen'} onChange={e=>up({mode:e.target.value})}>{Object.entries(MODES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><div style={{fontSize:9,color:C.textSoft}}>{ini&&iniMode(ini)==='morgen'?'Geschützt: Modus und Budget sinken nur über einen Beschluss der Leitung':'Morgen: neue Felder, neue Fähigkeiten, Piloten'}</div></div>}
        {guard&&<div data-guard style={{gridColumn:'1/-1',fontSize:11,color:C.coral}}>{guard}</div>}
        <div style={{gridColumn:'1/-1'}}><label style={s.label}>Beteiligte Bereiche</label><div style={{display:'flex',gap:10,flexWrap:'wrap',fontSize:12}}>{UNITS.filter(u=>u.id!==f.unitId&&(ex||u.status!=='geplant')).map(u=><label key={u.id}><input type="checkbox" checked={(f.participatingUnits||[]).includes(u.id)} onChange={e=>up({participatingUnits:e.target.checked?[...(f.participatingUnits||[]),u.id]:(f.participatingUnits||[]).filter(x=>x!==u.id)})}/> {u.short||u.name}</label>)}</div></div>
        {ex&&<div><label style={s.label}>Art</label><select style={sel} value={f.kind} onChange={e=>up({kind:e.target.value})}>{Object.entries(INI_KINDS).filter(([k])=>k!=='produkt'||f.kind==='produkt').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>}
        {ex&&f.kind==='produkt'&&<div><label style={s.label}>Gate</label><select style={sel} value={f.gate||'exploration'} onChange={e=>up({gate:e.target.value})}>{GATES.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}</select></div>}
        {f.kind==='produkt'&&<div><label style={s.label}>Kennzahl nach Start (Bezeichnung / Ziel)</label><div style={{display:'flex',gap:4}}><input style={inp} value={f.postLaunchKpi?.label||''} onChange={e=>up({postLaunchKpi:{periods:[],target:0,...(f.postLaunchKpi||{}),label:e.target.value}})}/><input type="number" style={{...inp,width:80}} value={f.postLaunchKpi?.target||0} onChange={e=>up({postLaunchKpi:{periods:[],label:'',...(f.postLaunchKpi||{}),target:Number(e.target.value)||0}})}/></div></div>}
        {f.kind==='pruefung'&&<div><label style={s.label}>Ergebnis des Prüffelds</label><select style={sel} value={f.outcome||'offen'} onChange={e=>up({outcome:e.target.value})}><option value="offen">offen</option><option value="weiterverfolgen">weiterverfolgen</option><option value="beenden">beenden</option></select></div>}
        {ex&&<div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Capabilities (1–3)</label>
          {(f.capabilities||[]).map((c,i)=>(
            <div key={i} style={{display:'flex',gap:6,marginBottom:4}}>
              <select style={sel} value={c.capId} onChange={e=>setCap(i,{capId:e.target.value})}>{CAPABILITIES.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
              <select style={{...sel,width:160}} value={c.mode} onChange={e=>setCap(i,{mode:e.target.value})}><option value="builds">baut auf</option><option value="uses">nutzt</option></select>
              <button onClick={()=>up({capabilities:f.capabilities.filter((_,j)=>j!==i)})} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft,padding:'0 8px'}}>×</button>
            </div>
          ))}
          <button disabled={(f.capabilities||[]).length>=3} onClick={()=>up({capabilities:[...(f.capabilities||[]),{capId:CAPABILITIES[0]?.id,mode:'uses'}]})} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'3px 10px',fontSize:11}}>{(f.capabilities||[]).length>=3?'Maximal 3':'+ Capability'}</button>
        </div>}
        <div style={{gridColumn:'1/-1',display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
          <label style={{fontSize:12}}><input type="checkbox" checked={!!f.nachhaltigkeit} onChange={e=>up({nachhaltigkeit:e.target.checked})}/> 🌱 Nachhaltigkeit</label>
          {f.nachhaltigkeit&&<input style={{...inp,flex:1}} value={f.nachhaltigkeitBezug||''} onChange={e=>up({nachhaltigkeitBezug:e.target.value})} placeholder="Bezug, z. B. Wesentlichkeitsthema"/>}
          <label style={{fontSize:12,color:C.coral}}><input type="checkbox" checked={!!f.verzoegert} onChange={e=>up({verzoegert:e.target.checked})}/> ⏰ verzögert</label>
        </div>
      </div>
      </>}
      {ini&&(ini.guidance||[]).length>0&&<div style={{background:C.navyP,borderRadius:6,padding:'6px 10px',marginBottom:8,fontSize:11}}>{ini.guidance.slice().reverse().map((g,i)=><div key={i}>🧭 {g.text} <span style={{color:C.textSoft}}>({formatShort(g.date)}, {g.by})</span></div>)}</div>}
      {ini&&<ItemDepsSection itemId={ini.id}/>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={save} disabled={!valid} style={{...s.btn(valid?C.blue:C.border),opacity:valid?1:.5}}>{ini?'Speichern →':ex?'Vorhaben erfassen →':'Vorhaben anlegen'}</button>
      </div>
    </>
  );
}

// ══ MASSNAHME ERFASSEN (Ebene 3) ═════════════════════════════════
function NewThemaModal({ initiatives, defaultSwimlane, defaultIniId, defaultUnit, onSave, onClose }) {
  const defIni = initiatives.find(i=>i.id===defaultIniId);
  const [title,setTitle]=useState('');
  const [desc,setDesc]=useState('');
  const [hfId,setHfId]=useState(defIni?.hf||HFS[0]?.id);
  const [iniId,setIniId]=useState(defIni?.id||'');
  const [unitId,setUnitId]=useState(defIni?.unitId||defaultUnit||unitsL2()[0]?.id);
  const [owner,setOwner]=useState(()=>personsOfUnit(defIni?.unitId||defaultUnit||unitsL2()[0]?.id).find(p=>!p.gl)?.id||PERSONS[0]?.id);
  const [dueDate,setDueDate]=useState(addDays(today(),30));
  const [fteDemand,setFte]=useState(0.5);
  const [nachhaltigkeit,setNh]=useState(false);
  const [prio,setPrio]=useState('mittel');
  const [swimlane,setSwimlane]=useState(defaultSwimlane||'gemeinsam');
  const [effort,setEffort]=useState(1);
  const Bx = useBoardCtx();
  const ex = !!Bx?.expert;
  const lanes = SWIMLANES.filter(sl => ex || sl.id !== 'ceo');
  const [more, setMore] = useState(ex);
  const [aktivitaeten,setAkt]=useState([]);
  const filteredInis = initiatives.filter(i=>i.hf===hfId&&i.status!=='abgeschlossen'&&i.status!=='gestoppt');
  const addAkt=()=>setAkt(p=>[...p,{id:genId(),title:'',owner:owner,col:'offen',effort:0.5}]);
  const removeAkt=(id)=>setAkt(p=>p.filter(a=>a.id!==id));
  const updAkt=(id,k,v)=>setAkt(p=>p.map(a=>a.id===id?{...a,[k]:v}:a));
  const inp={...s.input,marginBottom:0};
  const sel={...inp,cursor:'pointer'};
  const sw = swimDef(swimlane);
  return (
    <>
      {!ex&&<div data-new-task style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr',gap:10,marginBottom:12}}>
        <div><label style={s.label}>Was? *</label><input autoFocus aria-label="Was?" style={inp} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Verb und Ergebnis, zum Beispiel «Angebot für Kunde D fertigstellen»"/></div>
        <div><label style={s.label}>Wer? *</label><select aria-label="Wer?" style={sel} value={owner} onChange={e=>{setOwner(e.target.value);const pu=PERSONS.find(p=>p.id===e.target.value);if(pu&&!pu.gl)setUnitId(pu.unitId);}}>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div><label style={s.label}>Bis wann? *</label><input aria-label="Bis wann?" type="date" style={inp} value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>
      </div>}
      {!more&&<button onClick={()=>setMore(true)} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 12px',fontSize:11}}>Mehr: Bereich, Vorhaben, Beschreibung, Checkliste</button>}
      {more&&<>
      {ex&&<div style={{background:C.amberP,border:`1px solid ${C.amber}30`,borderRadius:8,padding:'10px 14px',marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,color:C.amber,marginBottom:2}}>🔧 Ebene 3 · Aufgabe · Zeithorizont: 5–20 Tage</div>
        <div style={{fontSize:11,color:C.textMid}}>Konkrete Umsetzungseinheit unter einer Vorhaben. Wird im Monthly geplant und nachverfolgt.</div>
      </div>}
      {ex&&<div style={{marginBottom:14}}>
        <label style={s.label}>Entscheidungsebene *</label>
        <div style={{display:'grid',gridTemplateColumns:`repeat(${lanes.length},1fr)`,gap:8}}>
          {lanes.map(sl=>(
            <div key={sl.id} onClick={()=>setSwimlane(sl.id)} style={{border:`2px solid ${swimlane===sl.id?sl.color:C.border}`,borderRadius:8,padding:'10px 12px',cursor:'pointer',background:swimlane===sl.id?sl.pale:C.bg}}>
              <div style={{fontSize:15,marginBottom:3}}>{sl.icon}</div>
              <div style={{fontSize:12,fontWeight:700,color:swimlane===sl.id?sl.color:C.text}}>{sl.label}</div>
              <div style={{fontSize:9,color:C.textSoft,lineHeight:1.3,marginTop:2}}>{sl.sublabel}</div>
            </div>
          ))}
        </div>
      </div>}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:12}}>
        {ex&&<div style={{gridColumn:'1/-1'}}><label style={s.label}>Bezeichnung (Verb + Ergebnis) *</label><input style={inp} value={title} onChange={e=>setTitle(e.target.value)} placeholder="zum Beispiel «Angebot für Kunde D fertigstellen»" /></div>}
        <div style={{gridColumn:'1/-1'}}><label style={s.label}>Was genau soll erarbeitet werden?</label><textarea style={{...inp,resize:'vertical',minHeight:52}} value={desc} onChange={e=>setDesc(e.target.value)} /></div>
        <div><label style={s.label}>Handlungsfeld</label><select style={sel} value={hfId} onChange={e=>{setHfId(e.target.value);setIniId('');}}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></div>
        <div>
          <label style={s.label}>Vorhaben (Ebene 2)</label>
          <select style={{...sel,borderColor:!iniId?C.coral:C.border}} value={iniId} onChange={e=>setIniId(e.target.value)}>
            <option value="">— keine Zuordnung —</option>
            {filteredInis.map(i=><option key={i.id} value={i.id}>{i.title.substring(0,40)}</option>)}
          </select>
          {!iniId&&ex&&<div style={{fontSize:10,color:C.coral,marginTop:3}}>Empfehlung: Aufgaben einem Vorhaben zuordnen</div>}
        </div>
        {ex&&<div><label style={s.label}>Verantwortlich</label><select style={sel} value={owner} onChange={e=>setOwner(e.target.value)}>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
        <div><label style={s.label}>Priorität</label><select style={sel} value={prio} onChange={e=>setPrio(e.target.value)}><option value="wichtig">Wichtig</option><option value="mittel">Mittel</option><option value="nachrangig">Nachrangig</option></select></div>
        <div><label style={s.label}>Aufwand (Tage)</label><input type="number" min="0.5" max="20" step="0.5" style={{...inp,textAlign:'center'}} value={effort} onChange={e=>setEffort(parseFloat(e.target.value)||1)} /></div>
        <div><label style={s.label}>Bereich</label><select style={sel} value={unitId} onChange={e=>{setUnitId(e.target.value);setOwner(personsOfUnit(e.target.value).find(p=>!p.gl)?.id||owner);}}>{UNITS.filter(u=>ex||u.status!=='geplant').map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        {ex&&<div><label style={s.label}>Fällig bis</label><input type="date" style={inp} value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>}
        {ex&&<div><label style={s.label}>Bedarf (Stellen)</label><input type="number" min="0" step="0.1" style={{...inp,textAlign:'center'}} value={fteDemand} onChange={e=>setFte(parseFloat(e.target.value)||0)}/></div>}
        {ex&&<div style={{gridColumn:'1/-1'}}><label style={{fontSize:12}}><input type="checkbox" checked={nachhaltigkeit} onChange={e=>setNh(e.target.checked)}/> 🌱 Nachhaltigkeit</label></div>}
      </div>
      <div style={{borderTop:`1px solid ${C.border}`,paddingTop:12}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
          <div><span style={{fontWeight:700,fontSize:13}}>✅ Checkliste</span></div>
          <button onClick={addAkt} style={s.btn(C.violetP,C.violet,`1px solid ${C.violet}30`)}>+ Checklistenpunkt</button>
        </div>
        {aktivitaeten.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Noch keine Checklistenpunkte. Empfohlen: Aufgabe in konkrete Schritte herunterbrechen.</div>}
        {aktivitaeten.map((a,i)=>(
          <div key={a.id} style={{display:'grid',gridTemplateColumns:'1fr 130px 80px 28px',gap:6,marginBottom:6,alignItems:'center'}}>
            <input style={inp} placeholder={`Checklistenpunkt ${i+1} — Was genau?`} value={a.title} onChange={e=>updAkt(a.id,'title',e.target.value)} />
            <select style={sel} value={a.owner} onChange={e=>updAkt(a.id,'owner',e.target.value)}>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.short||p.id}</option>)}</select>
            <input type="number" min="0.5" max="10" step="0.5" style={{...inp,textAlign:'center'}} value={a.effort} onChange={e=>updAkt(a.id,'effort',parseFloat(e.target.value)||0.5)} />
            <button onClick={()=>removeAkt(a.id)} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft,fontSize:14,padding:'4px 6px'}}>×</button>
          </div>
        ))}
      </div>
      </>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>{if(!title.trim())return; onSave({id:genId(),title:title.trim(),desc,hf:hfId,initiativeId:iniId||null,unitId,owner,prio,swimlane,effort,dueDate,baselineDue:dueDate,fteDemand,verzoegert:false,nachhaltigkeit,nachhaltigkeitBezug:'',col:ex?'analyse':'geplant',aktivitaeten:aktivitaeten.filter(a=>a.title.trim()),qChecks:{},retro:null,log:[{date:today(),action:'Erstellt',by:owner}],created:today(),completed:null});}} disabled={!title.trim()} style={s.btn(title.trim()?(ex?sw.color:C.teal):C.border)}>{ex?`Aufgabe in «${sw.label}» erfassen →`:'Aufgabe anlegen'}</button>
      </div>
    </>
  );
}

// ══ MASSNAHME ANZEIGEN ═══════════════════════════════════════════
function ViewCardModal({ card, initiatives, onClose, moveCard, setModal, onUpdateAkt, onUpdateCard }) {
  const Bx = useBoardCtx();
  if (!card) return null;
  const ex = !!Bx?.expert; const NEXT = nextColFor(ex);
  const h=hf(card.hf); const sw=swimDef(card.swimlane); const col=boardColDef(card.col, ex);
  const ini=initiatives?.find(i=>i.id===card.initiativeId);
  const blocked = !allAktDone(card) && (card.col==='retro'||NEXT[card.col]==='retro'||NEXT[card.col]==='done');
  const openCount = (card.aktivitaeten||[]).filter(a=>a.col!=='done').length;
  return (
    <>
      <div style={{background:C.bg,borderRadius:8,padding:'8px 12px',marginBottom:12,display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',fontSize:11}}>
        <span style={s.tag(h.color,h.pale)}>{KASKADE_META.hf.icon} {h.label}</span>
        {ini&&<><span style={{color:C.textSoft}}>›</span><span onClick={()=>setModal({type:'editInitiative',iniId:ini.id})} style={{...s.tag(C.blue,C.blueP),cursor:'pointer'}}>{KASKADE_META.initiative.icon} {ini.title.substring(0,40)}{ini.title.length>40?'…':''}</span>{HIDDEN_INI_STATUS.includes(ini.status)&&<IniStatusBadge status={ini.status}/>}</>}
        <span style={{color:C.textSoft}}>›</span>
        <span style={s.tag(C.amber,C.amberP)}>{KASKADE_META.massnahme.icon} Aufgabe</span>
      </div>
      <div style={{display:'flex',gap:12,marginBottom:14}}>
        <div style={{flex:1}}>
          <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:6}}>
            <span style={{...s.tag(sw.color,sw.pale),fontSize:10}}>{sw.icon} {sw.label}</span>
            <PrioTag prio={card.prio}/>
            <span style={{...s.tag(col.color,'transparent'),border:`1px solid ${col.color}`}}>{col.label}</span>
          </div>
          <div style={{fontSize:15,fontWeight:700,color:C.text,marginBottom:4}}>{card.title}</div>
          {card.desc&&<div style={{fontSize:12,color:C.textMid,lineHeight:1.5}}>{card.desc}</div>}
          <div style={{fontSize:11,color:C.textSoft,marginTop:6}}>Aufwand: <strong>{card.effort||1} {(card.effort||1)===1?'Tag':'Tage'}</strong> · erstellt {formatShort(card.created)}{ex&&<> · <TierChip tier={3}/></>}</div>
        </div>
        <PersonAvatar id={card.owner} size={36}/>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'120px 1fr 140px 90px 1fr',gap:6,alignItems:'end',marginBottom:12,background:C.bg,borderRadius:8,padding:'8px 10px'}}>
        <div><label style={s.label}>Bereich</label><select style={{...s.input,padding:'4px 6px',fontSize:11}} value={card.unitId||''} onChange={e=>onUpdateCard(card.id,{unitId:e.target.value})}>{UNITS.map(u=><option key={u.id} value={u.id}>{u.short||u.name}</option>)}</select></div>
        <div><label style={s.label}>Verantwortlich</label><select style={{...s.input,padding:'4px 6px',fontSize:11}} value={card.owner} onChange={e=>onUpdateCard(card.id,{owner:e.target.value})}>{PERSONS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div><label style={s.label}>Fällig {card.baselineDue&&card.dueDate>card.baselineDue?`(Plan ${formatShort(card.baselineDue)})`:''}</label><input type="date" style={{...s.input,padding:'4px 6px',fontSize:11,borderColor:card.baselineDue&&card.dueDate>card.baselineDue?C.coral:C.border}} value={card.dueDate||''} onChange={e=>onUpdateCard(card.id,{dueDate:e.target.value,baselineDue:card.baselineDue||card.dueDate||e.target.value})}/></div>
        <div><label style={s.label}>Bedarf (Stellen)</label><input type="number" step="0.1" min="0" style={{...s.input,padding:'4px 6px',fontSize:11}} value={card.fteDemand??0} onChange={e=>onUpdateCard(card.id,{fteDemand:parseFloat(e.target.value)||0})}/></div>
        <div style={{display:'flex',gap:10,fontSize:11,paddingBottom:4,flexWrap:'wrap'}}>
          <label style={{color:C.coral}}><input type="checkbox" checked={!!card.verzoegert} onChange={e=>onUpdateCard(card.id,{verzoegert:e.target.checked})}/> ⏰ verzögert</label>
          <label><input type="checkbox" checked={!!card.nachhaltigkeit} onChange={e=>onUpdateCard(card.id,{nachhaltigkeit:e.target.checked})}/> 🌱 Nachhaltigkeit</label>
        </div>
      </div>
      <div style={{marginBottom:12}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
          <div style={{fontSize:11,fontWeight:700,color:C.violet}}>{KASKADE_META.aktivitaet.icon} Checklistenpunkte <span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>Ebene 4 · Weekly</span></div>
          {(card.aktivitaeten||[]).length>0&&<div style={{fontSize:10,color:allAktDone(card)?C.green:C.amber,fontWeight:600}}>{(card.aktivitaeten||[]).filter(a=>a.col==='done').length}/{(card.aktivitaeten||[]).length} erledigt</div>}
        </div>
        {(!card.aktivitaeten||card.aktivitaeten.length===0)&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine Checklistenpunkte definiert.</div>}
        {(card.aktivitaeten||[]).map(a=>{
          const ast = AKT_STATUS.find(st=>st.id===a.col)||AKT_STATUS[0];
          return (
            <div key={a.id} style={{display:'flex',gap:8,padding:'8px 10px',background:a.col==='done'?C.greenP:C.bg,borderRadius:6,marginBottom:4,border:`1px solid ${C.border}`,alignItems:'center'}}>
              <div style={{flex:1}}>
                <div style={{fontSize:12,color:a.col==='done'?C.green:C.text,textDecoration:a.col==='done'?'line-through':'none'}}>{a.title}</div>
                <div style={{fontSize:10,color:C.textSoft,marginTop:1}}>{a.effort||0.5} Tage</div>
              </div>
              <PersonAvatar id={a.owner} size={18}/>
              <button onClick={()=>{const order=['offen','in-arbeit','done'];onUpdateAkt(card.id,a.id,order[(order.indexOf(a.col)+1)%order.length]);}} style={{...s.btn(ast.bg,ast.color,`1px solid ${ast.color}30`),padding:'3px 8px',fontSize:9,flexShrink:0}}>{ast.label} →</button>
            </div>
          );
        })}
      </div>
      {card.col==='qualitaet'&&(
        <div style={{marginBottom:12}}>
          <QualityProgress checks={card.qChecks||{}}/>
          <button onClick={()=>{onClose();setModal({type:'quality',cardId:card.id});}} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}`),marginTop:6,width:'100%'}}>Qualitätscheck öffnen</button>
        </div>
      )}
      {card.retro&&(
        <div style={{background:C.coralP,borderRadius:8,padding:'10px 14px',marginBottom:10}}>
          <div style={{fontSize:11,fontWeight:700,color:C.coral,marginBottom:4}}>Retrospektive · {formatShort(card.retro.date)}</div>
          <div style={{fontSize:11,color:C.textMid}}>✅ {card.retro.gut}</div>
        </div>
      )}
      {ini&&(ini.guidance||[]).length>0&&<div style={{background:C.navyP,borderLeft:`3px solid ${C.navy}`,borderRadius:6,padding:'6px 10px',marginBottom:8,fontSize:11}}>🧭 <strong>Guidance der Leitung zur Vorhaben:</strong> {ini.guidance.at(-1).text} <span style={{color:C.textSoft}}>({formatShort(ini.guidance.at(-1).date)}, {ini.guidance.at(-1).by})</span></div>}
      <ItemDepsSection itemId={card.id} initiativeId={card.initiativeId}/>
      {blocked&&openCount>0&&(
        <div style={{background:C.coralP,border:`1px solid ${C.coral}`,borderRadius:8,padding:'10px 14px',marginBottom:12,marginTop:10}}>
          <div style={{fontSize:12,fontWeight:700,color:C.coral,marginBottom:4}}>🔒 Abschluss blockiert</div>
          <div style={{fontSize:11,color:C.textMid}}>{openCount} Checklistenpunkt(en) noch nicht erledigt.</div>
        </div>
      )}
      {NEXT[card.col]&&(
        <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14,paddingTop:10,borderTop:`1px solid ${C.border}`}}>
          <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
          <button onClick={()=>{if(blocked)return; moveCard(card.id,NEXT[card.col]);onClose();}} style={{...s.btn(blocked?C.border:boardColDef(NEXT[card.col],ex).color),opacity:blocked?0.4:1,cursor:blocked?'not-allowed':'pointer'}}>Weiter: {boardColDef(NEXT[card.col],ex).label} →</button>
        </div>
      )}
    </>
  );
}

// ══ ABSCHLUSS (Paket H): drei Fragen statt Qualitätscheck ════════
function CloseModal({ card, onSave, onClose }) {
  const [checks, setChecks] = useState(() => ({ ...(card?.closeChecks || {}) }));
  const all = CLOSE_QUESTIONS.every(q => checks[q.id]);
  return (
    <>
      <p style={{fontSize:13,marginBottom:12}}><strong>{card?.title}</strong></p>
      {CLOSE_QUESTIONS.map(q => <label key={q.id} data-close={q.id} style={{display:'flex',gap:10,alignItems:'center',padding:'10px 12px',border:`1px solid ${checks[q.id]?C.green:C.border}`,background:checks[q.id]?C.greenP:C.surface,borderRadius:8,marginBottom:6,cursor:'pointer',fontSize:13}}>
        <input type="checkbox" checked={!!checks[q.id]} onChange={e=>setChecks({...checks,[q.id]:e.target.checked})}/>{q.label}</label>)}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
        <button onClick={()=>onSave(checks, all)} style={s.btn(all?C.green:C.amber)}>{all?'Erledigt →':'Zwischenspeichern'}</button>
      </div>
    </>
  );
}

// ══ QUALITÄTSCHECK ═══════════════════════════════════════════════
function QualityModal({ card, onSave, onClose }) {
  const [checks,setChecks]=useState(()=>{
    const init=card?.qChecks?JSON.parse(JSON.stringify(card.qChecks)):{};
    glMembers().forEach(p=>{if(!init[p.id])init[p.id]={};});
    return init;
  });
  const toggle=(pid,qid)=>setChecks(prev=>({...prev,[pid]:{...prev[pid],[qid]:!prev[pid]?.[qid]}}));
  const allDone=glMembers().every(p=>Q_ITEMS.every(q=>checks[p.id]?.[q.id]));
  const cell={borderRight:`1px solid ${C.border}`};
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:12}}><strong>{card?.title}</strong></p>
      <div style={{display:'grid',gridTemplateColumns:`200px repeat(${glMembers().length},1fr)`,border:`1px solid ${C.border}`,borderRadius:8,overflow:'hidden'}}>
        <div style={{...cell,background:C.bg,padding:'8px 10px',borderBottom:`1px solid ${C.border}`,fontSize:10,fontWeight:700,color:C.textSoft}}>Kriterium</div>
        {glMembers().map(p=>{const done=Q_ITEMS.every(q=>checks[p.id]?.[q.id]);return <div key={p.id} style={{...cell,background:done?C.greenP:C.bg,padding:'8px 4px',textAlign:'center',borderBottom:`1px solid ${C.border}`}}><div style={{display:'flex',justifyContent:'center'}}><PersonAvatar id={p.id} size={22}/></div><div style={{fontSize:9,fontWeight:700,color:done?C.green:p.color,marginTop:2}}>{done?'✓':p.id}</div></div>;})}
        {Q_ITEMS.map((q,i)=>[
          <div key={q.id+'l'} style={{...cell,padding:'8px 10px',fontSize:11,borderBottom:i<Q_ITEMS.length-1?`1px solid ${C.border}`:'none',background:i%2===0?'#FAFBFC':C.surface}}>{q.label}</div>,
          ...glMembers().map(p=><div key={p.id+q.id} onClick={()=>toggle(p.id,q.id)} style={{...cell,display:'flex',alignItems:'center',justifyContent:'center',borderBottom:i<Q_ITEMS.length-1?`1px solid ${C.border}`:'none',background:checks[p.id]?.[q.id]?C.greenP:i%2===0?'#FAFBFC':C.surface,cursor:'pointer'}}><span style={{fontSize:16,color:checks[p.id]?.[q.id]?C.green:C.border}}>{checks[p.id]?.[q.id]?'☑':'☐'}</span></div>)
        ])}
      </div>
      {allDone&&<div style={{marginTop:10,background:C.greenP,border:`1px solid ${C.green}`,borderRadius:8,padding:'10px 14px',fontSize:12,color:C.green,fontWeight:600}}>✓ Alle abgehakt — bereit für Retrospektive.</div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
        <button onClick={()=>onSave(checks)} style={s.btn(allDone?C.green:C.amber)}>{allDone?'Abgenommen → Retro':'Zwischenspeichern'}</button>
      </div>
    </>
  );
}

// ══ RETROSPEKTIVE ════════════════════════════════════════════════
function RetroModal({ card, onSave, onClose }) {
  const [f,setF]=useState(card?.retro||{gut:'',schlecht:'',anders:'',beschluesse:'',actions:'',date:today()});
  const upd=(k,v)=>setF(p=>({...p,[k]:v}));
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:14}}><strong>{card?.title}</strong></p>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div>{[['gut','✅ Was lief gut?',C.green],['schlecht','⚠️ Was lief nicht gut?',C.coral],['anders','🔄 Was nächstes Mal anders?',C.amber]].map(([k,l,c])=>(
          <div key={k} style={{marginBottom:12}}><label style={{...s.label,color:c}}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:60}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>))}</div>
        <div>{[['beschluesse','📌 Beschlüsse & Erkenntnisse',C.tealD],['actions','➡️ Nächste Schritte / Aufträge',C.blue]].map(([k,l,c])=>(
          <div key={k} style={{marginBottom:12}}><label style={{...s.label,color:c}}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:60}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>))}
          <div><label style={s.label}>Datum</label><input type="date" style={s.input} value={f.date} onChange={e=>upd('date',e.target.value)}/></div>
        </div>
      </div>
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
        <button onClick={()=>onSave(f)} style={s.btn(C.coral)}>Retro speichern & Abschliessen →</button>
      </div>
    </>
  );
}

// ══ TREFFEN DOKUMENTIEREN ════════════════════════════════════════
function SessionModal({ defaultType, onSave, onClose }) {
  const [f,setF]=useState({type:defaultType||'weekly',date:today(),participants:PERSONS.map(p=>p.id),highlights:'',decisions:'',open:'',score:''});
  const upd=(k,v)=>setF(p=>({...p,[k]:v}));
  const toggleP=(id)=>setF(p=>({...p,participants:p.participants.includes(id)?p.participants.filter(x=>x!==id):[...p.participants,id]}));
  return (
    <>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:12}}>
        <div><label style={s.label}>Format</label><select style={{...s.input,cursor:'pointer'}} value={f.type} onChange={e=>upd('type',e.target.value)}>{FORMAT_ORDER.map(t=><option key={t} value={t}>{FORMAT_META[t].icon} {formatTitle(t)}</option>)}</select></div>
        <div><label style={s.label}>Datum</label><input type="date" style={s.input} value={f.date} onChange={e=>upd('date',e.target.value)}/></div>
        <div><label style={s.label}>Ø Check-out-Score (1–{RT.scoreMax}, optional)</label><input type="number" min="1" max={RT.scoreMax} step="0.1" style={s.input} value={f.score} onChange={e=>upd('score',e.target.value)}/></div>
      </div>
      <div style={{marginBottom:12}}><label style={s.label}>Anwesend</label><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{PERSONS.map(p=><div key={p.id} onClick={()=>toggleP(p.id)} style={{display:'flex',alignItems:'center',gap:4,padding:'5px 10px',borderRadius:6,border:`1px solid ${f.participants.includes(p.id)?p.color:C.border}`,background:f.participants.includes(p.id)?`${p.color}15`:C.bg,cursor:'pointer'}}><PersonAvatar id={p.id} size={18}/><span style={{fontSize:11,fontWeight:600}}>{p.id}</span></div>)}</div></div>
      {[['highlights','📋 Highlights'],['decisions','📌 Beschlüsse'],['open','⏳ Offene Punkte']].map(([k,l])=>(<div key={k} style={{marginBottom:10}}><label style={s.label}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:52}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>))}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>onSave({id:genId(),...f,score:f.score?parseFloat(f.score):null})} style={s.btn(C.teal)}>Speichern →</button>
      </div>
    </>
  );
}

// ══ ZIEL-ABFRAGE ═════════════════════════════════════════════════
function ScoreInputModal({ defaultFormat, onSave, onClose }) {
  const [vals,setVals]=useState(()=>Object.fromEntries(glMembers().map(p=>[p.id,''])));
  const [ctx,setCtx]=useState('');
  const [fmt,setFmt]=useState(defaultFormat||'quarterly');
  const upd=(id,v)=>setVals(p=>({...p,[id]:v}));
  const given=glMembers().filter(p=>vals[p.id]!=='');
  const filled=given.length===glMembers().length;
  const avg=given.length?given.reduce((sum,p)=>sum+parseFloat(vals[p.id]),0)/given.length:null;
  const scale=Array.from({length:RT.scoreMax},(_,i)=>i+1);
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:14}}>Abfrage zum Leitgedanken <strong>«{RT.motto}»</strong> · Zielwert {RT.scoreZiel}</p>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
        <div><label style={s.label}>Format</label><select style={{...s.input,cursor:'pointer'}} value={fmt} onChange={e=>setFmt(e.target.value)}>{FORMAT_ORDER.map(t=><option key={t} value={t}>{FORMAT_META[t].icon} {formatTitle(t)}</option>)}</select></div>
        <div><label style={s.label}>Kontext</label><input style={s.input} value={ctx} onChange={e=>setCtx(e.target.value)} placeholder="z. B. Check-out"/></div>
      </div>
      {glMembers().map(p=>(
        <div key={p.id} style={{display:'flex',alignItems:'center',gap:10,marginBottom:8,background:C.bg,borderRadius:8,padding:'9px 12px',border:`1px solid ${C.border}`}}>
          <PersonAvatar id={p.id} size={28}/><div style={{flex:1}}><div style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</div></div>
          <div style={{display:'flex',gap:3}}>
            {scale.map(n=><button key={n} onClick={()=>upd(p.id,n)} style={{width:24,height:24,borderRadius:4,border:`1px solid ${parseFloat(vals[p.id])===n?p.color:C.border}`,background:parseFloat(vals[p.id])===n?p.color:C.surface,color:parseFloat(vals[p.id])===n?'white':C.textMid,fontSize:10,fontWeight:700,cursor:'pointer'}}>{n}</button>)}
          </div>
          <div style={{width:28,textAlign:'center',fontWeight:800,fontSize:15,color:p.color}}>{vals[p.id]||'–'}</div>
        </div>
      ))}
      {avg!=null&&<div style={{background:C.tealP,border:`1px solid ${C.tealM}`,borderRadius:8,padding:'10px 14px',fontSize:13,color:C.tealD,fontWeight:600,marginTop:4}}>Ø {filled?'Gesamt':`bisher (${given.length}/${glMembers().length})`}: <strong style={{fontSize:18}}>{avg.toFixed(2)}</strong> / {RT.scoreMax}</div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>onSave({id:genId(),date:today(),quarter:quarterLabel(today()),format:fmt,vals:Object.fromEntries(given.map(p=>[p.id,parseFloat(vals[p.id])])),avg,context:ctx})} disabled={!filled} style={s.btn(filled?C.teal:C.border)}>Speichern →</button>
      </div>
    </>
  );
}

// ══ KANBAN ═══════════════════════════════════════════════════════
function KanbanCard({ card, initiatives, onClick }) {
  const B = useBoardCtx();
  const h=hf(card.hf);
  const [hov,setHov]=useState(false);
  const aktTotal=(card.aktivitaeten||[]).length;
  const aktDone=(card.aktivitaeten||[]).filter(a=>a.col==='done').length;
  const ini=initiatives?.find(i=>i.id===card.initiativeId);
  const paused = ini && HIDDEN_INI_STATUS.includes(ini.status);
  const isBlocked=aktTotal>0&&aktDone<aktTotal&&(card.col==='retro');
  const depOut = B.A.list.filter(d=>d.active&&d.fromId===card.id).length;
  const depIn = B.A.list.filter(d=>d.active&&d.toId===card.id).length;
  const delayed = B.A.delay.delayed.has(card.id);
  const affected = B.A.delay.affected.has(card.id);
  const hint = card.initiativeId && B.A.list.some(d=>d.active&&d.effectiveTier<=2&&d.from.kind==='initiative'&&(d.fromId===card.initiativeId||d.toId===card.initiativeId));
  return (
    <div onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{...s.card(h.color),boxShadow:hov?'0 4px 14px rgba(0,0,0,.12)':'0 1px 3px rgba(0,0,0,.06)',transform:hov?'translateY(-1px)':'none',borderLeft:`3px solid ${isBlocked||delayed?C.coral:affected?C.amber:h.color}`,opacity:paused?.55:1,background:paused?C.slateP:affected?'#FFFBF3':C.surface}}>
      {B.expert?(ini&&<div style={{fontSize:8,color:C.blue,fontWeight:600,marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>🚀 {ini.title.substring(0,32)}{ini.title.length>32?'…':''}</div>)
        :(()=>{ const g = B.goals.find(x=>x.id===(card.goalId||ini?.goalId)); const cm = g ? currentMilestone(g, B.todayISO) : null; const txt = g ? `${g.text}${cm?.text && cm.q < 4 ? ` · Wegmarke Q${cm.q}: ${cm.text}` : ''}` : ini ? `${ini.title} (ohne Jahresziel)` : 'ohne Ziel';
          return <div data-card-goal title={txt} style={{fontSize:9,color:g?C.teal:C.textSoft,fontWeight:600,marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{g?'🎯':'🚀'} {txt}</div>; })()}
      <div style={{display:'flex',gap:4,alignItems:'center',marginBottom:3,flexWrap:'wrap'}}>
        <span style={{fontSize:9,fontWeight:700,color:h.color,textTransform:'uppercase',letterSpacing:'.06em'}}>{h.short}</span>
        {card.unitId&&<UnitChip id={card.unitId} small/>}
        {paused&&<IniStatusBadge status={ini.status} small/>}
        {delayed&&<span title="verzögert" style={{...s.tag(C.coral,C.coralP),fontSize:8}}>⏰ verzögert</span>}
        {affected&&<span title="betroffen von einer Verzögerung" style={{...s.tag(C.amber,C.amberP),fontSize:8}}>⚠ betroffen</span>}
      </div>
      <div style={{fontSize:11,fontWeight:500,color:C.text,lineHeight:1.4,marginBottom:6}}>{card.title}</div>
      <div style={{display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'}}>
        <PersonAvatar id={card.owner} size={16}/>
        <PrioTag prio={card.prio}/>
        {(depOut+depIn)>0&&<span title={`braucht ${depOut} · wird gebraucht ${depIn}`} style={{fontSize:9,color:C.navy,fontWeight:700}}>🔗 {depOut}↗ {depIn}↙</span>}
        {hint&&<span title="Vorhaben liefert an andere oder braucht von anderen Bereichen" style={{fontSize:9,color:C.blue}}>↔</span>}
        {ini&&(ini.guidance||[]).length>0&&<span title={`Guidance: ${ini.guidance.at(-1).text}`} style={{fontSize:9}}>🧭</span>}
        {card.nachhaltigkeit&&<span title="Nachhaltigkeit" style={{fontSize:9}}>🌱</span>}
        <span style={{fontSize:9,color:C.textSoft,marginLeft:'auto'}}>{card.dueDate?formatShort(card.dueDate).slice(0,6):''}</span>
        {aktTotal>0&&<span style={{fontSize:9,color:aktDone===aktTotal?C.green:aktDone>0?C.amber:C.textSoft,fontWeight:600}}>✅ {aktDone}/{aktTotal}</span>}
        {isBlocked&&<BlockingIndicator card={card}/>}
        {card.col==='qualitaet'&&<div style={{flex:1,minWidth:40}}><QualityProgress checks={card.qChecks||{}}/></div>}
      </div>
    </div>
  );
}

// Swimlanes nach Entscheidungsmodus, Bereich oder Handlungsfeld (8.2)
export const SWIM_MODES = { entscheid:'Entscheidungsmodus', einheit:'Bereich', hf:'Handlungsfeld' };
// Aufgaben (Ebene Team): Board mit «+ Aufgabe». Paket H vereinfacht die Spalten.
function AufgabenPage({ cards, initiatives, setModal, capacity, setCapacity, admin, todayISO, defaultUnit, personId }) {
  const Bx = useBoardCtx();
  return (
    <div>
      <div style={{display:'flex',justifyContent:'flex-end',marginBottom:6}}>
        <button onClick={()=>setModal({type:'newThema',defaultUnit})} style={s.btn(C.teal)}>+ Aufgabe</button>
      </div>
      {!Bx?.expert&&<CapacitySimple cards={cards} capacity={capacity} setCapacity={setCapacity} mk={monthKey(todayISO)} unitId={defaultUnit} personId={personId} readOnly={Bx?.persp?.mode==='vr'}/>}
      <SwimlanesKanban cards={cards} initiatives={initiatives} setModal={setModal} capacity={capacity} mk={monthKey(todayISO)} admin={admin} mode="einheit" defaultUnit={defaultUnit}/>
    </div>
  );
}

// Kapazität (Paket H): eine Zahl je Person und Monat, daneben das Verplante
function CapacitySimple({ cards, capacity, setCapacity, mk, unitId, personId, readOnly }) {
  const [open, setOpen] = useState(false);
  const cap = capacityFor(capacity, mk);
  const persons = personId ? PERSONS.filter(p => p.id === personId) : unitId ? personsOfUnit(unitId) : PERSONS.filter(p => p.gl || p.lead);
  const planned = (pid) => cards.filter(c => c.owner === pid && c.col !== 'done' && (!c.dueDate || monthKey(c.dueDate) === mk)).reduce((a, c) => a + (Number(c.effort) || 1), 0);
  const days = (p) => Math.round((cap[p.id]?.totalDays ?? 20) * (unitId ? shareOf(p, unitId) || 1 : 1) * 10) / 10;
  const set = (pid, v) => setCapacity?.(prev => ({ ...prev, [mk]: { ...(prev[mk] || {}), [pid]: { ...(prev[mk]?.[pid] || {}), totalDays: Math.max(0, Number(v) || 0) } } }));
  const over = persons.filter(p => planned(p.id) > days(p)).length;
  return (
    <div data-capacity style={{margin:'0 16px 8px',background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:'8px 12px'}}>
      <button onClick={()=>setOpen(!open)} style={{background:'none',border:'none',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:12,fontWeight:700,color:over?C.coral:C.text}}>
        Kapazität {monthName(`${mk}-01`)}: {over ? `${over} ${over===1?'Person':'Personen'} über der Kapazität` : 'alle im Rahmen'} {open?'▾':'▸'}</button>
      {open&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:6,marginTop:8}}>
        {persons.map(p=>{ const pl = planned(p.id); const d = days(p); return (
          <div key={p.id} data-capacity-person={p.id} style={{display:'flex',alignItems:'center',gap:6,fontSize:12}}>
            <span style={{flex:1}}>{p.name}{unitId&&shareOf(p,unitId)<1?<span style={{color:C.textSoft,fontSize:10}}> ({Math.round(shareOf(p,unitId)*100)} %)</span>:null}</span>
            <span style={{color:pl>d?C.coral:C.textMid,fontSize:11}}>{pl} von</span>
            {readOnly?<b>{d}</b>:<input aria-label={`Tage ${p.name}`} type="number" min="0" max="23" step="1" value={cap[p.id]?.totalDays ?? 20} onChange={e=>set(p.id,e.target.value)} style={{...s.input,marginBottom:0,width:56,padding:'3px 6px',fontSize:11,textAlign:'right'}}/>}
            <span style={{fontSize:10,color:C.textSoft}}>Tagen</span>
          </div>); })}
      </div>}
    </div>
  );
}

function lanesFor(mode) {
  if (mode === 'einheit') return UNITS.map(u => ({ id:u.id, label:u.name, sublabel:`${u.kind==='gremium'?'Gremium':'Bereich'}${u.status==='geplant'?' · geplant':''}`, color:u.color, pale:`${u.color}12`, icon:'🏢', key:(c)=>c.unitId }));
  if (mode === 'hf') return HFS.map(h => ({ id:h.id, label:h.label, sublabel:h.focus, color:h.color, pale:h.pale, icon:'🎯', key:(c)=>c.hf }));
  return SWIMLANES.map(sl => ({ ...sl, key:(c)=>c.swimlane }));
}

function SwimlanesKanban({ cards, initiatives, setModal, capacity, mk, admin, mode = 'entscheid', defaultUnit }) {
  const Bx = useBoardCtx(); const ex = !!Bx?.expert; const COLS = colsFor(ex);
  const cap=capacityFor(capacity, mk);
  const lanes = lanesFor(mode);
  const wip = admin?.wip?.[mode] || {};
  const swimUsedDays=(lane)=>cards.filter(c=>c.col!=='done'&&lane.key(c)===lane.id).reduce((sum,c)=>sum+(c.effort||1),0);
  const swimAvailDays=(capKey)=>glMembers().reduce((sum,p)=>sum+parseFloat(((cap[p.id].totalDays*(cap[p.id][capKey]||0))/100).toFixed(1)),0);
  const grid={display:'grid',gridTemplateColumns:`150px repeat(${COLS.length},minmax(150px,1fr))`,gap:6};
  return (
    <div style={{flex:1,overflow:'auto',padding:'0 16px 16px'}}>
      <div style={{...grid,position:'sticky',top:0,zIndex:10,background:C.bg,paddingBottom:4,paddingTop:12,borderBottom:`1px solid ${C.border}`}}>
        <div style={{padding:'6px 8px',...s.caps,fontSize:9}}>{ex?`Swimlane · ${SWIM_MODES[mode]}`:SWIM_MODES[mode]}</div>
        {COLS.map(col=><div key={col.id} style={{padding:'6px 8px',background:C.surface,borderRadius:6,border:`1px solid ${C.border}`,textAlign:'center'}}><div style={{fontSize:10,fontWeight:700,color:col.color,textTransform:'uppercase',letterSpacing:'.05em'}}>{col.label}</div></div>)}
      </div>
      {lanes.map(sl=>{
        const laneCards=cards.filter(c=>sl.key(c)===sl.id);
        if (mode!=='entscheid' && laneCards.length===0) return null;
        const usedD=swimUsedDays(sl); const availD=sl.capacityKey?swimAvailDays(sl.capacityKey):0; const capOver=sl.capacityKey&&usedD>availD;
        const openCount=laneCards.filter(c=>c.col!=='done').length;
        const slLimit=wip[`lane_${sl.id}`]||0;
        const slOver=slLimit>0&&openCount>slLimit;
        return (
          <div key={sl.id} style={{...grid,marginTop:6,minHeight:100}}>
            <div style={{background:sl.pale,border:`1px solid ${slOver?C.coral:`${sl.color}30`}`,borderLeft:`3px solid ${sl.color}`,borderRadius:8,padding:'10px 8px',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
              <div>
                <div style={{fontSize:15,marginBottom:3}}>{sl.icon}</div>
                <div style={{fontSize:11,fontWeight:700,color:sl.color,lineHeight:1.3}}>{sl.label}</div>
                <div style={{fontSize:9,color:C.textSoft,lineHeight:1.4,marginTop:3}}>{sl.sublabel}</div>
              </div>
              <div style={{marginTop:8}}>
                {ex&&slLimit>0&&<div title="WIP-Limit Swimlane (offene Karten)" style={{fontSize:9,fontWeight:700,color:slOver?C.coral:openCount===slLimit?C.amber:C.green,marginBottom:4}}>WIP {openCount}/{slLimit} {slOver&&'⚠️'}</div>}
                {sl.capacityKey&&<>
                  <div style={{fontSize:9,color:C.textSoft,marginBottom:2}}>Kapazität GL</div>
                  <div style={{height:4,background:`${sl.color}20`,borderRadius:2,overflow:'hidden',marginBottom:2}}><div style={{height:'100%',width:`${availD>0?Math.min(100,usedD/availD*100):usedD>0?100:0}%`,background:capOver?C.coral:sl.color,borderRadius:2}}/></div>
                  <div style={{fontSize:9,fontWeight:700,color:capOver?C.coral:sl.color}}>{usedD}/{availD.toFixed(1)} AT {capOver&&'⚠️'}</div>
                </>}
              </div>
            </div>
            {COLS.map(col=>{
              const colSlCards=laneCards.filter(c=>boardCol(c.col,ex)===col.id);
              const wipLimit=wip[col.id] ?? col.wip;
              const wipActive=ex&&col.id!=='done'&&wipLimit>0;
              const wipColor=wipActive&&colSlCards.length>wipLimit?C.coral:wipActive&&colSlCards.length===wipLimit?C.amber:C.green;
              return (
                <div key={col.id} style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:6,minHeight:80}}>
                  {wipActive&&colSlCards.length>0&&<div style={{fontSize:8,fontWeight:700,padding:'1px 5px',borderRadius:8,border:`1px solid ${wipColor}`,color:wipColor,background:`${wipColor}10`,marginBottom:4,display:'inline-block'}}>{colSlCards.length}/{wipLimit}</div>}
                  {colSlCards.map(c=><KanbanCard key={c.id} card={c} initiatives={initiatives} onClick={()=>setModal({type:'viewCard',cardId:c.id})}/>)}
                  {col.id===COLS[0].id&&<button onClick={()=>setModal({type:'newThema',defaultSwimlane:mode==='entscheid'?sl.id:undefined,defaultUnit:mode==='einheit'?sl.id:defaultUnit})} className="addbtnsm" style={{width:'100%',padding:'5px 6px',background:'transparent',border:`1px dashed ${C.border}`,borderRadius:5,color:C.textSoft,fontSize:9,cursor:'pointer',fontFamily:'inherit',marginTop:colSlCards.length?4:0}}>+ Aufgabe</button>}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ══ ERSETZT-HINWEIS ══════════════════════════════════════════════
function ReplacedBanner({ cadence, todayISO, setView }) {
  const slot = replacedBy(cadence, quarterOf(todayISO));
  if (!slot) return null;
  const m = FORMAT_META[slot.type];
  return (
    <div style={{background:m.pale,borderBottom:`1px solid ${m.color}40`,padding:'9px 16px',display:'flex',alignItems:'center',gap:10,fontSize:12}}>
      <span style={{fontSize:16}}>{m.icon}</span>
      <span><strong>{quarterLabel(todayISO)}:</strong> Der {formatTitle('quarterly')} wird in diesem Quartal durch den <strong>{formatTitle(slot.type)}</strong> ({MONTH_NAMES[slot.month-1]}) ersetzt. Dessen Agenda enthält den Planungsteil des Quartals.</span>
      <button onClick={()=>setView(m.view)} style={{...s.btn(m.color),padding:'4px 12px',fontSize:11,marginLeft:'auto'}}>Zum {formatTitle(slot.type)} →</button>
    </div>
  );
}

// ══ QUARTAL (Ebene 1+2) ══════════════════════════════════════════
function QuarterlyView({ scores, cards, initiatives, goals, setModal, onUpdateInitiative, startModeration, cadence, todayISO, setView }) {
  const [activeTab, setActiveTab] = useState('kaskade');
  const latest=scores[scores.length-1];
  const replaced = replacedBy(cadence, quarterOf(todayISO));
  const agenda = agendaFor('quarterly', cadence);
  const timed = withTimes(agenda.steps);
  const nextQ = nextEvent(cadence, todayISO, 'quarterly');
  return (
    <div style={{display:'flex',flexDirection:'column',minHeight:'calc(100vh - 56px)'}}>
      <ReplacedBanner cadence={cadence} todayISO={todayISO} setView={setView}/>
      <div style={{display:'grid',gridTemplateColumns:'320px 1fr',flex:1}}>
        <div style={{background:C.surface,borderRight:`1px solid ${C.border}`,overflowY:'auto'}}>
          <div style={{padding:'16px',borderBottom:`1px solid ${C.border}`,background:C.tealP}}>
            <div style={{...s.caps,color:C.teal,marginBottom:6}}>Leitgedanke · {quarterLabel(todayISO)}</div>
            <div style={{fontFamily:'Georgia,serif',fontSize:14,fontWeight:700,color:C.text,lineHeight:1.35,marginBottom:12}}>«{RT.motto}»</div>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
              <div style={{flex:1,position:'relative',height:8,background:C.border,borderRadius:4}}>
                <div style={{height:'100%',width:`${(latest?.avg||0)/RT.scoreMax*100}%`,background:`linear-gradient(90deg,${C.coral},${C.amber},${C.teal})`,borderRadius:4}}/>
              </div>
              <div style={{fontSize:24,fontWeight:700,color:C.teal}}>{latest?.avg!=null?latest.avg.toFixed(2):'–'}<span style={{fontSize:11,color:C.textSoft}}>/{RT.scoreMax}</span></div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:`repeat(${PERSONS.length},1fr)`,gap:4}}>
              {latest&&PERSONS.map(p=>(
                <div key={p.id} style={{background:'white',border:`1px solid ${C.border}`,borderRadius:6,padding:'5px 2px',textAlign:'center'}}>
                  <div style={{display:'flex',justifyContent:'center'}}><PersonAvatar id={p.id} size={18}/></div>
                  <div style={{fontSize:13,fontWeight:700,color:p.color,marginTop:2}}>{latest.vals?.[p.id]??'–'}</div>
                </div>
              ))}
            </div>
            <button onClick={()=>setModal({type:'scoreInput'})} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),marginTop:10,width:'100%',fontSize:11}}>+ Neue Ziel-Abfrage</button>
          </div>
          <div style={{padding:'12px 16px'}}>
            <div style={{...s.caps,marginBottom:8}}>Handlungsfelder & Fortschritt</div>
            {HFS.map(h=>{
              const p=hfProgress(h.id, initiatives, cards);
              return (
                <div key={h.id} style={{background:h.pale,border:`1px solid ${h.color}30`,borderLeft:`4px solid ${h.color}`,borderRadius:8,padding:'10px 12px',marginBottom:8}}>
                  <div style={{fontWeight:700,fontSize:12,color:h.color,marginBottom:4}}>{h.label}</div>
                  <div style={{display:'flex',gap:12,fontSize:10,color:C.textMid,marginBottom:6}}>
                    <span>🚀 {p.initiatives} Vorhaben ({p.initiativesDone} abgeschl.)</span>
                    <span>🔧 {p.done}/{p.total} Aufgaben</span>
                  </div>
                  <ProgressBar pct={p.pct} color={h.color} height={3}/>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'8px 16px',display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
            <SegTabs value={activeTab} onChange={setActiveTab} size={11} tabs={[['kaskade','🎯 Zielkette (Handlungsfeld → Vorhaben)'],['abh','🔗 Wer liefert wem?'],['agenda','📋 Workshop-Agenda'],['chart','📈 Score-Verlauf']]}/>
            <div style={{marginLeft:'auto',display:'flex',gap:8}}>
              <button onClick={()=>startModeration(replaced?replaced.type:'quarterly')} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),fontWeight:700}}>▶ Moderation {replaced?`(${formatTitle(replaced.type)})`:''}</button>
              <button onClick={()=>setModal({type:'newInitiative'})} style={s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`)}>+ Vorhaben</button>
              <button onClick={()=>setModal({type:'scoreInput'})} style={s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`)}>+ Score-Abfrage</button>
            </div>
          </div>
          <div style={{flex:1,overflow:'auto',padding:'16px'}}>
            {activeTab==='kaskade'&&(
              <div>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',gap:16,alignItems:'center',flexWrap:'wrap'}}>
                  <div style={{fontSize:11,fontWeight:700,color:C.textSoft}}>Inhaltskaskade:</div>
                  {Object.entries(KASKADE_META).map(([k,m])=>(
                    <div key={k} style={{display:'flex',alignItems:'center',gap:5}}>
                      <span style={{...s.tag(m.color,`${m.color}18`),fontSize:9}}>{m.icon} Ebene {m.ebene} · {m.label}</span>
                      <span style={{fontSize:9,color:C.textSoft}}>{m.horizon}</span>
                      <span style={{fontSize:8,color:C.textSoft,background:C.bg,padding:'1px 5px',borderRadius:8,border:`1px solid ${C.border}`}}>{m.ort}</span>
                    </div>
                  ))}
                </div>
                {HFS.map(h=>{
                  const hfInis=initiatives.filter(i=>i.hf===h.id);
                  return (
                    <div key={h.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderLeft:`4px solid ${h.color}`,borderRadius:10,marginBottom:16,overflow:'hidden'}}>
                      <div style={{background:h.pale,padding:'12px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <span style={{fontSize:18}}>{KASKADE_META.hf.icon}</span>
                          <div><div style={{fontWeight:700,fontSize:14,color:h.color}}>{h.label}</div><div style={{fontSize:10,color:C.textSoft,marginTop:1}}>{h.focus}</div></div>
                        </div>
                        <button onClick={()=>setModal({type:'newInitiative',defaultHf:h.id})} style={{...s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`),fontSize:10}}>+ Vorhaben</button>
                      </div>
                      <div style={{padding:'10px 16px'}}>
                        {hfInis.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic',padding:'8px 0'}}>Noch kein Vorhaben.</div>}
                        {hfInis.map(ini=>{
                          const pr=initiativeProgress(ini, cards);
                          const canClose=allMassnahmenDone(ini,cards);
                          const goal=goals.find(g=>g.id===ini.goalId);
                          const hidden=HIDDEN_INI_STATUS.includes(ini.status);
                          return (
                            <div key={ini.id} style={{background:hidden?C.slateP:C.bg,border:`1px solid ${C.border}`,borderLeft:`3px solid ${hidden?C.slate:C.blue}`,borderRadius:8,padding:'10px 12px',marginBottom:8,opacity:hidden?.75:1}}>
                              <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                                <span style={{fontSize:14,marginTop:2}}>{KASKADE_META.initiative.icon}</span>
                                <div style={{flex:1}}>
                                  <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:4}}>
                                    <span onClick={()=>setModal({type:'editInitiative',iniId:ini.id})} style={{fontWeight:700,fontSize:12,cursor:'pointer',textDecoration:'underline dotted'}}>{ini.title}</span>
                                    <UnitChip id={ini.unitId}/>{(ini.participatingUnits||[]).map(u=><span key={u} style={{fontSize:9,color:C.textSoft}}>+{u}</span>)}
                                    {ini.kind!=='intern'&&<span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>{INI_KINDS[ini.kind]}{ini.kind==='produkt'?` · ${GATES.find(g=>g.id===ini.gate)?.label||''}`:''}</span>}
                                    {ini.verzoegert&&<span style={{...s.tag(C.coral,C.coralP),fontSize:8}}>⏰ verzögert</span>}
                                    {ini.nachhaltigkeit&&<span title={ini.nachhaltigkeitBezug} style={{fontSize:10}}>🌱</span>}
                                    <IniStatusBadge status={ini.status} small/>
                                    <span style={{fontSize:10,color:C.textSoft}}>{ini.from} → {ini.to}</span>
                                    {ini.budget>0&&<span style={{fontSize:10,color:C.textSoft}}>· {fmtNum(ini.budget)} kCHF</span>}
                                  </div>
                                  {goal&&<div style={{fontSize:10,color:C.navy,marginBottom:3}}>🎯 Ziel: {goal.text}</div>}
                                  {ini.ergebnis&&<div style={{fontSize:11,color:C.textMid,marginBottom:4}}>📦 {ini.ergebnis}</div>}
                                  <div style={{display:'flex',gap:12,fontSize:10,color:C.textSoft,alignItems:'center',flexWrap:'wrap'}}>
                                    <div style={{display:'flex',alignItems:'center',gap:4}}><PersonAvatar id={ini.owner} size={14}/> {ini.owner}</div>
                                    <span>🔧 {pr.total} Aufgaben ({pr.done} abgeschlossen)</span>
                                    {!canClose&&pr.total>0&&<span style={{color:C.coral,fontWeight:600}}>🔒 {pr.total-pr.done} offen</span>}
                                    {canClose&&pr.total>0&&ini.status!=='abgeschlossen'&&<span style={{color:C.green,fontWeight:600}}>✅ kann abgeschlossen werden</span>}
                                  </div>
                                  {pr.total>0&&<div style={{marginTop:6}}><ProgressBar pct={pr.pct} color={canClose?C.green:C.blue} label={`${pr.pct} % Aufgaben abgeschlossen`}/></div>}
                                </div>
                                {ini.status!=='abgeschlossen'&&canClose&&pr.total>0&&<button onClick={()=>onUpdateInitiative(ini.id,{status:'abgeschlossen',completed:today()})} style={{...s.btn(C.greenP,C.green,`1px solid ${C.green}30`),fontSize:9,flexShrink:0}}>✓ Abschliessen</button>}
                                {ini.status!=='abgeschlossen'&&!hidden&&(!canClose||pr.total===0)&&<button onClick={()=>setModal({type:'newThema',defaultIniId:ini.id})} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}30`),fontSize:9,flexShrink:0}}>+ Aufgabe</button>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {activeTab==='abh'&&<div style={{...s.section,padding:16}}><div style={{fontSize:13,fontWeight:700,marginBottom:2}}>Bereiche-Abhängigkeiten vereinbaren</div><div style={{fontSize:11,color:C.textMid,marginBottom:10}}>Der {formatTitle('quarterly')} trägt E1 und E2 gemeinsam: Was wir nicht vereinbaren können, eskalieren wir.</div><DepAgendaPanel format="quarterly"/></div>}
            {activeTab==='agenda'&&(<>
              {replaced&&<div style={{background:FORMAT_META[replaced.type].pale,border:`1px solid ${FORMAT_META[replaced.type].color}40`,borderRadius:8,padding:'10px 14px',marginBottom:12,fontSize:12}}>Im laufenden Quartal findet kein eigener {formatTitle('quarterly')} statt. Die Planung erfolgt im <strong>{formatTitle(replaced.type)}</strong>. Nächster reiner {formatTitle('quarterly')}: <strong>{nextQ?formatMonthYear(nextQ.date):'–'}</strong>.</div>}
              <div style={{fontSize:11,color:C.textSoft,marginBottom:10}}>{formatTitle('quarterly')} · {FORMAT_META.quarterly.duration} · nächster Termin {nextQ?formatMonthYear(nextQ.date):'–'} · {totalMinutes(agenda.steps)} Min.</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
                {['Tag 1','Tag 2'].map(day=>(
                  <div key={day} style={s.section}>
                    <div style={{padding:'12px 16px',background:day==='Tag 1'?C.teal:C.amber,color:'white',fontWeight:700,fontSize:13}}>{day} · {day==='Tag 1'?'Rückblick & Orientierung':'Planung & Commitment'}</div>
                    <div style={{padding:'14px 16px'}}><AgendaList steps={timed.filter(st=>st.tag===day)}/></div>
                  </div>
                ))}
              </div>
            </>)}
            {activeTab==='chart'&&(
              <div style={{...s.section,padding:22}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Entwicklung: «{RT.motto}»</div>
                <div style={{fontSize:11,color:C.textSoft,marginBottom:16}}>Skala 1–{RT.scoreMax} · Ziel {RT.scoreZiel}</div>
                <ScoreChart scores={scores} width={860} height={260}/>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══ MONAT (Ebene 3) ══════════════════════════════════════════════
function MonthlyView({ cards, initiatives, setModal, capacity, startModeration, admin, todayISO, termine, monthFocus, setMonthFocus, cadence, swimMode, setSwimMode, ressorts }) {
  const B = useBoardCtx();
  const [filterIni, setFilterIni] = useState('alle');
  const [panel, setPanel] = useState('kanban');
  const uid = B.persp.unitId;
  const sidebarPersons = uid ? personsOfUnit(uid) : B.persp.mode==='op' ? PERSONS : glMembers();
  const [showHidden, setShowHidden] = useState(false);
  const mk = monthKey(todayISO);
  const hiddenIds = new Set(initiatives.filter(i=>HIDDEN_INI_STATUS.includes(i.status)).map(i=>i.id));
  const hiddenCount = cards.filter(c=>hiddenIds.has(c.initiativeId)).length;
  const base = showHidden ? cards : cards.filter(c=>!hiddenIds.has(c.initiativeId));
  const filteredCards = filterIni==='alle' ? base : base.filter(c=>c.initiativeId===filterIni);
  const agenda = agendaFor('monthly', cadence);
  const tone = { coral:C.coral, amber:C.amber, blue:C.blue, teal:C.teal };
  return (
    <div style={{display:'grid',gridTemplateColumns:'260px 1fr',minHeight:'calc(100vh - 56px)'}}>
      <div style={{background:C.surface,borderRight:`1px solid ${C.border}`,overflowY:'auto'}}>
        <CapacitySidebar capacity={capacity} cards={base} mk={mk} persons={sidebarPersons} onEdit={()=>setModal({type:'capacity',persons:sidebarPersons.map(p=>p.id)})}/>
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
          <div style={{...s.caps,fontSize:9,marginBottom:8}}>Auslastung Bereiche (Stellen)</div>
          <UnitLoadPanel units={uid?UNITS.filter(u=>u.id===uid):undefined} n={2}/>
        </div>
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
          <div style={{...s.caps,fontSize:9,marginBottom:8}}>Filter nach Vorhaben</div>
          <div onClick={()=>setFilterIni('alle')} style={{padding:'6px 10px',borderRadius:6,background:filterIni==='alle'?C.blueP:C.bg,border:`1px solid ${filterIni==='alle'?C.blue:C.border}`,cursor:'pointer',marginBottom:4,fontSize:11,fontWeight:filterIni==='alle'?700:400,color:filterIni==='alle'?C.blue:C.textMid}}>Alle Aufgaben</div>
          {initiatives.filter(i=>i.status!=='abgeschlossen'&&(showHidden||!HIDDEN_INI_STATUS.includes(i.status))).map(ini=>{
            const h=hf(ini.hf);
            return (
              <div key={ini.id} onClick={()=>setFilterIni(ini.id)} style={{padding:'6px 10px',borderRadius:6,background:filterIni===ini.id?C.blueP:C.bg,border:`1px solid ${filterIni===ini.id?C.blue:C.border}`,cursor:'pointer',marginBottom:4}}>
                <div style={{fontSize:9,fontWeight:700,color:h.color,marginBottom:1}}>{h.short} {HIDDEN_INI_STATUS.includes(ini.status)&&<IniStatusBadge status={ini.status} small/>}</div>
                <div style={{fontSize:11,color:filterIni===ini.id?C.blue:C.text,fontWeight:filterIni===ini.id?700:400,lineHeight:1.3}}>{ini.title.substring(0,40)}{ini.title.length>40?'…':''}</div>
              </div>
            );
          })}
          <label style={{display:'flex',alignItems:'center',gap:6,fontSize:11,color:C.textMid,marginTop:8,cursor:'pointer'}}>
            <input type="checkbox" checked={showHidden} onChange={e=>setShowHidden(e.target.checked)}/> Pausierte/gestoppte einblenden ({hiddenCount})
          </label>
        </div>
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
          <div style={{...s.caps,fontSize:9,marginBottom:8}}>Wichtige Termine</div>
          {termine.filter(t=>t.date>=todayISO).map((t,i)=>(
            <div key={i} style={{display:'flex',gap:7,alignItems:'flex-start',padding:'6px 8px',background:C.bg,borderRadius:6,borderLeft:`3px solid ${tone[t.tone]||C.teal}`,marginBottom:5}}>
              <span style={{fontSize:10,color:C.textSoft,minWidth:58,fontWeight:600}}>{weekdayShort(t.date)} {formatShort(t.date).slice(0,6)}</span>
              <span style={{fontSize:11,color:C.text,lineHeight:1.35}}>{t.type?`${FORMAT_META[t.type].icon} ${formatTitle(t.type)}`:t.title}</span>
            </div>
          ))}
        </div>
        <div style={{padding:'12px 16px'}}>
          <div style={{...s.caps,fontSize:9,marginBottom:8}}>Ablauf {formatTitle('monthly')} · {totalMinutes(agenda.steps)} Min.</div>
          <div style={{background:C.blueP,borderRadius:8,padding:'10px 12px',border:`1px solid ${C.blue}30`}}><AgendaList steps={withTimes(agenda.steps)} compact/></div>
        </div>
      </div>
      <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>
        <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'10px 16px',display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
          <span style={{fontSize:10,fontWeight:700,letterSpacing:'.08em',textTransform:'uppercase',color:C.textSoft,whiteSpace:'nowrap'}}>{formatTitle('monthly')}{uid?` ${unit(uid).name}`:''} · {formatMonthYear(todayISO)} · {RT.gremien?.monthly||''}</span>
          {filterIni!=='alle'
            ? <div style={{flex:1,background:C.amberP,border:`1px solid ${C.amber}30`,borderRadius:6,padding:'6px 12px',fontSize:12,fontWeight:600,color:C.amber}}>Vorhaben: {initiatives.find(i=>i.id===filterIni)?.title||'–'}</div>
            : <input value={monthFocus[mk]||''} onChange={e=>setMonthFocus(p=>({...p,[mk]:e.target.value}))} placeholder="Monatsfokus formulieren" style={{flex:1,background:C.amberP,border:`1px solid ${C.amber}30`,borderRadius:6,padding:'6px 12px',fontSize:12,fontWeight:600,color:C.amber,fontFamily:'inherit',outline:'none'}}/>}
          <div style={{display:'flex',gap:5,flexShrink:0}}>
            {[['Aktiv',filteredCards.filter(c=>c.col!=='done').length],['Done',filteredCards.filter(c=>c.col==='done').length]].map(([l,v])=><div key={l} style={{fontSize:10,padding:'4px 9px',background:C.bg,border:`1px solid ${C.border}`,borderRadius:20,color:C.textMid}}>{l}: <strong style={{color:C.text}}>{v}</strong></div>)}
            <button onClick={()=>startModeration('monthly')} style={{...s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`),fontWeight:700}}>▶ Moderation</button>
          </div>
        </div>
        <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'5px 16px',display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
          <SegTabs value={panel} onChange={setPanel} size={11} tabs={[['kanban','📋 Kanban'],['deps','🔗 Abhängigkeiten'],...(B.persp.mode==='gl'&&B.rules.glMonthly?[['gl','🏛 GL-Monthly']]:[])]}/>
          {panel==='kanban'&&<><span style={{fontSize:10,color:C.textSoft}}>Swimlanes nach</span><SegTabs value={swimMode} onChange={setSwimMode} size={10} tabs={Object.entries(SWIM_MODES)}/></>}
          <div style={{marginLeft:'auto',fontSize:9,color:C.textSoft}}>🔒 Checklistenpunkte offen · 🔗 Abhängigkeiten · ⏰ verzögert · ⚠ betroffen{hiddenCount>0&&!showHidden?` · ${hiddenCount} pausiert/gestoppt ausgeblendet`:''}</div>
        </div>
        {panel==='kanban'&&<SwimlanesKanban cards={filteredCards} initiatives={initiatives} setModal={setModal} capacity={capacity} mk={mk} admin={admin} mode={swimMode} defaultUnit={uid}/>}
        {panel==='deps'&&<div style={{padding:16,overflow:'auto'}}><div style={{...s.section,padding:16}}><div style={{fontSize:13,fontWeight:700,marginBottom:8}}>Agendapunkt Abhängigkeiten: Was brauchen wir von anderen?</div><DepAgendaPanel format="monthly" unitFilter={uid}/></div></div>}
        {panel==='gl'&&<div style={{padding:16,overflow:'auto'}}>
          <div style={{...s.section,padding:16,marginBottom:12}}><div style={{fontSize:13,fontWeight:700,marginBottom:4}}>🏛 Kurzes GL-Monthly</div><div style={{fontSize:11,color:C.textMid,marginBottom:10}}>Nur aggregierte Bereichsberichte und eskalierte Abhängigkeiten (Admin › Regeln).</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:8}}>{UNITS.map(u=>{const r=ressorts[u.id]||{};const AM={green:['auf Kurs',C.green],amber:['im Blick',C.amber],red:['kritisch',C.coral]}[r.status]||['–',C.textSoft];return <div key={u.id} style={{border:`1px solid ${C.border}`,borderLeft:`3px solid ${u.color}`,borderRadius:8,padding:'8px 10px',fontSize:11}}><div style={{display:'flex',gap:6,alignItems:'center'}}><UnitChip id={u.id}/><strong style={{flex:1}}>{u.name}</strong><span style={{color:AM[1],fontWeight:700}}>{AM[0]}</span></div><div style={{color:C.textMid,marginTop:4}}>{(r.entscheide||[]).length} Entscheidungsbedarf · {(r.risiken||'').split('\n').filter(Boolean).length} Risiken</div></div>;})}</div>
          </div>
          <div style={{...s.section,padding:16}}><div style={{fontSize:13,fontWeight:700,marginBottom:8}}>Eskalierte und strategische Abhängigkeiten</div><DependencyMatrix initialMode="E1"/></div>
        </div>}
      </div>
    </div>
  );
}

// ══ WOCHE (Ebene 4) ══════════════════════════════════════════════
function WeeklyView({ cards, initiatives, setModal, onUpdateAkt, startModeration, capacity, todayISO, cadence }) {
  const active=cards.filter(c=>c.col==='bearbeitung'||c.col==='qualitaet');
  const weekAkt = active.flatMap(c=>(c.aktivitaeten||[]).filter(a=>a.col!=='done').map(a=>({...a,massnahme:c})));
  const cap = capacityFor(capacity, monthKey(todayISO));
  const kw = isoWeek(todayISO).week;
  const meetingDay = addDays(mondayOf(todayISO), CONFIG.weeklyDay - 1);
  const agenda = agendaFor('weekly', cadence);
  const B = useBoardCtx();
  const [blockerFrom, setBlockerFrom] = useState('');
  const uid = B.persp.unitId;
  const wPersons = uid ? personsOfUnit(uid) : PERSONS.filter(p => active.some(c => c.owner === p.id) || weekAkt.some(a => a.owner === p.id));
  const statusOf = (pid) => {
    const avail = capacityDays(cap[pid]).available;
    const used = usedDays(cards, pid);
    const pct = avail ? used/avail*100 : 0;
    if (pct > 100) return { s:'Überlastet', c:C.coral, b:C.coralP, pct };
    if (pct >= 80) return { s:'Ausgelastet', c:C.amber, b:C.amberP, pct };
    return { s:'Kapazität frei', c:C.green, b:C.greenP, pct };
  };
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 320px',minHeight:'calc(100vh - 56px)'}}>
      <div style={{padding:'18px 22px',overflowY:'auto'}}>
        <div style={{background:C.surface,borderRadius:10,padding:'13px 16px',marginBottom:12,boxShadow:'0 1px 4px rgba(0,0,0,.06)',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
          <div>
            <div style={{fontSize:14,fontWeight:700}}>{formatTitle('weekly')} · KW {kw}</div>
            <div style={{fontSize:11,color:C.textMid,marginTop:1}}>{weekdayShort(meetingDay)}, {formatDate(meetingDay)} · {CONFIG.weeklyTime}</div>
          </div>
          <div style={{display:'flex',gap:7}}>
            {[['Aktive Aufgaben',active.length,C.teal],['Offene Checklistenpunkte',weekAkt.length,C.violet]].map(([l,n,c])=>(
              <div key={l} style={{textAlign:'center',background:C.bg,borderRadius:8,padding:'7px 12px',border:`1px solid ${C.border}`}}><div style={{fontSize:18,fontWeight:700,color:c}}>{n}</div><div style={{fontSize:9,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em'}}>{l}</div></div>
            ))}
            <button onClick={()=>startModeration('weekly')} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}40`),fontWeight:700,alignSelf:'center'}}>▶ Moderation</button>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:10,marginBottom:14}}>
          {wPersons.map(p=>{
            const pc=active.filter(c=>c.owner===p.id);
            const sm=statusOf(p.id);
            return (
              <div key={p.id} style={s.section}>
                <div style={{padding:'9px 13px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:7}}>
                  <PersonAvatar id={p.id} size={28}/>
                  <div style={{flex:1}}><div style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</div><div style={{fontSize:9,color:C.textSoft}}>{p.area}</div></div>
                  <span title={`Auslastung ${Math.round(sm.pct)} % der verfügbaren Tage`} style={{fontSize:10,padding:'2px 7px',borderRadius:10,fontWeight:600,background:sm.b,color:sm.c,whiteSpace:'nowrap'}}>{sm.s}</span>
                </div>
                <div style={{padding:'10px 13px'}}>
                  {pc.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine aktiven Aufgaben.</div>}
                  {pc.map(c=>{
                    const sw=swimDef(c.swimlane); const ini=initiatives?.find(i=>i.id===c.initiativeId);
                    const openAkt=(c.aktivitaeten||[]).filter(a=>a.col!=='done').length;
                    return (
                      <div key={c.id} onClick={()=>setModal({type:'viewCard',cardId:c.id})} style={{display:'flex',gap:6,marginBottom:5,cursor:'pointer',alignItems:'flex-start'}}>
                        <div style={{width:6,height:6,borderRadius:'50%',background:sw.color,marginTop:4,flexShrink:0}}/>
                        <div style={{flex:1}}><div style={{fontSize:11,lineHeight:1.4}}>{c.title}</div>{ini&&<div style={{fontSize:9,color:C.textSoft}}>🚀 {ini.title.substring(0,34)}</div>}</div>
                        {openAkt>0&&<span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>{openAkt} Akt.</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{...s.section,padding:'12px 16px',marginBottom:14,border:`2px solid ${C.amber}30`}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8,flexWrap:'wrap'}}>
            <div style={{fontSize:13,fontWeight:700,color:C.amber,flex:1}}>🔗 Blocker & Abhängigkeiten <TierChip tier={3}/></div>
            <select value={blockerFrom} onChange={e=>setBlockerFrom(e.target.value)} style={{...s.input,width:280,padding:'4px 8px',fontSize:11}}>
              <option value="">— Aufgabe mit Blocker wählen —</option>
              {cards.filter(c=>c.col!=='done').map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <button disabled={!blockerFrom} onClick={()=>setModal({type:'newDep',fromId:blockerFrom})} style={{...s.btn(blockerFrom?C.amber:C.border),padding:'4px 12px',fontSize:11}}>+ Blocker erfassen</button>
          </div>
          <DepAgendaPanel format="weekly" unitFilter={uid}/>
        </div>
        <div style={{background:C.surface,border:`2px solid ${C.violet}30`,borderRadius:10,overflow:'hidden'}}>
          <div style={{background:C.violetP,borderBottom:`1px solid ${C.violet}30`,padding:'10px 16px'}}>
            <div style={{fontSize:13,fontWeight:700,color:C.violet}}>✅ Checklistenpunkte diese Woche <span style={{...s.tag(C.violet,`${C.violet}15`),fontSize:9}}>Ebene 4 · 1–10 Tage</span></div>
            <div style={{fontSize:11,color:C.textMid,marginTop:2}}>Alle offenen Checklistenpunkte aus aktiven Aufgaben, direkt auf «In Arbeit» oder «Erledigt» setzen</div>
          </div>
          {weekAkt.length===0&&<div style={{padding:20,textAlign:'center',fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine offenen Checklistenpunkte.</div>}
          {weekAkt.length>0&&(
            <div style={{padding:'12px 16px'}}>
              {PERSONS.filter(p=>!uid||shareOf(p,uid)>0||weekAkt.some(a=>a.owner===p.id)).map(p=>{
                const pAkt=weekAkt.filter(a=>a.owner===p.id);
                if(pAkt.length===0)return null;
                return (
                  <div key={p.id} style={{marginBottom:12}}>
                    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}><PersonAvatar id={p.id} size={20}/><span style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</span><span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>{pAkt.length} offen</span></div>
                    {pAkt.map(a=>{
                      const sw=swimDef(a.massnahme.swimlane); const ast=AKT_STATUS.find(st=>st.id===a.col)||AKT_STATUS[0];
                      return (
                        <div key={a.id} style={{display:'flex',gap:8,padding:'8px 10px',background:a.col==='in-arbeit'?C.blueP:C.bg,borderRadius:6,marginBottom:4,border:`1px solid ${a.col==='in-arbeit'?C.blue:C.border}`,alignItems:'center'}}>
                          <div style={{flex:1}}>
                            <div style={{fontSize:11,fontWeight:500}}>{a.title}</div>
                            <div style={{fontSize:9,color:C.textSoft,marginTop:1,display:'flex',gap:6}}><span style={{color:sw.color}}>{sw.icon} {a.massnahme.title.substring(0,40)}</span><span>{a.effort||0.5} AT</span></div>
                          </div>
                          <button onClick={()=>onUpdateAkt(a.massnahme.id,a.id,a.col==='offen'?'in-arbeit':'done')} style={{...s.btn(ast.bg,ast.color,`1px solid ${ast.color}30`),padding:'4px 10px',fontSize:9,flexShrink:0}}>{a.col==='offen'?'▶ Starten':'✓ Erledigen'}</button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div style={{...s.section,borderRadius:0,borderTop:'none',borderRight:'none',borderBottom:'none',borderLeft:`1px solid ${C.border}`}}>
        <div style={{padding:'12px 14px',background:C.tealD,color:'white'}}><div style={{fontWeight:700,fontSize:12}}>⚡ {formatTitle('weekly')} · Ablauf</div><div style={{fontSize:10,opacity:.8,marginTop:1}}>{totalMinutes(agenda.steps)} Min. · {weekdayShort(meetingDay)} {formatShort(meetingDay)}</div></div>
        <div style={{padding:'12px 14px',overflowY:'auto'}}>
          <AgendaList steps={withTimes(agenda.steps, CONFIG.weeklyTime.slice(0,5))}/>
          <div style={{background:C.coralP,borderRadius:7,padding:'9px 11px',marginTop:8,fontSize:10,color:C.coral,lineHeight:1.5}}><strong style={{display:'block',marginBottom:1}}>Spielregeln</strong>📵 Handy weg · 💻 Laptop nur fürs Board · ⏱ Thema &gt;5 Min → Folgetermin</div>
          <div style={{background:C.violetP,borderRadius:7,padding:'9px 11px',marginTop:8,fontSize:10,color:C.violet,lineHeight:1.6}}>
            <strong style={{display:'block',marginBottom:3}}>Fokus Woche</strong>
            <div>✅ <strong>Ebene 4</strong> Checklistenpunkte: Status setzen</div>
            <div>🔧 <strong>Ebene 3</strong> Aufgaben: Fortschritt prüfen</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══ VERLAUF ══════════════════════════════════════════════════════
function HistoryView({ cards, sessions, scores, initiatives, reviews }) {
  const [tab,setTab]=useState('scores');
  const [typeFilter,setTypeFilter]=useState('alle');
  const done=cards.filter(c=>c.col==='done').sort((a,b)=>(b.completed||'').localeCompare(a.completed||''));
  const shownSessions=[...sessions].filter(ses=>typeFilter==='alle'||ses.type===typeFilter).sort((a,b)=>b.date.localeCompare(a.date));
  return (
    <div style={{padding:'20px 24px',maxWidth:1100,margin:'0 auto'}}>
      <div style={{marginBottom:16}}><div style={{fontSize:17,fontWeight:700}}>Verlauf & Dokumentation</div><div style={{fontSize:12,color:C.textMid,marginTop:2}}>Historische Entwicklung · Zielkette · Treffen · Portfolio-Entscheide · Erkenntnisse</div></div>
      <div style={{marginBottom:18}}><SegTabs value={tab} onChange={setTab} tabs={[['scores','📈 Ziel-Entwicklung'],['kaskade','🎯 Zielkette gesamt'],['sessions','📋 Protokolle'],['decisions','📌 Entscheidungsregister'],['portfolio','⚖️ Portfolio-Entscheide'],['retros','🔄 Retrospektiven'],['done','✅ Abgeschlossen']]}/></div>

      {tab==='decisions'&&<DecisionRegister/>}
      {tab==='scores'&&<div style={{...s.section,padding:22}}><div style={{fontSize:13,fontWeight:700,marginBottom:8}}>«{RT.motto}»</div><ScoreChart scores={scores} width={1000} height={240}/></div>}

      {tab==='kaskade'&&HFS.map(h=>{
        const hfInis=initiatives.filter(i=>i.hf===h.id);
        return (
          <div key={h.id} style={{...s.section,marginBottom:12,overflow:'visible'}}>
            <div style={{padding:'10px 16px',background:h.pale,borderBottom:`1px solid ${C.border}`}}><span style={{fontWeight:700,fontSize:13,color:h.color}}>{KASKADE_META.hf.icon} {h.label}</span></div>
            {hfInis.map(ini=>{
              const iniCards=cards.filter(c=>c.initiativeId===ini.id); const pr=initiativeProgress(ini, cards);
              return (
                <div key={ini.id} style={{padding:'10px 16px 10px 28px',borderBottom:`1px solid ${C.border}`}}>
                  <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                    <span style={{fontSize:11}}>{KASKADE_META.initiative.icon}</span><span style={{fontWeight:600,fontSize:12}}>{ini.title}</span><IniStatusBadge status={ini.status} small/>
                    <span style={{fontSize:10,color:C.textSoft}}>{ini.from} → {ini.to}</span>
                    <span style={{fontSize:10,color:C.textSoft,marginLeft:'auto'}}>{pr.done}/{pr.total} Aufgaben</span>
                  </div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:4,paddingLeft:20}}>
                    {iniCards.map(c=><span key={c.id} style={{...s.tag(c.col==='done'?C.green:C.amber,c.col==='done'?C.greenP:C.amberP),fontSize:8}}>{KASKADE_META.massnahme.icon} {c.title.substring(0,30)}{c.title.length>30?'…':''} {c.col==='done'?'✓':''}</span>)}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}

      {tab==='sessions'&&(
        <div>
          <div style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap'}}>
            {['alle',...FORMAT_ORDER].map(t=>{
              const on=typeFilter===t; const m=FORMAT_META[t]; const col=m?.color||C.text;
              const n=t==='alle'?sessions.length:sessions.filter(x=>x.type===t).length;
              return <button key={t} onClick={()=>setTypeFilter(t)} style={{...s.btn(on?col:C.surface,on?'white':col,`1px solid ${col}55`),padding:'4px 12px',fontSize:11}}>{m?`${m.icon} ${formatTitle(t)}`:'Alle'} ({n})</button>;
            })}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {shownSessions.length===0&&<div style={{...s.section,padding:24,textAlign:'center',color:C.textSoft}}>Keine Protokolle für diesen Filter.</div>}
            {shownSessions.map(ses=>{
              const m=FORMAT_META[ses.type]||FORMAT_META.weekly;
              return (
                <div key={ses.id} style={s.section}>
                  <div style={{padding:'9px 14px',background:`${m.color}12`,borderBottom:`1px solid ${C.border}`,display:'flex',gap:10,alignItems:'center'}}>
                    <span style={s.tag(m.color,`${m.color}20`)}>{m.icon} {formatTitle(ses.type)}</span>
                    <span style={{fontSize:13,fontWeight:700}}>{formatDate(ses.date)}</span>
                    <div style={{display:'flex',gap:3}}>{(ses.participants||[]).map(p=><PersonAvatar key={p} id={p} size={18}/>)}</div>
                    {ses.score&&<span style={{marginLeft:'auto',fontSize:12,fontWeight:700,color:C.teal}}>Score: {ses.score}/{RT.scoreMax}</span>}
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr'}}>
                    {[['📋 Highlights',ses.highlights],['📌 Beschlüsse',ses.decisions],['⏳ Offenes',ses.open]].map(([l,v],i)=>(
                      <div key={l} style={{padding:'11px 14px',borderRight:i<2?`1px solid ${C.border}`:'none'}}><div style={{...s.caps,marginBottom:5}}>{l}</div><div style={{fontSize:12,color:C.textMid,lineHeight:1.5}}>{v||'–'}</div></div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==='portfolio'&&(
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {[...reviews].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(r=>{
            const m=FORMAT_META[r.source]||FORMAT_META.halfyear;
            const dec=(r.portfolioDecisions||[]).filter(d=>d.decision);
            return (
              <div key={r.id} style={s.section}>
                <div style={{padding:'9px 14px',background:`${m.color}12`,borderBottom:`1px solid ${C.border}`,display:'flex',gap:10,alignItems:'center'}}>
                  <span style={s.tag(m.color,`${m.color}20`)}>{m.icon} {formatTitle(r.source||'halfyear')}</span>
                  <strong>{r.period}</strong><span style={{fontSize:11,color:C.textSoft}}>{formatDate(r.date)}</span>
                  <span style={{marginLeft:'auto',display:'flex',gap:4}}>{PORTFOLIO_DECISIONS.map(d=><span key={d.id} style={s.tag(d.color,`${d.color}18`)}>{d.icon} {dec.filter(x=>x.decision===d.id).length}</span>)}</span>
                </div>
                <div style={{padding:'10px 14px'}}>
                  {dec.filter(d=>d.decision!=='weiter').length===0&&<div style={{fontSize:11,color:C.textSoft}}>Alle Vorhaben weitergeführt.</div>}
                  {dec.filter(d=>d.decision!=='weiter').map(d=>{const def=PORTFOLIO_DECISIONS.find(x=>x.id===d.decision);const ini=initiatives.find(i=>i.id===d.initiativeId);return <div key={d.initiativeId} style={{fontSize:12,marginBottom:4}}><span style={s.tag(def.color,`${def.color}18`)}>{def.icon} {def.label}</span> <strong>{ini?.title||d.initiativeId}</strong>{d.rationale&&<span style={{color:C.textMid}}> – {d.rationale}</span>}</div>;})}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab==='retros'&&(
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(290px,1fr))',gap:10}}>
          {done.filter(c=>c.retro).map(c=>{
            const h=hf(c.hf);const sw=swimDef(c.swimlane);
            return (
              <div key={c.id} style={{...s.section,padding:14}}>
                <div style={{display:'flex',gap:5,marginBottom:6,flexWrap:'wrap'}}><span style={s.tag(h.color,h.pale)}>{h.short}</span><span style={s.tag(sw.color,sw.pale)}>{sw.icon} {sw.label}</span></div>
                <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>{c.title}</div>
                {[['✅ Gut',c.retro.gut,C.green],['⚠️ Verbesserung',c.retro.schlecht,C.coral],['📌 Beschlüsse',c.retro.beschluesse,C.tealD]].map(([l,v,col])=>v&&<div key={l} style={{marginBottom:5}}><div style={{fontSize:10,fontWeight:700,color:col,marginBottom:1}}>{l}</div><div style={{fontSize:11,color:C.textMid,lineHeight:1.4}}>{v}</div></div>)}
              </div>
            );
          })}
          {done.filter(c=>c.retro).length===0&&<div style={{...s.section,padding:24,color:C.textSoft,gridColumn:'1/-1',textAlign:'center'}}>Noch keine Retrospektiven.</div>}
        </div>
      )}

      {tab==='done'&&(
        <div style={{display:'flex',flexDirection:'column',gap:5}}>
          {done.map(c=>{
            const h=hf(c.hf);const sw=swimDef(c.swimlane);const ini=initiatives?.find(i=>i.id===c.initiativeId);
            return (
              <div key={c.id} style={{...s.section,padding:'10px 14px',display:'flex',alignItems:'center',gap:10}}>
                <div style={{width:4,height:32,background:h.color,borderRadius:2,flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600}}>{c.title}</div>
                  <div style={{display:'flex',gap:6,marginTop:3,flexWrap:'wrap'}}>
                    <span style={s.tag(h.color,h.pale)}>{h.label}</span>{ini&&<span style={s.tag(C.blue,C.blueP)}>🚀 {ini.title.substring(0,30)}</span>}<span style={s.tag(sw.color,sw.pale)}>{sw.icon} {sw.label}</span>
                    <span style={{fontSize:10,color:C.textSoft}}>Abgeschlossen: {formatShort(c.completed)}</span>{c.retro&&<span style={s.tag(C.coral,C.coralP)}>Retro ✓</span>}
                  </div>
                </div>
                <PersonAvatar id={c.owner} size={24}/>
              </div>
            );
          })}
          {done.length===0&&<div style={{...s.section,padding:24,textAlign:'center',color:C.textSoft}}>Noch keine abgeschlossenen Aufgaben.</div>}
        </div>
      )}
    </div>
  );
}

// ══ COCKPIT ══════════════════════════════════════════════════════
// ══ KENNZAHLEN ALS LISTE (ohne Expertenmodus) ════════════════════
// Eine Zeile je Kennzahl: Bereich, Ist (direkt änderbar), Ziel, Ampel, Verlauf.
function KpiRow({ kpi }) {
  const Bx = useBoardCtx();
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState('');
  const canEdit = !!Bx?.setKpis && Bx?.persp?.mode !== 'vr' && (Bx?.persp?.mode === 'gl' || kpi.owner === 'alle' || kpi.owner === Bx?.persp?.unitId || Bx?.persp?.isGl);
  const commit = () => { const n = Number(String(val).replace(',', '.')); setEdit(false); if (val === '' || Number.isNaN(n) || n === kpi.actual) return;
    Bx.setKpis(p => p.map(k => k.id === kpi.id ? { ...k, actual:n, trend:[...(k.trend || []).slice(-5), n], updatedAt:Bx.todayISO } : k)); };
  const st = AMPEL[kpiStatus(kpi)]; const delta = kpiDelta(kpi);
  const dc = delta.better==null?C.textSoft:delta.better?'#3B6D11':'#A32D2D';
  const td = { padding:'8px 10px', verticalAlign:'middle' };
  return (
    <tr data-kpi-row={kpi.id} style={{borderTop:`1px solid ${C.border}`}}>
      <td style={{...td,fontWeight:600}}>{kpi.label}</td>
      <td style={{...td,color:C.textMid}}>{kpi.owner==='alle'?'alle Bereiche':unit(kpi.owner).name}</td>
      <td style={{...td,whiteSpace:'nowrap'}}>{edit
        ? <input autoFocus aria-label={`Ist-Wert ${kpi.label}`} type="number" step="any" value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')commit();if(e.key==='Escape')setEdit(false);}} onBlur={commit} style={{...s.input,width:80,marginBottom:0,padding:'3px 6px'}}/>
        : <span data-kpi-value={kpi.id} onClick={canEdit?()=>{setVal(String(kpi.actual));setEdit(true);}:undefined} title={canEdit?'Klicken, um den Ist-Wert zu ändern':undefined} style={{fontWeight:700,fontSize:14,cursor:canEdit?'text':'default'}}>{fmtNum(kpi.actual,kpi.decimals)} <span style={{fontSize:11,fontWeight:400,color:C.textSoft}}>{kpi.unit}</span>{canEdit&&<span style={{fontSize:10,color:C.textSoft,marginLeft:3}}>✎</span>}</span>}</td>
      <td style={{...td,color:C.textMid,whiteSpace:'nowrap'}}>{kpiTargetLabel(kpi).replace(/^Ziel: /,'')}</td>
      <td style={td}><span style={{fontSize:10,fontWeight:600,background:st.bg,color:st.color,padding:'2px 8px',borderRadius:10,whiteSpace:'nowrap'}}>{st.label}</span></td>
      <td style={{...td,width:150}}><div style={{display:'flex',alignItems:'center',gap:6}}><span style={{fontSize:10,color:dc,fontWeight:600,minWidth:34}}>{delta.text}</span><Sparkline data={kpi.trend} color={st.color}/></div></td>
    </tr>
  );
}

// Bericht des Bereichs an die Leitung: Lage, Erreicht, Risiken (erscheint im Cockpit der Leitung)
function BereichsBericht({ unitId }) {
  const Bx = useBoardCtx();
  const [edit, setEdit] = useState(false);
  const r = Bx.ressorts?.[unitId] || {};
  const up = (patch) => Bx.setRessorts(prev => ({ ...prev, [unitId]: { period:Bx.todayISO.slice(0,7), entscheide:[], dismissed:[], ...(prev[unitId] || {}), ...patch } }));
  const lg = AMPEL[r.status] || AMPEL.amber;
  const ta = { ...s.input, fontSize:12, minHeight:44, resize:'vertical', marginBottom:6 };
  return (
    <div data-report-edit={unitId} style={{...s.section,padding:'10px 14px',marginTop:14}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
        <strong style={{fontSize:13,flex:1}}>Bericht an die Leitung · {unit(unitId).name}</strong>
        {edit ? <select aria-label="Lage" value={r.status||'amber'} onChange={e=>up({status:e.target.value})} style={{...s.input,width:'auto',marginBottom:0,padding:'3px 6px',fontSize:11}}>{['green','amber','red'].map(k=><option key={k} value={k}>{AMPEL[k].label}</option>)}</select>
          : <span style={{fontSize:10,background:lg.bg,color:lg.color,padding:'2px 8px',borderRadius:10}}>{lg.label}</span>}
        <button onClick={()=>setEdit(!edit)} style={{...s.btn(edit?C.teal:C.bg,edit?'#fff':C.textMid,`1px solid ${edit?C.teal:C.border}`),padding:'3px 10px',fontSize:11}}>{edit?'Fertig':'Bearbeiten'}</button>
      </div>
      {[['highlights','Erreicht'],['risiken','Risiken']].map(([k,l])=>(
        <div key={k} style={{fontSize:12,marginBottom:4}}>
          <span style={{color:C.textSoft}}>{l}: </span>
          {edit ? <textarea aria-label={l} style={ta} value={r[k]||''} onChange={e=>up({[k]:e.target.value})}/> : (r[k]||'–')}
        </div>
      ))}
    </div>
  );
}

function KennzahlenListe({ kpis }) {
  const Bx = useBoardCtx();
  const mine = Bx?.persp?.unitId;
  // Kennzahlen des eigenen Bereichs zuerst, sonst in der festgelegten Reihenfolge
  const list = mine ? [...kpis.filter(k=>k.owner===mine||k.owner==='alle'), ...kpis.filter(k=>k.owner!==mine&&k.owner!=='alle')] : kpis;
  const counts = { green:0, amber:0, red:0 }; kpis.forEach(k => { counts[kpiStatus(k)]++; });
  return (
    <div data-kpi-list style={{maxWidth:1180,margin:'0 auto'}}>
      <div style={{display:'flex',gap:6,fontSize:11,marginBottom:10,flexWrap:'wrap'}}>{Object.entries(counts).map(([k,n])=><span key={k} style={{background:AMPEL[k].bg,color:AMPEL[k].color,padding:'3px 10px',borderRadius:20,fontWeight:600}}>{AMPEL[k].label}: {n}</span>)}</div>
      <div style={{...s.section,padding:0,overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead><tr style={{background:C.bg}}>{['Kennzahl','Bereich','Ist','Ziel','Ampel','Verlauf'].map(h=><th key={h} style={{textAlign:'left',padding:'7px 10px',fontSize:10,color:C.textSoft,fontWeight:700}}>{h}</th>)}</tr></thead>
          <tbody>{list.map(k=><KpiRow key={k.id} kpi={k}/>)}</tbody>
        </table>
      </div>
      {mine&&Bx?.persp?.mode!=='vr'&&<BereichsBericht unitId={mine}/>}
      <div style={{fontSize:10,color:C.textSoft,marginTop:8}}>Alle Werte fiktiv (Demo). Den Ist-Wert ändert, wer für die Kennzahl verantwortlich ist: Klick auf die Zahl. Ziele und Schwellen unter ⚙ Admin › Kennzahlen.</div>
    </div>
  );
}

function KpiCard({ kpi, mini=false, noLever }) {
  const Bx = useBoardCtx();
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState('');
  // Story 12: Ist-Wert direkt in der Kachel pflegen. Der alte Wert rückt in den Verlauf.
  const canEdit = !!Bx?.setKpis && Bx?.persp?.mode !== 'vr' && (Bx?.persp?.mode === 'gl' || kpi.owner === 'alle' || kpi.owner === Bx?.persp?.unitId || Bx?.persp?.isGl);
  const commit = () => { const n = Number(String(val).replace(',', '.')); setEdit(false); if (val === '' || Number.isNaN(n) || n === kpi.actual) return;
    Bx.setKpis(p => p.map(k => k.id === kpi.id ? { ...k, actual:n, trend:[...(k.trend || []).slice(-5), n], updatedAt:Bx.todayISO } : k)); };
  const st = kpiStatus(kpi); const tc = AMPEL[st]; const delta = kpiDelta(kpi);
  const dc = delta.better==null?C.textSoft:delta.better?'#3B6D11':'#A32D2D';
  return (
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:mini?'10px 12px':'12px 14px',position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:tc.color}}/>
      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4,marginTop:2}}>
        <div style={{fontSize:11,color:C.textSoft,flex:1,lineHeight:1.3}}>{kpi.label}</div>
        <span title={kpi.owner==='alle'?'alle Bereiche':unit(kpi.owner).name} style={{fontSize:9,fontWeight:700,color:kpi.owner==='alle'?C.textMid:unit(kpi.owner).color}}>{kpi.owner==='alle'?'alle':unit(kpi.owner).short}</span>
      </div>
      {edit ? <div style={{display:'flex',gap:4,alignItems:'center'}}><input autoFocus aria-label={`Ist-Wert ${kpi.label}`} type="number" step="any" value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')commit();if(e.key==='Escape')setEdit(false);}} onBlur={commit} style={{...s.input,marginBottom:0,width:90,padding:'3px 6px',fontSize:16}}/><span style={{fontSize:12,color:C.textSoft}}>{kpi.unit}</span></div>
        : <div data-kpi-value={kpi.id} onClick={canEdit?()=>{setVal(String(kpi.actual));setEdit(true);}:undefined} title={canEdit?'Klicken, um den Ist-Wert zu ändern':undefined} style={{fontSize:mini?17:22,fontWeight:500,color:C.text,lineHeight:1,cursor:canEdit?'text':'default'}}>{fmtNum(kpi.actual,kpi.decimals)}<span style={{fontSize:12,color:C.textSoft,marginLeft:3}}>{kpi.unit}</span>{canEdit&&<span style={{fontSize:10,color:C.textSoft,marginLeft:6}}>✎</span>}</div>}
      <div style={{display:'flex',alignItems:'center',gap:6,marginTop:8}}>
        <span style={{background:tc.bg,color:tc.color,fontSize:10,fontWeight:600,padding:'2px 7px',borderRadius:20,flexShrink:0}}>{tc.label}</span>
        <span style={{fontSize:10,color:dc,fontWeight:600}}>{delta.text}</span>
        <div style={{flex:1,height:20,display:'flex',alignItems:'center'}}><Sparkline data={kpi.trend} color={tc.color}/></div>
      </div>
      <div style={{fontSize:10,color:C.textSoft,marginTop:4}}>{kpiTargetLabel(kpi)}</div>
      {noLever&&<div style={{fontSize:9,color:C.amber,fontWeight:700,marginTop:3}}>kein Hebel in der Zielkette</div>}
    </div>
  );
}

// ══ COCKPIT DER LEITUNG (Beratungsgeschäft) ══════════════════════
// Aufbau wie das Cockpit der ersten Version: Lage, Hauptkennzahlen, Indikatoren,
// Bereiche, Verlauf. Logik in v11/cockpit.js.
function TrendChart({ k, todayISO }) {
  const labels = Array.from({length:6},(_,i)=>MONTH_SHORT[monthOf(addMonths(todayISO,i-5))-1]);
  const data = (k.trend||[]).slice(-6).map((v,i,arr)=>({ name:labels[6-arr.length+i], v }));
  const st = kpiStatus(k); const vals = [...data.map(d=>d.v), Number(k.target), Number(k.targetMax ?? k.target)];
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi-lo||1)*.2;
  return (
    <div data-cockpit-trend={k.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'12px 14px'}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}><span style={{fontSize:13,fontWeight:600,flex:1}}>{k.label} ({k.unit})</span><span style={{fontSize:10,background:AMPEL[st].bg,color:AMPEL[st].color,padding:'2px 8px',borderRadius:10}}>{AMPEL[st].label}</span></div>
      <LineChart width={520} height={160} data={data} margin={{top:5,right:50,left:-10,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
        <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/>
        <YAxis domain={[Math.floor(lo-pad), Math.ceil(hi+pad)]} tick={{fontSize:10,fill:C.textSoft}}/>
        <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/>
        <ReferenceLine y={Number(k.target)} stroke={C.textSoft} strokeDasharray="5 3" label={{value:k.direction==='corridor'?'Ziel von':'Ziel',position:'right',fontSize:9,fill:C.textSoft}}/>
        {k.direction==='corridor'&&<ReferenceLine y={Number(k.targetMax)} stroke={C.textSoft} strokeDasharray="5 3" label={{value:'Ziel bis',position:'right',fontSize:9,fill:C.textSoft}}/>}
        <Line type="monotone" dataKey="v" name="Ist" stroke={AMPEL[st].color} strokeWidth={2} dot={{r:3}} isAnimationActive={false}/>
      </LineChart>
    </div>
  );
}

function CockpitLeitung({ kpis, ressorts, scores, todayISO }) {
  const B = useBoardCtx();
  const go = (view, sub) => B.navigate?.({ view, sub });
  const sig = cockpitSignals({ kpis, needs:B.needs, deps:B.deps });
  const up = buildUp({ units:UNITS, persons:PERSONS, ressorts, deps:B.deps });
  const aufbau = kpis.find(k=>k.id==='aufbau');
  const reports = UNITS.filter(u=>u.status!=='geplant').map(u=>({ u, r:ressorts[u.id]||{} })).filter(x=>x.r.highlights||x.r.risiken);
  const Sig = ({ n, label, color, onClick, id }) => (
    <button data-cockpit-signal={id} onClick={onClick} style={{display:'flex',alignItems:'baseline',gap:6,background:n?`${color}12`:C.surface,border:`1px solid ${n?color+'55':C.border}`,borderRadius:10,padding:'10px 14px',cursor:'pointer',textAlign:'left',fontFamily:'inherit'}}>
      <span style={{fontSize:22,fontWeight:700,color:n?color:C.textSoft}}>{n}</span><span style={{fontSize:12,color:C.textMid}}>{label}</span>
    </button>
  );
  const Head = ({ title, question }) => <div style={{display:'flex',alignItems:'baseline',gap:10,margin:'18px 0 8px'}}><span style={{...s.caps,fontSize:11}}>{title}</span><span style={{fontSize:12,color:C.textSoft}}>{question}</span></div>;
  return (
    <div data-cockpit style={{maxWidth:1180,margin:'0 auto'}}>
      <HorizonStrip/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:8}}>
        <Sig id="entscheide" n={sig.decisions.length} label="Entscheide bei der Leitung" color={C.navy} onClick={()=>go('absprachen','beschluesse')}/>
        <Sig id="blocker" n={sig.blockersToLeitung.length} label="Blocker an die Leitung" color={C.coral} onClick={()=>go('absprachen','zusagen')}/>
        <Sig id="zusagen" n={sig.atRisk.length} label="gefährdete Zusagen" color={C.amber} onClick={()=>go('absprachen','zusagen')}/>
        <Sig id="kritisch" n={sig.critical.length} label={sig.critical.length?`Kennzahlen kritisch: ${sig.critical.map(k=>k.label).join(', ')}`:'Kennzahlen kritisch'} color={C.coral} onClick={()=>go('ziele','kennzahlen')}/>
      </div>

      {(()=>{ const P3 = perspectives({ goals:B.goals, kpis, decisions:B.decisions, strategy:B.strategy, initiatives:B.initiatives, cards:B.cards, ressorts, units:UNITS, scores:scores||[], today:todayISO });
        const cols = [['fuehrend','Führend','Entstehen die Voraussetzungen?',P3.fuehrend],['rueckmeldung','Rückmeldung','Wie erlebt die Organisation es?',P3.rueckmeldung],['ergebnis','Ergebnis','Was kommt am Ende heraus?',P3.ergebnis]];
        return (<>
          <Head title="Fortschritt in drei Perspektiven" question="Erst zusammen zeigen sie, ob sich die Firma wirklich verändert"/>
          <div data-cockpit-perspectives style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:8}}>
            {cols.map(([id,title,q,items])=>(
              <div key={id} data-perspective={id} style={{...s.section,padding:'10px 14px'}}>
                <div style={{fontSize:13,fontWeight:700}}>{title}</div><div style={{fontSize:11,color:C.textSoft,marginBottom:6}}>{q}</div>
                {items.map(x=>{ const a = x.status ? AMPEL[x.status] : null; return (
                  <div key={x.id} data-pitem={x.id} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 0',borderTop:`1px solid ${C.border}`}}>
                    <span style={{width:9,height:9,borderRadius:'50%',background:a?a.color:C.border,flexShrink:0}}/>
                    <span style={{flex:1,fontSize:12,color:C.textMid}}>{x.label}{x.detail&&<span style={{display:'block',fontSize:10,color:C.textSoft}}>{x.detail}</span>}</span>
                    <strong style={{fontSize:13,color:a?a.color:C.textSoft,textAlign:'right'}}>{x.value}</strong>
                  </div>); })}
              </div>))}
          </div>
        </>); })()}

      <div data-cockpit-focus style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(380px,1fr))',gap:8,marginTop:12}}>
        <BottleneckCard qkey={quarterLabel(todayISO)} compact/>
        <BalanceCard/>
      </div>

      <Head title={`Jahresziele ${calYear(todayISO)}`} question={`Sind wir auf Kurs zur nächsten Wegmarke? ${goalsOnTrack(B.goals, todayISO).onTrack} von ${goalsOnTrack(B.goals, todayISO).total} auf Kurs`}/>
      <div data-cockpit-goals style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(340px,1fr))',gap:8}}>
        {goalsOfYear(B.goals, calYear(todayISO)).slice().sort((a,b)=>a.hf.localeCompare(b.hf)).map(g=>{ const st = GOAL_STATUS.find(x=>x.id===g.status) || GOAL_STATUS[0]; return (
          <div key={g.id} data-cockpit-goal={g.id} onClick={()=>go('ziele','ziele')} style={{...s.section,padding:'10px 12px',cursor:'pointer',borderLeft:`4px solid ${st.color}`}}>
            <div style={{display:'flex',gap:6,alignItems:'baseline'}}><span style={{fontSize:10,fontWeight:700,color:C.textSoft,flex:1}}>{hf(g.hf).name}</span><span style={{fontSize:10,color:st.color,fontWeight:700}}>{st.label}</span></div>
            <div style={{fontSize:13,fontWeight:600,margin:'2px 0'}}>{g.text}</div>
            <MilestoneBar goal={g} today={todayISO} compact/>
          </div>); })}
      </div>

      {COCKPIT_SECTIONS.map((sec,i)=>(
        <div key={sec.id} data-cockpit-section={sec.id}>
          <Head title={sec.title} question={sec.question}/>
          <div style={{display:'grid',gridTemplateColumns:`repeat(auto-fill,minmax(${i===0?250:220}px,1fr))`,gap:8}}>
            {sectionKpis(kpis, sec).map(k=><KpiCard key={k.id} kpi={k} mini={i>0}/>)}
          </div>
        </div>
      ))}

      {(()=>{ const lp = latestPulse(B.strategy, todayISO); return lp ? (<>
        <Head title={`Pulse vom ${formatShort(lp.date)}`} question="Trägt die Organisation die Veränderung? Neu im nächsten Strategie-Quartal"/>
        <div data-cockpit-pulse style={{...s.section,padding:'10px 14px'}}><PulseTable pulse={lp}/></div>
      </>) : null; })()}

      <Head title="Aufbau der Bereiche" question={`Personen heute gegen das Bild in drei Jahren${aufbau?` · gesamt ${fmtNum(up.total.persons, up.total.persons%1?1:0)} von ${up.total.target} (${up.total.pct} %)`:''}`}/>
      <div data-cockpit-aufbau style={{...s.section,padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead><tr style={{background:C.bg}}>{['Bereich','Personen','Ziel','Aufbau','Stufe','Lage','gefährdete Zusagen'].map(h=><th key={h} style={{textAlign:'left',padding:'7px 10px',fontSize:10,color:C.textSoft,fontWeight:700}}>{h}</th>)}</tr></thead>
          <tbody>{up.rows.map(r=>{ const pct = r.target ? Math.min(100, r.persons/r.target*100) : null; const lg = r.lage ? AMPEL[r.lage] : null; return (
            <tr key={r.unitId} data-cockpit-unit={r.unitId} style={{borderTop:`1px solid ${C.border}`,color:r.active?C.text:C.textSoft}}>
              <td style={{padding:'7px 10px',fontWeight:600}}>{r.name}{!r.active&&<span style={{fontWeight:400,fontSize:10,marginLeft:6}}>(geplant)</span>}</td>
              <td style={{padding:'7px 10px'}}>{fmtNum(r.persons, r.persons%1?1:0)}</td>
              <td style={{padding:'7px 10px'}}>{r.target || (r.carriedBy ? `getragen von ${unit(r.carriedBy).name}` : '–')}</td>
              <td style={{padding:'7px 10px',width:140}}>{pct!=null&&<div style={{height:6,background:C.border,borderRadius:3,overflow:'hidden'}}><div style={{height:'100%',width:`${pct}%`,background:pct>=100?C.green:C.teal}}/></div>}</td>
              <td style={{padding:'7px 10px'}}>{r.autonomy?`Stufe ${r.autonomy}${r.targetAutonomy?` (Ziel ${r.targetAutonomy})`:''}`:'–'}</td>
              <td style={{padding:'7px 10px'}}>{lg?<span style={{fontSize:10,background:lg.bg,color:lg.color,padding:'2px 8px',borderRadius:10}}>{lg.label}</span>:'–'}</td>
              <td style={{padding:'7px 10px',color:r.atRisk?C.amber:C.textSoft,fontWeight:r.atRisk?700:400}}>{r.atRisk||'–'}</td>
            </tr>); })}</tbody>
        </table>
      </div>

      <Head title="Verlauf" question="Die letzten sechs Monate"/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(550px,1fr))',gap:8}}>
        {COCKPIT_TREND_KPIS.map(id=>kpis.find(k=>k.id===id)).filter(Boolean).map(k=><TrendChart key={k.id} k={k} todayISO={todayISO}/>)}
      </div>

      {reports.length>0&&(<>
        <Head title="Berichte der Bereiche" question={`Stand ${formatMonthYear(todayISO)}`}/>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:8}}>
          {reports.map(({u,r})=>{ const lg = AMPEL[r.status] || AMPEL.amber; return (
            <div key={u.id} data-cockpit-report={u.id} style={{...s.section,padding:'10px 14px',borderTop:`3px solid ${u.color}`}}>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}><strong style={{fontSize:13,flex:1}}>{u.name}</strong><span style={{fontSize:10,background:lg.bg,color:lg.color,padding:'2px 8px',borderRadius:10}}>{lg.label}</span></div>
              {r.highlights&&<div style={{fontSize:12,marginBottom:4}}><span style={{color:C.textSoft}}>Erreicht: </span>{r.highlights}</div>}
              {r.risiken&&<div style={{fontSize:12}}><span style={{color:C.textSoft}}>Risiken: </span>{r.risiken}</div>}
            </div>); })}
        </div>
      </>)}
      <div style={{fontSize:10,color:C.textSoft,marginTop:14}}>Alle Werte fiktiv (Demo). Ist-Werte lassen sich in der Kachel ändern.</div>
    </div>
  );
}

function CockpitView({ ressorts, cards, setView, kpis, cadence, todayISO, initialTab }) {
  const B = useBoardCtx();
  const [tab,setTab]=useState(initialTab||'overview');
  const nxt = nextFormat(cadence, todayISO, B.persp, unitsL2().map(u=>u.id), B.isDone);
  const nsum = nxt ? prepSummary(B.prepFor(nxt.type, nxt, nxt.unitId||B.persp.unitId)) : null;
  const atRisk = B.A.list.filter(d=>d.active&&d.crossUnit&&(d.atRisk||d.status==='gefaehrdet')).length;
  const noLever = (k) => kpiStatus(k)!=='green' && !hasLever({ goals:B.goals, initiatives:B.initiatives }, k.id);
  const shownUnits = B.persp.unitId ? UNITS.filter(u=>u.id===B.persp.unitId) : UNITS;
  const blockedCards=cards.filter(c=>c.col!=='done'&&(c.aktivitaeten||[]).some(a=>a.col!=='done')&&(c.col==='retro'||c.col==='qualitaet'));
  const urgent=UNITS.flatMap(u=>((ressorts[u.id]||{}).entscheide||[]).filter(e=>e.urgent).map(e=>({unitId:u.id,...e})));
  const main=kpis.filter(k=>k.main); const mini=kpis.filter(k=>!k.main);
  const trendLabels=Array.from({length:6},(_,i)=>MONTH_SHORT[monthOf(addMonths(todayISO,i-5))-1]);
  const counts={green:0,amber:0,red:0}; kpis.forEach(k=>{counts[kpiStatus(k)]++;});
  return (
    <div style={{padding:'16px 24px',maxWidth:1180,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,gap:10,flexWrap:'wrap'}}>
        <SegTabs value={tab} onChange={setTab} tabs={[['overview','📊 Gesamtübersicht'],['ressorts','👤 Bereichsberichte'],['trends','📈 Trends'],['rhythmus','🔄 Steuerungsrhythmus']]}/>
        <div style={{display:'flex',gap:6,fontSize:11}}>{Object.entries(counts).map(([k,n])=><span key={k} style={{background:AMPEL[k].bg,color:AMPEL[k].color,padding:'3px 10px',borderRadius:20,fontWeight:600}}>{AMPEL[k].label}: {n}</span>)}</div>
      </div>

      {tab==='overview'&&(<>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:14}}>
          <div style={{...s.section,padding:'10px 14px'}}><div style={{display:'flex',gap:6,alignItems:'center',marginBottom:8}}><strong style={{fontSize:13}}>Ausrichtung</strong><UCChip uc="UC1"/></div><AlignmentNumbers small/></div>
          <div style={{...s.section,padding:'10px 14px'}}>
            <div style={{display:'flex',gap:6,alignItems:'center',marginBottom:8}}><strong style={{fontSize:13}}>Prozess</strong></div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,fontSize:11}}>
              <div onClick={()=>setView('steuerung')} style={{cursor:'pointer'}}><div style={{fontSize:16,fontWeight:700,color:C.navy}}>{nxt?`${daysUntil(todayISO,nxt.date)} T.`:'–'}</div><div style={{color:C.textMid}}>bis {nxt?formatTitle(nxt.type):'–'}</div></div>
              <div onClick={()=>setView('steuerung')} style={{cursor:'pointer'}}><div style={{fontSize:16,fontWeight:700,color:nsum?.critical?C.coral:C.navy}}>{nsum?`${nsum.done}/${nsum.total}`:'–'}</div><div style={{color:C.textMid}}>vorbereitet{nsum?.critical?`, ${nsum.critical} kritisch`:''}</div></div>
              <div onClick={()=>setView('beschluesse')} style={{cursor:'pointer'}}><div style={{fontSize:16,fontWeight:700,color:B.needs.length?C.coral:C.navy}}>{B.needs.length}</div><div style={{color:C.textMid}}>offene Beschlussbedarfe</div></div>
              <div onClick={()=>setView('zusagen')} style={{cursor:'pointer'}}><div style={{fontSize:16,fontWeight:700,color:atRisk?C.coral:C.navy}}>{atRisk}</div><div style={{color:C.textMid}}>gefährdete Zusagen</div></div>
            </div>
          </div>
        </div>
        <PostLaunchBlock/>
        {kpis.filter(noLever).length>0&&(
          <div style={{background:C.amberP,border:`1px solid ${C.amber}55`,borderRadius:10,padding:'8px 14px',marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,color:C.amber,marginBottom:4}}>Kein Hebel in der Zielkette: Kennzahl ausserhalb Ziel ohne zugeordnetes Vorhaben</div>
            {kpis.filter(noLever).map(k=>(
              <div key={k.id} style={{display:'flex',gap:8,alignItems:'center',fontSize:12,marginBottom:3}}>
                <span style={{flex:1}}>{k.label}: {fmtNum(k.actual,k.decimals)} {k.unit} ({AMPEL[kpiStatus(k)].label})</span>
                <button onClick={()=>B.setModal({type:'newInitiative',defaultUnit:k.owner==='alle'?glUnitId():k.owner})} style={{...s.btn(C.bg,C.blue,`1px solid ${C.blue}55`),padding:'2px 8px',fontSize:10}}>Vorhaben anlegen</button>
                <button onClick={()=>{const n=B.needs.find(x=>x.id===`kpi:${k.id}`); B.setModal({type:'vorlage',need:n||{id:`kpi:${k.id}`,title:`${k.label} ausserhalb Ziel`,source:'Cockpit',age:0,instance:'GL',type:'sonstiges',context:{},useCase:'UC2'}});}} style={{...s.btn(C.navy),padding:'2px 8px',fontSize:10}}>Beschluss anfordern</button>
              </div>
            ))}
          </div>
        )}
        {(urgent.length>0||blockedCards.length>0)&&(
          <div style={{background:'#FCEBEB',border:'1px solid #F7C1C1',borderRadius:10,padding:'10px 16px',marginBottom:14,display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
            <div style={{fontSize:11,fontWeight:700,color:'#A32D2D'}}>⚡ Dringend</div>
            {urgent.map(e=><span key={e.id} style={{fontSize:11,padding:'2px 10px',borderRadius:20,color:'#A32D2D',border:'1px solid #F7C1C1',background:'white'}}>{unit(e.unitId).name}: {e.text}</span>)}
            {blockedCards.map(c=><span key={c.id} style={{fontSize:11,padding:'2px 10px',borderRadius:20,background:C.amberP,color:C.amber,border:`1px solid ${C.amber}30`}}>🔒 {c.title.substring(0,34)}</span>)}
          </div>
        )}
        <div style={{...s.caps,fontSize:11,marginBottom:8}}>Gesamtsteuerung · Leitung</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:14}}>{main.map(k=><KpiCard key={k.id} kpi={k} noLever={noLever(k)}/>)}</div>
        <div style={{...s.caps,fontSize:11,marginBottom:8}}>Bereichsampeln</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))',gap:8,marginBottom:14}}>{mini.map(k=><KpiCard key={k.id} kpi={k} mini noLever={noLever(k)}/>)}</div>
        <div style={{...s.caps,fontSize:11,marginBottom:8}}>Bereiche · Abhängigkeiten und Auslastung</div>
        <div style={{display:'grid',gridTemplateColumns:`repeat(${UNITS.length},1fr)`,gap:8,marginBottom:14}}>
          {UNITS.map(u=>{ const out=B.A.list.filter(d=>d.open&&d.crossUnit&&d.fromUnit===u.id).length; const inn=B.A.list.filter(d=>d.open&&d.crossUnit&&d.toUnit===u.id).length; const r=ressorts[u.id]||{}; const st=AMPEL[r.status]||AMPEL.amber;
            return (
              <div key={u.id} onClick={()=>{B.setUnitTab(u.id);setView('unit');}} style={{...s.section,padding:'10px 12px',cursor:'pointer',borderTop:`3px solid ${u.color}`}}>
                <div style={{display:'flex',alignItems:'center',gap:6}}><UnitChip id={u.id}/><span style={{fontSize:11,fontWeight:600,flex:1}}>{u.name}</span></div>
                <div style={{display:'flex',gap:12,marginTop:8}}>
                  <div><div style={{fontSize:18,fontWeight:700,color:out?C.blue:C.textSoft}}>{out}</div><div style={{fontSize:9,color:C.textSoft}}>offen nach aussen</div></div>
                  <div><div style={{fontSize:18,fontWeight:700,color:inn?C.violet:C.textSoft}}>{inn}</div><div style={{fontSize:9,color:C.textSoft}}>offen von aussen</div></div>
                </div>
                <span style={{fontSize:10,padding:'1px 8px',borderRadius:10,background:st.bg,color:st.color,display:'inline-block',marginTop:6}}>{st.label}</span>
              </div>
            ); })}
        </div>
        <div style={{fontSize:10,color:C.textSoft}}>Alle Werte fiktiv (Demo). Ziele und Schwellen unter ⚙ Admin › Kennzahlen.</div>
      </>)}

      {tab==='ressorts'&&(<>
        <div style={{fontSize:11,color:C.textSoft,marginBottom:14}}>Bereichsberichte der Bereiche an die Leitung · {formatMonthYear(todayISO)} · Vorschläge aus Abhängigkeiten und Wirkungskette bestätigen oder verwerfen</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          {shownUnits.map(u=><RessortUnitCard key={u.id} unitId={u.id}/>)}
        </div>
      </>)}

      {tab==='trends'&&(
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          {kpis.filter(k=>(k.trend||[]).length>1).map(k=>{
            const data=(k.trend||[]).slice(-6).map((v,i,arr)=>({name:trendLabels[6-arr.length+i],v}));
            const st=kpiStatus(k); const vals=[...data.map(d=>d.v),Number(k.target),k.direction==='corridor'?Number(k.targetMax):Number(k.target)];
            const lo=Math.min(...vals), hi=Math.max(...vals), pad=(hi-lo||1)*.2;
            return (
              <div key={k.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'14px 16px'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}><span style={{fontSize:13,fontWeight:600,flex:1}}>{k.label} ({k.unit})</span><span style={{fontSize:10,background:AMPEL[st].bg,color:AMPEL[st].color,padding:'2px 8px',borderRadius:10}}>{AMPEL[st].label}</span></div>
                <LineChart width={500} height={170} data={data} margin={{top:5,right:50,left:-10,bottom:5}}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/>
                  <YAxis domain={[Math.floor((lo-pad)*10)/10, Math.ceil((hi+pad)*10)/10]} tick={{fontSize:10,fill:C.textSoft}}/>
                  <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/>
                  <ReferenceLine y={Number(k.target)} stroke={C.textSoft} strokeDasharray="5 3" label={{value:k.direction==='corridor'?'Ziel min':'Ziel',position:'right',fontSize:9,fill:C.textSoft}}/>
                  {k.direction==='corridor'&&<ReferenceLine y={Number(k.targetMax)} stroke={C.textSoft} strokeDasharray="5 3" label={{value:'Ziel max',position:'right',fontSize:9,fill:C.textSoft}}/>}
                  <Line type="monotone" dataKey="v" name="Ist" stroke={AMPEL[st].color} strokeWidth={2} dot={{r:3}} isAnimationActive={false}/>
                </LineChart>
              </div>
            );
          })}
        </div>
      )}

      {tab==='rhythmus'&&(<>
        <div style={{...s.section,padding:16,marginBottom:14}}><CadenceCalendar cadence={cadence} todayISO={todayISO} onOpen={setView}/></div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10}}>
          {FORMAT_ORDER.map(t=>{const m=FORMAT_META[t];return (
            <div key={t} onClick={()=>setView(m.view)} style={{...s.section,cursor:'pointer',borderTop:`3px solid ${m.color}`}}>
              <div style={{padding:'10px 12px'}}>
                <div style={{fontSize:13,fontWeight:700,color:m.color}}>{m.icon} {formatTitle(t)}</div>
                <div style={{fontSize:10,color:C.textSoft,marginBottom:6}}>{m.freq} · {m.duration}</div>
                <div style={{fontSize:11,fontWeight:600,marginBottom:4}}>{m.question}</div>
                <div style={{fontSize:10,color:C.textMid}}>Ebene: {m.level}</div>
              </div>
            </div>
          );})}
        </div>
      </>)}
    </div>
  );
}

// ══ TOPBAR ═══════════════════════════════════════════════════════
// Szenario wechseln: eigener Speicherbereich je Szenario, deshalb Neuladen.
export function switchScenario(sc) { if (sc === getScenario()) return; setScenario(sc); window.location.reload(); }
function ScenarioSwitch() {
  const cur = getScenario();
  return (
    <div role="group" aria-label="Demo-Szenario" style={{display:'flex',border:`1px solid ${C.border}`,borderRadius:20,overflow:'hidden'}}>
      {Object.entries(SCENARIOS).map(([id,label])=>(
        <button key={id} onClick={()=>switchScenario(id)} aria-pressed={cur===id}
          style={{border:'none',padding:'5px 10px',fontSize:10,fontWeight:700,cursor:'pointer',fontFamily:'inherit',background:cur===id?C.navy:C.surface,color:cur===id?'white':C.textMid,whiteSpace:'nowrap'}}>{label}</button>
      ))}
    </div>
  );
}
function TopBar({ view, setView, tabs, openSession, openAdmin, todayISO, perspective, setPerspective, showPerspective, foreground, onHome, expert }) {
  return (
    <div style={{background:C.surface,borderBottom:`2px solid ${C.teal}`,padding:'0 16px',display:'flex',alignItems:'center',justifyContent:'space-between',height:56,position:'sticky',top:0,zIndex:200,boxShadow:'0 1px 5px rgba(0,0,0,.07)',gap:12}}>
      <button type="button" onClick={onHome} title="Zum Startbildschirm (Cockpit)" aria-label="Zum Startbildschirm" className="homebtn"
        style={{display:'flex',alignItems:'center',gap:10,minWidth:0,maxWidth:250,overflow:'hidden',background:'none',border:'none',padding:'4px 6px',margin:'0 -6px',borderRadius:8,cursor:'pointer',fontFamily:'inherit',textAlign:'left',color:C.text}}>
        <div style={{width:34,height:28,borderRadius:5,background:C.teal,display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:800,fontSize:11,flexShrink:0}}>{CONFIG.orgShort}</div>
        <div style={{minWidth:0}}>
          <div title={CONFIG.boardTitle} style={{fontWeight:700,fontSize:12,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{CONFIG.boardTitle}</div>
          <div style={{fontSize:9,color:C.textSoft,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{CONFIG.orgName} · fiktiv · {SCENARIOS[getScenario()]}</div>
        </div>
      </button>
      <div style={{display:'flex',gap:2,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`}}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setView(t.id)} title={foreground&&foreground.includes(t.id)?'Im Vordergrund dieser Perspektive':''} style={{background:view===t.id?C.surface:'transparent',border:`1px solid ${view===t.id?C.border:'transparent'}`,borderRadius:5,padding:'3px 8px',cursor:'pointer',fontFamily:'inherit',boxShadow:view===t.id?'0 1px 3px rgba(0,0,0,.07)':'none',opacity:!foreground||foreground.includes(t.id)||view===t.id?1:.5}}>
            <div style={{fontSize:12,fontWeight:600,color:view===t.id?C.teal:C.textMid,whiteSpace:'nowrap'}}>{t.label}</div>
            <div style={{fontSize:9,color:C.textSoft,textAlign:'center',whiteSpace:'nowrap'}}>{t.sub}</div>
          </button>
        ))}
      </div>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <ScenarioSwitch/>
        {showPerspective&&<PerspectiveSelect value={perspective} onChange={setPerspective} expert={expert}/>}
        <button onClick={openSession} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),whiteSpace:'nowrap',padding:'7px 10px'}}>+ Treffen</button>
        <button onClick={openAdmin} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'7px 10px'}} title="Admin">⚙</button>
        <span title={hasTodayOverride()?'Demo-Datum aktiv (Admin › Demo)':'Stichtag'} style={{fontSize:10,color:hasTodayOverride()?C.coral:C.textSoft,background:hasTodayOverride()?C.coralP:C.bg,padding:'4px 9px',borderRadius:20,border:`1px solid ${hasTodayOverride()?C.coral:C.border}`,whiteSpace:'nowrap'}}>{hasTodayOverride()?'🧪 ':''}{formatShort(todayISO)}</span>
      </div>
    </div>
  );
}

// ══ APP ══════════════════════════════════════════════════════════
export default function App() {
  const todayISO = today();
  const [demo] = useState(() => buildDemoData(todayISO, normalizeCadence(load('cadence', DEFAULT_CADENCE)), getScenario()));

  const [view,        setView]        = usePersisted('view', 'heute');
  const [org,         setOrg]         = usePersisted('org', demo.org);
  const [kpisRaw,     setKpis]        = usePersisted('kpis', demo.kpis);
  const [cadenceRaw,  setCadence]     = usePersisted('cadence', DEFAULT_CADENCE);
  const [adminRaw,    setAdmin]       = usePersisted('admin', INIT_ADMIN);
  const [cards,       setCards]       = usePersisted('cards', demo.cards);
  const [initiatives, setInitiatives] = usePersisted('initiatives', demo.initiatives);
  const [sessions,    setSessions]    = usePersisted('sessions', demo.sessions);
  const [scores,      setScores]      = usePersisted('scores', demo.scores);
  const [capacity,    setCapacity]    = usePersisted('capacity', demo.capacity);
  const [ressorts,    setRessorts]    = usePersisted('ressorts', demo.ressorts);
  const [strategy,    setStrategy]    = usePersisted('annualStrategy', demo.annualStrategy);
  const [reviews,     setReviews]     = usePersisted('halfYearReviews', demo.halfYearReviews);
  const [termine]                     = usePersisted('termine', demo.termine);
  const [monthFocus,  setMonthFocus]  = usePersisted('monthFocus', demo.monthFocus);
  const [teilstrategien, setTeilstrategien] = usePersisted('teilstrategien', demo.teilstrategien);
  const [deps,        setDeps]        = usePersisted('deps', demo.deps);
  const [decisionsRaw, setDecisions]  = usePersisted('decisions', demo.decisions);
  const [tsReviews,   setTsReviews]   = usePersisted('tsReviews', demo.tsReviews || []);
  const [ventures,    setVentures]    = usePersisted('ventures', demo.ventures || []);
  const [annualReviews, setAnnualReviews] = usePersisted('annualReviews', demo.annualReviews || []);
  const [agendaItems, setAgendaItems] = usePersisted('agendaItems', demo.agendaItems || []);
  const [perspective, setPerspectiveRaw] = usePersisted('perspective', 'gl');
  const [unitTab,     setUnitTab]     = usePersisted('unitTab', 'NE');
  const [swimMode,    setSwimMode]    = usePersisted('swimMode', 'entscheid');
  const [run,         setRun]         = usePersisted('run', null);
  const [quarterNo,   setQuarterNo]   = usePersisted('quarterNo', demo.quarterNo || {});
  const [subNav,      setSubNav]      = useState({});
  const [modal,       setModal]       = useState(null);

  // Stammdaten und Laufzeitwerte vor dem Rendern der Kinder anwenden
  applyOrg(org);
  const cadence = normalizeCadence(cadenceRaw);
  const kpis = normalizeKpis(kpisRaw);
  const admin = normalizeAdmin(adminRaw);
  const rules = admin.rules;
  const expert = !!admin.expertMode;
  const competence = { ...DEFAULT_COMPETENCE, ...(admin.competence || {}) };
  applyRuntime({ motto: strategy.leitgedanke || '', scoreZiel: admin.scoreDefaults?.ziel ?? 7, scoreMax: admin.scoreDefaults?.skala_max ?? 10, titles: cadence.titles, gremien: cadence.gremien });
  const goals = strategy.goals || [];
  const strategyYear = strategy.year || planningYear(cadence, todayISO);
  const decisions = decisionsRaw.map(normalizeDecision);

  // Abhängigkeiten analysieren (abgeleitete Attribute und Propagation, zur Laufzeit)
  const pipelineSettings = { ...DEFAULT_PIPELINE_SETTINGS, ...(admin.pipeline || {}) };
  const pipeCtx = { deps, criteria: pipelineSettings.criteria || DEFAULT_GATE_CRITERIA, reviewers: pipelineSettings.reviewers || DEFAULT_REVIEWERS };
  const activeUnits = UNITS.filter(u => u.status !== 'geplant');
  const S = { cards, initiatives, ventures, goals, teilstrategien, deps, units:activeUnits, hfs:HFS, today:todayISO, settings:{ riskDays:rules.riskDays, staleWeeks:rules.staleWeeks, capPeriod:rules.capPeriod } };
  const A = analyze(S);

  // Perspektive (Filter, keine Berechtigung)
  const persp = rules.perspectiveEnabled ? parsePerspective(perspective) : { mode:'gl', unitId:null };
  const touchesUnit = (id, uid) => A.list.some(d => (d.fromId === id && d.toUnit === uid) || (d.toId === id && d.fromUnit === uid));
  const cardVisible = (c) => persp.mode === 'person' ? (c.owner === persp.personId || (c.aktivitaeten || []).some(a => a.owner === persp.personId) || (persp.unitId && c.unitId === persp.unitId)) : persp.mode !== 'unit' || c.unitId === persp.unitId || touchesUnit(c.id, persp.unitId);
  const iniVisible = (i) => persp.mode !== 'unit' || i.unitId === persp.unitId || (i.participatingUnits || []).includes(persp.unitId) || touchesUnit(i.id, persp.unitId) || cards.some(c => c.initiativeId === i.id && c.unitId === persp.unitId);
  const visCards = cards.filter(cardVisible);
  const visInis = initiatives.filter(iniVisible);
  const foreground = rules.perspectiveEnabled ? FOREGROUND[persp.mode] : null;
  const setPerspective = (p) => { setPerspectiveRaw(p); const pp = parsePerspective(p); if (pp.unitId) setUnitTab(pp.unitId); setSubNav({}); setView('heute'); };

  // ── Prozess-Steuerung (Paket F) ──
  const P = { expert, cards, initiatives, ventures, pipeline:pipeCtx, goals, teilstrategien, deps, decisions, ressorts, tsReviews, strategy, units:activeUnits, hfs:HFS, capabilities:CAPABILITIES, today:todayISO, rules, A, kpis };
  const prepFor = (format, event, unitId, extra = {}) => PREP_CHECKS(format, P, { event, unitId, ...extra });
  const needs = decisionNeeds({ ...P, capPeriod:rules.capPeriod, agendaItems, competence }).filter(n => expert || !n.id.startsWith('kpi:'));
  const needsForPersp = (persp.mode === 'gl' || (persp.mode === 'person' && persp.isGl)) ? needs.filter(n => ['GL', 'CEO', 'VR'].includes(n.instance)) : persp.mode === 'unit' ? needs.filter(n => n.unitId === persp.unitId || n.context?.unitId === persp.unitId) : [];
  const alignmentData = computeAlignment(P);
  const unitIdsL2 = expert ? unitsL2().filter(u => u.status !== 'geplant').map(u => u.id) : [];
  const openRun = (e) => {
    if (!e) return;
    const u = e.unitId || ((e.type === 'monthly' || e.type === 'weekly') ? persp.unitId : null);
    const key = e.type === 'gate' ? `gate:${e.date}:${e.ventureId}:${e.gateId}` : sessionKey(e.type, e.date, u);
    let sess = sessions.find(x => x.key === key);
    if (!sess) {
      const annualDate = e.type === 'tsreview' ? addDays(e.date, TS_REVIEW_LEAD_DAYS) : e.date;
      sess = { id:genId(), key, type:e.type, date:e.date, unitId:u || null, ventureId:e.ventureId || null, gateId:e.gateId || null, instance:e.instance || null, cycle:e.cycle || Number(annualDate.slice(0,4)), phase:'vorbereiten', completedSteps:[], overrides:[], followUps:[], startedAt:todayISO,
        participants: e.type === 'tsreview' || e.type === 'monthly' || e.type === 'weekly' ? personsOfUnit(u || 'GL').map(p=>p.id) : glMembers().map(p=>p.id), highlights:'', decisions:'', open:'', score:null };
      setSessions(p => [...p, sess]);
      if (e.type === 'annual') setAnnualReviews(p => [...p, { id:genId(), year:Number(e.date.slice(0,4)), sessionId:sess.id, assumptionRatings:[], hfRatings:[], tsAppraisals:[], expectations:[], completedAt:null }]);
      if (e.type === 'tsreview') setTsReviews(p => [...p, { id:genId(), unitId:u, year:strategyYear, cycle:sess.cycle, sessionId:sess.id, contributionRatings:[], initiativeRatings:[], segmentChange:'', proposals:[], completedAt:null }]);
    }
    setModal(null); setRun({ sessionId:sess.id });
  };
  const nextOfType = (type, unitId) => cycleEvents(cadence, todayISO, 13, unitIdsL2).find(e => e.type === type && e.date >= todayISO && (!unitId || !e.unitId || e.unitId === unitId));
  const startModeration = (type) => { const e = nextOfType(type, persp.unitId) || (type === 'weekly' ? nextFormat(cadence, todayISO, { mode:'op', unitId:persp.unitId }, unitIdsL2) : null); if (e) openRun({ ...e, unitId: e.unitId || persp.unitId }); };
  // Verweise aus v10 (Ansicht, Unterseite) auf die fünf Ansichten abbilden
  const LEGACY = { steuerung:['rhythmus', expert ? 'steuerung' : 'kalender'], ausrichtung:['ziele', expert ? 'ausrichtung' : 'ziele'], vorhaben:['arbeit','vorhaben'], pipeline:['ziele','optionen'],
    zusagen:['absprachen', expert ? 'matrix' : 'zusagen'], beschluesse:['absprachen','beschluesse'], formate:['rhythmus','kalender'], cockpit:['ziele','kennzahlen'], history:['rhythmus','verlauf'] };
  const navigate = (raw) => {
    if (!raw) return;
    let link = raw;
    if (LEGACY[raw.view]) {
      const [v, sub] = LEGACY[raw.view];
      if (raw.view === 'cockpit' && raw.sub) setSubNav(x => ({ ...x, cockpit: raw.sub }));
      if (raw.view === 'zusagen' && raw.sub) setSubNav(x => ({ ...x, zusagen: raw.sub }));
      if (raw.view === 'formate' && raw.sub) { link = { ...raw, view:'arbeit', sub: raw.sub === 'weekly' ? (expert ? 'woche' : 'aufgaben') : (expert ? 'monat' : 'aufgaben') }; }
      else link = { ...raw, view:v, sub };
    }
    if (link.action === 'tsreview') { openRun(link.event); return; }
    setRun(null); setModal(null);
    if (link.unitId) setUnitTab(link.unitId);
    if (link.ventureId) { setSubNav(x => ({ ...x, ziele:'optionen' })); setView('ziele'); if (expert) setModal({ type:'venture', ventureId:link.ventureId }); return; }
    if (link.sub) setSubNav(x => ({ ...x, [link.view]: link.sub }));
    setView(link.view);
  };
  const putOnAgenda = (n) => {
    const target = ['GL', 'CEO', 'VR'].includes(n.instance) ? nextFormat(cadence, todayISO, { mode:'gl' }, unitIdsL2) : nextOfType('monthly');
    if (!target) return;
    const key = sessionKey(target.type, target.date, ['GL','CEO','VR'].includes(n.instance) ? null : n.unitId);
    setAgendaItems(p => [...p.filter(a => a.needId !== n.id), { needId:n.id, format:target.type, date:target.date, key, addedAt:todayISO }]);
  };
  // Beschluss fassen mit Kompetenzprüfung (8.3) und Wirkung auf Kaskade, Abhängigkeiten und Vorschläge
  const createDecision = (need, f, session, instance, comp) => {
    const forwarded = !comp.ok;
    const kind = forwarded ? 'vorlage_an' : f.kind;
    const ctx = need.context || {};
    const d = { id:genId(), date:todayISO, sessionId:session?.id || null, format:session?.type || 'adhoc', tier: instance === 'EINHEIT' ? 2 : 1, unitId: ctx.unitId || need.unitId || 'GL',
      itemId:ctx.itemId || null, dependencyId:ctx.dependencyId || null, proposalId:ctx.proposalId || null, needId:need.id, needSince:need.since || null, kind, decidedBy:instance, type:f.type,
      proposalText:f.proposalText, decisionText:f.decisionText, deviation:f.deviation, owner:f.owner, dueDate:f.dueDate || null,
      status: kind === 'kenntnisnahme' ? 'umgesetzt' : 'offen', forwardedTo: forwarded ? comp.required : null, amount: f.amount === '' ? null : Number(f.amount) || null, option:f.option };
    setDecisions(p => [...p, d]);
    if (kind !== 'beschluss') return;
    const opt = (f.option || '').toLowerCase();
    if (d.dependencyId && (need.id.startsWith('dep:') || need.id.startsWith('strat:') || need.id.startsWith('ressort:'))) setDeps(p => p.map(x => x.id === d.dependencyId ? { ...x, status: need.id.startsWith('strat:') ? 'vereinbart' : 'erledigt' } : x));
    if (d.proposalId) setTsReviews(p => p.map(r => ({ ...r, proposals:(r.proposals || []).map(x => x.id !== d.proposalId ? x : { ...x, status: opt.startsWith('ablehn') ? 'abgelehnt' : opt.startsWith('verändert') || opt.includes('änderung') ? 'veraendert' : 'angenommen', glNote: x.glNote || d.decisionText }) })));
    const pd = PORTFOLIO_DECISIONS.find(x => x.label.toLowerCase() === opt);
    if (pd && d.itemId && initiatives.some(i => i.id === d.itemId)) setInitiatives(p => p.map(i => i.id === d.itemId ? { ...i, status:pd.status, portfolioDecision:pd.id } : i));
    if (opt === 'freigeben' && d.itemId) setInitiatives(p => p.map(i => i.id === d.itemId ? { ...i, status:'aktiv' } : i));
    // Aufstieg der Stufe: der Beschluss setzt unit.autonomy (Paket E)
    if (f.type === 'autonomie' && !opt.startsWith('ablehn') && !opt.startsWith('vertag')) {
      const uid = d.unitId; const cur = Number(UNITS.find(u => u.id === uid)?.autonomy) || 1;
      const target = Math.min(3, Math.max(1, Number(ctx.targetAutonomy) || cur + 1));
      if (uid && uid !== 'GL') setOrg(o => ({ ...o, units:(o.units || []).map(u => u.id === uid ? { ...u, autonomy:target } : u) }));
    }
    if (ctx.ressortEntry) setRessorts(p => ({ ...p, [ctx.unitId]: { ...(p[ctx.unitId] || {}), entscheide:((p[ctx.unitId] || {}).entscheide || []).filter(e => e.id !== ctx.ressortEntry) } }));
    if (ctx.decisionId && opt.startsWith('umsetzung bestätigen')) setDecisions(p => p.map(x => x.id === ctx.decisionId ? { ...x, status:'umgesetzt' } : x));
  };
  // Gate-Entscheid (Paket G): Beschluss mit Kompetenzprüfung, wirkt auf Vorhaben, Abhängigkeiten (ab G3) und Kaskade (Umwandeln)
  const applyGate = (ventureId, gateId, decision, p, session, instance, comp) => {
    const v = ventures.find(x => x.id === ventureId); if (!v) return;
    const forwarded = !comp.ok;
    const id = genId();
    const text = `${gateLabel(gateId, v)} «${v.title}»: ${GATE_DECISIONS[decision]?.label}${p.note ? ` – ${p.note}` : ''}`;
    setDecisions(x => [...x, { id, date:todayISO, sessionId:session?.id || null, format:session?.type || 'adhoc', tier: instance === 'EINHEIT' ? 2 : 1, unitId:v.ownerUnit, itemId:v.id,
      dependencyId:null, proposalId:null, needId:p.needId || null, kind: forwarded ? 'vorlage_an' : 'beschluss', decidedBy:instance, type:'gate', gateId, ventureId:v.id, option:decision,
      proposalText:'', decisionText:text, deviation:(p.overrides || []).length ? `Übersteuert: ${p.overrides.join(', ')}` : '', owner:v.lead || '', dueDate:null,
      status: forwarded ? 'offen' : 'umgesetzt', forwardedTo: forwarded ? comp.required : null, amount: Number(p.budget) || null }]);
    if (forwarded) return;
    if (p.needId?.startsWith('vorlage:')) setDecisions(x => x.map(d => d.id === p.needId.slice(8) ? { ...d, status:'umgesetzt' } : d));
    const ts = teilstrategien.find(t => t.unitId === v.ownerUnit);
    const goalId = v.goalId || (ts?.contributions || []).find(c => goals.find(g => g.id === c.goalId)?.hf === v.hf)?.goalId || '';
    const base = nextDepId(deps);
    const r = applyGateDecision(v, gateId, decision, { ...p, decisionId:id }, { today:todayISO, depIdBase:base, format:session?.type, tsId:ts?.id || '', goalId });
    setVentures(x => x.map(y => y.id === v.id ? r.venture : y));
    if (r.deps.length) { const n0 = Number(base.replace(/\D/g, '')); setDeps(x => [...x, ...r.deps.map((d, i) => ({ ...d, id:`DEP-${String(n0 + i).padStart(4, '0')}` }))]); }
    if (r.initiative) setInitiatives(x => [...x, r.initiative]);
  };
  const setFollowUpDone = (sid, fid) => setSessions(p => p.map(x => x.id !== sid ? x : { ...x, followUps:(x.followUps || []).map(f => f.id === fid ? { ...f, status:'erledigt' } : f) }));
  const expectationFor = (uid) => { const r = annualReviews.filter(x => (x.expectations || []).some(e => e.unitId === uid && e.text)).sort((a,b)=>String(b.completedAt||'9').localeCompare(String(a.completedAt||'9')))[0]; return r ? r.expectations.find(e => e.unitId === uid).text : null; };

  const moveCard=(cardId, newCol)=>{
    const card=cards.find(c=>c.id===cardId);
    if(!card) return;
    if((newCol==='retro'||newCol==='done')&&!allAktDone(card)) return;
    setCards(prev=>prev.map(c=>c.id!==cardId?c:{...c,col:newCol,completed:newCol==='done'?today():c.completed,log:[...(c.log||[]),{date:today(),action:`→ ${colDef(newCol).label}`,by:''}]}));
    if(newCol==='qualitaet') setTimeout(()=>setModal({type:expert?'quality':'close',cardId}),120);
    if(newCol==='retro')     setTimeout(()=>setModal({type:'retro',cardId}),120);
  };
  const onUpdateAkt=(cardId, aktId, newCol)=>setCards(prev=>prev.map(c=>c.id!==cardId?c:{...c,aktivitaeten:(c.aktivitaeten||[]).map(a=>a.id===aktId?{...a,col:newCol}:a)}));
  const onUpdateInitiative=(iniId, updates)=>setInitiatives(prev=>prev.map(i=>i.id===iniId?{...i,...updates}:i));
  // Portfolio-Entscheid im Halbjahr: wirkt auf das Vorhaben und wird als Beschluss protokolliert
  const onApplyDecision=(iniId, decision)=>{
    const def=PORTFOLIO_DECISIONS.find(d=>d.id===decision);
    if(!def) return;
    onUpdateInitiative(iniId,{status:def.status,portfolioDecision:decision});
    const ini=initiatives.find(i=>i.id===iniId);
    setDecisions(p=>[...p,{ id:genId(), date:todayISO, sessionId:null, format:'halfyear', tier:1, unitId:ini?.unitId||'GL', itemId:iniId, dependencyId:null, proposalId:null, needId:null, kind:'beschluss', decidedBy:'GL', type:decision==='stoppen'?'stopp':'priorisierung', proposalText:'', decisionText:`${def.label}: ${ini?.title||iniId}`, deviation:'', owner:ini?.owner||'', dueDate:null, status:'umgesetzt', forwardedTo:null }]);
  };
  const addCard=(card)=>setCards(prev=>[...prev,card]);
  const updateCard=(id,upd)=>setCards(prev=>prev.map(c=>c.id===id?{...c,...upd}:c));
  const handleQualitySave=(checks,cardId)=>{
    const allDone=glMembers().every(p=>Q_ITEMS.every(q=>checks[p.id]?.[q.id]));
    updateCard(cardId,{qChecks:checks}); setModal(null);
    if(allDone) setTimeout(()=>setModal({type:'retro',cardId}),200);
  };
  const addHf=()=>setOrg(o=>{const list=o.hfs||DEFAULT_ORG.hfs;const n=Math.max(0,...list.map(h=>Number((h.id.match(/\d+/)||[0])[0])))+1;return {...o,hfs:[...list,{id:`HF${n}`,name:'Neues Handlungsfeld',focus:'Stossrichtung im Admin › Organisation beschreiben'}]};});

  const usage = {
    persons: Object.fromEntries(PERSONS.map(p=>[p.id, cards.filter(c=>c.owner===p.id||(c.aktivitaeten||[]).some(a=>a.owner===p.id)).length + initiatives.filter(i=>i.owner===p.id).length + kpis.filter(k=>k.owner===p.id).length + UNITS.filter(u=>u.lead===p.id).length])),
    hfs: Object.fromEntries(HFS.map(h=>[h.id, cards.filter(c=>c.hf===h.id).length + initiatives.filter(i=>i.hf===h.id).length + goals.filter(g=>g.hf===h.id).length + deps.filter(d=>d.fromId===h.id||d.toId===h.id).length])),
    units: Object.fromEntries(UNITS.map(u=>[u.id, PERSONS.filter(p=>shareOf(p,u.id)>0).length + cards.filter(c=>c.unitId===u.id).length + initiatives.filter(i=>i.unitId===u.id).length + teilstrategien.filter(t=>t.unitId===u.id).length + deps.filter(d=>d.toKind==='unit'&&d.toId===u.id).length])),
  };

  // Hauptnavigation nach Prozess (links) und Information (rechts)
  const isDone = (e) => e.type === 'tsreview' && tsReviews.some(r => r.unitId === (e.unitId || persp.unitId) && r.cycle === e.cycle && r.completedAt);
  const nxt = nextFormat(cadence, todayISO, persp, unitIdsL2, isDone);
  const openBlockers = deps.filter(d => d.type === 'blockiert' && d.status !== 'erledigt').length;
  const gefZusagen = deps.filter(d => d.type !== 'blockiert' && d.status === 'gefaehrdet').length;
  const yTrack = goalsOnTrack(goals, todayISO);
  const nextMeeting = (() => {
    const uid = persp.unitId || (persp.mode === 'person' && !persp.isGl ? persp.unitId : null);
    const own = (u) => { const w = nextWeeklyFor(u, todayISO), m = nextMonthlyFor(u, todayISO); return m < w ? { type:'monthly', date:m } : { type:'weekly', date:w }; };
    if (uid && (persp.mode === 'unit' || (persp.mode === 'person' && !persp.isGl))) {
      const e = own(unit(uid)); return { ...e, unitId:uid, title:`${formatTitle(e.type)} ${unit(uid).name}` };
    }
    const big = cycleEvents(cadence, todayISO, 13, []).find(x => x.date >= todayISO && ['quarterly','halfyear','annual'].includes(x.type));
    const gl = own(unit(glUnitId()));
    const e = big && big.date <= gl.date ? big : { ...gl, unitId:glUnitId() };
    return { ...e, title:`${formatTitle(e.type)} der Leitung` };
  })();
  const tabs = [
    { id:'heute',      label:'☀️ Heute',      sub:'Was ist für mich dran?' },
    { id:'ziele',      label:'🎯 Ziele',      sub:`${yTrack.onTrack} von ${yTrack.total} Jahreszielen auf Kurs` },
    { id:'arbeit',     label:'🔧 Arbeit',     sub:`${initiatives.filter(i=>i.status==='aktiv').length} Vorhaben` },
    { id:'absprachen', label:'🤝 Absprachen', sub:`${openBlockers} Blocker, ${gefZusagen} gefährdet` },
    { id:'rhythmus',   label:'🗓 Rhythmus',   sub: nxt ? `${formatTitle(nxt.type)} in ${Math.max(0,daysUntil(todayISO,nxt.date))} Tagen` : 'Kalender' },
  ];
  // Unterseiten je Ansicht. Expertenmodus ergänzt die Werkzeuge aus v10.
  const SUBS = {
    ziele:      [...(isLeitung(persp)?[['cockpit','Cockpit']]:[]),['horizonte','Horizonte'],['ziele','Jahresziele'],['kennzahlen','Kennzahlen'],['optionen','Optionen'], ...(expert?[['ausrichtung','Ausrichtung']]:[])],
    arbeit:     [['vorhaben','Vorhaben'],['aufgaben','Aufgaben'], ...(expert?[['woche','Woche'],['monat','Monat']]:[])],
    absprachen: [['zusagen','Zusagen'],['beschluesse','Beschlüsse'], ...(expert?[['matrix','Matrix und Kapazität']]:[])],
    rhythmus:   [['kalender','Kalender'],['verlauf','Verlauf'], ...(expert?[['steuerung','Steuerung'],['formate','Formate']]:[])],
  };
  const readOnlyVR = persp.mode === 'vr';
  if (readOnlyVR) { tabs.splice(0, tabs.length, tabs.find(x => x.id === 'ziele')); SUBS.ziele = [['horizonte','Horizonte'],['ziele','Jahresziele'],['kennzahlen','Kennzahlen'],['optionen','Optionen']]; }
  const DEFAULT_SUB = { ziele: readOnlyVR ? 'horizonte' : isLeitung(persp) ? 'cockpit' : 'ziele', arbeit:'vorhaben', absprachen:'zusagen', rhythmus:'kalender' };
  const subOf = (v) => { const x = subNav[v]; return (SUBS[v] || []).some(([id]) => id === x) ? x : DEFAULT_SUB[v]; };
  const setSubOf = (v) => (x) => setSubNav(p => ({ ...p, [v]: x }));
  const curView = tabs.some(t=>t.id===view) ? view : tabs[0].id;
  const runSession = run ? sessions.find(x => x.id === run.sessionId) : null;
  const viewFormat = runSession?.type === 'tsreview' ? 'monthly' : runSession?.type || VIEW_FORMAT[curView] || 'monthly';

  const modalTitles={ venture: expert ? 'Vorhaben der Innovationspipeline' : 'Option', gate:'Gate-Entscheid', admin:'⚙ Admin-Einstellungen', newInitiative:'Vorhaben vorschlagen', editInitiative:'Vorhaben', newThema:'Aufgabe anlegen', close:'Abschluss', quality:'Qualitätscheck', retro:'Retrospektive durchführen', session:'Treffen festhalten', scoreInput:'Ziel-Abfrage', viewCard:'Aufgabe', capacity:'Kapazität planen', newDep: expert ? 'Abhängigkeit erfassen' : 'Zusage erfassen', depAgenda:'Agendapunkt Abhängigkeiten', vorlage:'Vorlage beschliessen' };
  const modalWide={venture:true,gate:true,admin:true,quality:true,retro:true,capacity:true,viewCard:true,newInitiative:true,editInitiative:true,newDep:true,depAgenda:true,vorlage:true};
  const defaultFormat = runSession?.type || (replacedBy(cadence, quarterOf(todayISO))?.type) || 'quarterly';
  const close=()=>setModal(modal?.back||null);
  const loadScenario = () => {
    const base = isValidISO(CONFIG.today) ? CONFIG.today : todayISO;
    const ev = cycleEvents(cadence, base, 13, unitIdsL2).find(e => e.type === 'annual' && e.date > base);
    if (!ev) return;
    resetAll(); save('demoToday', addDays(ev.date, -18)); save('view', 'steuerung'); window.location.reload();
  };

  const renderWorkView = (t) => (
    <>
      {t==='annual'   &&<YearView strategy={strategy} setStrategy={setStrategy} initiatives={visInis} cards={visCards} scores={scores} kpis={kpis} cadence={cadence} todayISO={todayISO} setView={setView} startModeration={startModeration} reviews={reviews} setReviews={setReviews} onApplyDecision={onApplyDecision} onAddHf={addHf}/>}
      {t==='halfyear' &&<HalfYearView reviews={reviews} setReviews={setReviews} initiatives={visInis} cards={visCards} kpis={kpis} strategy={strategy} capacity={capacity} ressorts={ressorts} scores={scores} cadence={cadence} todayISO={todayISO} setView={setView} startModeration={startModeration} onApplyDecision={onApplyDecision}/>}
      {t==='quarterly'&&<QuarterlyView scores={scores} cards={visCards} initiatives={visInis} goals={goals} setModal={setModal} onUpdateInitiative={onUpdateInitiative} startModeration={startModeration} cadence={cadence} todayISO={todayISO} setView={setView}/>}
      {t==='tsreview' &&<UnitView/>}
      {t==='monthly'  &&<MonthlyView cards={visCards} initiatives={visInis} setModal={setModal} capacity={capacity} startModeration={startModeration} admin={admin} todayISO={todayISO} termine={termine} monthFocus={monthFocus} setMonthFocus={setMonthFocus} cadence={cadence} swimMode={swimMode} setSwimMode={setSwimMode} ressorts={ressorts}/>}
      {t==='weekly'   &&<WeeklyView cards={visCards} initiatives={visInis} setModal={setModal} onUpdateAkt={onUpdateAkt} startModeration={startModeration} capacity={capacity} todayISO={todayISO} cadence={cadence}/>}
    </>
  );

  const ctx = { expert, quarterNo, setQuarterNo, ventures, setVentures, pipelineSettings, pipeCtx, applyGate, S, A, todayISO, viewFormat, rules, deps, setDeps, teilstrategien, setTeilstrategien, initiatives, setInitiatives, cards, setCards, goals, decisions, setDecisions, ressorts, setRessorts,
    persp, setModal, modal, setView, unitTab:persp.unitId||unitTab, setUnitTab, strategyYear,
    cadence, strategy, setStrategy, sessions, setSessions, tsReviews, setTsReviews, annualReviews, setAnnualReviews, agendaItems, kpis, setKpis, competence,
    prepFor, isDone, needs, needsForPersp, alignment:alignmentData, openRun, openStation:openRun, navigate, putOnAgenda, createDecision, setFollowUpDone, expectationFor, run, setRun, subNav };

  return (
    <BoardCtx.Provider value={ctx}>
    <div style={{fontFamily:'"Segoe UI",system-ui,sans-serif',background:C.bg,minHeight:'100vh',color:C.text,fontSize:13}}>
      <style>{`.addbtnsm:hover{border-color:${C.teal}!important;color:${C.teal}!important;background:${C.tealP}!important} button:disabled{cursor:not-allowed} .homebtn:hover{background:${C.tealP}!important} .lc-sub > div[style*="max-width: 1280px"]{padding:0!important;max-width:none!important}`}</style>
      <TopBar view={curView} setView={(v)=>{setSubNav({});setView(v);}} tabs={tabs} todayISO={todayISO} onHome={()=>{setModal(null);setRun(null);setSubNav({});setView('heute');window.scrollTo(0,0);}} openSession={()=>setModal({type:'session'})} openAdmin={()=>setModal({type:'admin'})}
        perspective={rules.perspectiveEnabled?perspective:'gl'} setPerspective={setPerspective} showPerspective={rules.perspectiveEnabled} foreground={foreground} expert={expert}/>
      {persp.mode!=='gl'&&<div style={{background:C.navyP,borderBottom:`1px solid ${C.navy}33`,padding:'5px 16px',fontSize:11,color:C.navy}}>👁 Perspektive <strong>{persp.mode==='op'?'Operativ':persp.mode==='person'?`Person ${person(persp.personId).name}`:persp.mode==='vr'?'Verwaltungsrat':`Bereich ${unit(persp.unitId).name}`}</strong>: {persp.mode==='op'?'Aufgaben und Checklistenpunkte im Vordergrund.':persp.mode==='person'?'Eigene Aufgaben, Zusagen und Entscheide im Vordergrund.':persp.mode==='vr'?'Lesemodus: Ziele, Horizonte, Kennzahlen und Optionen.':'Objekte des Bereichs und alles mit einer Abhängigkeit zu ihm.'} Filter, keine Berechtigung.</div>}

      {curView==='heute'&&<HeuteView nextMeeting={nextMeeting}/>}
      {curView==='ziele'&&<Page icon="🎯" title="Ziele" question="Sind wir auf Kurs?" tabs={SUBS.ziele} sub={subOf('ziele')} setSub={setSubOf('ziele')}>
        {subOf('ziele')==='cockpit'&&<CockpitLeitung kpis={kpis} ressorts={ressorts} scores={scores} todayISO={todayISO}/>}
        {subOf('ziele')==='horizonte'&&<HorizontePage/>}
        {subOf('ziele')==='ziele'&&<ZieleListe quarterNo={quarterNo}/>}
        {subOf('ziele')==='kennzahlen'&&!expert&&<KennzahlenListe kpis={kpis}/>}
        {subOf('ziele')==='kennzahlen'&&expert&&<CockpitView key={JSON.stringify(subNav.cockpit||'')} initialTab={subNav.cockpit} ressorts={ressorts} cards={visCards} setView={setView} kpis={kpis} cadence={cadence} todayISO={todayISO} embedded/>}
        {subOf('ziele')==='optionen'&&(expert?<PipelineView key={JSON.stringify(subNav.pipeline||'')}/>:<OptionenSimple/>)}
        {subOf('ziele')==='ausrichtung'&&<AusrichtungView key={JSON.stringify(subNav.ausrichtung||'')}/>}
      </Page>}
      {curView==='arbeit'&&<Page icon="🔧" title="Arbeit" question="Was tun wir diesen Monat und diese Woche?" tabs={SUBS.arbeit} sub={subOf('arbeit')} setSub={setSubOf('arbeit')}>
        {subOf('arbeit')==='vorhaben'&&<VorhabenView/>}
        {subOf('arbeit')==='aufgaben'&&<AufgabenPage cards={visCards} initiatives={initiatives} setModal={setModal} capacity={capacity} setCapacity={setCapacity} admin={admin} todayISO={todayISO} defaultUnit={persp.unitId} personId={persp.personId}/>}
        {subOf('arbeit')==='woche'&&renderWorkView('weekly')}
        {subOf('arbeit')==='monat'&&renderWorkView('monthly')}
      </Page>}
      {curView==='absprachen'&&<Page icon="🤝" title="Absprachen" question="Wer wartet auf wen, wer entscheidet was?" tabs={SUBS.absprachen} sub={subOf('absprachen')} setSub={setSubOf('absprachen')}>
        {subOf('absprachen')==='zusagen'&&<ZusagenListe/>}
        {subOf('absprachen')==='beschluesse'&&<BeschluesseView/>}
        {subOf('absprachen')==='matrix'&&<ZusagenView key={JSON.stringify(subNav.zusagen||'')}/>}
      </Page>}
      {curView==='rhythmus'&&<Page icon="🗓" title="Rhythmus" question="Wann treffen wir uns, was haben wir beschlossen?" tabs={SUBS.rhythmus} sub={subOf('rhythmus')} setSub={setSubOf('rhythmus')}>
        {subOf('rhythmus')==='kalender'&&<RhythmusKalender/>}
        {subOf('rhythmus')==='verlauf'&&<><QuarterHistory/>{expert&&<HistoryView cards={visCards} sessions={sessions} scores={scores} initiatives={visInis} reviews={reviews}/>}</>}
        {subOf('rhythmus')==='steuerung'&&<SteuerungView/>}
        {subOf('rhythmus')==='formate'&&<FormateView key={JSON.stringify(subNav.formate||'')} renderWorkView={renderWorkView}/>}
      </Page>}

      {runSession&&<GuidedRun key={runSession.id}/>}

      {modal&&(
        <div onClick={close} style={{position:'fixed',inset:0,background:'rgba(28,43,58,.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:C.surface,borderRadius:12,boxShadow:'0 20px 60px rgba(0,0,0,.18)',width:'100%',maxWidth:modal.type==='admin'?1150:modalWide[modal.type]?960:600,maxHeight:'92vh',overflow:'hidden',display:'flex',flexDirection:'column'}}>
            <div style={{padding:'13px 18px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'space-between',background:C.bg,flexShrink:0}}>
              <span style={{fontWeight:700,fontSize:13}}>{modalTitles[modal.type]||'Dialog'}{modal.format?` · ${formatTitle(modal.format)}`:''}</span>
              <button onClick={()=>setModal(null)} style={{background:'none',border:'none',fontSize:18,cursor:'pointer',color:C.textSoft,lineHeight:1}}>×</button>
            </div>
            <div style={{overflow:'auto',padding:'16px 18px',flex:1}}>
              {modal.type==='admin'        && <AdminModal admin={admin} cadence={cadence} org={org} kpis={kpis} usage={usage} demoToday={load('demoToday', null)}
                                                onSave={(x)=>{setAdmin(x.admin);setCadence(x.cadence);setOrg(x.org);setKpis(x.kpis);setModal(null);}}
                                                onDemoToday={(iso)=>{save('demoToday', isValidISO(iso)?iso:null); window.location.reload();}}
                                                onReset={()=>{const keepDate=load('demoToday', null);resetAll();save('demoToday',keepDate);window.location.reload();}}
                                                onScenario={loadScenario} onSwitchScenario={switchScenario}
                                                onClose={()=>setModal(null)}/>}
              {(modal.type==='newInitiative'||modal.type==='editInitiative') && <InitiativeModal ini={modal.type==='editInitiative'?initiatives.find(i=>i.id===modal.iniId):null} defaultHf={modal.defaultHf} defaultGoalId={modal.defaultGoalId} defaultUnit={modal.defaultUnit||persp.unitId} goals={goals} teilstrategien={teilstrategien} year={strategyYear}
                                                onSave={(ini)=>{setInitiatives(p=>p.some(x=>x.id===ini.id)?p.map(x=>x.id===ini.id?ini:x):[...p,ini]);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='newThema'      && <NewThemaModal initiatives={initiatives} defaultSwimlane={modal.defaultSwimlane} defaultIniId={modal.defaultIniId} defaultUnit={modal.defaultUnit||persp.unitId} onSave={(c)=>{addCard(c);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='close'         && <CloseModal card={cards.find(c=>c.id===modal.cardId)} onSave={(checks,all)=>{updateCard(modal.cardId,{closeChecks:checks});setModal(null);if(all&&allAktDone(cards.find(c=>c.id===modal.cardId)||{}))moveCard(modal.cardId,'done');}} onClose={()=>setModal(null)}/>}
              {modal.type==='quality'       && <QualityModal card={cards.find(c=>c.id===modal.cardId)} onSave={(checks)=>handleQualitySave(checks,modal.cardId)} onClose={()=>setModal(null)}/>}
              {modal.type==='retro'         && <RetroModal card={cards.find(c=>c.id===modal.cardId)} onSave={(retro)=>{updateCard(modal.cardId,{retro,col:'done',completed:today()});setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='session'       && <SessionModal defaultType={modal.sessionType} onSave={(ses)=>{setSessions(p=>[...p,{...ses,phase:'abgeschlossen'}]);if(ses.score){setScores(p=>[...p,{id:genId(),date:ses.date,quarter:quarterLabel(ses.date),format:ses.type,vals:{},avg:ses.score,context:'Protokoll'}].sort((a,b)=>a.date.localeCompare(b.date)));}setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='scoreInput'    && <ScoreInputModal defaultFormat={modal.sessionType||defaultFormat} onSave={(sc)=>{setScores(p=>[...p,sc].sort((a,b)=>a.date.localeCompare(b.date)));setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='viewCard'      && <ViewCardModal card={cards.find(c=>c.id===modal.cardId)} initiatives={initiatives} onClose={()=>setModal(null)} moveCard={moveCard} setModal={setModal} onUpdateAkt={onUpdateAkt} onUpdateCard={updateCard}/>}
              {modal.type==='capacity'      && <CapacityModal capacity={capacity} mk={monthKey(todayISO)} persons={modal.persons?PERSONS.filter(p=>modal.persons.includes(p.id)):undefined} onSave={(vals)=>{setCapacity(p=>({...p,[monthKey(todayISO)]:{...(p[monthKey(todayISO)]||{}),...vals}}));setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='newDep'        && <DependencyDialog fromId={modal.fromId} onClose={close}/>}
              {modal.type==='depAgenda'     && <DepAgendaPanel format={modal.format} unitFilter={persp.unitId}/>}
              {modal.type==='vorlage'       && <VorlageForm need={modal.need} session={runSession} onDone={()=>setModal(null)}/>}
              {modal.type==='venture'       && <VentureDetail ventureId={modal.ventureId} onClose={()=>setModal(null)}/>}
              {modal.type==='gate'          && <GateForm ventureId={modal.ventureId} gateId={modal.gateId} presetDecision={modal.presetDecision} needId={modal.needId} instanceOverride={modal.instance} session={runSession} onDone={()=>setModal(null)}/>}
            </div>
          </div>
        </div>
      )}
    </div>
    </BoardCtx.Provider>
  );
}
