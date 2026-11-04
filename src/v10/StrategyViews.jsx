import { useState } from 'react';
import { C, s, AMPEL } from './theme.js';
import { PERSONS, HFS, RT, hf, genId, decisionDef, PORTFOLIO_DECISIONS, capacityFor, capacityDays, HIDDEN_INI_STATUS } from './org.js';
import { FORMAT_META, formatTitle, nextEvent, periodOfEvent, portfolioReviewTypes, yearEvents, planningYear } from './cadence.js';
import { agendaFor, withTimes, totalMinutes } from './agendas.js';
import { kpiStatus, fmtNum } from './kpis.js';
import { goalProgress, hfProgress, initiativeProgress } from './rollup.js';
import { buildBoardReport } from './report.js';
import { formatDate, formatMonthYear, monthKey } from './config.js';
import { CadenceCalendar, Panel, SegTabs, ProgressBar, PersonAvatar, IniStatusBadge, AgendaList } from './ui.jsx';
import { useBoard } from './ctx.js';
import { GoalBreakdownBadge, TeilstrategienOverview, DepAgendaPanel, DependencyMatrix, UnitLoadPanel, CapacityConflicts, GatePipeline, CapabilityHeatmap } from './LevelViews.jsx';

const inp = { ...s.input, marginBottom:0 };
const sel = { ...inp, cursor:'pointer' };

export const GOAL_STATUS = [
  { id:'offen',      label:'offen',       color:C.textSoft },
  { id:'auf-kurs',   label:'auf Kurs',    color:C.green },
  { id:'gefaehrdet', label:'gefährdet',   color:C.amber },
  { id:'erreicht',   label:'erreicht',    color:C.teal },
  { id:'verfehlt',   label:'verfehlt',    color:C.coral },
];
const ASSUMPTION_STATUS = [
  { id:'gueltig',   label:'gültig',    color:C.green },
  { id:'wackelt',   label:'wackelt',   color:C.amber },
  { id:'widerlegt', label:'widerlegt', color:C.coral },
];
const HF_DECISIONS = [
  { id:'bestaetigt', label:'bestätigt', color:C.green },
  { id:'angepasst',  label:'angepasst', color:C.blue },
  { id:'neu',        label:'neu',       color:C.violet },
  { id:'beendet',    label:'beendet',   color:C.coral },
];
const MAX_GOALS_PER_HF = 3;

function Pill({ color, children }) { return <span style={{...s.tag(color,`${color}18`),fontSize:10}}>{children}</span>; }

