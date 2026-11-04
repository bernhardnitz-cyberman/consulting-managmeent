import { useState } from 'react';
import { C, s } from './theme.js';
import { UNITS, HFS, CAPABILITIES, TIER_META, UNIT_KINDS, GATES, KASKADE_META, unit, hf, person, personsOfUnit, unitsL2 } from './org.js';
import { DEP_TYPES, DEP_STATUS, FORMAT_TIERS, agendaBlocks, unitPairs, pairSummary, pruefauftraege, dependentsTree, unitLoad,
  contributionGaps, sustainabilityOk, nextDepId, riskSuggestions, decisionSuggestions, unitDepCounts } from './deps.js';
import { formatShort, addMonths, quarterLabel, monthKey, monthName, addDays } from './config.js';
import { formatTitle, FORMAT_META } from './cadence.js';
import { fmtNum } from './kpis.js';
import { useBoard } from './ctx.js';
import { PersonAvatar, Panel, SegTabs } from './ui.jsx';

const inp = { ...s.input, marginBottom:0 };
const sel = { ...inp, cursor:'pointer' };
const xBtn = { background:'none', border:`1px solid ${C.border}`, borderRadius:5, cursor:'pointer', color:C.textSoft, padding:'2px 8px' };
export const KIND_LABEL = { hf:'Handlungsfeld', ziel:'Jahresziel', teilstrategie:'Teilstrategie', initiative:'Initiative', massnahme:'Massnahme', unit:'Einheit' };
const KIND_ICON = { hf:KASKADE_META.hf.icon, ziel:KASKADE_META.ziel.icon, teilstrategie:KASKADE_META.teilstrategie.icon, initiative:KASKADE_META.initiative.icon, massnahme:KASKADE_META.massnahme.icon, unit:'🏢' };
const STATUS_COLOR = { offen:C.blue, vereinbart:C.teal, gefaehrdet:C.coral, erledigt:C.green };

// ══ KLEINE BAUSTEINE ═════════════════════════════════════════════
export function TierChip({ tier, small }) {
  const t = TIER_META[tier] || TIER_META[3];
  return <span title={`${t.short} ${t.label}`} style={{...s.tag(t.color,`${t.color}18`),fontSize:small?8:9}}>{t.short}</span>;
}
export function UnitChip({ id, small }) {
  const u = unit(id);
  return <span title={`${u.name} (${UNIT_KINDS[u.kind]||u.kind})`} style={{...s.tag(u.color,`${u.color}18`),fontSize:small?8:9}}>{u.id}</span>;
}
function ItemLabel({ side, onOpen }) {
  return (
    <span onClick={onOpen ? () => onOpen(side) : undefined} style={{cursor:onOpen?'pointer':'default'}}>
      <span style={{fontSize:10}}>{KIND_ICON[side.kind]||'•'} </span>
      <span style={{fontWeight:600,textDecoration:onOpen?'underline dotted':'none'}}>{side.title}</span>
      {side.unitId&&<> <UnitChip id={side.unitId} small/></>}
    </span>
  );
}

// Öffnet ein Kaskadenobjekt im passenden Dialog
export function useOpenItem() {
  const B = useBoard();
  return (side) => {
    if (!side) return;
    if (side.kind === 'massnahme') B.setModal({ type:'viewCard', cardId:side.id });
    else if (side.kind === 'initiative') B.setModal({ type:'editInitiative', iniId:side.id });
    else if (side.kind === 'teilstrategie' || side.kind === 'unit') { B.setUnitTab?.(side.unitId); B.setView('unit'); B.setModal(null); }
    else if (side.kind === 'hf' || side.kind === 'ziel') { B.setView('year'); B.setModal(null); }
  };
}

// ══ ABHÄNGIGKEIT: Zeile ══════════════════════════════════════════
export function DepRow({ d, showFlags = true, agree, claim }) {
  const B = useBoard();
  const openItem = useOpenItem();
  const t = DEP_TYPES[d.type] || {};
  const upd = (patch) => B.setDeps(prev => prev.map(x => x.id === d.id ? { ...x, ...patch } : x));
  return (
    <div style={{border:`1px solid ${d.status==='gefaehrdet'||d.atRisk?`${C.coral}66`:C.border}`,borderLeft:`3px solid ${TIER_META[d.effectiveTier].color}`,borderRadius:7,padding:'7px 10px',marginBottom:6,background:C.surface}}>
      <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap',fontSize:11}}>
        <TierChip tier={d.effectiveTier}/>
        <span style={{fontSize:9,color:C.textSoft}}>{d.id}</span>
        <ItemLabel side={d.from} onOpen={openItem}/>
        <span style={{color:C.textMid,fontSize:10}}>{t.icon} {t.label}</span>
        <ItemLabel side={d.to} onOpen={d.to.kind==='unit'?undefined:openItem}/>
        <span style={{marginLeft:'auto',display:'flex',gap:4,alignItems:'center'}}>
          {d.neededBy&&<span style={{fontSize:10,color:d.atRisk?C.coral:C.textSoft,fontWeight:d.atRisk?700:400}}>bis {formatShort(d.neededBy)}</span>}
          <select value={d.status} onChange={e=>upd({status:e.target.value})} style={{...sel,width:110,padding:'3px 6px',fontSize:10,fontWeight:700,color:STATUS_COLOR[d.status],borderColor:`${STATUS_COLOR[d.status]}66`}}>
            {Object.entries(DEP_STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
        </span>
      </div>
      {d.description&&<div style={{fontSize:11,color:C.textMid,marginTop:3}}>{d.description}{d.fteDemand?` · ${fmtNum(d.fteDemand,1)} FTE`:''}</div>}
      {showFlags&&(
        <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:4,alignItems:'center'}}>
          {d.crossUnit&&<span style={{...s.tag(C.blue,C.blueP)}}>{d.fromUnit} braucht von {d.toUnit}</span>}
          {d.reasons.map(r=><span key={r} style={{...s.tag(C.navy,C.navyP)}}>E1: {r}</span>)}
          {d.stale&&<span style={{...s.tag(C.coral,C.coralP)}}>ungelöst seit {formatShort(d.since)} ({Math.round(d.ageDays/7)} Wo.)</span>}
          {d.atRisk&&<span style={{...s.tag(C.coral,C.coralP)}}>⚠ gefährdet</span>}
          <span style={{fontSize:9,color:C.textSoft}}>erkannt {TIER_META[d.identifiedTier]?.short} · {formatTitle(d.identifiedIn)} · {formatShort(d.identifiedAt)}</span>
          <span style={{marginLeft:'auto',display:'flex',gap:4}}>
            {agree&&d.status!=='vereinbart'&&d.status!=='erledigt'&&<button onClick={()=>upd({status:'vereinbart'})} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),padding:'2px 8px',fontSize:10}}>✓ vereinbaren</button>}
            {claim&&d.crossUnit&&d.status!=='vereinbart'&&d.status!=='erledigt'&&!((B.ressorts[d.toUnit]?.entscheide)||[]).some(e=>e.dependencyId===d.id)&&<button title="Legt bei der liefernden Einheit einen Beschlussbedarf an" onClick={()=>B.setRessorts(prev=>({...prev,[d.toUnit]:{...(prev[d.toUnit]||{}),entscheide:[...((prev[d.toUnit]||{}).entscheide||[]),{id:`e${Date.now()}`,text:`Zusage an ${d.fromUnit}: ${d.description||d.from.title}`,urgent:d.atRisk,itemId:d.toKind==='unit'?null:d.toId,dependencyId:d.id,since:B.todayISO,type:'zusage'}]}}))} style={{...s.btn(C.bg,C.coral,`1px solid ${C.coral}55`),padding:'2px 8px',fontSize:10}}>Zusage einfordern</button>}
            {d.effectiveTier>1&&d.active&&<button onClick={()=>upd({escalatedTo:d.effectiveTier-1,escalatedAt:B.todayISO})} style={{...s.btn(C.bg,C.navy,`1px solid ${C.navy}44`),padding:'2px 8px',fontSize:10}}>↑ eskalieren nach E{d.effectiveTier-1}</button>}
          </span>
        </div>
      )}
    </div>
  );
}

export function DepList({ list, empty = 'Keine Abhängigkeiten.', agree, claim }) {
  if (!list.length) return <div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>{empty}</div>;
  return <div>{list.map(d => <DepRow key={d.id} d={d} agree={agree} claim={claim}/>)}</div>;
}

