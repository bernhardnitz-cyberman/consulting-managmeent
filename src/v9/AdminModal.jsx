import { useState } from 'react';
import { C, s } from './theme.js';
import { COLS, SWIMLANES, PERSON_COLORS, HF_COLORS } from './org.js';
import { FORMAT_META, FORMAT_ORDER, normalizeCadence } from './cadence.js';
import { DIRECTION_LABELS, kpiStatus } from './kpis.js';
import { monthsOfQuarter, MONTH_NAMES, CONFIG, getTodayISO, isValidISO } from './config.js';
import { SegTabs } from './ui.jsx';

const inp = { ...s.input, marginBottom:0 };
const num = { ...inp, width:80, textAlign:'center', padding:'5px 8px' };
const row = { display:'flex', alignItems:'center', gap:12, padding:'8px 12px', background:C.bg, borderRadius:7, border:`1px solid ${C.border}` };
const clone = (x) => JSON.parse(JSON.stringify(x));

export const INIT_ADMIN = {
  wipLimits: { analyse:3, geplant:3, bearbeitung:3, qualitaet:3, retro:3, swimlane_gemeinsam:6, swimlane_ceo:2, swimlane_bereichsspezifisch:8 },
  scoreDefaults: { ziel:7.0, skala_max:10 },
};