function StatusSelect({ options, value, onChange, width = 120 }) {
  const cur = options.find(o=>o.id===value) || options[0];
  return (
    <select value={value} onChange={e=>onChange(e.target.value)} style={{...sel,width,padding:'5px 8px',fontSize:11,fontWeight:700,color:cur.color,borderColor:`${cur.color}66`}}>
      {options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  );
}

// ══ PORTFOLIO-ENTSCHEIDE (Halbjahr und Strategiereview) ══════════
export function PortfolioDecisions({ period, date, source, reviews, setReviews, initiatives, cards, onApplyDecision }) {
  const review = reviews.find(r=>r.period===period);
  const earlier = reviews.filter(r=>r.period!==period && r.date < (date || '9999')).sort((a,b)=>a.date.localeCompare(b.date));
  const prevDecision = (iniId) => { for (let i=earlier.length-1;i>=0;i--) { const d = earlier[i].portfolioDecisions?.find(x=>x.initiativeId===iniId&&x.decision); if (d) return d; } return null; };
  const upsert = (fn) => setReviews(prev => {
    const exists = prev.find(r=>r.period===period);
    const base = exists || { id:genId(), period, date, source, portfolioDecisions:[], resourceNotes:'', collaborationNotes:'', boardReportDraft:'' };
    const next = fn(base);
    return exists ? prev.map(r=>r.period===period?next:r) : [...prev, next];
  });
  const setDecision = (iniId, decision) => {
    upsert(r => {
      const list = r.portfolioDecisions.filter(d=>d.initiativeId!==iniId);
      const old = r.portfolioDecisions.find(d=>d.initiativeId===iniId);
      return { ...r, portfolioDecisions: [...list, { initiativeId:iniId, decision, rationale: old?.rationale || '' }] };
    });
    onApplyDecision(iniId, decision);
  };
  const setRationale = (iniId, rationale) => upsert(r => ({ ...r, portfolioDecisions: r.portfolioDecisions.some(d=>d.initiativeId===iniId) ? r.portfolioDecisions.map(d=>d.initiativeId===iniId?{...d,rationale}:d) : [...r.portfolioDecisions, { initiativeId:iniId, decision:'', rationale }] }));
  const list = initiatives.filter(i=>i.status!=='abgeschlossen');
  const counts = Object.fromEntries(PORTFOLIO_DECISIONS.map(d=>[d.id,(review?.portfolioDecisions||[]).filter(x=>x.decision===d.id).length]));
  return (
    <div>
      <div style={{display:'flex',gap:8,marginBottom:10,flexWrap:'wrap',alignItems:'center'}}>
        <span style={{fontSize:11,color:C.textMid}}>Entscheide {period}:</span>
        {PORTFOLIO_DECISIONS.map(d=><Pill key={d.id} color={d.color}>{d.icon} {d.label}: {counts[d.id]}</Pill>)}
        <span style={{fontSize:10,color:C.textSoft,marginLeft:'auto'}}>«Pausieren» und «Stoppen» blenden die Massnahmen im Monats-Kanban aus.</span>
      </div>
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead><tr style={{background:C.bg}}>
            {['Initiative','Status','Fortschritt','Budget','Entscheid','Begründung'].map(h=><th key={h} style={{textAlign:'left',padding:'7px 8px',fontSize:10,color:C.textSoft,borderBottom:`2px solid ${C.border}`}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {list.map(ini=>{
              const h = hf(ini.hf); const p = initiativeProgress(ini, cards);
              const d = review?.portfolioDecisions?.find(x=>x.initiativeId===ini.id);
              const prev = prevDecision(ini.id);
              return (
                <tr key={ini.id} style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:'7px 8px',minWidth:220}}>
                    <div style={{fontSize:9,fontWeight:700,color:h.color}}>{h.short} · {ini.owner}</div>
                    <div style={{fontWeight:600}}>{ini.title}</div>
                    {prev&&<div style={{fontSize:9,color:C.textSoft}}>zuletzt: {decisionDef(prev.decision)?.label}</div>}
                  </td>
                  <td style={{padding:'7px 8px'}}><IniStatusBadge status={ini.status}/></td>
                  <td style={{padding:'7px 8px',width:110}}><ProgressBar pct={p.pct} color={C.blue} label={`${p.done}/${p.total} Massnahmen`}/></td>
                  <td style={{padding:'7px 8px',whiteSpace:'nowrap'}}>{ini.budget?`${fmtNum(ini.budget)} kCHF`:'–'}</td>
                  <td style={{padding:'7px 8px'}}>
                    <div style={{display:'flex',gap:3}}>
                      {PORTFOLIO_DECISIONS.map(o=>{
                        const on = d?.decision===o.id;
                        return <button key={o.id} title={o.label} onClick={()=>setDecision(ini.id,o.id)} style={{...s.btn(on?o.color:C.surface,on?'white':o.color,`1px solid ${o.color}66`),padding:'4px 7px',fontSize:10}}>{o.icon} {o.label}</button>;
                      })}
                    </div>
                  </td>
                  <td style={{padding:'7px 8px',minWidth:200}}><input style={{...inp,fontSize:11,padding:'5px 8px'}} value={d?.rationale||''} placeholder="Begründung" onChange={e=>setRationale(ini.id,e.target.value)}/></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ══ VIEW «JAHR»: Jahresstrategie ═════════════════════════════════
export function YearView({ strategy, setStrategy, initiatives, cards, scores, kpis, cadence, todayISO, setView, startModeration, reviews, setReviews, onApplyDecision, onAddHf }) {
  const B = useBoard();
  const [tab, setTab] = useState('overview');
  const [depHf, setDepHf] = useState(HFS[0]?.id);
  const up = (patch) => setStrategy(p=>({ ...p, ...patch }));
  const year = strategy.year || planningYear(cadence, todayISO);
  const annualEvent = yearEvents(cadence, year - 1).find(e=>e.type==='annual') || nextEvent(cadence, todayISO, 'annual');
  const agenda = agendaFor('annual', cadence);
  const timed = withTimes(agenda.steps);
  const latest = scores[scores.length-1];

  const goals = strategy.goals || [];
  const setGoal = (id, patch) => up({ goals: goals.map(g=>g.id===id?{...g,...patch}:g) });
  const addGoal = (hfId) => up({ goals: [...goals, { id:genId(), hf:hfId, text:'', kpiId:'', target:'', status:'offen' }] });
  const delGoal = (id) => up({ goals: goals.filter(g=>g.id!==id) });

  const as = strategy.assumptions || [];
  const setAs = (id, patch) => up({ assumptions: as.map(a=>a.id===id?{...a,...patch}:a) });

  const br = strategy.budgetRequests || [];
  const setBr = (id, patch) => up({ budgetRequests: br.map(b=>b.id===id?{...b,...patch}:b) });
  const brSum = br.reduce((sum,b)=>sum+(Number(b.amount)||0),0);

  const matrix = strategy.portfolioMatrix || {};
  const setMx = (iniId, k, v) => up({ portfolioMatrix: { ...matrix, [iniId]: { wirkung:3, machbarkeit:3, ...(matrix[iniId]||{}), [k]:Number(v) } } });
  const quadrant = (w, m) => w>=4&&m>=4 ? ['Priorität', C.green] : w>=4 ? ['Strategisch, schwierig', C.amber] : m>=4 ? ['Quick Win', C.blue] : ['Zurückstellen prüfen', C.slate];

  const hfReview = strategy.hfReview || {};
  const setHfReview = (id, patch) => up({ hfReview: { ...hfReview, [id]: { decision:'bestaetigt', note:'', ...(hfReview[id]||{}), ...patch } } });

  const annualPeriod = annualEvent ? periodOfEvent(annualEvent) : null;

  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:12,flexWrap:'wrap'}}>
        <div>
          <div style={{fontSize:17,fontWeight:700}}>{FORMAT_META.annual.icon} Jahresstrategie {year}</div>
          <div style={{fontSize:11,color:C.textMid}}>Gesetzt im {formatTitle('annual')}{annualEvent?` (${formatMonthYear(annualEvent.date)})`:''} · Kernfrage: {FORMAT_META.annual.question}</div>
        </div>
        <div style={{marginLeft:'auto',display:'flex',gap:8}}>
          <SegTabs value={tab} onChange={setTab} size={11} tabs={[['overview','🎯 Überblick & Ziele'],['teilstrategien','🧩 Teilstrategien'],['abh','🔗 Abhängigkeiten E1'],['umfeld','🌍 Umfeld & Annahmen'],['portfolio','📊 Portfolio'],['budget','💰 Budget'],['agenda','📋 Agenda']]}/>
          <button onClick={()=>startModeration('annual')} style={{...s.btn(FORMAT_META.annual.pale,FORMAT_META.annual.color,`1px solid ${FORMAT_META.annual.color}55`),fontWeight:700}}>▶ Moderation</button>
        </div>
      </div>

      {tab==='overview'&&(<>
        <Panel title="Steuerungskalender" sub="Alle Formate im Jahr · Klick öffnet die Ansicht" color={FORMAT_META.annual.color}>
          <CadenceCalendar cadence={cadence} todayISO={todayISO} onOpen={setView}/>
        </Panel>
        <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:14}}>
          <Panel title={`Leitgedanke ${year}`} sub="Grundlage aller Score-Abfragen des Jahres">
            <input style={{...inp,fontFamily:'Georgia,serif',fontSize:16,fontWeight:700}} value={strategy.leitgedanke||''} onChange={e=>up({leitgedanke:e.target.value})} placeholder="Leitgedanke formulieren"/>
          </Panel>
          <Panel title="Letzte Ziel-Abfrage">
            <div style={{fontSize:26,fontWeight:700,color:C.teal}}>{latest?fmtNum(latest.avg,2):'–'}<span style={{fontSize:12,color:C.textSoft}}> / {RT.scoreMax}</span></div>
            <div style={{fontSize:10,color:C.textSoft}}>{latest?`${formatDate(latest.date)} · ${formatTitle(latest.format)||latest.context}`:'Noch keine Abfrage'}</div>
          </Panel>
        </div>
        {HFS.map(h=>{
          const hp = hfProgress(h.id, initiatives, cards);
          const hg = goals.filter(g=>g.hf===h.id);
          const rev = hfReview[h.id] || { decision:'bestaetigt', note:'' };
          return (
            <div key={h.id} style={{...s.section,marginBottom:12,borderLeft:`4px solid ${h.color}`}}>
              <div style={{background:h.pale,padding:'10px 16px',display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
                <div style={{flex:1,minWidth:260}}>
                  <div style={{fontWeight:700,fontSize:14,color:h.color}}>{h.label}</div>
                  <div style={{fontSize:11,color:C.textMid}}>{h.focus}</div>
                </div>
                <div style={{width:180}}><ProgressBar pct={hp.pct} color={h.color} label={`${hp.pct} % · ${hp.done}/${hp.total} Massnahmen · ${hp.initiatives} Initiativen`}/></div>
                <StatusSelect options={HF_DECISIONS} value={rev.decision} onChange={v=>setHfReview(h.id,{decision:v})}/>
                <input style={{...inp,width:220,fontSize:11,padding:'5px 8px'}} placeholder="Notiz zum Entscheid" value={rev.note} onChange={e=>setHfReview(h.id,{note:e.target.value})}/>
              </div>
              <div style={{padding:'10px 16px'}}>
                {hg.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic',marginBottom:6}}>Noch keine Jahresziele.</div>}
                {hg.map(g=>{
                  const gp = goalProgress(g, initiatives, cards);
                  const k = kpis.find(x=>x.id===g.kpiId);
                  const ks = k ? kpiStatus(k) : null;
                  return (
                    <div key={g.id} style={{display:'grid',gridTemplateColumns:'1fr 120px 150px 130px 110px 130px 26px',gap:6,alignItems:'center',marginBottom:6}}>
                      <input style={{...inp,fontSize:12,padding:'6px 8px'}} value={g.text} placeholder="Messbares Jahresziel" onChange={e=>setGoal(g.id,{text:e.target.value})}/>
                      <div title="Beitragende Teilstrategien"><GoalBreakdownBadge goalId={g.id}/></div>
                      <select style={{...sel,fontSize:11,padding:'5px 6px'}} value={g.kpiId||''} onChange={e=>setGoal(g.id,{kpiId:e.target.value})}>
                        <option value="">— ohne KPI —</option>
                        {kpis.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}
                      </select>
                      <input style={{...inp,fontSize:11,padding:'5px 8px'}} value={g.target} placeholder="Zielwert" onChange={e=>setGoal(g.id,{target:e.target.value})}/>
                      <StatusSelect options={GOAL_STATUS} value={g.status} onChange={v=>setGoal(g.id,{status:v})} width={120}/>
                      <div title={k?`${k.label}: ${fmtNum(k.actual,k.decimals)} ${k.unit}`:''}>
                        <ProgressBar pct={gp.pct} color={ks?AMPEL[ks].color:C.blue} label={`${gp.pct} % · ${gp.initiatives} Init.${k?` · KPI ${AMPEL[ks].label}`:''}`}/>
                      </div>
                      <button onClick={()=>delGoal(g.id)} title="Ziel entfernen" style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft}}>×</button>
                    </div>
                  );
                })}
                <button disabled={hg.length>=MAX_GOALS_PER_HF} onClick={()=>addGoal(h.id)} style={{...s.btn(C.bg,hg.length>=MAX_GOALS_PER_HF?C.border:C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>
                  {hg.length>=MAX_GOALS_PER_HF?`Maximal ${MAX_GOALS_PER_HF} Ziele je Handlungsfeld`:'+ Jahresziel'}
                </button>
              </div>
            </div>
          );
        })}
        <button onClick={onAddHf} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`)}}>+ Neues Handlungsfeld setzen</button>
      </>)}

      {tab==='teilstrategien'&&(
        <Panel title={`Teilstrategien ${year}`} sub="Je Einheit: Leitsatz, Beiträge zu Jahreszielen, Lücken, Prüfaufträge. Teilstrategie-Phase 4 bis 6 Wochen nach dem Strategiereview." color={C.green}>
          <TeilstrategienOverview/>
          <div style={{fontSize:11,color:C.textMid,marginTop:10}}>Jahresziele ohne Beitrag einer Teilstrategie: {(strategy.goals||[]).filter(g=>!B.teilstrategien.some(t=>(t.contributions||[]).some(c=>c.goalId===g.id))).map(g=><span key={g.id} style={{...s.tag(C.coral,C.coralP),marginRight:4}}>{hf(g.hf).short} · {g.text}</span>)}</div>
        </Panel>
      )}

      {tab==='abh'&&(<>
        <Panel title="Strategische Abhängigkeiten zwischen Handlungsfeldern" sub="Erfassen im Strategiereview (Typ «wirkt auf» oder «benötigt Ressource»). Erzeugt Prüfaufträge in den Teilstrategien." color={C.navy}
          right={<div style={{display:'flex',gap:6}}><select value={depHf} onChange={e=>setDepHf(e.target.value)} style={{...sel,width:200,padding:'4px 6px',fontSize:11}}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select><button onClick={()=>B.setModal({type:'newDep',fromId:depHf})} style={{...s.btn(C.navy),padding:'4px 10px',fontSize:11}}>+ Abhängigkeit</button></div>}>
          <DepAgendaPanel format="annual"/>
        </Panel>
        <Panel title="Abhängigkeitsmatrix"><DependencyMatrix initialMode="E1"/></Panel>
      </>)}

      {tab==='umfeld'&&(
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
          <Panel title="Umfeldanalyse" sub="Tag 1 · strukturierte Eingabe">
            {[['regulierung','⚖️ Regulierung'],['markt','📈 Markt'],['technologie','🔋 Technologie'],['eigentuemer','🏛 Eigentümererwartungen']].map(([k,l])=>(
              <div key={k} style={{marginBottom:10}}>
                <label style={s.label}>{l}</label>
                <textarea style={{...inp,minHeight:70,resize:'vertical',fontSize:12}} value={strategy.environment?.[k]||''} onChange={e=>up({environment:{...(strategy.environment||{}),[k]:e.target.value}})}/>
              </div>
            ))}
          </Panel>
          <Panel title="Strategische Annahmen" sub="Gelten sie noch?" right={<button onClick={()=>up({assumptions:[...as,{id:genId(),text:'',status:'gueltig',note:''}]})} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Annahme</button>}>
            <div style={{display:'flex',gap:8,marginBottom:10}}>
              {ASSUMPTION_STATUS.map(st=><Pill key={st.id} color={st.color}>{st.label}: {as.filter(a=>a.status===st.id).length}</Pill>)}
            </div>
            {as.map(a=>(
              <div key={a.id} style={{border:`1px solid ${C.border}`,borderLeft:`3px solid ${(ASSUMPTION_STATUS.find(x=>x.id===a.status)||ASSUMPTION_STATUS[0]).color}`,borderRadius:8,padding:8,marginBottom:8}}>
                <div style={{display:'flex',gap:6,marginBottom:6}}>
                  <input style={{...inp,fontSize:12,padding:'6px 8px'}} value={a.text} placeholder="Annahme" onChange={e=>setAs(a.id,{text:e.target.value})}/>
                  <StatusSelect options={ASSUMPTION_STATUS} value={a.status} onChange={v=>setAs(a.id,{status:v})} width={110}/>
                  <button onClick={()=>up({assumptions:as.filter(x=>x.id!==a.id)})} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft,padding:'0 8px'}}>×</button>
                </div>
                <input style={{...inp,fontSize:11,padding:'5px 8px'}} value={a.note} placeholder="Notiz, betroffene Handlungsfelder" onChange={e=>setAs(a.id,{note:e.target.value})}/>
              </div>
            ))}
          </Panel>
        </div>
      )}

      {tab==='portfolio'&&(<>
        <Panel title="Initiativen-Portfolio grob priorisieren" sub="Wirkung und Machbarkeit je 1 (tief) bis 5 (hoch)">
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:C.bg}}>{['Initiative','Jahresziel','Wirkung','Machbarkeit','Einordnung'].map(h=><th key={h} style={{textAlign:'left',padding:'7px 8px',fontSize:10,color:C.textSoft,borderBottom:`2px solid ${C.border}`}}>{h}</th>)}</tr></thead>
            <tbody>
              {initiatives.filter(i=>i.status!=='abgeschlossen').map(ini=>{
                const mx = { wirkung:3, machbarkeit:3, ...(matrix[ini.id]||{}) };
                const [ql, qc] = quadrant(mx.wirkung, mx.machbarkeit);
                const g = goals.find(x=>x.id===ini.goalId);
                return (
                  <tr key={ini.id} style={{borderBottom:`1px solid ${C.border}`}}>
                    <td style={{padding:'6px 8px'}}><span style={{fontSize:9,fontWeight:700,color:hf(ini.hf).color}}>{hf(ini.hf).short}</span> {ini.title} {HIDDEN_INI_STATUS.includes(ini.status)&&<IniStatusBadge status={ini.status} small/>}</td>
                    <td style={{padding:'6px 8px',fontSize:11,color:C.textMid}}>{g?.text||'–'}</td>
                    {['wirkung','machbarkeit'].map(k=>(
                      <td key={k} style={{padding:'6px 8px'}}>
                        <div style={{display:'flex',gap:2}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setMx(ini.id,k,n)} style={{width:22,height:22,borderRadius:4,border:`1px solid ${mx[k]===n?C.teal:C.border}`,background:mx[k]===n?C.teal:C.surface,color:mx[k]===n?'white':C.textMid,fontSize:10,cursor:'pointer'}}>{n}</button>)}</div>
                      </td>
                    ))}
                    <td style={{padding:'6px 8px'}}><Pill color={qc}>{ql}</Pill></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        {cadence.replaceQuarterly&&annualPeriod&&(
          <Panel title={`Portfolio-Entscheide ${annualPeriod}`} sub="Der zweite Halbjahres-Review fällt mit dem Strategiereview zusammen. Entscheide hier gelten wie im Halbjahres-Review." color={FORMAT_META.halfyear.color}>
            <PortfolioDecisions period={annualPeriod} date={annualEvent.date} source="annual" reviews={reviews} setReviews={setReviews} initiatives={initiatives} cards={cards} onApplyDecision={onApplyDecision}/>
          </Panel>
        )}
      </>)}

      {tab==='budget'&&(
        <Panel title="Übergabe an den Budgetprozess" sub="Strategisch begründete Budgetanträge je Handlungsfeld (kCHF)" right={<button onClick={()=>up({budgetRequests:[...br,{id:genId(),hf:HFS[0]?.id,title:'',amount:0,rationale:''}]})} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Antrag</button>}>
          <div style={{background:C.amberP,border:`1px solid ${C.amber}40`,borderRadius:8,padding:'8px 12px',fontSize:11,color:C.textMid,marginBottom:12}}>
            Hinweis: Die Tarife für das Folgejahr sind bis 31. August publiziert. Diese Anträge wirken auf das Budget {year}, auf die Tarife frühestens im übernächsten Jahr.
          </div>
          {br.map(b=>(
            <div key={b.id} style={{display:'grid',gridTemplateColumns:'150px 1fr 110px 1fr 26px',gap:6,marginBottom:6}}>
              <select style={{...sel,fontSize:11,padding:'5px 6px'}} value={b.hf} onChange={e=>setBr(b.id,{hf:e.target.value})}>{HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select>
              <input style={{...inp,fontSize:12,padding:'6px 8px'}} value={b.title} placeholder="Antrag" onChange={e=>setBr(b.id,{title:e.target.value})}/>
              <input type="number" style={{...inp,fontSize:12,padding:'6px 8px',textAlign:'right'}} value={b.amount} onChange={e=>setBr(b.id,{amount:Number(e.target.value)||0})}/>
              <input style={{...inp,fontSize:11,padding:'6px 8px'}} value={b.rationale} placeholder="Strategische Begründung" onChange={e=>setBr(b.id,{rationale:e.target.value})}/>
              <button onClick={()=>up({budgetRequests:br.filter(x=>x.id!==b.id)})} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft}}>×</button>
            </div>
          ))}
          <div style={{textAlign:'right',fontSize:13,fontWeight:700,marginTop:8}}>Summe: {fmtNum(brSum)} kCHF</div>
        </Panel>
      )}

      {tab==='agenda'&&(
        <Panel title={`Agenda ${formatTitle('annual')}`} sub={`${FORMAT_META.annual.duration} · ${totalMinutes(agenda.steps)} Min. Programm${cadence.replaceQuarterly?' · inkl. Planungsteil des Quartals-Workshops':''}`}
          right={<button onClick={()=>startModeration('annual')} style={{...s.btn(FORMAT_META.annual.color),fontWeight:700}}>▶ Moderation starten</button>}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
            {['Tag 1','Tag 2'].map(day=>(
              <div key={day} style={{...s.section}}>
                <div style={{padding:'10px 14px',background:day==='Tag 1'?FORMAT_META.annual.color:C.teal,color:'white',fontWeight:700,fontSize:13}}>{day} · {day==='Tag 1'?'Rückblick und Umfeld':'Richtung und Commitment'}</div>
                <div style={{padding:'12px 14px'}}><AgendaList steps={timed.filter(st=>st.tag===day)} /></div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

// ══ VIEW «HALBJAHR»: Portfolio-Review ════════════════════════════
export function HalfYearView({ reviews, setReviews, initiatives, cards, kpis, strategy, capacity, ressorts, scores, cadence, todayISO, setView, startModeration, onApplyDecision }) {
  const next = nextEvent(cadence, todayISO, portfolioReviewTypes(cadence));
  const nextPeriod = next ? periodOfEvent(next) : null;
  const periods = [...new Set([...(nextPeriod?[nextPeriod]:[]), ...reviews.map(r=>r.period)])].sort((a,b)=>{
    const [ha,ya]=a.split(' '); const [hb,yb]=b.split(' '); return (yb+hb).localeCompare(ya+ha);
  });
  const [period, setPeriod] = useState(nextPeriod || periods[0]);
  const [tab, setTab] = useState('portfolio');
  const review = reviews.find(r=>r.period===period);
  const isNext = period===nextPeriod;
  const evDate = review?.date || (isNext ? next?.date : null);
  const evSource = review?.source || (isNext ? next?.type : 'halfyear');
  const inAnnual = evSource==='annual';
  const agenda = agendaFor('halfyear', cadence);

  const upsert = (patch) => setReviews(prev=>{
    const exists = prev.find(r=>r.period===period);
    if (exists) return prev.map(r=>r.period===period?{...r,...patch}:r);
    return [...prev, { id:genId(), period, date:evDate, source:evSource, portfolioDecisions:[], resourceNotes:'', collaborationNotes:'', boardReportDraft:'', ...patch }];
  });

  const mk = monthKey(todayISO);
  const cap = capacityFor(capacity, mk);
  const visibleCards = cards.filter(c=>{ const ini = initiatives.find(i=>i.id===c.initiativeId); return !ini || !HIDDEN_INI_STATUS.includes(ini.status); });
  const activeInis = initiatives.filter(i=>!HIDDEN_INI_STATUS.includes(i.status)&&i.status!=='abgeschlossen');
  const budgetActive = activeInis.reduce((sum,i)=>sum+(Number(i.budget)||0),0);
  const budgetHeld = initiatives.filter(i=>HIDDEN_INI_STATUS.includes(i.status)).reduce((sum,i)=>sum+(Number(i.budget)||0),0);
  const brSum = (strategy.budgetRequests||[]).reduce((sum,b)=>sum+(Number(b.amount)||0),0);

  const generate = () => upsert({ boardReportDraft: buildBoardReport({ period, todayISO, annualStrategy:strategy, initiatives, cards, kpis, review, ressorts, scores }) });

  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:12,flexWrap:'wrap'}}>
        <div>
          <div style={{fontSize:17,fontWeight:700}}>{FORMAT_META.halfyear.icon} {formatTitle('halfyear')} {period}</div>
          <div style={{fontSize:11,color:C.textMid}}>{evDate?`${formatMonthYear(evDate)} · `:''}{isNext?'nächster Review':'dokumentierter Review'} · Kernfrage: {FORMAT_META.halfyear.question}</div>
        </div>
        <select value={period} onChange={e=>setPeriod(e.target.value)} style={{...sel,width:140,padding:'5px 8px'}}>{periods.map(p=><option key={p} value={p}>{p}{p===nextPeriod?' (nächstes)':''}</option>)}</select>
        <div style={{marginLeft:'auto',display:'flex',gap:8}}>
          <SegTabs value={tab} onChange={setTab} size={11} tabs={[['portfolio','📊 Portfolio'],['abh','🔗 Abhängigkeiten'],['ressourcen','⚙️ Ressourcen'],['teilstrategien','🧩 Teilstrategien'],['produkte','🚀 Produkte'],['capabilities','🧱 Capabilities'],['kpi','🎯 KPI-Bilanz'],['bericht','📝 Bericht VR'],['zusammenarbeit','🤝 Zusammenarbeit'],['agenda','📋 Agenda']]}/>
          <button onClick={()=>startModeration(inAnnual?'annual':'halfyear')} style={{...s.btn(FORMAT_META.halfyear.pale,FORMAT_META.halfyear.color,`1px solid ${FORMAT_META.halfyear.color}55`),fontWeight:700}}>▶ Moderation</button>
        </div>
      </div>
      {inAnnual&&(
        <div style={{background:FORMAT_META.annual.pale,border:`1px solid ${FORMAT_META.annual.color}40`,borderRadius:8,padding:'9px 14px',marginBottom:12,fontSize:12,display:'flex',alignItems:'center',gap:10}}>
          <span>🧭 Dieser Halbjahres-Entscheid fällt mit dem {formatTitle('annual')} zusammen (Ersetzen-Regel).</span>
          <button onClick={()=>setView('year')} style={{...s.btn(FORMAT_META.annual.color),padding:'4px 10px',fontSize:11,marginLeft:'auto'}}>Zur Ansicht «Jahr» →</button>
        </div>
      )}

      {tab==='portfolio'&&(
        <Panel title="Portfolio-Review aller Initiativen" sub="Entscheid je Initiative dokumentieren" color={FORMAT_META.halfyear.color}>
          <PortfolioDecisions period={period} date={evDate} source={evSource} reviews={reviews} setReviews={setReviews} initiatives={initiatives} cards={cards} onApplyDecision={onApplyDecision}/>
        </Panel>
      )}

      {tab==='abh'&&(<>
        <Panel title="Übergreifende Prioritäten und Abhängigkeiten" sub="Strategische Abhängigkeiten (E1), eskalierte und zeitlich überfällige, dazu Kapazitätskonflikte" color={C.navy}><DepAgendaPanel format="halfyear"/></Panel>
        <Panel title="Abhängigkeitsmatrix"><DependencyMatrix initialMode="E1"/></Panel>
      </>)}
      {tab==='teilstrategien'&&<Panel title="Teilstrategien gegen den Fortschritt prüfen" sub="«nicht operationalisiert» = Beitrag zu einem Jahresziel ohne Initiative" color={C.green}><TeilstrategienOverview/></Panel>}
      {tab==='produkte'&&<Panel title="Produkt-Pipeline nach Gate" sub="Produktinitiativen bleiben im Markt sichtbar, bis der Post-Launch-KPI zwei Perioden erfasst ist"><GatePipeline/></Panel>}
      {tab==='capabilities'&&<Panel title="Capability-Heatmap" sub="Capabilities × Handlungsfelder: aufbauend (▲) versus nutzend (●)"><CapabilityHeatmap/></Panel>}

      {tab==='ressourcen'&&(<>
        <Panel title="Auslastung Einheiten" sub="Eigene Massnahmen und Leistungen für andere Einheiten gegen verfügbare FTE" color={C.navy}>
          <UnitLoadPanel/>
          <div style={{marginTop:8}}><CapacityConflicts/></div>
        </Panel>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
          <Panel title={`Kapazität je Person ${formatMonthYear(todayISO)}`} sub="Verfügbare Tage (ohne Bereichsintern) gegen offene Massnahmen aktiver Initiativen">
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
              <thead><tr style={{background:C.bg}}>{['Person','verfügbar','geplant','Auslastung'].map(h=><th key={h} style={{textAlign:'left',padding:'6px 8px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
              <tbody>{PERSONS.filter(p=>p.gl||visibleCards.some(c=>c.col!=='done'&&c.owner===p.id)).map(p=>{
                const days = capacityDays(cap[p.id]);
                const used = visibleCards.filter(c=>c.col!=='done'&&c.owner===p.id).reduce((sum,c)=>sum+(c.effort||1),0);
                const pct = days.available ? Math.round(used/days.available*100) : 0;
                const color = pct>100?C.coral:pct>=80?C.amber:C.green;
                return (
                  <tr key={p.id} style={{borderTop:`1px solid ${C.border}`}}>
                    <td style={{padding:'6px 8px'}}><div style={{display:'flex',gap:6,alignItems:'center'}}><PersonAvatar id={p.id} size={20}/>{p.role}</div></td>
                    <td style={{padding:'6px 8px'}}>{days.available} AT</td>
                    <td style={{padding:'6px 8px'}}>{used} AT</td>
                    <td style={{padding:'6px 8px',width:130}}><ProgressBar pct={pct} color={color} label={`${pct} %`}/></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </Panel>
          <Panel title="Budget gegen Portfolio" sub="Budgets der Initiativen und Anträge aus dem Strategiereview (kCHF)">
            {[['Aktive Initiativen',budgetActive,C.teal],['Pausiert oder gestoppt (frei)',budgetHeld,C.slate],['Budgetanträge Strategiereview',brSum,C.navy]].map(([l,v,c])=>(
              <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:`1px solid ${C.border}`}}><span style={{color:C.textMid}}>{l}</span><strong style={{color:c}}>{fmtNum(v)} kCHF</strong></div>
            ))}
          </Panel>
        </div>
        <Panel title="Notizen Ressourcen-Abgleich">
          <textarea style={{...inp,minHeight:80,resize:'vertical'}} value={review?.resourceNotes||''} onChange={e=>upsert({resourceNotes:e.target.value})} placeholder="Engpässe, Verschiebungen, Konsequenzen für das Portfolio"/>
        </Panel>
      </>)}

      {tab==='kpi'&&(
        <Panel title="KPI-Halbjahresbilanz gegen Jahresziele" sub={`Jahresziele ${strategy.year}`}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:C.bg}}>{['HF','Jahresziel','Zielwert','KPI','Ist','Ampel','Fortschritt'].map(h=><th key={h} style={{textAlign:'left',padding:'7px 8px',fontSize:10,color:C.textSoft,borderBottom:`2px solid ${C.border}`}}>{h}</th>)}</tr></thead>
            <tbody>{(strategy.goals||[]).map(g=>{
              const k = kpis.find(x=>x.id===g.kpiId); const st = k?kpiStatus(k):null; const gp = goalProgress(g, initiatives, cards);
              const gs = GOAL_STATUS.find(x=>x.id===g.status)||GOAL_STATUS[0];
              return (
                <tr key={g.id} style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:'6px 8px',fontWeight:700,color:hf(g.hf).color}}>{hf(g.hf).short}</td>
                  <td style={{padding:'6px 8px'}}>{g.text}</td>
                  <td style={{padding:'6px 8px',color:C.textMid}}>{g.target||'–'}</td>
                  <td style={{padding:'6px 8px',color:C.textMid}}>{k?.label||'–'}</td>
                  <td style={{padding:'6px 8px',fontWeight:600}}>{k?`${fmtNum(k.actual,k.decimals)} ${k.unit}`:'–'}</td>
                  <td style={{padding:'6px 8px'}}>{st?<span style={{background:AMPEL[st].bg,color:AMPEL[st].color,fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:10}}>{AMPEL[st].label}</span>:<Pill color={gs.color}>{gs.label}</Pill>}</td>
                  <td style={{padding:'6px 8px',width:120}}><ProgressBar pct={gp.pct} color={C.blue} label={`${gp.pct} % Massnahmen`}/></td>
                </tr>
              );
            })}</tbody>
          </table>
        </Panel>
      )}

      {tab==='bericht'&&(
        <Panel title="Bericht an Verwaltungsrat / Eigentümer" sub="Kurzfassung aus den aktuellen Daten, danach frei bearbeitbar"
          right={<div style={{display:'flex',gap:6}}>
            <button onClick={generate} style={{...s.btn(FORMAT_META.halfyear.color),fontWeight:700}}>Berichtsentwurf erzeugen</button>
            <button onClick={()=>{try{navigator.clipboard?.writeText(review?.boardReportDraft||'');}catch{/* Zwischenablage nicht verfügbar */}}} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Kopieren</button>
          </div>}>
          <textarea style={{...inp,minHeight:420,fontFamily:'ui-monospace,Consolas,monospace',fontSize:12,lineHeight:1.5}} value={review?.boardReportDraft||''} onChange={e=>upsert({boardReportDraft:e.target.value})} placeholder="«Berichtsentwurf erzeugen» füllt dieses Feld aus Handlungsfeldern, Portfolio-Entscheiden, KPIs und Ressort-Updates."/>
        </Panel>
      )}

      {tab==='zusammenarbeit'&&(
        <Panel title="Zusammenarbeit der GL reflektieren" sub="Was läuft gut, was soll im nächsten Halbjahr anders werden?">
          <textarea style={{...inp,minHeight:160,resize:'vertical'}} value={review?.collaborationNotes||''} onChange={e=>upsert({collaborationNotes:e.target.value})}/>
        </Panel>
      )}

      {tab==='agenda'&&(
        <Panel title={`Agenda ${formatTitle('halfyear')}`} sub={`${FORMAT_META.halfyear.duration} · ${totalMinutes(agenda.steps)} Min.${cadence.replaceQuarterly?' · inkl. Planungsteil des Quartals-Workshops':''}`}
          right={<button onClick={()=>startModeration('halfyear')} style={{...s.btn(FORMAT_META.halfyear.color),fontWeight:700}}>▶ Moderation starten</button>}>
          <AgendaList steps={withTimes(agenda.steps)}/>
        </Panel>
      )}
    </div>
  );
}