// ══ ABHÄNGIGKEIT ERFASSEN ════════════════════════════════════════
export function DependencyDialog({ fromId, onClose }) {
  const B = useBoard();
  const from = B.A.idx.get(fromId);
  const [type, setType] = useState(from?.tier === 1 ? 'wirkt_auf' : 'liefert');
  const [toKind, setToKind] = useState('item');
  const [toId, setToId] = useState('');
  const [q, setQ] = useState('');
  const [neededBy, setNeededBy] = useState(addDays(B.todayISO, 28));
  const [description, setDescription] = useState('');
  const [fteDemand, setFte] = useState(1);
  const items = [...B.A.idx.values()].filter(x => x.id !== fromId && (!q || x.title.toLowerCase().includes(q.toLowerCase())));
  const groups = ['hf', 'ziel', 'teilstrategie', 'initiative', 'massnahme'].map(k => [k, items.filter(x => x.kind === k)]).filter(([, l]) => l.length);
  const toUnit = toKind === 'unit' ? toId : B.A.idx.get(toId)?.unitId;
  const valid = !!from && !!toId;
  const save = () => {
    if (!valid) return;
    B.setDeps(prev => [...prev, {
      id: nextDepId(prev), fromId, toId, toKind, type, identifiedTier: from.tier, identifiedIn: B.viewFormat, identifiedAt: B.todayISO,
      description, neededBy: neededBy || null, status: 'offen', ownerUnit: toUnit || null, ownerPerson: null, escalatedTo: null, escalatedAt: null, note: '',
      fteDemand: type === 'benoetigt_ressource' ? Number(fteDemand) || 0 : null, links: {},
    }]);
    onClose();
  };
  if (!from) return <div>Objekt nicht gefunden.</div>;
  return (
    <>
      <div style={{background:C.bg,borderRadius:8,padding:'8px 12px',marginBottom:12,fontSize:12}}>
        <strong>{KIND_ICON[from.kind]} {from.title}</strong> <UnitChip id={from.unitId}/> <TierChip tier={from.tier}/>
        <div style={{fontSize:10,color:C.textSoft,marginTop:3}}>Wird automatisch erfasst: Ebene {TIER_META[from.tier].short}, Format «{formatTitle(B.viewFormat)}», Datum {formatShort(B.todayISO)}.</div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Typ</label>
          <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}}>
            {Object.entries(DEP_TYPES).map(([k,t])=>(
              <div key={k} onClick={()=>setType(k)} style={{border:`2px solid ${type===k?C.teal:C.border}`,borderRadius:8,padding:'6px 8px',cursor:'pointer',background:type===k?C.tealP:C.bg}}>
                <div style={{fontSize:12,fontWeight:700}}>{t.icon} {t.label}</div><div style={{fontSize:9,color:C.textSoft}}>{t.long}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Ziel: von wem wird etwas gebraucht?</label>
          <div style={{display:'flex',gap:12,marginBottom:6,fontSize:12}}>
            <label><input type="radio" checked={toKind==='item'} onChange={()=>{setToKind('item');setToId('');}}/> Objekt der Kaskade</label>
            <label><input type="radio" checked={toKind==='unit'} onChange={()=>{setToKind('unit');setToId('');}}/> Einheit als Leistungserbringer</label>
          </div>
          {toKind==='item'?(<>
            <input style={{...inp,marginBottom:6}} placeholder="Suchen …" value={q} onChange={e=>setQ(e.target.value)}/>
            <select size={7} style={{...sel,height:150}} value={toId} onChange={e=>setToId(e.target.value)}>
              {groups.map(([k,l])=><optgroup key={k} label={KIND_LABEL[k]}>{l.map(x=><option key={x.id} value={x.id}>{x.title} ({x.unitId})</option>)}</optgroup>)}
            </select>
          </>):(
            <select style={sel} value={toId} onChange={e=>setToId(e.target.value)}>
              <option value="">— Einheit wählen —</option>
              {UNITS.map(u=><option key={u.id} value={u.id}>{u.id} · {u.name}</option>)}
            </select>
          )}
        </div>
        <div><label style={s.label}>Bis wann</label><input type="date" style={inp} value={neededBy||''} onChange={e=>setNeededBy(e.target.value)}/></div>
        {type==='benoetigt_ressource'
          ? <div><label style={s.label}>Bedarf (FTE)</label><input type="number" min="0" step="0.5" style={inp} value={fteDemand} onChange={e=>setFte(e.target.value)}/></div>
          : <div/>}
        <div style={{gridColumn:'1/-1'}}><label style={s.label}>Beschreibung</label><textarea style={{...inp,minHeight:50,resize:'vertical'}} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Was genau wird gebraucht?"/></div>
      </div>
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14,alignItems:'center'}}>
        {toUnit&&<span style={{fontSize:11,color:C.textSoft,marginRight:'auto'}}>Verantwortlich zu liefern: <UnitChip id={toUnit}/></span>}
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={save} disabled={!valid} style={{...s.btn(valid?C.teal:C.border),opacity:valid?1:.5}}>Abhängigkeit erfassen →</button>
      </div>
    </>
  );
}

// ══ WIRKUNGSKETTE «Was hängt daran?» ═════════════════════════════
export function DependentsTree({ itemId }) {
  const B = useBoard();
  const openItem = useOpenItem();
  const tree = dependentsTree(B.A, itemId);
  const Node = ({ n, depth }) => (
    <div>
      <div style={{display:'flex',gap:6,alignItems:'center',padding:'4px 0',paddingLeft:depth*18,fontSize:11,borderBottom:`1px dashed ${C.border}`}}>
        <span style={{color:C.textSoft}}>{depth?'└':''}</span>
        <TierChip tier={n.item.tier} small/>
        <ItemLabel side={n.item} onOpen={openItem}/>
        <span style={{fontSize:10,color:C.textMid}}>{DEP_TYPES[n.dep.type]?.icon} {DEP_TYPES[n.dep.type]?.label}</span>
        {n.dep.neededBy&&<span style={{marginLeft:'auto',fontSize:10,color:n.dep.atRisk?C.coral:C.textSoft}}>bis {formatShort(n.dep.neededBy)}</span>}
      </div>
      {n.children.map((c,i)=><Node key={i} n={c} depth={depth+1}/>)}
    </div>
  );
  if (!tree.length) return <div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Nichts hängt an diesem Objekt.</div>;
  return <div>{tree.map((n,i)=><Node key={i} n={n} depth={0}/>)}</div>;
}

// ══ ABHÄNGIGKEITEN AUF EINER KARTE (5.3) ═════════════════════════
export function ItemDepsSection({ itemId, initiativeId }) {
  const B = useBoard();
  const [tree, setTree] = useState(false);
  const out = B.A.list.filter(d => d.fromId === itemId);
  const inc = B.A.list.filter(d => d.toId === itemId && (d.toKind || 'item') === 'item');
  const hints = initiativeId ? B.A.list.filter(d => d.active && d.effectiveTier <= 2 && d.from.kind === 'initiative' && (d.fromId === initiativeId || d.toId === initiativeId)) : [];
  const it = B.A.idx.get(itemId);
  const delayed = B.A.delay.delayed.has(itemId);
  const affectedBy = B.A.delay.affected.get(itemId);
  return (
    <div style={{borderTop:`1px solid ${C.border}`,paddingTop:10,marginTop:10}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
        <div style={{fontSize:12,fontWeight:700,flex:1}}>🔗 Abhängigkeiten</div>
        <button onClick={()=>setTree(!tree)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 10px',fontSize:10}}>{tree?'Kette ausblenden':'Was hängt daran?'}</button>
        <button onClick={()=>B.setModal({ type:'newDep', fromId:itemId, back:B.modal })} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),padding:'3px 10px',fontSize:10}}>+ Abhängigkeit</button>
      </div>
      {delayed&&<div style={{background:C.coralP,border:`1px solid ${C.coral}55`,borderRadius:6,padding:'6px 10px',fontSize:11,color:C.coral,marginBottom:6}}>⏰ Dieses Objekt ist verzögert. Alle Abhängigen über «liefert» oder «blockiert» sind markiert.</div>}
      {affectedBy&&<div style={{background:C.amberP,border:`1px solid ${C.amber}55`,borderRadius:6,padding:'6px 10px',fontSize:11,color:C.amber,marginBottom:6}}>⚠ Betroffen von der Verzögerung «{B.A.idx.get(affectedBy)?.title}».</div>}
      {hints.length>0&&<div style={{background:C.blueP,borderRadius:6,padding:'6px 10px',fontSize:11,color:C.blue,marginBottom:6}}>↗ Die Initiative hat {hints.length} Einheiten-Abhängigkeit(en): {hints.map(h=>`${h.fromUnit} braucht von ${h.toUnit} (${DEP_TYPES[h.type]?.label})`).join('; ')}.</div>}
      <div style={{fontSize:10,fontWeight:700,color:C.textSoft,margin:'4px 0'}}>BRAUCHT VON ({out.length})</div>
      <DepList list={out} empty="Braucht nichts von anderen."/>
      <div style={{fontSize:10,fontWeight:700,color:C.textSoft,margin:'8px 0 4px'}}>WIRD GEBRAUCHT VON ({inc.length})</div>
      <DepList list={inc} empty="Niemand wartet auf dieses Objekt."/>
      {tree&&<div style={{marginTop:8,background:C.bg,borderRadius:8,padding:'8px 10px'}}><div style={{fontSize:10,fontWeight:700,color:C.textSoft,marginBottom:4}}>WIRKUNGSKETTE AB «{it?.title}»</div><DependentsTree itemId={itemId}/></div>}
    </div>
  );
}