function Hint({ children }) { return <div style={{fontSize:12,color:C.textMid,marginBottom:14,lineHeight:1.5}}>{children}</div>; }
function H({ children }) { return <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',margin:'14px 0 8px'}}>{children}</div>; }

export function AdminModal({ admin, cadence, org, kpis, usage, demoToday, onSave, onDemoToday, onReset, onClose }) {
  const [tab, setTab] = useState('rhythmus');
  const [dAdmin, setAdmin] = useState(clone(admin));
  const [dCad, setCad] = useState(clone(cadence));
  const [dOrg, setOrg] = useState(clone(org));
  const [dKpis, setKpis] = useState(clone(kpis));
  const [dDate, setDate] = useState(demoToday || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const upd = (section,key,val) => setAdmin(p=>({...p,[section]:{...p[section],[key]:val}}));
  const setSlot = (q, patch) => setCad(p=>({ ...p, slots: p.slots.map(sl=>sl.quarter===q?{...sl,...patch}:sl) }));
  const setPerson = (i, patch) => setOrg(p=>({ ...p, persons: p.persons.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setHf = (i, patch) => setOrg(p=>({ ...p, hfs: p.hfs.map((x,j)=>j===i?{...x,...patch}:x) }));
  const setKpi = (i, patch) => setKpis(p=>p.map((k,j)=>j===i?{...k,...patch}:k));

  const ids = dOrg.persons.map(p=>p.id);
  const idErrors = dOrg.persons.map((p,i)=>!/^[A-Z]{2,4}$/.test(p.id)?'2–4 Grossbuchstaben':ids.indexOf(p.id)!==i?'doppelt':null);
  const hfIds = dOrg.hfs.map(h=>h.id);
  const valid = idErrors.every(e=>!e) && dOrg.persons.length>0 && dOrg.hfs.length>0 && new Set(hfIds).size===hfIds.length;
  const annualCount = dCad.slots.filter(sl=>sl.type==='annual').length;

  const save = () => { if (!valid) return; onSave({ admin:dAdmin, cadence:normalizeCadence(dCad), org:dOrg, kpis:dKpis.map(k=>({...k, actual:Number(k.actual), target:Number(k.target), warn:Number(k.warn), targetMax:k.targetMax===''||k.targetMax==null?undefined:Number(k.targetMax)})) }); };

  return (<>
    <div style={{marginBottom:16}}>
      <SegTabs value={tab} onChange={setTab} tabs={[['rhythmus','🔄 Rhythmus'],['org','🏢 Organisation'],['kpi','📊 KPIs'],['wip','🚦 WIP-Limits'],['score','⭐ Score'],['demo','🧪 Demo']]}/>
    </div>

    {tab==='rhythmus'&&(<>
      <Hint>Lage der grossen Formate im Jahr. Jedes Quartal hat genau ein grosses Format. Die Monate sind auf das jeweilige Quartal beschränkt.</Hint>
      <label style={{...row,cursor:'pointer',marginBottom:12}}>
        <input type="checkbox" checked={dCad.replaceQuarterly} onChange={e=>setCad(p=>({...p,replaceQuarterly:e.target.checked}))}/>
        <span style={{flex:1,fontSize:12,fontWeight:600}}>Formate ersetzen Quartals-Workshop</span>
        <span style={{fontSize:11,color:C.textSoft}}>{dCad.replaceQuarterly?'ja: 1 Strategie + 1 Halbjahr + 2 Quartale pro Jahr':'nein: grosse Formate zusätzlich zum Quartals-Workshop'}</span>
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
      {annualCount!==1&&<div style={{fontSize:11,color:C.coral,marginTop:6}}>Hinweis: {annualCount===0?'Kein':'Mehr als ein'} Jahres-Strategiereview geplant. Empfohlen ist genau einer.</div>}
      <H>Titel der Formate (Agenda, Protokolle, Verlauf, Kalender)</H>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        {FORMAT_ORDER.map(t=>(
          <div key={t}><label style={s.label}>{FORMAT_META[t].icon} {FORMAT_META[t].freq}</label>
            <input style={inp} value={dCad.titles?.[t]||''} onChange={e=>setCad(p=>({...p,titles:{...p.titles,[t]:e.target.value}}))}/></div>
        ))}
      </div>
    </>)}

    {tab==='org'&&(<>
      <H>Rollen der Geschäftsleitung</H>
      <Hint>Kürzel (2–4 Grossbuchstaben) dienen als Avatar. Ein Kürzel, das bereits Karten oder Initiativen hat, kann nicht geändert oder entfernt werden. ⭐ = moderiert die Formate.</Hint>
      {dOrg.persons.map((p,i)=>{
        const used = usage.persons[p.id] || 0;
        return (
          <div key={i} style={{...row,marginBottom:6}}>
            <div style={{width:14,height:14,borderRadius:'50%',background:PERSON_COLORS[i%PERSON_COLORS.length]}}/>
            <div style={{width:80}}>
              <input style={{...inp,padding:'5px 6px',fontWeight:700,borderColor:idErrors[i]?C.coral:C.border}} disabled={used>0} value={p.id} onChange={e=>setPerson(i,{id:e.target.value.toUpperCase()})}/>
              {idErrors[i]&&<div style={{fontSize:9,color:C.coral}}>{idErrors[i]}</div>}
            </div>
            <input style={{...inp,width:220,padding:'5px 8px'}} value={p.role} onChange={e=>setPerson(i,{role:e.target.value})} placeholder="Rolle"/>
            <input style={{...inp,flex:1,padding:'5px 8px',fontSize:11}} value={p.area} onChange={e=>setPerson(i,{area:e.target.value})} placeholder="Verantwortungsbereich"/>
            <label title="Moderation" style={{fontSize:13,cursor:'pointer'}}><input type="radio" name="mod" checked={!!p.mod} onChange={()=>setOrg(o=>({...o,persons:o.persons.map((x,j)=>({...x,mod:j===i}))}))}/>⭐</label>
            <button disabled={used>0} title={used>0?`${used} Verweise`:'entfernen'} onClick={()=>setOrg(o=>({...o,persons:o.persons.filter((_,j)=>j!==i)}))} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:used>0?'not-allowed':'pointer',color:used>0?C.border:C.textSoft,padding:'2px 8px'}}>×</button>
          </div>
        );
      })}
      <button onClick={()=>setOrg(o=>({...o,persons:[...o.persons,{id:'',role:'',area:''}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'4px 10px',fontSize:11}}>+ Rolle</button>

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

    {tab==='kpi'&&(<>
      <Hint>Alle Werte sind fiktiv. Ampel: «höher» grün ab Ziel, gelb ab Schwelle; «tiefer» grün bis Ziel, gelb bis Schwelle; «Korridor» grün zwischen Ziel und Ziel max., gelb bis Schwelle (Abstand) ausserhalb. Trend: 6 Monatswerte, kommagetrennt.</Hint>
      <div style={{overflowX:'auto'}}>
        <table style={{borderCollapse:'collapse',fontSize:11,minWidth:980}}>
          <thead><tr style={{background:C.bg}}>{['','Bezeichnung','Einheit','Ressort','Richtung','Ist','Ziel','Ziel max.','Schwelle','Trend (6 Mte.)','Haupt'].map(h=><th key={h} style={{textAlign:'left',padding:'6px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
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
                <td style={cell}><select style={{...small,width:70}} value={k.owner} onChange={e=>setKpi(i,{owner:e.target.value})}>{dOrg.persons.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}</select></td>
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
      <Hint>WIP-Limits bestimmen, wie viele Karten gleichzeitig in einer Spalte (je Swimlane) bzw. offen in einer Swimlane sein dürfen. <strong>0 = kein Limit.</strong></Hint>
      <H>Kanban-Spalten (je Swimlane-Zelle)</H>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {COLS.filter(c=>c.id!=='done').map(c=>(
          <div key={c.id} style={row}><span style={{flex:1,fontSize:12}}>{c.label}</span>
            <input type="number" min="0" max="20" style={num} value={dAdmin.wipLimits[c.id]??0} onChange={e=>upd('wipLimits',c.id,parseInt(e.target.value)||0)}/><span style={{fontSize:11,color:C.textSoft}}>Karten</span></div>
        ))}
      </div>
      <H>Swimlanes (offene Karten gesamt)</H>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {SWIMLANES.map(sl=>(
          <div key={sl.id} style={row}><span style={{flex:1,fontSize:12}}>{sl.icon} {sl.label}</span>
            <input type="number" min="0" max="40" style={num} value={dAdmin.wipLimits[`swimlane_${sl.id}`]??0} onChange={e=>upd('wipLimits',`swimlane_${sl.id}`,parseInt(e.target.value)||0)}/><span style={{fontSize:11,color:C.textSoft}}>Karten</span></div>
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
      <Hint>Stichtag im Code: <strong>{CONFIG.today||'heute'}</strong>. Aktiv: <strong>{getTodayISO()}</strong>. Mit einem Demo-Datum lassen sich z. B. März (Halbjahres-Review) oder September (Strategiereview) vorführen. Die gespeicherten Daten bleiben erhalten.</Hint>
      <div style={row}>
        <span style={{flex:1,fontSize:12}}>Demo-Datum</span>
        <input type="date" style={{...inp,width:170}} value={dDate} onChange={e=>setDate(e.target.value)}/>
        <button onClick={()=>onDemoToday(isValidISO(dDate)?dDate:null)} style={s.btn(C.teal)}>Übernehmen</button>
        <button onClick={()=>onDemoToday(null)} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Zurück zum Stichtag</button>
      </div>
      <H>Demo zurücksetzen</H>
      <Hint>Löscht alle gespeicherten v9-Daten in diesem Browser und erzeugt die Beispieldaten neu, relativ zum aktiven Datum. v8-Daten sind nicht betroffen.</Hint>
      {!confirmReset
        ? <button onClick={()=>setConfirmReset(true)} style={s.btn(C.coralP,C.coral,`1px solid ${C.coral}55`)}>Demo zurücksetzen …</button>
        : <div style={{display:'flex',gap:8,alignItems:'center'}}><span style={{fontSize:12,color:C.coral}}>Alle Änderungen gehen verloren.</span><button onClick={onReset} style={s.btn(C.coral)}>Ja, zurücksetzen</button><button onClick={()=>setConfirmReset(false)} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button></div>}
    </>)}

    <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:20,paddingTop:14,borderTop:`1px solid ${C.border}`,alignItems:'center'}}>
      {!valid&&<span style={{fontSize:11,color:C.coral,marginRight:'auto'}}>Bitte Kürzel prüfen (eindeutig, 2–4 Grossbuchstaben).</span>}
      <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
      <button onClick={save} disabled={!valid} style={{...s.btn(valid?C.teal:C.border),opacity:valid?1:.5}}>Speichern →</button>
    </div>
  </>);
}
