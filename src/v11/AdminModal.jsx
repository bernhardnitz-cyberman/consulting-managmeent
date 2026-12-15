import { useState } from 'react';
import { C, s } from './theme.js';
import { COLS, SWIMLANES, PERSON_COLORS, HF_COLORS, UNIT_KINDS, DEFAULT_UNITS, DEFAULT_CAPABILITIES, HFS, UNITS } from './org.js';
import { DEFAULT_RULES } from './ctx.js';
import { DEFAULT_GREMIEN } from './cadence.js';
import { FORMAT_META, FORMAT_ORDER, normalizeCadence } from './cadence.js';
import { DIRECTION_LABELS, kpiStatus } from './kpis.js';
import { monthsOfQuarter, MONTH_NAMES, CONFIG, getTodayISO, isValidISO } from './config.js';
import { SegTabs } from './ui.jsx';
import { unitRhythm, WEEKDAY_LONG, DURATION } from './rhythm.js';
import { competenceLimits, AUTONOMY_LEVELS } from './process.js';
import { normalizeShares, sharesValid, unitCapacityFrom } from './org.js';

const fmtCap = (n) => (Math.round(n * 10) / 10).toLocaleString('de-CH');
// Zuordnung einer Person zu Bereichen mit Anteilen, Summe 100 Prozent (Paket G)
function SharesEditor({ p, units, onChange }) {
  const list = normalizeShares(p);
  const sum = list.reduce((a, x) => a + x.share, 0);
  const ok = sharesValid(p);
  const set = (j, patch) => onChange(list.map((x, k) => k === j ? { ...x, ...patch } : x));
  const free = units.find(u => !list.some(x => x.unitId === u.id));
  const cell = { ...inp, padding:'4px 6px', fontSize:11 };
  return (
    <div data-shares={p.id} style={{display:'flex',flexDirection:'column',gap:3,minWidth:200}}>
      {list.map((x, j) => <div key={j} style={{display:'flex',gap:4,alignItems:'center'}}>
        <select aria-label={`Bereich ${p.id}`} style={{...cell,width:110}} value={x.unitId} onChange={e=>set(j,{unitId:e.target.value})}>{units.map(u=><option key={u.id} value={u.id}>{u.short||u.name||u.id}</option>)}</select>
        <input aria-label={`Anteil ${p.id} ${x.unitId}`} type="number" min="0" max="100" step="10" style={{...cell,width:58,textAlign:'right'}} value={x.share} onChange={e=>set(j,{share:Number(e.target.value)||0})}/><span style={{fontSize:10,color:C.textSoft}}>%</span>
        {list.length>1&&<button aria-label="Bereich entfernen" onClick={()=>onChange(list.filter((_,k)=>k!==j))} style={{background:'none',border:'none',cursor:'pointer',color:C.textSoft,padding:0}}>×</button>}
      </div>)}
      <div style={{display:'flex',gap:6,alignItems:'center',fontSize:10}}>
        <span style={{color:ok?C.green:C.coral,fontWeight:600}}>Summe {sum} %</span>
        {free&&<button onClick={()=>onChange([...list,{unitId:free.id,share:0}])} style={{background:'none',border:'none',cursor:'pointer',color:C.teal,fontSize:10,padding:0}}>+ Bereich</button>}
      </div>
    </div>
  );
}
import { SCENARIOS, getScenario } from './storage.js';
import { DEFAULT_GATE_CRITERIA, DEFAULT_REVIEWERS, DEFAULT_PIPELINE_SETTINGS } from './pipeline.js';
import { PipelineAdmin } from './PipelineViews.jsx';

const inp = { ...s.input, marginBottom:0 };
const num = { ...inp, width:80, textAlign:'center', padding:'5px 8px' };
const row = { display:'flex', alignItems:'center', gap:12, padding:'8px 12px', background:C.bg, borderRadius:7, border:`1px solid ${C.border}` };
const clone = (x) => JSON.parse(JSON.stringify(x));

const WIP_COLS = { analyse:3, geplant:3, bearbeitung:3, qualitaet:3, retro:3 };
export const INIT_ADMIN = {
  wip: {
    entscheid: { ...WIP_COLS, lane_gemeinsam:8, lane_ceo:2, lane_bereichsspezifisch:10 },
    einheit:   { analyse:4, geplant:4, bearbeitung:4, qualitaet:3, retro:3, lane_GL:4, lane_NE:6, lane_EP:5, lane_MK:6, lane_FD:4 },
    hf:        { analyse:4, geplant:4, bearbeitung:4, qualitaet:3, retro:3 },
  },
  scoreDefaults: { ziel:7.0, skala_max:10 },
  expertMode: false,
  rules: DEFAULT_RULES,
  // Verteilung der Optionen nach Ambition, Referenzwert 70-20-10
  pipeline: { ...DEFAULT_PIPELINE_SETTINGS, target:{ kern:75, angrenzend:20, transformativ:5 }, criteria:DEFAULT_GATE_CRITERIA, reviewers:DEFAULT_REVIEWERS },
};
const SWIM_MODE_LABELS = { entscheid:'Entscheidungsmodus', einheit:'Bereich', hf:'Handlungsfeld' };