// ══ AGENDAPUNKT ABHÄNGIGKEITEN (5.3 / 5.5 Punkt 4) ═══════════════
export function DepAgendaPanel({ format, unitFilter, compact, agreeAll }) {
  const B = useBoard();
  const blocks = agendaBlocks(B.A, format, unitFilter);
  const pairs = format === 'monthly' ? [...unitPairs(B.A, 'E2').values()].filter(p => !unitFilter || p.fromUnit === unitFilter || p.toUnit === unitFilter) : [];
  const agree = agreeAll || format === 'quarterly';
  return (
    <div>
      <div style={{fontSize:11,color:C.textSoft,marginBottom:8}}>{formatTitle(format)} trägt {blocks.tiers.map(t=>TIER_META[t].short).join(' und ')}{unitFilter?` · gefiltert auf ${unit(unitFilter).name}`:''}.</div>
      <div style={{display:'grid',gridTemplateColumns:compact?'1fr':'1fr 1fr',gap:12}}>
        <div><div style={{...s.caps,marginBottom:6}}>Neu auf dieser Ebene ({blocks.neu.length})</div><DepList list={blocks.neu} agree={agree} empty="Keine neuen Abhängigkeiten."/></div>
        <div><div style={{...s.caps,marginBottom:6}}>Von anderen Ebenen hereingetragen ({blocks.herein.length})</div><DepList list={blocks.herein} agree={agree} empty="Nichts hereingetragen."/></div>
      </div>
      {pairs.length>0&&(
        <div style={{marginTop:10}}>
          <div style={{...s.caps,marginBottom:6}}>Verdichtet auf E2: Einheiten-Abhängigkeiten</div>
          {pairs.map(p=><div key={`${p.fromUnit}${p.toUnit}`} style={{fontSize:12,padding:'5px 8px',background:C.bg,borderRadius:6,marginBottom:4}}>Einheit <strong>{p.fromUnit}</strong> braucht von Einheit <strong>{p.toUnit}</strong>: {pairSummary(p)}{p.next?`, nächste Fälligkeit ${formatShort(p.next)}`:''}{p.risk?` · ⚠ ${p.risk} gefährdet`:''}</div>)}
        </div>
      )}
      {format==='halfyear'&&<div style={{marginTop:10}}><div style={{...s.caps,marginBottom:6}}>Kapazitätskonflikte</div><CapacityConflicts/></div>}
    </div>
  );
}

// ══ KAPAZITÄT JE EINHEIT (8.1) ═══════════════════════════════════
function periodsAhead(todayISO, gran, n) {
  return Array.from({length:n},(_,i)=>gran==='month'?monthKey(addMonths(todayISO,i)):quarterLabel(addMonths(todayISO,3*i)));
}
const periodLabel = (p, gran) => gran === 'month' ? `${monthName(`${p}-01`).slice(0,3)} ${p.slice(2,4)}` : p;

export function CapacityConflicts() {
  const B = useBoard();
  const gran = B.rules.capPeriod;
  const S = { ...B.S, units:UNITS };
  const list = periodsAhead(B.todayISO, gran, 3).flatMap(p => UNITS.map(u => unitLoad(S, u.id, p, gran))).filter(l => l.over);
  if (!list.length) return <div style={{fontSize:11,color:C.textSoft}}>Keine Überlast in den nächsten Perioden.</div>;
  return <div>{list.map(l=><div key={l.unitId+l.period} style={{fontSize:12,padding:'5px 8px',background:C.coralP,borderRadius:6,marginBottom:4,color:C.coral}}><strong>{l.unitId} {periodLabel(l.period,gran)}:</strong> {fmtNum(l.total,1)} FTE Bedarf bei {l.capacity} FTE ({fmtNum(l.ownFte,1)} eigene, {fmtNum(l.othersFte,1)} für {[...new Set(l.forOthers.map(d=>B.A.list.find(x=>x.id===d.id)?.fromUnit))].join(', ')})</div>)}</div>;
}

