import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend } from 'recharts';
import { C, s } from './theme.js';
import { Q_ITEMS, AKT_STATUS, KASKADE_META, RT, hf, person, iniStatusDef, glMembers } from './org.js';
import { FORMAT_META, formatTitle, yearEvents, monthFormats, tsPhaseMonths } from './cadence.js';
import { MONTH_SHORT, fiscalStartMonth, fiscalYearOf, monthOf, formatShort, CONFIG, WEEKDAYS } from './config.js';

// ══ KLEINE BAUSTEINE ═════════════════════════════════════════════
export function PersonAvatar({ id, size = 26 }) {
  const p = person(id);
  const txt = p.short || id;
  return <div title={p.name || p.role} style={{width:size,height:size,borderRadius:'50%',background:p.color,display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontSize:size*(txt&&txt.length>2?.3:.38),fontWeight:700,flexShrink:0}}>{txt}</div>;
}

export function PrioTag({ prio }) {
  const m = { wichtig:[C.coral,C.coralP,'Wichtig'], mittel:[C.amber,C.amberP,'Mittel'], nachrangig:[C.green,C.greenP,'Nachrangig'] };
  const [c,p,l] = m[prio]||[C.textSoft,C.bg,prio];
  return <span style={s.tag(c,p)}>{l}</span>;
}

export function QualityProgress({ checks }) {
  const G = glMembers();
  const total = G.length * Q_ITEMS.length;
  const done = G.reduce((sum,p) => sum + Q_ITEMS.filter(q=>checks[p.id]?.[q.id]).length, 0);
  const pct = total ? Math.round(done/total*100) : 0;
  return (
    <div style={{display:'flex',alignItems:'center',gap:5,flex:1}}>
      <div style={{flex:1,height:3,background:C.border,borderRadius:2,overflow:'hidden'}}>
        <div style={{height:'100%',width:`${pct}%`,background:pct===100?C.green:C.amber,borderRadius:2}} />
      </div>
      <span style={{fontSize:9,fontWeight:700,color:pct===100?C.green:C.amber,whiteSpace:'nowrap'}}>{pct}%</span>
    </div>
  );
}

export function AktStatusBadge({ col }) {
  const st = AKT_STATUS.find(a=>a.id===col)||AKT_STATUS[0];
  return <span style={{...s.tag(st.color,st.bg),fontSize:8}}>{st.label}</span>;
}

export function BlockingIndicator({ card }) {
  if (!card.aktivitaeten || card.aktivitaeten.length === 0) return null;
  const open = card.aktivitaeten.filter(a=>a.col!=='done');
  if (open.length === 0) return null;
  return <span title={`${open.length} Checklistenpunkt(en) noch offen — Abschluss blockiert`} style={{...s.tag(C.coral,C.coralP),fontSize:8}}>🔒 {open.length} offen</span>;
}

export function IniStatusBadge({ status, small }) {
  const st = iniStatusDef(status);
  const icon = status === 'pausiert' ? '⏸️ ' : status === 'gestoppt' ? '⛔ ' : '';
  return <span style={{...s.tag(st.color,`${st.color}18`),fontSize:small?8:9}}>{icon}{st.label}</span>;
}