// Hält gespeicherte Einstellungen (auch aus v9) mit neuen Feldern in Einklang
export function normalizeAdmin(a) {
  const x = a || {};
  const wip = { ...INIT_ADMIN.wip, ...(x.wip || {}) };
  if (!x.wip && x.wipLimits) {
    wip.entscheid = Object.fromEntries(Object.entries(x.wipLimits).map(([k, v]) => [k.startsWith('swimlane_') ? `lane_${k.slice(9)}` : k, v]));
  }
  return { ...INIT_ADMIN, ...x, wip, scoreDefaults:{ ...INIT_ADMIN.scoreDefaults, ...(x.scoreDefaults || {}) }, rules:{ ...DEFAULT_RULES, ...(x.rules || {}) },
    pipeline:{ ...INIT_ADMIN.pipeline, ...(x.pipeline || {}), target:{ ...INIT_ADMIN.pipeline.target, ...(x.pipeline?.target || {}) }, criteria:{ ...DEFAULT_GATE_CRITERIA, ...(x.pipeline?.criteria || {}) }, reviewers:{ ...DEFAULT_REVIEWERS, ...(x.pipeline?.reviewers || {}) } } };
}

function Hint({ children }) { return <div style={{fontSize:12,color:C.textMid,marginBottom:14,lineHeight:1.5}}>{children}</div>; }
function H({ children }) { return <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',margin:'14px 0 8px'}}>{children}</div>; }

export function AdminModal({ admin, cadence, org, kpis, usage, demoToday, onSave, onDemoToday, onReset, onScenario, onSwitchScenario, onClose }) {
  const [tab, setTab] = useState('rhythmus');
  const [wipMode, setWipMode] = useState('entscheid');
  const [dAdmin, setAdmin] = useState(clone(admin));
  const [dCad, setCad] = useState(clone(cadence));
  const [dOrg, setOrg] = useState(() => ({ units: DEFAULT_UNITS, capabilities: DEFAULT_CAPABILITIES, ...clone(org) }));
  const [dKpis, setKpis] = useState(clone(kpis));
  const [dDate, setDate] = useState(demoToday || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const upd = (section,key,val) => setAdmin(p=>({...p,[section]:{...p[section],[key]:val}}));
  const updWip = (key,val) => setAdmin(p=>({...p,wip:{...p.wip,[wipMode]:{...(p.wip?.[wipMode]||{}),[key]:val}}}));
  const setUnit = (i, patch) => setOrg(p=>({ ...p, units: p.units.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setCap = (i, patch) => setOrg(p=>({ ...p, capabilities: p.capabilities.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setSlot = (q, patch) => setCad(p=>({ ...p, slots: p.slots.map(sl=>sl.quarter===q?{...sl,...patch}:sl) }));
  const setPerson = (i, patch) => setOrg(p=>({ ...p, persons: p.persons.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setHf = (i, patch) => setOrg(p=>({ ...p, hfs: p.hfs.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setKpi = (i, patch) => setKpis(p=>p.map((k,j)=>j===i?{...k,...patch}:k));

  const ids = dOrg.persons.map(p=>p.id);
  const idErrors = dOrg.persons.map((p,i)=>!/^[A-Z][A-Z0-9]{1,3}$/.test(p.id)?"2–4 Zeichen, Grossbuchstaben oder Ziffern":ids.indexOf(p.id)!==i?'doppelt':null);
  const hfIds = dOrg.hfs.map(h=>h.id);
  const unitIds = dOrg.units.map(u=>u.id);
  const unitErrors = dOrg.units.map((u,i)=>!/^[A-Z][A-Z0-9]{1,3}$/.test(u.id)?'2–4 Zeichen':unitIds.indexOf(u.id)!==i?'doppelt':null);
  const shareErrors = dOrg.persons.map(p=>sharesValid(p)?null:'Anteile ergeben nicht 100 Prozent');
  const normPersons = dOrg.persons.map(p=>({...p,unitIds:normalizeShares(p)}));
  const valid = shareErrors.every(e=>!e) && idErrors.every(e=>!e) && unitErrors.every(e=>!e) && dOrg.units.some(u=>Number(u.level)===1) && dOrg.persons.length>0 && dOrg.hfs.length>0 && new Set(hfIds).size===hfIds.length;
  const annualCount = dCad.slots.filter(sl=>sl.type==='annual').length;

  const save = () => { if (!valid) return; onSave({ admin:dAdmin, cadence:normalizeCadence(dCad), org:dOrg, kpis:dKpis.map(k=>({...k, actual:Number(k.actual), target:Number(k.target), warn:Number(k.warn), targetMax:k.targetMax===''||k.targetMax==null?undefined:Number(k.targetMax)})) }); };

  return (<>
    <label style={{...row,cursor:'pointer',marginBottom:12,background:dAdmin.expertMode?C.amberP:C.bg}}>
      <input type="checkbox" checked={!!dAdmin.expertMode} onChange={e=>setAdmin(p=>({...p,expertMode:e.target.checked}))}/>
      <span style={{flex:1,fontSize:12,fontWeight:600}}>Expertenmodus</span>
      <span style={{fontSize:11,color:C.textSoft}}>{dAdmin.expertMode?'ein: alle Funktionen aus v10 sichtbar (Teilstrategien, Swimlanes, Gates, Qualitätscheck, Kapazitätskategorien)':'aus: die einfache Demo mit fünf Ansichten'}</span>
    </label>
    <div style={{marginBottom:16}}>
      <SegTabs value={tab} onChange={setTab} tabs={[['rhythmus','🔄 Rhythmus'],['org','🏢 Organisation'],['caps','🧱 Capabilities',true],['kpi','📊 Kennzahlen'],['wip','🚦 WIP-Limits',true],['regeln','🔗 Regeln',true],['kompetenzen','⚖️ Kompetenzen'],['pipeline','🧪 Pipeline',true],['score','⭐ Score',true],['demo','🧪 Demo']].filter(t=>dAdmin.expertMode||!t[2]).map(t=>[t[0],t[1]])}/>
    </div>

    {tab==='rhythmus'&&(<>
      <Hint>Lage der grossen Formate im Jahr. Jedes Quartal hat genau ein grosses Format. Die Monate sind auf das jeweilige Quartal beschränkt.</Hint>
      <label style={{...row,cursor:'pointer',marginBottom:12}}>
        <input type="checkbox" checked={dCad.replaceQuarterly} onChange={e=>setCad(p=>({...p,replaceQuarterly:e.target.checked}))}/>
        <span style={{flex:1,fontSize:12,fontWeight:600}}>Formate ersetzen Quartal</span>
        <span style={{fontSize:11,color:C.textSoft}}>{dCad.replaceQuarterly?'ja: 1 Strategie + 1 Halbjahr + 2 Quartale pro Jahr':'nein: grosse Formate zusätzlich zum Quartal'}</span>
      </label>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {dCad.slots.map((sl,i)=>(
          <div key={sl.quarter} style={row}>
            <strong style={{width:30}}>{sl.quarter}</strong>
            <select style={{...inp,width:240,cursor:'pointer'}} value={sl.type} onChange={e=>setSlot(sl.quarter,{type:e.target.value})}>
              {['annual','halfyear','quarterly'].map(t=><option key={t} value={t}>{FORMAT_META[t].icon} {dCad.titles?.[t]||FORMAT_META[t].label}</option>)}
            </select>
            <select style={{...inp,width:150,cursor:'pointer'}} value={sl.month} onChange={e=>setSlot(sl.quarter,{month:Number(e.target.value)})}>
              {monthsOfQuarter(i+1).map(m=><option key={m} value={m}>{MONTH_NAMES[m-1]}</option>)}
            </select>
          </div>
        ))}
      </div>
      <H>Weekly und Monthly je Bereich</H>
      <Hint>Weekly {DURATION.weekly}, Monthly {DURATION.monthly} am ersten gewählten Wochentag des Monats. Jeder Bereich legt seinen Tag selbst fest.</Hint>
      <div style={{display:'grid',gridTemplateColumns:'minmax(160px,1.4fr) 120px 90px 120px 90px',gap:6,alignItems:'center',marginBottom:12}}>
        <span style={{...s.caps,fontSize:9}}>Bereich</span><span style={{...s.caps,fontSize:9}}>Weekly</span><span style={{...s.caps,fontSize:9}}>Zeit</span><span style={{...s.caps,fontSize:9}}>Monthly</span><span style={{...s.caps,fontSize:9}}>Zeit</span>
        {dOrg.units.map((u,i)=>{ const r = unitRhythm(u); const setR = (patch) => setUnit(i,{ rhythm:{ ...r, ...patch } }); return [
          <span key={`${u.id}n`} style={{fontSize:12,fontWeight:600}}>{u.name}</span>,
          <select key={`${u.id}wd`} aria-label={`Weekly ${u.name}`} style={{...inp,padding:'4px 6px'}} value={r.weeklyDay} onChange={e=>setR({weeklyDay:Number(e.target.value)})}>{[1,2,3,4,5].map(d=><option key={d} value={d}>{WEEKDAY_LONG[d]}</option>)}</select>,
          <input key={`${u.id}wt`} type="time" style={{...inp,padding:'4px 6px'}} value={r.weeklyTime} onChange={e=>setR({weeklyTime:e.target.value})}/>,
          <select key={`${u.id}md`} aria-label={`Monthly ${u.name}`} style={{...inp,padding:'4px 6px'}} value={r.monthlyDay} onChange={e=>setR({monthlyDay:Number(e.target.value)})}>{[1,2,3,4,5].map(d=><option key={d} value={d}>{WEEKDAY_LONG[d]}</option>)}</select>,
          <input key={`${u.id}mt`} type="time" style={{...inp,padding:'4px 6px'}} value={r.monthlyTime} onChange={e=>setR({monthlyTime:e.target.value})}/>,
        ]; })}
      </div>
      {annualCount!==1&&<div style={{fontSize:11,color:C.coral,marginTop:6}}>Hinweis: {annualCount===0?'Kein':'Mehr als ein'} Strategie-Quartal geplant. Empfohlen ist genau einer.</div>}
      <H>Formate und Gremien</H>
      <Hint>Je Format ein frei benennbares Gremium. Reine Beschriftung: So lässt sich zeigen, dass ein bestehendes Gremium (z. B. «Strategiekreis» oder «Projektboard») einem Format entspricht.</Hint>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
        {FORMAT_ORDER.map(t=>(
          <div key={t}><label style={s.label}>{FORMAT_META[t].icon} {dCad.titles?.[t]||FORMAT_META[t].label} </label>
            <input style={inp} value={dCad.gremien?.[t]??DEFAULT_GREMIEN[t]} onChange={e=>setCad(p=>({...p,gremien:{...(p.gremien||{}),[t]:e.target.value}}))}/></div>
        ))}
      </div>
      <label style={{...row,cursor:'pointer',marginBottom:6}}><input type="checkbox" checked={!!dAdmin.rules?.glMonthly} onChange={e=>upd('rules','glMonthly',e.target.checked)}/><span style={{flex:1,fontSize:12,fontWeight:600}}>Zusätzliches kurzes GL-Monthly</span><span style={{fontSize:11,color:C.textSoft}}>nur aggregierte Bereichsberichte und eskalierte Abhängigkeiten</span></label>
      <label style={{...row,cursor:'pointer'}}><input type="checkbox" checked={!!dAdmin.rules?.perspectiveEnabled} onChange={e=>upd('rules','perspectiveEnabled',e.target.checked)}/><span style={{flex:1,fontSize:12,fontWeight:600}}>Perspektiven-Schalter in der Kopfzeile</span><span style={{fontSize:11,color:C.textSoft}}>Filter, keine Berechtigung</span></label>
      <H>Titel der Formate (Agenda, Protokolle, Verlauf, Kalender)</H>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        {FORMAT_ORDER.map(t=>(
          <div key={t}><label style={s.label}>{FORMAT_META[t].icon} {FORMAT_META[t].freq}</label>
            <input style={inp} value={dCad.titles?.[t]||''} onChange={e=>setCad(p=>({...p,titles:{...p.titles,[t]:e.target.value}}))}/></div>
        ))}
      </div>
    </>)}

    {tab==='org'&&(<>
      <H>Bereiche</H>
      <Hint>Bereiche sind Stammdaten. Ebene 1 = Gremium der Gesamtstrategie (genau eines empfohlen), Ebene 2 = Bereich mit Teilstrategie. Die Kapazität eines Bereichs ergibt sich aus den Anteilen der Personen.</Hint>
      {dOrg.units.map((u,i)=>{ const used = usage.units?.[u.id] || 0; return (
        <div key={i} style={{...row,marginBottom:6}}>
          <div style={{width:70}}><input style={{...inp,padding:'5px 6px',fontWeight:700,borderColor:unitErrors[i]?C.coral:C.border}} disabled={used>0} value={u.id} onChange={e=>setUnit(i,{id:e.target.value.toUpperCase()})}/>{unitErrors[i]&&<div style={{fontSize:9,color:C.coral}}>{unitErrors[i]}</div>}</div>
          <input style={{...inp,width:220,padding:'5px 8px'}} value={u.name} onChange={e=>setUnit(i,{name:e.target.value})} placeholder="Name"/>
          <select style={{...inp,width:150,padding:'5px 6px'}} value={u.kind} onChange={e=>setUnit(i,{kind:e.target.value})}>{Object.entries(UNIT_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
          <select style={{...inp,width:70,padding:'5px 6px'}} value={u.level} onChange={e=>setUnit(i,{level:Number(e.target.value)})}><option value={1}>Leitung</option><option value={2}>Bereich</option></select>
          <select aria-label={`Status ${u.name}`} style={{...inp,width:90,padding:'5px 6px'}} value={u.status||'aktiv'} onChange={e=>setUnit(i,{status:e.target.value})}><option value="aktiv">aktiv</option><option value="geplant">geplant</option></select>
          {Number(u.level)===2?<label title={AUTONOMY_LEVELS[u.autonomy||1]} style={{display:'flex',alignItems:'center',gap:4,fontSize:11,color:C.textMid}}>Stufe<input type="range" min="1" max="3" step="1" aria-label={`Stufe ${u.name}`} data-autonomy={u.id} value={u.autonomy||1} onChange={e=>setUnit(i,{autonomy:Number(e.target.value)})} style={{width:60}}/><b>{u.autonomy||1}</b></label>:<span style={{width:96}}/>}
          <select style={{...inp,width:90,padding:'5px 6px'}} value={u.lead||''} onChange={e=>setUnit(i,{lead:e.target.value})}>{dOrg.persons.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select>
          <span data-unit-capacity={u.id} title="Summe der Anteile der Personen" style={{fontSize:11,color:C.textMid,width:110,textAlign:'right'}}>{(c=>`${fmtCap(c)} ${c===1?'Person':'Personen'}`)(unitCapacityFrom(normPersons,u.id))}</span>
          <button disabled={used>0} title={used>0?`${used} Verweise`:'entfernen'} onClick={()=>setOrg(o=>({...o,units:o.units.filter((_,j)=>j!==i)}))} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:used>0?'not-allowed':'pointer',color:used>0?C.border:C.textSoft,padding:'2px 8px'}}>×</button>
        </div>); })}
      <button onClick={()=>setOrg(o=>({...o,units:[...o.units,{id:'',name:'',kind:'ressort',level:2,lead:o.persons[0]?.id,capacityFte:5}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Bereich</button>
      <H>Personen</H>
      <Hint>Personen gehören zu Bereiche. Leitungsmitglieder (GL) bilden das Gremium für Qualitätscheck und Ziel-Abfrage. Kürzel (2–4 Grossbuchstaben) mit Verweisen sind gesperrt. ⭐ = moderiert die Formate.</Hint>
      {dOrg.persons.map((p,i)=>{
        const used = usage.persons[p.id] || 0;
        return (
          <div key={i} style={{...row,marginBottom:6}}>
            <div style={{width:14,height:14,borderRadius:'50%',background:PERSON_COLORS[i%PERSON_COLORS.length]}}/>
            <div style={{width:80}}>
              <input style={{...inp,padding:'5px 6px',fontWeight:700,borderColor:idErrors[i]?C.coral:C.border}} disabled={used>0} value={p.id} onChange={e=>setPerson(i,{id:e.target.value.toUpperCase()})}/>
              {idErrors[i]&&<div style={{fontSize:9,color:C.coral}}>{idErrors[i]}</div>}
            </div>
            <SharesEditor p={p} units={dOrg.units} onChange={(unitIds)=>setPerson(i,{unitIds,unitId:unitIds[0]?.unitId||p.unitId})}/>
            <label style={{fontSize:11,whiteSpace:'nowrap'}}><input type="checkbox" checked={!!p.gl} onChange={e=>setPerson(i,{gl:e.target.checked})}/> Leitung</label>
            <input style={{...inp,width:220,padding:'5px 8px'}} value={p.role} onChange={e=>setPerson(i,{role:e.target.value})} placeholder="Rolle"/>
            <input style={{...inp,flex:1,padding:'5px 8px',fontSize:11}} value={p.area} onChange={e=>setPerson(i,{area:e.target.value})} placeholder="Verantwortungsbereich"/>
            <label title="Moderation" style={{fontSize:13,cursor:'pointer'}}><input type="radio" name="mod" checked={!!p.mod} onChange={()=>setOrg(o=>({...o,persons:o.persons.map((x,j)=>({...x,mod:j===i}))}))}/>⭐</label>
            <button disabled={used>0} title={used>0?`${used} Verweise`:'entfernen'} onClick={()=>setOrg(o=>({...o,persons:o.persons.filter((_,j)=>j!==i)}))} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:used>0?'not-allowed':'pointer',color:used>0?C.border:C.textSoft,padding:'2px 8px'}}>×</button>
          </div>
        );
      })}
      <button onClick={()=>setOrg(o=>({...o,persons:[...o.persons,{id:'',role:'',area:'',unitId:o.units[1]?.id||o.units[0]?.id,gl:false}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Rolle</button>

      <H>Handlungsfelder</H>
      {dOrg.hfs.map((h,i)=>{
        const used = usage.hfs[h.id] || 0;
        return (
          <div key={h.id} style={{...row,marginBottom:6}}>
            <div style={{width:14,height:14,borderRadius:3,background:HF_COLORS[i%HF_COLORS.length][0]}}/>
            <strong style={{width:40,fontSize:12}}>{h.id}</strong>
            <input style={{...inp,width:260,padding:'5px 8px'}} value={h.name} onChange={e=>setHf(i,{name:e.target.value})}/>
            <input style={{...inp,flex:1,padding:'5px 8px',fontSize:11}} value={h.focus} onChange={e=>setHf(i,{focus:e.target.value})} placeholder="Inhaltliche Stossrichtung"/>
            <button disabled={used>0} title={used>0?`${used} Verweise`:'entfernen'} onClick={()=>setOrg(o=>({...o,hfs:o.hfs.filter((_,j)=>j!==i)}))} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:used>0?'not-allowed':'pointer',color:used>0?C.border:C.textSoft,padding:'2px 8px'}}>×</button>
          </div>
        );
      })}
      <button onClick={()=>setOrg(o=>{ const n=Math.max(0,...o.hfs.map(h=>Number((h.id.match(/\d+/)||[0])[0])))+1; return {...o,hfs:[...o.hfs,{id:`HF${n}`,name:'Neues Handlungsfeld',focus:''}]}; })} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Handlungsfeld</button>
    </>)}

    {tab==='caps'&&(<>
      <Hint>Capabilities als Stammdaten. Vorhaben referenzieren 1–3 davon als «baut auf» oder «nutzt». Die Heatmap im Halbjahr markiert Capabilities, die viele nutzen, aber keine aufbaut.</Hint>
      {dOrg.capabilities.map((c,i)=>(
        <div key={c.id} style={{...row,marginBottom:6}}>
          <span style={{width:50,fontSize:11,color:C.textSoft}}>{c.id}</span>
          <input style={{...inp,padding:'5px 8px'}} value={c.name} onChange={e=>setCap(i,{name:e.target.value})}/>
          <button onClick={()=>setOrg(o=>({...o,capabilities:o.capabilities.filter((_,j)=>j!==i)}))} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft,padding:'2px 8px'}}>×</button>
        </div>
      ))}
      <button onClick={()=>setOrg(o=>({...o,capabilities:[...o.capabilities,{id:`cap${Date.now().toString(36)}`,name:'Neue Capability'}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Capability</button>
    </>)}

    {tab==='regeln'&&(<>
      <Hint>Parameter der Abhängigkeitslogik und der Prüfregeln. Wirken sofort auf Propagation, Markierungen und Checks.</Hint>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        <div style={row}><span style={{flex:1,fontSize:12}}>«gefährdet», wenn Fälligkeit näher als … Tage (und nicht vereinbart)</span><input type="number" min="1" style={num} value={dAdmin.rules.riskDays} onChange={e=>upd('rules','riskDays',parseInt(e.target.value)||21)}/></div>
        <div style={row}><span style={{flex:1,fontSize:12}}>Zeitregel: offen seit mehr als … Wochen → eine Ebene höher sichtbar</span><input type="number" min="1" style={num} value={dAdmin.rules.staleWeeks} onChange={e=>upd('rules','staleWeeks',parseInt(e.target.value)||4)}/></div>
        <div style={row}><span style={{flex:1,fontSize:12}}>Periode für Kapazität und Eskalation</span><select style={{...inp,width:140}} value={dAdmin.rules.capPeriod} onChange={e=>upd('rules','capPeriod',e.target.value)}><option value="quarter">Quartal</option><option value="month">Monat</option></select></div>
        <label style={{...row,cursor:'pointer'}}><input type="checkbox" checked={!!dAdmin.rules.nachhaltigkeitRule} onChange={e=>upd('rules','nachhaltigkeitRule',e.target.checked)}/><span style={{flex:1,fontSize:12}}>Nachhaltigkeits-Check: jede Teilstrategie braucht mindestens ein Vorhaben oder Aufgabe mit 🌱</span></label>
        <div style={row}><span style={{flex:1,fontSize:12}}>Capability-Heatmap: markieren ab … nutzenden Vorhaben ohne Aufbau</span><input type="number" min="1" style={num} value={dAdmin.rules.capThreshold} onChange={e=>upd('rules','capThreshold',parseInt(e.target.value)||2)}/></div>
      </div>
    </>)}

    {tab==='kompetenzen'&&(<>
      <Hint>Wer entscheidet, hängt vom Entscheidtyp und von der Stufe des Bereichs ab. Liegt ein Beschluss ausserhalb der eigenen Kompetenz, steht beim Erfassen «Geht an …» und er wird zur Vorlage. Die Stufe stellst du je Bereich unter Organisation ein.</Hint>
      {[['budgetL2','Budget, das ein Bereich auf Stufe 2 selbst freigibt, bis'],['budgetL3','Budget, das ein Bereich auf Stufe 3 selbst freigibt, bis'],['budgetVR','Budget, das immer an den Verwaltungsrat geht, über']].map(([k,label])=>(
        <div key={k} style={{...row,marginBottom:6}}><span style={{flex:1,fontSize:12}}>{label}</span>
          <input type="number" min="0" aria-label={label} style={num} value={competenceLimits(dAdmin.competence)[k]} onChange={e=>setAdmin(p=>({...p,competence:{...(p.competence||{}),[k]:e.target.value===''?'':Number(e.target.value)}}))}/><span style={{fontSize:11,color:C.textSoft}}>kCHF</span></div>
      ))}
    </>)}

    {tab==='pipeline'&&<PipelineAdmin draft={dAdmin.pipeline} setDraft={(fn)=>setAdmin(p=>({...p,pipeline:fn(p.pipeline)}))}/>}

    {tab==='kpi'&&(<>
      <Hint>Alle Werte sind fiktiv. Ampel: «höher» grün ab Ziel, gelb ab Schwelle; «tiefer» grün bis Ziel, gelb bis Schwelle; «Korridor» grün zwischen Ziel und Ziel max., gelb bis Schwelle (Abstand) ausserhalb. Trend: 6 Monatswerte, kommagetrennt.</Hint>
      <div style={{overflowX:'auto'}}>
        <table style={{borderCollapse:'collapse',fontSize:11,minWidth:980}}>
          <thead><tr style={{background:C.bg}}>{['','Bezeichnung','Bereich','Ressort','Richtung','Ist','Ziel','Ziel max.','Schwelle','Trend (6 Mte.)','Haupt'].map(h=><th key={h} style={{textAlign:'left',padding:'6px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
          <tbody>{dKpis.map((k,i)=>{
            const st = kpiStatus({...k,actual:Number(k.actual),target:Number(k.target),warn:Number(k.warn),targetMax:Number(k.targetMax)});
            const dot = { green:C.green, amber:C.amber, red:C.coral }[st];
            const cell = { padding:'3px' };
            const small = { ...inp, padding:'4px 6px', fontSize:11 };
            return (
              <tr key={k.id} style={{borderTop:`1px solid ${C.border}`}}>
                <td style={cell}><div style={{width:10,height:10,borderRadius:'50%',background:dot}}/></td>
                <td style={cell}><input style={{...small,width:230}} value={k.label} onChange={e=>setKpi(i,{label:e.target.value})}/></td>
                <td style={cell}><input style={{...small,width:90}} value={k.unit} onChange={e=>setKpi(i,{unit:e.target.value})}/></td>
                <td style={cell}><select style={{...small,width:110}} value={k.owner} onChange={e=>setKpi(i,{owner:e.target.value})}><option value="alle">alle Bereiche</option>{dOrg.units.map(u=><option key={u.id} value={u.id}>{u.short||u.name}</option>)}</select></td>
                <td style={cell}><select style={{...small,width:120}} value={k.direction} onChange={e=>setKpi(i,{direction:e.target.value})}>{Object.entries(DIRECTION_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td>
                {['actual','target','targetMax','warn'].map(f=>(
                  <td key={f} style={cell}><input type="number" step="any" disabled={f==='targetMax'&&k.direction!=='corridor'} style={{...small,width:64,textAlign:'right'}} value={k[f]??''} onChange={e=>setKpi(i,{[f]:e.target.value})}/></td>
                ))}
                <td style={cell}><input style={{...small,width:150}} value={(k.trend||[]).join(', ')} onChange={e=>setKpi(i,{trend:e.target.value.split(',').map(x=>Number(x.trim())).filter(x=>Number.isFinite(x))})}/></td>
                <td style={{...cell,textAlign:'center'}}><input type="checkbox" checked={!!k.main} onChange={e=>setKpi(i,{main:e.target.checked})}/></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </>)}

    {tab==='wip'&&(<>
      <Hint>WIP-Limits gelten je Swimlane-Modus getrennt: Spalten je Swimlane-Zelle und offene Karten je Swimlane. <strong>0 = kein Limit.</strong></Hint>
      <div style={{marginBottom:10}}><SegTabs value={wipMode} onChange={setWipMode} size={11} tabs={Object.entries(SWIM_MODE_LABELS)}/></div>
      <H>Kanban-Spalten (je Swimlane-Zelle)</H>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {COLS.filter(c=>c.id!=='done').map(c=>(
          <div key={c.id} style={row}><span style={{flex:1,fontSize:12}}>{c.label}</span>
            <input type="number" min="0" max="20" style={num} value={dAdmin.wip?.[wipMode]?.[c.id]??0} onChange={e=>updWip(c.id,parseInt(e.target.value)||0)}/><span style={{fontSize:11,color:C.textSoft}}>Karten</span></div>
        ))}
      </div>
      <H>Swimlanes (offene Karten gesamt)</H>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {(wipMode==='einheit'?(dOrg.units.length?dOrg.units:UNITS).map(u=>({id:u.id,label:u.name,icon:'🏢'})):wipMode==='hf'?HFS.map(h=>({id:h.id,label:h.label,icon:'🎯'})):SWIMLANES).map(sl=>(
          <div key={sl.id} style={row}><span style={{flex:1,fontSize:12}}>{sl.icon} {sl.label}</span>
            <input type="number" min="0" max="40" style={num} value={dAdmin.wip?.[wipMode]?.[`lane_${sl.id}`]??0} onChange={e=>updWip(`lane_${sl.id}`,parseInt(e.target.value)||0)}/><span style={{fontSize:11,color:C.textSoft}}>Karten</span></div>
        ))}
      </div>
    </>)}

    {tab==='score'&&(<>
      <Hint>Zielwert und Skala der Ziel-Abfrage. Der Leitgedanke selbst wird in der Ansicht «Jahr» gepflegt.</Hint>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        <div style={row}><span style={{flex:1,fontSize:12}}>Zielwert</span><input type="number" min="1" max="10" step="0.5" style={num} value={dAdmin.scoreDefaults.ziel} onChange={e=>upd('scoreDefaults','ziel',parseFloat(e.target.value)||7)}/></div>
        <div style={row}><span style={{flex:1,fontSize:12}}>Skala Maximum</span><input type="number" min="5" max="10" style={num} value={dAdmin.scoreDefaults.skala_max} onChange={e=>upd('scoreDefaults','skala_max',Math.min(10,Math.max(5,parseInt(e.target.value)||10)))}/></div>
      </div>
    </>)}

    {tab==='demo'&&(<>
      <Hint>Stichtag im Code: <strong>{CONFIG.today||'heute'}</strong>. Aktiv: <strong>{getTodayISO()}</strong>. Mit einem Demo-Datum lässt sich ein anderer Zeitpunkt im Jahr vorführen. Die gespeicherten Daten bleiben erhalten.</Hint>
      <div style={row}>
        <span style={{flex:1,fontSize:12}}>Demo-Datum</span>
        <input type="date" style={{...inp,width:170}} value={dDate} onChange={e=>setDate(e.target.value)}/>
        <button onClick={()=>onDemoToday(isValidISO(dDate)?dDate:null)} style={s.btn(C.teal)}>Übernehmen</button>
        <button onClick={()=>onDemoToday(null)} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Zurück zum Stichtag</button>
      </div>
      <H>Demo-Szenario</H>
      <Hint>Nur für die Vorführung: zwei getrennte Datenstände, <strong>Ausgangslage heute</strong> (13 Personen, zwei Bereiche plus Administration) und <strong>Zielbild in 3 Jahren</strong> (38 Personen, sechs Bereiche). Im echten Einsatz gibt es nur einen Datenstand. Ist das Zielbild aktiv, zeigt die Kopfzeile einen Hinweis. Änderungen bleiben je Szenario erhalten.</Hint>
      <div style={{display:'flex',gap:8,marginBottom:12}}>
        {Object.entries(SCENARIOS).map(([id,label])=>(
          <button key={id} onClick={()=>onSwitchScenario?.(id)} style={getScenario()===id?s.btn(C.navy):s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>{getScenario()===id?'✓ ':''}{label}</button>
        ))}
      </div>
      <H>Vorführung Strategie-Quartal</H>
      <Hint>Setzt das Demo-Datum 18 Tage vor das nächste Strategie-Quartal und lädt die Beispieldaten des gewählten Szenarios neu.</Hint>
      <button onClick={onScenario} style={{...s.btn(C.navy),marginBottom:8}}>Vorführung laden</button>
      <H>Demo zurücksetzen</H>
      <Hint>Löscht die gespeicherten Daten des Szenarios «{SCENARIOS[getScenario()]}» in diesem Browser und erzeugt die Beispieldaten neu, relativ zum aktiven Datum. Das andere Szenario bleibt unberührt.</Hint>
      {!confirmReset
        ? <button onClick={()=>setConfirmReset(true)} style={s.btn(C.coralP,C.coral,`1px solid ${C.coral}55`)}>Demo zurücksetzen …</button>
        : <div style={{display:'flex',gap:8,alignItems:'center'}}><span style={{fontSize:12,color:C.coral}}>Alle Änderungen gehen verloren.</span><button onClick={onReset} style={s.btn(C.coral)}>Ja, zurücksetzen</button><button onClick={()=>setConfirmReset(false)} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button></div>}
    </>)}

    <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:20,paddingTop:14,borderTop:`1px solid ${C.border}`,alignItems:'center'}}>
      {!valid&&<span style={{fontSize:11,color:C.coral,marginRight:'auto'}}>Bitte Kennungen prüfen (eindeutig, 2–4 Zeichen).</span>}
      <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
      <button onClick={save} disabled={!valid} style={{...s.btn(valid?C.teal:C.border),opacity:valid?1:.5}}>Speichern →</button>
    </div>
  </>);
}