export function UnitLoadPanel({ units, n = 3 }) {
  const B = useBoard();
  const [gran, setGran] = useState(B.rules.capPeriod || 'quarter');
  const [open, setOpen] = useState(null);
  const periods = periodsAhead(B.todayISO, gran, gran==='month'?4:n);
  const S = { ...B.S, units:UNITS };
  const list = (units || UNITS).filter(u => u.capacityFte > 0);
  const scaleMax = Math.max(1, ...list.flatMap(u => periods.map(p => { const l = unitLoad(S, u.id, p, gran); return Math.max(l.total, l.capacity); })));
  return (
    <div>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
        <SegTabs value={gran} onChange={setGran} size={11} tabs={[['quarter','Quartal'],['month','Monat']]}/>
        <span style={{fontSize:10,color:C.textSoft}}><span style={{display:'inline-block',width:10,height:10,background:C.teal,borderRadius:2}}/> eigene Massnahmen · <span style={{display:'inline-block',width:10,height:10,background:C.violet,borderRadius:2}}/> Leistungen für andere · | Kapazität (FTE)</span>
      </div>
      {list.map(u=>(
        <div key={u.id} style={{display:'grid',gridTemplateColumns:`130px repeat(${periods.length},1fr)`,gap:8,alignItems:'center',marginBottom:6}}>
          <div style={{fontSize:11,fontWeight:700,color:u.color}}>{u.id} · {u.capacityFte} FTE</div>
          {periods.map(p=>{
            const l = unitLoad(S, u.id, p, gran); const key = `${u.id}|${p}`;
            return (
              <div key={p} onClick={()=>setOpen(open===key?null:key)} title="Klick zeigt die Verursacher" style={{cursor:'pointer'}}>
                <div style={{position:'relative',height:16,background:C.bg,borderRadius:4,border:`1px solid ${l.over?C.coral:C.border}`,overflow:'hidden'}}>
                  <div style={{position:'absolute',left:0,top:0,bottom:0,width:`${l.ownFte/scaleMax*100}%`,background:l.over?`${C.coral}cc`:C.teal}}/>
                  <div style={{position:'absolute',left:`${l.ownFte/scaleMax*100}%`,top:0,bottom:0,width:`${l.othersFte/scaleMax*100}%`,background:l.over?C.coral:C.violet}}/>
                  <div style={{position:'absolute',left:`${l.capacity/scaleMax*100}%`,top:-2,bottom:-2,width:2,background:C.text}}/>
                </div>
                <div style={{fontSize:9,color:l.over?C.coral:C.textSoft,fontWeight:l.over?700:400}}>{periodLabel(p,gran)}: {fmtNum(l.total,1)}/{l.capacity}{l.over?' ⚠ Überlast':''}</div>
                {open===key&&(
                  <div style={{fontSize:10,background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:6,marginTop:3}}>
                    {l.own.map(c=><div key={c.id}>🔧 {c.title} · {fmtNum(c.fteDemand,1)}</div>)}
                    {l.forOthers.map(d=><div key={d.id} style={{color:C.violet}}>👥 für {B.A.list.find(x=>x.id===d.id)?.fromUnit}: {d.description||d.id} · {fmtNum(d.fteDemand,1)}</div>)}
                    {!l.own.length&&!l.forOthers.length&&<div style={{color:C.textSoft}}>Keine Belastung.</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ══ ABHÄNGIGKEITSMATRIX (5.5 Punkt 1) ════════════════════════════
export function DependencyMatrix({ initialMode = 'E1' }) {
  const B = useBoard();
  const [mode, setMode] = useState(initialMode);
  const [cell, setCell] = useState(null);
  const pairs = unitPairs(B.A, mode);
  const units = UNITS;
  const sel = cell ? pairs.get(cell) : null;
  return (
    <div>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
        <SegTabs value={mode} onChange={(m)=>{setMode(m);setCell(null);}} size={11} tabs={[['E1','Nur strategische (E1)'],['E2','Alle Einheiten-Abhängigkeiten (E2)']]}/>
        <span style={{fontSize:10,color:C.textSoft}}>Zeilen brauchen, Spalten liefern. Zelle: offen · gefährdet · nächste Fälligkeit.</span>
      </div>
      <div style={{overflowX:'auto'}}>
        <table style={{borderCollapse:'separate',borderSpacing:4,fontSize:11}}>
          <thead><tr><th style={{fontSize:9,color:C.textSoft,textAlign:'left'}}>braucht ↓ / liefert →</th>{units.map(u=><th key={u.id} style={{minWidth:110,color:u.color}}>{u.id}<div style={{fontSize:9,fontWeight:400,color:C.textSoft}}>{u.name}</div></th>)}</tr></thead>
          <tbody>{units.map(r=>(
            <tr key={r.id}>
              <th style={{textAlign:'left',color:r.color,paddingRight:8}}>{r.id}<div style={{fontSize:9,fontWeight:400,color:C.textSoft}}>{UNIT_KINDS[r.kind]}</div></th>
              {units.map(c=>{
                if (r.id===c.id) return <td key={c.id} style={{background:C.border,borderRadius:6}}/>;
                const e = pairs.get(`${r.id}>${c.id}`); const k = `${r.id}>${c.id}`;
                return (
                  <td key={c.id} onClick={()=>e&&setCell(cell===k?null:k)} style={{background:e?(e.risk?C.coralP:C.blueP):C.bg,border:`2px solid ${cell===k?C.text:'transparent'}`,borderRadius:6,padding:'6px 8px',textAlign:'center',cursor:e?'pointer':'default',minHeight:40}}>
                    {e?(<><div style={{fontSize:16,fontWeight:700,color:e.risk?C.coral:C.blue}}>{e.open}</div><div style={{fontSize:9,color:C.textMid}}>{e.risk?`${e.risk} gefährdet`:'–'}{e.next?` · ${formatShort(e.next).slice(0,6)}`:''}</div></>):<span style={{color:C.border}}>·</span>}
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {sel&&<div style={{marginTop:10}}><div style={{fontSize:12,fontWeight:700,marginBottom:6}}>Einheit {sel.fromUnit} braucht von Einheit {sel.toUnit}: {pairSummary(sel)}</div><DepList list={sel.deps}/></div>}
    </div>
  );
}

// ══ VIEW «ABHÄNGIGKEITEN» ════════════════════════════════════════
export function DepsView() {
  const B = useBoard();
  const [tier, setTier] = useState('alle');
  const [status, setStatus] = useState('aktiv');
  const [unitF, setUnitF] = useState(B.persp.unitId || 'alle');
  const list = B.A.list.filter(d => (status === 'alle' || (status === 'aktiv' ? d.active : d.status === status))
    && (tier === 'alle' || d.tiers.includes(Number(tier)))
    && (unitF === 'alle' || d.fromUnit === unitF || d.toUnit === unitF)).sort((a,b)=>a.effectiveTier-b.effectiveTier || String(a.neededBy||'9').localeCompare(String(b.neededBy||'9')));
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <div style={{fontSize:17,fontWeight:700,marginBottom:2}}>🔗 Abhängigkeiten</div>
      <div style={{fontSize:11,color:C.textMid,marginBottom:12}}>Identifiziert, wo sie entstehen; traktandiert, wo sie entschieden werden können.</div>
      <Panel title="Abhängigkeitsmatrix" sub="Einheiten als Zeilen (brauchen) und Spalten (liefern)" color={C.navy}><DependencyMatrix initialMode={B.persp.mode==='gl'?'E1':'E2'}/></Panel>
      <Panel title="Auslastung Einheiten" sub="Bedarf aus eigenen Massnahmen und Ressourcen-Abhängigkeiten anderer Einheiten"><UnitLoadPanel/></Panel>
      <Panel title={`Alle Abhängigkeiten (${list.length})`} right={<div style={{display:'flex',gap:6}}>
        <select style={{...sel,width:120,padding:'4px 6px',fontSize:11}} value={tier} onChange={e=>setTier(e.target.value)}><option value="alle">alle Ebenen</option>{[1,2,3].map(t=><option key={t} value={t}>sichtbar auf {TIER_META[t].short}</option>)}</select>
        <select style={{...sel,width:120,padding:'4px 6px',fontSize:11}} value={status} onChange={e=>setStatus(e.target.value)}><option value="aktiv">nicht erledigt</option><option value="alle">alle Status</option>{Object.entries(DEP_STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
        <select style={{...sel,width:110,padding:'4px 6px',fontSize:11}} value={unitF} onChange={e=>setUnitF(e.target.value)}><option value="alle">alle Einheiten</option>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select>
      </div>}>
        <DepList list={list}/>
      </Panel>
    </div>
  );
}

// ══ TEILSTRATEGIE (4.3) ══════════════════════════════════════════
export function useTsHelpers() {
  const B = useBoard();
  const upTs = (id, patch) => B.setTeilstrategien(prev => prev.map(t => t.id === id ? { ...t, ...(typeof patch === 'function' ? patch(t) : patch) } : t));
  return { upTs };
}

export const TS_STATUS = { entwurf:{ label:'Entwurf', color:C.amber }, abgestimmt:{ label:'abgestimmt', color:C.blue }, verabschiedet:{ label:'verabschiedet', color:C.green } };

export function TeilstrategieEditor({ ts }) {
  const B = useBoard();
  const openItem = useOpenItem();
  const { upTs } = useTsHelpers();
  const goals = B.goals;
  const inis = B.initiatives.filter(i => i.tsId === ts.id);
  const gaps = contributionGaps(ts, B.initiatives).map(c => c.goalId);
  const pa = pruefauftraege({ ...B.S, units:UNITS }, B.A).filter(p => p.unitId === ts.unitId);
  const unitItems = [...B.A.idx.values()].filter(x => x.unitId === ts.unitId && (x.kind === 'initiative' || x.kind === 'massnahme'));
  const nhOk = sustainabilityOk(ts, B.initiatives, B.cards);
  const setContrib = (i, patch) => upTs(ts.id, t => ({ contributions: t.contributions.map((c, j) => j === i ? { ...c, ...patch } : c) }));
  const setLinks = (depId, ids) => B.setDeps(prev => prev.map(d => d.id === depId ? { ...d, links:{ ...(d.links || {}), [ts.unitId]: ids } } : d));
  return (
    <div>
      <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:10,flexWrap:'wrap'}}>
        <div style={{fontSize:15,fontWeight:700}}>{KASKADE_META.teilstrategie.icon} Teilstrategie {unit(ts.unitId).name} {ts.year}</div>
        <select value={ts.status} onChange={e=>upTs(ts.id,{status:e.target.value, reviewedAt: e.target.value==='verabschiedet'?B.todayISO:ts.reviewedAt})} style={{...sel,width:150,padding:'4px 8px',fontWeight:700,color:TS_STATUS[ts.status]?.color}}>
          {Object.entries(TS_STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
        </select>
        {ts.reviewedAt&&<span style={{fontSize:10,color:C.textSoft}}>verabschiedet am {formatShort(ts.reviewedAt)}</span>}
        {B.rules.nachhaltigkeitRule&&<span style={{...s.tag(nhOk?C.green:C.coral,nhOk?C.greenP:C.coralP),fontSize:10}}>🌱 Nachhaltigkeit {nhOk?'erfüllt':'fehlt'}</span>}
      </div>
      {B.rules.nachhaltigkeitRule&&!nhOk&&<input placeholder="Begründung, falls kein Vorhaben mit Nachhaltigkeitsbezug" value={ts.nachhaltigkeitBegruendung||''} onChange={e=>upTs(ts.id,{nachhaltigkeitBegruendung:e.target.value})} style={{...inp,fontSize:11,marginBottom:10}}/>}
      {B.expectationFor?.(ts.unitId)&&<div style={{background:C.navyP,borderLeft:`3px solid ${C.navy}`,borderRadius:6,padding:'8px 12px',marginBottom:10,fontSize:12}}><strong>Erwartung der GL:</strong> {B.expectationFor(ts.unitId)}</div>}
      <label style={s.label}>Leitsatz der Einheit</label>
      <input style={{...inp,fontWeight:600,marginBottom:12}} value={ts.leitsatz} onChange={e=>upTs(ts.id,{leitsatz:e.target.value})} placeholder="Ein Satz: Stossrichtung der Einheit"/>

      <div style={{...s.caps,marginBottom:6}}>Beiträge zu Jahreszielen</div>
      {ts.contributions.map((c,i)=>{
        const g = goals.find(x=>x.id===c.goalId); const ci = inis.filter(x=>x.goalId===c.goalId);
        return (
          <div key={i} style={{border:`1px solid ${gaps.includes(c.goalId)?`${C.coral}88`:C.border}`,borderRadius:8,padding:8,marginBottom:6}}>
            <div style={{display:'grid',gridTemplateColumns:'260px 1fr 26px',gap:6,marginBottom:4}}>
              <select style={{...sel,fontSize:11,padding:'5px 6px'}} value={c.goalId} onChange={e=>setContrib(i,{goalId:e.target.value})}>{goals.map(x=><option key={x.id} value={x.id}>{hf(x.hf).short} · {x.text.slice(0,48)}</option>)}</select>
              <input style={{...inp,fontSize:11,padding:'5px 8px'}} value={c.contributionText} placeholder="Beitrag der Einheit" onChange={e=>setContrib(i,{contributionText:e.target.value})}/>
              <button style={xBtn} onClick={()=>upTs(ts.id,t=>({contributions:t.contributions.filter((_,j)=>j!==i)}))}>×</button>
            </div>
            <div style={{fontSize:10,color:C.textMid,display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
              {g&&<span>🏁 {g.text}</span>}
              {gaps.includes(c.goalId)?<span style={{...s.tag(C.coral,C.coralP)}}>nicht operationalisiert: keine Initiative</span>
                :ci.map(x=><span key={x.id} onClick={()=>openItem({kind:'initiative',id:x.id})} style={{...s.tag(C.blue,C.blueP),cursor:'pointer'}}>🚀 {x.title}</span>)}
            </div>
          </div>
        );
      })}
      <button onClick={()=>upTs(ts.id,t=>({contributions:[...t.contributions,{goalId:goals[0]?.id,contributionText:'',kpiId:null,target:null}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'3px 10px',fontSize:11,marginBottom:12}}>+ Beitrag</button>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
        <div>
          <div style={{...s.caps,marginBottom:6}}>Eigene Schwerpunkte (max. 3)</div>
          {(ts.ownPriorities||[]).map((p,i)=>(
            <div key={p.id} style={{display:'flex',gap:6,marginBottom:4}}>
              <input style={{...inp,fontSize:11,padding:'5px 8px'}} value={p.text} onChange={e=>upTs(ts.id,t=>({ownPriorities:t.ownPriorities.map((x,j)=>j===i?{...x,text:e.target.value}:x)}))}/>
              <button style={xBtn} onClick={()=>upTs(ts.id,t=>({ownPriorities:t.ownPriorities.filter((_,j)=>j!==i)}))}>×</button>
            </div>
          ))}
          <button disabled={(ts.ownPriorities||[]).length>=3} onClick={()=>upTs(ts.id,t=>({ownPriorities:[...(t.ownPriorities||[]),{id:`p${Date.now()}`,text:''}]}))} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'3px 10px',fontSize:11}}>{(ts.ownPriorities||[]).length>=3?'Maximal 3':'+ Schwerpunkt'}</button>
        </div>
        <div>
          <div style={{...s.caps,marginBottom:6}}>Ressourcenplan</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
            <div><label style={s.label}>FTE zugesagt</label><input type="number" step="0.5" style={inp} value={ts.resourcePlan?.fteCommitted??0} onChange={e=>upTs(ts.id,t=>({resourcePlan:{...t.resourcePlan,fteCommitted:Number(e.target.value)||0}}))}/></div>
            <div><label style={s.label}>Budget (kCHF)</label><input type="number" style={inp} value={ts.resourcePlan?.budget??0} onChange={e=>upTs(ts.id,t=>({resourcePlan:{...t.resourcePlan,budget:Number(e.target.value)||0}}))}/></div>
          </div>
          <div style={{fontSize:10,color:C.textSoft,marginTop:4}}>Verfügbare Kapazität der Einheit: {unit(ts.unitId).capacityFte} FTE</div>
        </div>
      </div>

      <div style={{...s.caps,margin:'14px 0 6px'}}>Prüfaufträge aus strategischen Abhängigkeiten ({pa.filter(p=>p.open).length} offen)</div>
      {pa.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine Prüfaufträge.</div>}
      {pa.map(p=>(
        <div key={p.dep.id} style={{border:`1px solid ${p.open?`${C.coral}88`:C.border}`,borderRadius:8,padding:8,marginBottom:6,background:p.open?C.coralP:C.surface}}>
          <div style={{fontSize:12}}><strong>{p.open?'Offen':'Bearbeitet'}:</strong> Strategische Abhängigkeit zu {KIND_LABEL[p.other.kind]} «{p.other.title}» ({DEP_TYPES[p.dep.type]?.label}). Welche Initiativen und Massnahmen sind betroffen?</div>
          <div style={{fontSize:10,color:C.textMid,margin:'3px 0 5px'}}>{p.dep.description}</div>
          <select multiple size={Math.min(6,unitItems.length)} value={p.links} onChange={e=>setLinks(p.dep.id,[...e.target.selectedOptions].map(o=>o.value))} style={{...sel,fontSize:11}}>
            {unitItems.map(x=><option key={x.id} value={x.id}>{KIND_ICON[x.kind]} {x.title}</option>)}
          </select>
          <div style={{fontSize:9,color:C.textSoft}}>Mehrfachauswahl mit Ctrl/Cmd.</div>
        </div>
      ))}
    </div>
  );
}

export function TeilstrategienOverview({ compact }) {
  const B = useBoard();
  const pa = pruefauftraege({ ...B.S, units:UNITS }, B.A);
  const rows = B.teilstrategien.slice().sort((a,b)=>UNITS.findIndex(u=>u.id===a.unitId)-UNITS.findIndex(u=>u.id===b.unitId));
  return (
    <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
      <thead><tr style={{background:C.bg}}>{['Einheit','Status','Leitsatz','Beiträge','nicht operationalisiert','Prüfaufträge offen',...(B.rules.nachhaltigkeitRule?['Nachhaltigkeit']:[]),''].map(h=><th key={h} style={{textAlign:'left',padding:'6px 8px',fontSize:10,color:C.textSoft}}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(t=>{
        const gaps = contributionGaps(t, B.initiatives).length; const open = pa.filter(p=>p.unitId===t.unitId&&p.open).length; const nh = sustainabilityOk(t, B.initiatives, B.cards);
        return (
          <tr key={t.id} style={{borderTop:`1px solid ${C.border}`}}>
            <td style={{padding:'6px 8px'}}><UnitChip id={t.unitId}/> {unit(t.unitId).name}</td>
            <td style={{padding:'6px 8px'}}><span style={s.tag(TS_STATUS[t.status]?.color,`${TS_STATUS[t.status]?.color}18`)}>{TS_STATUS[t.status]?.label}</span></td>
            <td style={{padding:'6px 8px',color:C.textMid,fontSize:11,maxWidth:compact?220:360}}>{t.leitsatz||'–'}</td>
            <td style={{padding:'6px 8px'}}>{t.contributions.length}</td>
            <td style={{padding:'6px 8px'}}>{gaps?<span style={s.tag(C.coral,C.coralP)}>{gaps} nicht operationalisiert</span>:'✓'}</td>
            <td style={{padding:'6px 8px'}}>{open?<span style={s.tag(C.coral,C.coralP)}>{open} offen</span>:'–'}</td>
            {B.rules.nachhaltigkeitRule&&<td style={{padding:'6px 8px'}}>{nh?<span style={s.tag(C.green,C.greenP)}>🌱 erfüllt</span>:<span style={s.tag(C.coral,C.coralP)}>🌱 fehlt</span>}</td>}
            <td style={{padding:'6px 8px'}}><button onClick={()=>{B.setUnitTab(t.unitId);B.setView('unit');}} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 8px',fontSize:10}}>Prüfen →</button></td>
          </tr>
        );
      })}</tbody>
    </table>
  );
}

// ══ VIEW «EINHEIT» ═══════════════════════════════════════════════
export function UnitView({ RessortSlot }) {
  const B = useBoard();
  const uid = B.unitTab || unitsL2()[0]?.id;
  const u = unit(uid);
  const ts = B.teilstrategien.find(t => t.unitId === uid && t.year === B.strategyYear) || B.teilstrategien.find(t => t.unitId === uid);
  const counts = unitDepCounts(B.A, uid);
  const out = B.A.list.filter(d => d.active && d.fromUnit === uid && d.crossUnit);
  const inc = B.A.list.filter(d => d.active && d.toUnit === uid && d.crossUnit);
  const createTs = () => B.setTeilstrategien(prev => [...prev, { id:`TS-${uid}-${B.strategyYear}`, unitId:uid, year:B.strategyYear, leitsatz:'', status:'entwurf', contributions:[], ownPriorities:[], resourcePlan:{ fteCommitted:0, budget:0 }, reviewedAt:null }]);
  return (
    <div style={{padding:'16px 24px',maxWidth:1280,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12,flexWrap:'wrap'}}>
        <div style={{fontSize:17,fontWeight:700}}>🧩 Einheit</div>
        <SegTabs value={uid} onChange={B.setUnitTab} tabs={UNITS.map(x=>[x.id,`${x.id} · ${x.name}`])} size={11}/>
      </div>
      <div style={{display:'flex',gap:10,marginBottom:12,flexWrap:'wrap',fontSize:12,alignItems:'center'}}>
        <span style={{...s.tag(u.color,`${u.color}18`),fontSize:11}}>{UNIT_KINDS[u.kind]} · Ebene {u.level===1?'E1':'E2'}</span>
        <span>Leitung: <strong>{u.lead}</strong> {person(u.lead).role}</span>
        <span>Kapazität: <strong>{u.capacityFte} FTE</strong></span>
        <span>Team: {personsOfUnit(uid).map(p=><span key={p.id} style={{marginRight:3,display:'inline-block'}}><PersonAvatar id={p.id} size={20}/></span>)}</span>
        <span>Abhängigkeiten nach aussen <strong>{counts.out}</strong> · von aussen <strong>{counts.in}</strong></span>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 420px',gap:14,alignItems:'start'}}>
        <Panel title="Teilstrategie" sub="Was bedeutet die Gesamtstrategie für uns, und welchen Beitrag leisten wir?" color={C.green}>
          {ts?<TeilstrategieEditor ts={ts}/>:<div><div style={{fontSize:12,color:C.textMid,marginBottom:8}}>Für diese Einheit gibt es noch keine Teilstrategie {B.strategyYear}.</div><button onClick={createTs} style={s.btn(C.green)}>Teilstrategie anlegen</button></div>}
        </Panel>
        <div>
          <Panel title="Auslastung der Einheit"><UnitLoadPanel units={[u]}/></Panel>
          <Panel title={`Braucht von anderen (${out.length})`}><DepList list={out} empty="Keine."/></Panel>
          <Panel title={`Wird von anderen gebraucht (${inc.length})`}><DepList list={inc} empty="Keine."/></Panel>
          {RessortSlot&&<RessortSlot unitId={uid}/>}
        </div>
      </div>
    </div>
  );
}

// ══ PRODUKT-PIPELINE (8.3) ═══════════════════════════════════════
export function GatePipeline() {
  const B = useBoard();
  const openItem = useOpenItem();
  const [showDone, setShowDone] = useState(false);
  const up = (id, patch) => B.setInitiatives(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i));
  const prods = B.initiatives.filter(i => i.kind === 'produkt');
  const pruef = B.initiatives.filter(i => i.kind === 'pruefung');
  const finished = (i) => i.gate === 'markt' && (i.postLaunchKpi?.periods || []).length >= 2;
  const addPeriod = (i, period, value) => up(i.id, { postLaunchKpi:{ ...(i.postLaunchKpi || { label:'KPI', target:0 }), periods:[...(i.postLaunchKpi?.periods || []), { period, value:Number(value) }] } });
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:`repeat(${GATES.length},1fr)`,gap:8}}>
        {GATES.map(g=>(
          <div key={g.id} style={{background:C.bg,borderRadius:8,padding:8,minHeight:120}}>
            <div style={{...s.caps,marginBottom:6,color:C.textMid}}>{g.label}</div>
            {prods.filter(i=>i.gate===g.id&&(showDone||!finished(i))).map(i=>{
              const k = i.postLaunchKpi; const per = k?.periods || [];
              return (
                <div key={i.id} style={{...s.card(unit(i.unitId).color),cursor:'default'}}>
                  <div onClick={()=>openItem({kind:'initiative',id:i.id})} style={{fontSize:11,fontWeight:600,cursor:'pointer'}}>{i.title}</div>
                  <div style={{display:'flex',gap:4,margin:'4px 0'}}><UnitChip id={i.unitId} small/><span style={{fontSize:9,color:C.textSoft}}>{hf(i.hf).short}</span></div>
                  <select value={i.gate} onChange={e=>up(i.id,{gate:e.target.value})} style={{...sel,padding:'2px 4px',fontSize:10}}>{GATES.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select>
                  {i.gate==='markt'&&k&&(
                    <div style={{fontSize:10,marginTop:4}}>
                      <div>{k.label}: Ziel {k.target}</div>
                      {per.map((p,j)=><div key={j} style={{color:C.textMid}}>{p.period}: {p.value}</div>)}
                      {per.length<2&&<PeriodAdder onAdd={(p,v)=>addPeriod(i,p,v)}/>}
                      {finished(i)&&<div style={{color:C.green,fontWeight:700}}>✓ 2 Perioden erfasst</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <label style={{fontSize:11,color:C.textMid,display:'flex',gap:6,marginTop:8}}><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> Initiativen im Markt mit zwei erfassten Perioden einblenden</label>
      <div style={{...s.caps,margin:'14px 0 6px'}}>Prüffelder</div>
      {pruef.length===0&&<div style={{fontSize:11,color:C.textSoft}}>Keine Prüffelder.</div>}
      {pruef.map(i=>(
        <div key={i.id} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 8px',background:C.bg,borderRadius:6,marginBottom:4,fontSize:12}}>
          <UnitChip id={i.unitId}/><span onClick={()=>openItem({kind:'initiative',id:i.id})} style={{flex:1,cursor:'pointer'}}>{i.title}</span>
          <select value={i.outcome||'offen'} onChange={e=>up(i.id,{outcome:e.target.value, ...(e.target.value==='beenden'?{status:'abgeschlossen',completed:B.todayISO}:{})})} style={{...sel,width:160,padding:'3px 6px',fontSize:11}}>
            <option value="offen">offen</option><option value="weiterverfolgen">weiterverfolgen</option><option value="beenden">beenden</option>
          </select>
        </div>
      ))}
    </div>
  );
}
function PeriodAdder({ onAdd }) {
  const [p, setP] = useState(''); const [v, setV] = useState('');
  return <div style={{display:'flex',gap:3,marginTop:3}}><input placeholder="Periode" value={p} onChange={e=>setP(e.target.value)} style={{...inp,padding:'2px 4px',fontSize:9}}/><input placeholder="Wert" type="number" value={v} onChange={e=>setV(e.target.value)} style={{...inp,padding:'2px 4px',fontSize:9,width:50}}/><button onClick={()=>{if(p&&v!==''){onAdd(p,v);setP('');setV('');}}} style={{...s.btn(C.teal),padding:'2px 6px',fontSize:9}}>+</button></div>;
}

// ══ CAPABILITY-HEATMAP (8.4) ═════════════════════════════════════
export function CapabilityHeatmap() {
  const B = useBoard();
  const th = B.rules.capThreshold || 2;
  const inis = B.initiatives.filter(i => i.status !== 'gestoppt');
  const cell = (capId, hfId) => {
    const l = inis.filter(i => (!hfId || i.hf === hfId)).flatMap(i => (i.capabilities || []).filter(c => c.capId === capId).map(c => ({ ...c, ini:i })));
    return { builds: l.filter(c => c.mode === 'builds'), uses: l.filter(c => c.mode === 'uses') };
  };
  const max = Math.max(1, ...CAPABILITIES.flatMap(c => HFS.map(h => { const x = cell(c.id, h.id); return x.builds.length + x.uses.length; })));
  return (
    <div style={{overflowX:'auto'}}>
      <table style={{borderCollapse:'separate',borderSpacing:3,fontSize:11}}>
        <thead><tr><th style={{textAlign:'left',fontSize:9,color:C.textSoft}}>Capability</th>{HFS.map(h=><th key={h.id} style={{color:h.color,minWidth:90}}>{h.short}</th>)}<th style={{fontSize:9,color:C.textSoft}}>gesamt</th></tr></thead>
        <tbody>{CAPABILITIES.map(c=>{
          const tot = cell(c.id); const flag = tot.uses.length >= th && tot.builds.length === 0;
          return (
            <tr key={c.id}>
              <td style={{paddingRight:8,fontWeight:600,color:flag?C.coral:C.text}}>{flag?'⚠ ':''}{c.name}</td>
              {HFS.map(h=>{ const x = cell(c.id, h.id); const n = x.builds.length + x.uses.length;
                return <td key={h.id} title={[...x.builds.map(b=>`baut: ${b.ini.title}`),...x.uses.map(u=>`nutzt: ${u.ini.title}`)].join('\n')} style={{textAlign:'center',padding:'5px 4px',borderRadius:5,background:n?`rgba(0,158,160,${0.12+0.5*n/max})`:C.bg,color:n?C.text:C.border}}>{n?`${x.builds.length}▲ ${x.uses.length}●`:'·'}</td>; })}
              <td style={{textAlign:'center',fontSize:10,color:flag?C.coral:C.textMid,fontWeight:flag?700:400}}>{tot.builds.length}▲ {tot.uses.length}●</td>
            </tr>
          );
        })}</tbody>
      </table>
      <div style={{fontSize:10,color:C.textSoft,marginTop:6}}>▲ Initiativen, die die Capability aufbauen · ● Initiativen, die sie nutzen. ⚠ = mindestens {th} nutzen sie, keine baut sie auf (Schwelle im Admin › Regeln).</div>
    </div>
  );
}

// ══ ENTSCHEIDUNGSREGISTER (8.6) ══════════════════════════════════
const PERIOD_DAYS = { weekly:7, monthly:31, quarterly:92, halfyear:183, annual:365 };
export const DECISION_KINDS = { entscheid:'Entscheid', kenntnisnahme:'Kenntnisnahme', vertagt:'vertagt' };

export function DecisionRegister() {
  const B = useBoard();
  const [f, setF] = useState({ format:'alle', tier:'alle', unit:B.persp.unitId || 'alle', status:'alle' });
  const up = (id, patch) => B.setDecisions(prev => prev.map(d => d.id === id ? { ...d, ...patch } : d));
  const overdue = (d) => d.status === 'offen' && (Date.parse(B.todayISO) - Date.parse(d.date)) / 86400000 > (PERIOD_DAYS[d.format] || 31);
  const list = B.decisions.filter(d => (f.format === 'alle' || d.format === f.format) && (f.tier === 'alle' || String(d.tier) === f.tier) && (f.unit === 'alle' || d.unitId === f.unit) && (f.status === 'alle' || d.status === f.status))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const fs = { ...sel, width:130, padding:'4px 6px', fontSize:11 };
  return (
    <div>
      <div style={{display:'flex',gap:6,marginBottom:10,flexWrap:'wrap',alignItems:'center'}}>
        <select style={fs} value={f.format} onChange={e=>setF({...f,format:e.target.value})}><option value="alle">alle Formate</option>{Object.keys(PERIOD_DAYS).map(k=><option key={k} value={k}>{formatTitle(k)}</option>)}</select>
        <select style={fs} value={f.tier} onChange={e=>setF({...f,tier:e.target.value})}><option value="alle">alle Ebenen</option>{[1,2,3].map(t=><option key={t} value={t}>{TIER_META[t].short}</option>)}</select>
        <select style={fs} value={f.unit} onChange={e=>setF({...f,unit:e.target.value})}><option value="alle">alle Einheiten</option>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select>
        <select style={fs} value={f.status} onChange={e=>setF({...f,status:e.target.value})}><option value="alle">alle Status</option><option value="offen">offen</option><option value="umgesetzt">umgesetzt</option></select>
        <span style={{fontSize:11,color:C.coral,marginLeft:'auto'}}>{B.decisions.filter(overdue).length} seit mehr als einer Periode offen</span>
      </div>
      {list.length===0&&<div style={{...s.section,padding:20,textAlign:'center',color:C.textSoft}}>Keine Einträge.</div>}
      {list.map(d=>{
        const m = FORMAT_META[d.format] || FORMAT_META.monthly;
        return (
          <div key={d.id} style={{...s.section,padding:'8px 12px',marginBottom:6,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',borderLeft:`3px solid ${overdue(d)?C.coral:m.color}`}}>
            <span style={s.tag(m.color,`${m.color}20`)}>{m.icon} {formatTitle(d.format)}</span>
            <TierChip tier={d.tier}/><UnitChip id={d.unitId}/>
            <span style={{fontSize:10,color:C.textSoft}}>{formatShort(d.date)}</span>
            <span style={{flex:1,fontSize:12,fontWeight:600,minWidth:200}}>{d.text}</span>
            <span style={s.tag(C.slate,C.slateP)}>{DECISION_KINDS[d.kind]}</span>
            {d.dependencyId&&<span style={{fontSize:10,color:C.textSoft}}>🔗 {d.dependencyId}</span>}
            {d.owner&&<span style={{fontSize:10}}>👤 {d.owner}</span>}
            {d.dueDate&&<span style={{fontSize:10,color:C.textSoft}}>fällig {formatShort(d.dueDate)}</span>}
            {overdue(d)&&<span style={s.tag(C.coral,C.coralP)}>offen seit über einer Periode</span>}
            <select value={d.status} onChange={e=>up(d.id,{status:e.target.value})} style={{...sel,width:110,padding:'3px 6px',fontSize:10}}><option value="offen">offen</option><option value="umgesetzt">umgesetzt</option></select>
          </div>
        );
      })}
    </div>
  );
}

// Abschluss eines Formats: Entscheidungsbedarf → Register (8.6)
export function DecisionCapture({ format, onClose }) {
  const B = useBoard();
  const scope = (format === 'monthly' || format === 'weekly') && B.persp.unitId ? [B.persp.unitId] : UNITS.map(u => u.id);
  const cand = scope.flatMap(uid => ((B.ressorts[uid] || {}).entscheide || []).map(e => ({ ...e, unitId:uid })));
  const [rows, setRows] = useState(() => Object.fromEntries(cand.map(c => [c.id, { take:true, kind: /^zur kenntnis/i.test(c.text) ? 'kenntnisnahme' : 'entscheid', owner:unit(c.unitId).lead || '', dueDate:'' }])));
  const [extra, setExtra] = useState({ text:'', unitId:scope[0], kind:'entscheid' });
  const tier = (FORMAT_TIERS[format] || [2])[0];
  const save = () => {
    const take = cand.filter(c => rows[c.id]?.take);
    const add = take.map((c, i) => ({ id:`dec${Date.now()}${i}`, date:B.todayISO, format, tier, unitId:c.unitId, itemId:c.itemId || null, dependencyId:c.dependencyId || null, text:c.text, kind:rows[c.id].kind, owner:rows[c.id].owner, dueDate:rows[c.id].dueDate || null, status: rows[c.id].kind === 'kenntnisnahme' ? 'umgesetzt' : 'offen' }));
    if (extra.text.trim()) add.push({ id:`dec${Date.now()}x`, date:B.todayISO, format, tier, unitId:extra.unitId, itemId:null, dependencyId:null, text:extra.text.trim(), kind:extra.kind, owner:'', dueDate:null, status:'offen' });
    B.setDecisions(prev => [...prev, ...add]);
    const takenIds = new Set(take.map(c => c.id));
    B.setRessorts(prev => Object.fromEntries(Object.entries(prev).map(([u, r]) => [u, { ...r, entscheide:(r.entscheide || []).filter(e => !takenIds.has(e.id)) }])));
    const depDone = new Set(add.filter(d => d.dependencyId && d.kind === 'entscheid').map(d => d.dependencyId));
    if (depDone.size) B.setDeps(prev => prev.map(d => depDone.has(d.id) ? { ...d, status:'erledigt' } : d));
    onClose();
  };
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:10}}>Abschluss {formatTitle(format)}: Entscheidungsbedarf aus den Ressort-Updates {scope.length===1?`von ${scope[0]} `:''}ins Register übernehmen. Ein Entscheid zu einer Abhängigkeit «benötigt Entscheid» setzt diese auf erledigt.</p>
      {cand.length===0&&<div style={{fontSize:12,color:C.textSoft,marginBottom:8}}>Kein offener Entscheidungsbedarf.</div>}
      {cand.map(c=>(
        <div key={c.id} style={{display:'grid',gridTemplateColumns:'24px 50px 1fr 140px 90px 130px',gap:6,alignItems:'center',marginBottom:6,fontSize:12}}>
          <input type="checkbox" checked={!!rows[c.id]?.take} onChange={e=>setRows(r=>({...r,[c.id]:{...r[c.id],take:e.target.checked}}))}/>
          <UnitChip id={c.unitId}/>
          <span>{c.urgent?'⚡ ':''}{c.text}{c.dependencyId&&<span style={{fontSize:10,color:C.textSoft}}> · 🔗 {c.dependencyId}</span>}</span>
          <select value={rows[c.id]?.kind} onChange={e=>setRows(r=>({...r,[c.id]:{...r[c.id],kind:e.target.value}}))} style={{...sel,padding:'4px 6px',fontSize:11}}>{Object.entries(DECISION_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
          <input value={rows[c.id]?.owner} onChange={e=>setRows(r=>({...r,[c.id]:{...r[c.id],owner:e.target.value}}))} placeholder="Wer" style={{...inp,padding:'4px 6px',fontSize:11}}/>
          <input type="date" value={rows[c.id]?.dueDate} onChange={e=>setRows(r=>({...r,[c.id]:{...r[c.id],dueDate:e.target.value}}))} style={{...inp,padding:'4px 6px',fontSize:11}}/>
        </div>
      ))}
      <div style={{display:'grid',gridTemplateColumns:'80px 1fr 140px',gap:6,marginTop:10}}>
        <select value={extra.unitId} onChange={e=>setExtra({...extra,unitId:e.target.value})} style={{...sel,padding:'4px 6px',fontSize:11}}>{UNITS.map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select>
        <input value={extra.text} onChange={e=>setExtra({...extra,text:e.target.value})} placeholder="Weiterer Entscheid aus dem Treffen" style={{...inp,padding:'4px 8px',fontSize:12}}/>
        <select value={extra.kind} onChange={e=>setExtra({...extra,kind:e.target.value})} style={{...sel,padding:'4px 6px',fontSize:11}}>{Object.entries(DECISION_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={save} style={s.btn(C.teal)}>Ins Register übernehmen →</button>
      </div>
    </>
  );
}

// ══ RESSORT-UPDATE JE EINHEIT (7) ════════════════════════════════
export function RessortUnitCard({ unitId }) {
  const B = useBoard();
  const openItem = useOpenItem();
  const u = unit(unitId);
  const r = B.ressorts[unitId] || { status:'amber', highlights:'', risiken:'', entscheide:[], dismissed:[] };
  const [edit, setEdit] = useState(false);
  const up = (patch) => B.setRessorts(prev => ({ ...prev, [unitId]: { period:B.todayISO.slice(0,7), entscheide:[], dismissed:[], ...(prev[unitId] || {}), ...patch } }));
  const counts = unitDepCounts(B.A, unitId);
  const dSug = (decisionSuggestions(B.A)[unitId] || []).filter(x => !(r.entscheide || []).some(e => e.dependencyId === x.dependencyId) && !(r.dismissed || []).includes(x.id) && !B.decisions.some(d => d.dependencyId === x.dependencyId));
  const rSug = (riskSuggestions({ ...B.S, units:UNITS }, B.A)[unitId] || []).filter(x => !(r.dismissed || []).includes(x.id) && !(r.risiken || '').includes(x.text));
  const AM = { green:{ bg:'#EAF3DE', color:'#3B6D11', label:'auf Kurs' }, amber:{ bg:'#FAEEDA', color:'#854F0B', label:'im Blick' }, red:{ bg:'#FCEBEB', color:'#A32D2D', label:'kritisch' } };
  const tc = AM[r.status] || AM.amber;
  const ta = { ...inp, fontSize:11, minHeight:48, resize:'vertical' };
  return (
    <div style={{...s.section,marginBottom:12}}>
      <div style={{padding:'9px 14px',display:'flex',alignItems:'center',gap:8,borderBottom:`1px solid ${C.border}`,background:`${u.color}0D`}}>
        <UnitChip id={unitId}/>
        <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600}}>{u.name}</div><div style={{fontSize:10,color:C.textSoft}}>Ressort-Update an die GL · {monthName(`${(r.period||B.todayISO.slice(0,7))}-01`)} · Leitung {u.lead}</div></div>
        <span title="offene Abhängigkeiten nach aussen / von aussen" style={{fontSize:10,color:C.textMid}}>🔗 ↗{counts.out} ↙{counts.in}</span>
        {edit?<select value={r.status} onChange={e=>up({status:e.target.value})} style={{...sel,width:110,padding:'3px 6px',fontSize:11}}>{Object.entries(AM).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
          :<span style={{fontSize:11,padding:'2px 8px',borderRadius:20,background:tc.bg,color:tc.color}}>{tc.label}</span>}
        <button onClick={()=>setEdit(!edit)} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'3px 8px',fontSize:9}}>{edit?'✓':'✏'}</button>
      </div>
      <div style={{padding:'10px 14px'}}>
        {[['highlights','📋 Highlights'],['risiken','⚠️ Risiken / Blocker']].map(([k,l])=>(
          <div key={k} style={{marginBottom:8}}>
            <div style={{...s.caps,marginBottom:3}}>{l}</div>
            {edit?<textarea style={ta} value={r[k]||''} onChange={e=>up({[k]:e.target.value})}/>:<div style={{fontSize:12,lineHeight:1.5,whiteSpace:'pre-wrap'}}>{r[k]||'–'}</div>}
            {k==='risiken'&&rSug.map(x=>(
              <div key={x.id} style={{display:'flex',gap:6,alignItems:'center',background:C.amberP,borderRadius:6,padding:'4px 8px',marginTop:4,fontSize:11}}>
                <span style={{flex:1}}>💡 Vorschlag aus der Wirkungskette: {x.text}</span>
                <button onClick={()=>up({risiken:`${r.risiken?`${r.risiken}\n`:''}${x.text}`})} style={{...s.btn(C.amber),padding:'2px 8px',fontSize:10}}>Bestätigen</button>
                <button onClick={()=>up({dismissed:[...(r.dismissed||[]),x.id]})} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'2px 8px',fontSize:10}}>Verwerfen</button>
              </div>
            ))}
          </div>
        ))}
        <div style={{...s.caps,marginBottom:4}}>📌 Entscheidungsbedarf</div>
        {(r.entscheide||[]).length===0&&<div style={{fontSize:11,color:C.textSoft}}>–</div>}
        {(r.entscheide||[]).map((e,i)=>(
          <div key={e.id} style={{display:'flex',gap:6,alignItems:'center',marginBottom:4}}>
            {edit?<><input style={{...inp,fontSize:11,padding:'4px 8px'}} value={e.text} onChange={ev=>up({entscheide:r.entscheide.map((x,j)=>j===i?{...x,text:ev.target.value}:x)})}/>
              <label style={{fontSize:10,whiteSpace:'nowrap'}}><input type="checkbox" checked={!!e.urgent} onChange={ev=>up({entscheide:r.entscheide.map((x,j)=>j===i?{...x,urgent:ev.target.checked}:x)})}/> dringend</label>
              <button style={xBtn} onClick={()=>up({entscheide:r.entscheide.filter((_,j)=>j!==i)})}>×</button></>
            :<span style={{fontSize:11,padding:'3px 10px',borderRadius:20,background:e.urgent?'#FCEBEB':'#EAF3DE',color:e.urgent?'#A32D2D':'#3B6D11'}}>{e.urgent?'⚡ Dringend: ':''}{e.text}{e.dependencyId?<span style={{opacity:.7}}> · 🔗 {e.dependencyId}</span>:''}{e.itemId?<span onClick={()=>openItem(B.A.idx.get(e.itemId))} style={{opacity:.7,cursor:'pointer'}}> · {B.A.idx.get(e.itemId)?.title?.slice(0,30)}</span>:''}</span>}
          </div>
        ))}
        {edit&&<button onClick={()=>up({entscheide:[...(r.entscheide||[]),{id:`e${Date.now()}`,text:'',urgent:false,itemId:null,dependencyId:null}]})} style={{...s.btn(C.bg,C.textMid,`1px dashed ${C.border}`),padding:'2px 8px',fontSize:10}}>+ Entscheidungsbedarf</button>}
        {dSug.map(x=>(
          <div key={x.id} style={{display:'flex',gap:6,alignItems:'center',background:C.blueP,borderRadius:6,padding:'4px 8px',marginTop:4,fontSize:11}}>
            <span style={{flex:1}}>💡 Vorschlag aus Abhängigkeit {x.dependencyId}: {x.text}</span>
            <button onClick={()=>up({entscheide:[...(r.entscheide||[]),{id:`e${Date.now()}`,text:x.text,urgent:!!x.urgent,itemId:x.itemId,dependencyId:x.dependencyId}]})} style={{...s.btn(C.blue),padding:'2px 8px',fontSize:10}}>Übernehmen</button>
            <button onClick={()=>up({dismissed:[...(r.dismissed||[]),x.id]})} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'2px 8px',fontSize:10}}>Verwerfen</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ══ PERSPEKTIVE (4.4) ════════════════════════════════════════════
export function PerspectiveSelect({ value, onChange }) {
  return (
    <select value={value} onChange={e=>onChange(e.target.value)} title="Perspektive: Filter, keine Berechtigung" style={{...sel,width:190,padding:'5px 8px',fontSize:11,fontWeight:700}}>
      <option value="gl">👁 Geschäftsleitung</option>
      {unitsL2().map(u=><option key={u.id} value={`unit:${u.id}`}>👁 Einheit: {u.name}</option>)}
      <option value="op">👁 Operativ</option>
    </select>
  );
}

// ══ NICHT HERUNTERGEBROCHEN (4.3) ════════════════════════════════
export function GoalBreakdownBadge({ goalId }) {
  const B = useBoard();
  const units = B.teilstrategien.filter(t => (t.contributions || []).some(c => c.goalId === goalId)).map(t => t.unitId);
  if (!units.length) return <span style={{...s.tag(C.coral,C.coralP),fontSize:9}}>nicht heruntergebrochen</span>;
  return <span style={{display:'inline-flex',gap:2}}>{units.map(u=><UnitChip key={u} id={u} small/>)}</span>;
}