export function KaskadenBadge({ initiativeId, initiatives, hfId, small=false }) {
  const ini = initiatives?.find(i=>i.id===initiativeId);
  const h = hf(hfId);
  const fs = small ? 8 : 9;
  return (
    <div style={{display:'flex',alignItems:'center',gap:3,flexWrap:'wrap'}}>
      <span style={{...s.tag(h.color,h.pale),fontSize:fs}}>{h.short}</span>
      {ini && <><span style={{fontSize:fs,color:C.textSoft}}>›</span>
        <span style={{...s.tag(C.blue,C.blueP),fontSize:fs,maxWidth:120,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{KASKADE_META.initiative.icon} {ini.title.substring(0,28)}{ini.title.length>28?'…':''}</span></>}
    </div>
  );
}

export function ProgressBar({ pct, color = C.teal, height = 4, label }) {
  return (
    <div>
      <div style={{height,background:`${color}22`,borderRadius:height/2,overflow:'hidden'}}>
        <div style={{height:'100%',width:`${Math.max(0,Math.min(100,pct))}%`,background:color,borderRadius:height/2}}/>
      </div>
      {label && <div style={{fontSize:9,color:C.textSoft,marginTop:2}}>{label}</div>}
    </div>
  );
}

export function Sparkline({ data, color }) {
  if (!data || data.length < 2) return null;
  const w=80, h=20;
  const min=Math.min(...data), max=Math.max(...data);
  const range=max-min||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-min)/range)*(h-4)+2}`).join(' ');
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{flex:1}}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export function SegTabs({ tabs, value, onChange, size = 12 }) {
  return (
    <div style={{display:'flex',gap:3,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`,width:'fit-content',flexWrap:'wrap'}}>
      {tabs.map(([id,l])=>(
        <button key={id} onClick={()=>onChange(id)} style={{...s.btn(value===id?C.surface:C.bg,value===id?C.text:C.textMid,`1px solid ${value===id?C.border:'transparent'}`),boxShadow:value===id?'0 1px 3px rgba(0,0,0,.07)':'none',padding:'5px 13px',fontSize:size}}>{l}</button>
      ))}
    </div>
  );
}

export function Panel({ title, sub, right, children, color, pad = 16 }) {
  return (
    <div style={{...s.section,marginBottom:14}}>
      {(title||right)&&(
        <div style={{padding:'11px 16px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:10,borderLeft:color?`4px solid ${color}`:undefined}}>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:700,color:C.text}}>{title}</div>
            {sub&&<div style={{fontSize:11,color:C.textSoft,marginTop:1}}>{sub}</div>}
          </div>
          {right}
        </div>
      )}
      <div style={{padding:pad}}>{children}</div>
    </div>
  );
}

// Ablauf einer Agenda mit berechneten Uhrzeiten
export function AgendaList({ steps, compact }) {
  let lastTag = null;
  return (
    <div>
      {steps.map(st=>{
        const showTag = st.tag !== lastTag; lastTag = st.tag;
        return (
          <div key={st.id}>
            {showTag && !compact && <div style={{...s.caps,fontSize:9,margin:'8px 0 4px',color:C.textMid}}>— {st.tag} —</div>}
            <div style={{display:'flex',gap:8,marginBottom:compact?4:8}}>
              <span style={{fontSize:10,color:C.textSoft,width:40,flexShrink:0,fontWeight:600}}>{st.at}</span>
              <div style={{flex:1}}>
                <div style={{fontSize:11,fontWeight:600,color:C.text}}>{st.title} <span style={{fontWeight:400,color:C.textSoft}}>({st.duration} Min.)</span></div>
                {!compact && st.hinweis && <div style={{fontSize:10,color:C.textMid,lineHeight:1.4}}>{st.hinweis}</div>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ══ SCORE-CHART mit Formatmarkierung ═════════════════════════════
function FormatDot({ cx, cy, payload }) {
  if (cx == null || cy == null) return null;
  const f = payload?.format;
  if (f === 'annual') return <polygon points={`${cx},${cy-8} ${cx+8},${cy} ${cx},${cy+8} ${cx-8},${cy}`} fill={FORMAT_META.annual.color} stroke="white" strokeWidth={1.5}/>;
  if (f === 'halfyear') return <rect x={cx-6} y={cy-6} width={12} height={12} rx={2} fill={FORMAT_META.halfyear.color} stroke="white" strokeWidth={1.5}/>;
  if (f === 'quarterly') return <circle cx={cx} cy={cy} r={6} fill={FORMAT_META.quarterly.color} stroke="white" strokeWidth={1.5}/>;
  return <circle cx={cx} cy={cy} r={4} fill={C.blue} stroke="white" strokeWidth={1}/>;
}

export function ScoreChart({ scores, width = 860, height = 260 }) {
  const data = scores.map(sc => ({ name: `${MONTH_SHORT[monthOf(sc.date)-1]} ${String(sc.date).slice(2,4)}`, ...sc.vals, avg: Number(sc.avg?.toFixed?.(2) ?? sc.avg), format: sc.format || sc.context }));
  return (
    <div>
      <LineChart width={width} height={height} data={data} margin={{top:10,right:40,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
        <XAxis dataKey="name" tick={{fontSize:11,fill:C.textSoft}}/>
        <YAxis domain={[0, RT.scoreMax]} tick={{fontSize:11,fill:C.textSoft}}/>
        <Tooltip contentStyle={{fontSize:11,borderRadius:8,border:`1px solid ${C.border}`}} formatter={(v)=>typeof v==='number'?v.toFixed(2):v}/>
        <Legend wrapperStyle={{fontSize:11}}/>
        <ReferenceLine y={RT.scoreZiel} stroke={C.teal} strokeDasharray="6 3" label={{value:`Ziel ${RT.scoreZiel}`,position:'right',fontSize:10,fill:C.teal}}/>
        <Line type="monotone" dataKey="avg" name="Ø Gesamt" stroke={C.text} strokeWidth={2.5} dot={<FormatDot/>} activeDot={{r:7}} isAnimationActive={false}/>
        {glMembers().map(p=><Line key={p.id} type="monotone" dataKey={p.id} name={p.id} stroke={p.color} strokeWidth={1.5} dot={{r:2}} strokeDasharray="4 2" connectNulls isAnimationActive={false}/>)}
      </LineChart>
      <div style={{display:'flex',gap:14,fontSize:10,color:C.textMid,marginTop:4,flexWrap:'wrap'}}>
        <span>Markierung Ø Gesamt:</span>
        <span>◆ <strong style={{color:FORMAT_META.annual.color}}>{formatTitle('annual')}</strong></span>
        <span>■ <strong style={{color:FORMAT_META.halfyear.color}}>{formatTitle('halfyear')}</strong></span>
        <span>● <strong style={{color:FORMAT_META.quarterly.color}}>{formatTitle('quarterly')}</strong></span>
        <span>• <strong style={{color:C.blue}}>übrige</strong></span>
      </div>
    </div>
  );
}

// ══ STEUERUNGSKALENDER (12 Monate) ═══════════════════════════════
export function CadenceCalendar({ cadence, todayISO, onOpen, initialYear }) {
  const [fy, setFy] = useState(initialYear ?? fiscalYearOf(todayISO));
  const start = fiscalStartMonth();
  const months = Array.from({length:12},(_,i)=>((start-1+i)%12)+1);
  const events = yearEvents(cadence, fy);
  const curFy = fiscalYearOf(todayISO), curMonth = monthOf(todayISO);
  const lanes = ['annual','halfyear','quarterly'];
  const grid = { display:'grid', gridTemplateColumns:`150px repeat(12, minmax(0,1fr))`, gap:3, alignItems:'stretch' };
  const Block = ({ type, ev, dashed }) => {
    const m = FORMAT_META[type];
    return (
      <button onClick={()=>onOpen?.(m.view)} title={`${formatTitle(type)} · ${ev ? formatShort(ev.date) : ''}${dashed?' · im grossen Format integriert':''}`}
        style={{width:'100%',minHeight:30,border:`1px ${dashed?'dashed':'solid'} ${m.color}`,background:dashed?'transparent':m.pale,color:m.color,borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:700,fontFamily:'inherit',padding:'3px 2px',lineHeight:1.2}}>
        {m.icon} {m.short}{ev?.merged&&type!=='quarterly'?' +Q':''}
      </button>
    );
  };
  return (
    <div>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
        <button onClick={()=>setFy(fy-1)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 10px'}}>‹</button>
        <div style={{fontSize:13,fontWeight:700,minWidth:110,textAlign:'center'}}>Geschäftsjahr {fy}</div>
        <button onClick={()=>setFy(fy+1)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 10px'}}>›</button>
        <span style={{fontSize:11,color:C.textSoft,marginLeft:8}}>
          {cadence.replaceQuarterly ? 'Ersetzen-Regel aktiv: Strategie- und Halbjahresformat enthalten den Quartals-Planungsteil (+Q).' : 'Ersetzen-Regel aus: grosse Formate finden zusätzlich zum Quartal statt.'}
        </span>
      </div>
      <div style={{overflowX:'auto'}}>
        <div style={{minWidth:900}}>
          <div style={grid}>
            <div/>
            {months.map(m=>{
              const isNow = fy===curFy && m===curMonth;
              return <div key={m} style={{textAlign:'center',fontSize:10,fontWeight:700,color:isNow?C.coral:C.textSoft,padding:'4px 0',borderBottom:`2px solid ${isNow?C.coral:C.border}`}}>{MONTH_SHORT[m-1]}{isNow?' ●':''}</div>;
            })}
          </div>
          {lanes.map(type=>(
            <div key={type} style={{...grid,marginTop:3}}>
              <div style={{fontSize:11,fontWeight:600,color:FORMAT_META[type].color,display:'flex',alignItems:'center'}}>{FORMAT_META[type].icon} {formatTitle(type)}</div>
              {months.map(m=>{
                const ev = events.find(e=>e.type===type&&e.month===m);
                return <div key={m} style={{background:fy===curFy&&m===curMonth?`${C.coral}0D`:'transparent',borderRadius:6}}>{ev&&<Block type={type} ev={ev}/>}</div>;
              })}
            </div>
          ))}
          <div style={{...grid,marginTop:3}}>
            <div style={{fontSize:11,fontWeight:600,color:C.green,display:'flex',alignItems:'center'}}>🧩 Teilstrategie-Phase</div>
            {months.map(m=>(
              <div key={m}>{tsPhaseMonths(cadence).includes(m)&&<button onClick={()=>onOpen?.('unit')} title="4 bis 6 Wochen nach dem Strategie-Quartal: Entwurf, Abstimmung zwischen den Bereichen, Verabschiedung durch die Leitung" style={{width:'100%',minHeight:30,border:`1px dashed ${C.green}`,background:C.greenP,color:C.green,borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:700,fontFamily:'inherit'}}>🧩 Teilstrategien</button>}</div>
            ))}
          </div>
          <div style={{...grid,marginTop:3}}>
            <div style={{fontSize:11,fontWeight:600,color:FORMAT_META.monthly.color,display:'flex',alignItems:'center'}}>{FORMAT_META.monthly.icon} {formatTitle('monthly')}</div>
            {months.map(m=>{
              const { monthlyIntegrated } = monthFormats(cadence, fy, m);
              return <div key={m}><Block type="monthly" dashed={monthlyIntegrated}/></div>;
            })}
          </div>
          <div style={{...grid,marginTop:6}}>
            <div style={{fontSize:11,fontWeight:600,color:FORMAT_META.weekly.color}}>{FORMAT_META.weekly.icon} {formatTitle('weekly')}</div>
            <div style={{gridColumn:'2 / span 12',fontSize:10,color:C.textSoft,background:`${FORMAT_META.weekly.color}10`,border:`1px dashed ${FORMAT_META.weekly.color}66`,borderRadius:6,padding:'5px 8px',cursor:'pointer'}} onClick={()=>onOpen?.('weekly')}>
              Jede Woche, {WEEKDAYS[CONFIG.weeklyDay % 7]} {CONFIG.weeklyTime} · Checklistenpunkte (Ebene 4) · nur als Hinweis
            </div>
          </div>
        </div>
      </div>
      <div style={{fontSize:10,color:C.textSoft,marginTop:8}}>Gestrichelt: Monthly ist im grossen Format desselben Monats integriert. Klick auf ein Format öffnet die zugehörige Ansicht. Lage im Jahr unter ⚙ Admin › Rhythmus.</div>
    </div>
  );
}

