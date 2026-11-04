import { useState, useEffect } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend } from "recharts";

// ══ DESIGN TOKENS ═══════════════════════════════════════════════
const C = {
  teal:'#009EA0', tealD:'#007A7C', tealP:'#E6F5F5', tealM:'#B3DFDF',
  coral:'#D95F2B', coralP:'#FDF0EA',
  blue:'#2E6BBF', blueP:'#EBF1FA',
  amber:'#C47D0A', amberP:'#FDF5E6',
  violet:'#6B4CB5', violetP:'#F0ECFA',
  green:'#2E8B57', greenP:'#EAF5EF',
  slate:'#546E7A', slateP:'#ECEFF1',
  bg:'#F4F6F9', surface:'#FFFFFF', border:'#DCE1EA',
  text:'#1C2B3A', textMid:'#4A5A6A', textSoft:'#8A9AAA',
};

// ══ KASKADE EBENEN ════════════════════════════════════════════════
// Ebene 1: Handlungsfeld  (>1 Jahr)       → Quarterly
// Ebene 2: Initiative     (3-12 Monate)   → Quarterly
// Ebene 3: Massnahme      (5-20 Tage)     → Monthly (Kanban)
// Ebene 4: Aktivität      (1-10 Tage)     → Weekly

const KASKADE_META = {
  hf:         { ebene:1, label:'Handlungsfeld', color:C.teal,   horizon:'>1 Jahr',    ort:'Quartals-Workshop', icon:'🎯' },
  initiative: { ebene:2, label:'Initiative',    color:C.blue,   horizon:'3–12 Monate',ort:'Quartals-Workshop', icon:'🚀' },
  massnahme:  { ebene:3, label:'Massnahme',     color:C.amber,  horizon:'5–20 Tage',  ort:'Monatstreffen',     icon:'🔧' },
  aktivitaet: { ebene:4, label:'Aktivität',     color:C.violet, horizon:'1–10 Tage',  ort:'Wochenrunde',       icon:'✅' },
};

// ══ SWIMLANE DEFINITIONS ══════════════════════════════════════════
const SWIMLANES = [
  { id:'gemeinsam',        label:'Gemeinsame Themen',  sublabel:'Geteilte Verantwortung · Gemeinsame Entscheidung · Gesamtgremium', color:C.teal,  pale:C.tealP,  icon:'🤝', capacityKey:'gemeinsam',        maxPct:80,   wip:3 },
  { id:'vv',               label:'GL-Entscheidungen',  sublabel:'Geschäftsleitung · Gesamtverantwortung · Endentscheid bei GL', color:C.amber, pale:C.amberP, icon:'⭐', capacityKey:'vv',               maxPct:null, wip:2 },
  { id:'bereichsspezifisch',label:'Bereichsthemen',    sublabel:'Fachverantwortung im Bereich · GL informiert oder mitentscheidend', color:C.blue,  pale:C.blueP,  icon:'ℹ️', capacityKey:'bereichsspezifisch',maxPct:20,  wip:3 },
];

// ══ MASTER DATA ═══════════════════════════════════════════════════
const PERSONS = [
  { id:'GL', role:'Geschäftsleitung',        area:'Strategie · Finanzen · Gesamtverantwortung · Markt',        color:C.teal,  mod:true },
  { id:'MV', role:'Marketing & Vertrieb',    area:'Kundengewinnung · Kommunikation · Marktentwicklung',        color:C.blue },
  { id:'OP', role:'Operations & Qualität',   area:'Leistungserbringung · Prozesse · Qualitätssicherung',       color:C.coral },
  { id:'PE', role:'Personal & Entwicklung',  area:'HR · Führungskultur · Kompetenzentwicklung · Talente',      color:C.amber },
];

const HFS = [
  { id:'HF1', label:'HF 1 · Markt & Kundenwachstum',       color:C.teal,   pale:C.tealP  },
  { id:'HF2', label:'HF 2 · Operative Exzellenz',           color:C.blue,   pale:C.blueP  },
  { id:'HF3', label:'HF 3 · Talente & Führungskultur',      color:C.amber,  pale:C.amberP },
  { id:'HF4', label:'HF 4 · Digitalisierung & Innovation',  color:C.coral,  pale:C.coralP },
  { id:'HF5', label:'HF 5 · Finanzkraft & Nachhaltigkeit',  color:C.violet, pale:C.violetP},
];

const COLS = [
  { id:'analyse',     label:'In Analyse',      color:C.violet, wip:3    },
  { id:'geplant',     label:'Geplant',          color:C.blue,   wip:3    },
  { id:'bearbeitung', label:'In Bearbeitung',   color:C.teal,   wip:3    },
  { id:'qualitaet',   label:'Qualitätscheck',   color:C.amber,  wip:3    },
  { id:'retro',       label:'Retrospektive',    color:C.coral,  wip:3    },
  { id:'done',        label:'Abgeschlossen ✓',  color:C.green,  wip:null },
];
const COL_NEXT = { analyse:'geplant', geplant:'bearbeitung', bearbeitung:'qualitaet', qualitaet:'retro', retro:'done' };

const AKT_STATUS = [
  { id:'offen',     label:'Offen',       color:C.textSoft, bg:C.bg },
  { id:'in-arbeit', label:'In Arbeit',   color:C.blue,     bg:C.blueP },
  { id:'done',      label:'Erledigt ✓',  color:C.green,    bg:C.greenP },
];

const Q_ITEMS = [
  { id:'understood',    label:'Inhalte verstanden & akzeptiert' },
  { id:'documented',    label:'Ergebnisse vollständig dokumentiert' },
  { id:'decision',      label:'Entscheidung / Beschluss festgehalten' },
  { id:'delegation',    label:'Delegationsauftrag klar formuliert' },
  { id:'nextSteps',     label:'Nächste Schritte konkret definiert' },
  { id:'risks',         label:'Risiken identifiziert & adressiert' },
  { id:'communication', label:'Kommunikation an Betroffene geklärt' },
];

const INI_STATUS = [
  { id:'idee',        label:'Idee',          color:C.violet },
  { id:'geplant',     label:'Geplant',        color:C.blue   },
  { id:'aktiv',       label:'Aktiv',          color:C.teal   },
  { id:'abgeschlossen',label:'Abgeschlossen', color:C.green  },
  { id:'pausiert',    label:'Pausiert',       color:C.slate  },
];

const MOTTO = '«Gemeinsame Verantwortung für das Ganze leben»';

// ══ CAPACITY DEFAULTS ════════════════════════════════════════════
const INIT_CAPACITY = {
  april: {
    GL: { totalDays:20, intern:40, bereichsspezifisch:5,  gemeinsam:45, vv:10 },
    MV: { totalDays:20, intern:65, bereichsspezifisch:15, gemeinsam:20, vv:0  },
    OP: { totalDays:16, intern:60, bereichsspezifisch:10, gemeinsam:30, vv:0  },
    PE: { totalDays:20, intern:55, bereichsspezifisch:15, gemeinsam:25, vv:5  },
  },
  mai: {
    GL: { totalDays:10, intern:40, bereichsspezifisch:5,  gemeinsam:45, vv:10 },
    MV: { totalDays:20, intern:65, bereichsspezifisch:15, gemeinsam:20, vv:0  },
    OP: { totalDays:14, intern:60, bereichsspezifisch:10, gemeinsam:30, vv:0  },
    PE: { totalDays:14, intern:55, bereichsspezifisch:15, gemeinsam:25, vv:5  },
  },
};

// ══ INITIATIVEN (Ebene 2) ═════════════════════════════════════════
const INIT_INITIATIVES = [
  { id:'ini1', hf:'HF1', title:'Kundensegmentierung & Zielgruppenmodell',  desc:'Neues Zielgruppenmodell entwickeln und Vertriebsstrategie darauf ausrichten.',          owner:'MV', status:'aktiv',  from:'2025-01', to:'2025-09', ergebnis:'Validiertes Segmentierungsmodell, neue Vertriebsansätze', created:'2025-01-15', completed:null },
  { id:'ini2', hf:'HF2', title:'Kernprozesse & Qualitätsstandards',        desc:'Leistungsprozesse visualisieren, Qualitätsvorgaben definieren und verankern.',           owner:'OP', status:'aktiv',  from:'2025-01', to:'2025-06', ergebnis:'Prozesslandkarte, Qualitätshandbuch v1',                  created:'2025-01-15', completed:null },
  { id:'ini3', hf:'HF3', title:'Führungskräfteentwicklung & Kultur',       desc:'Feedback-Kultur stärken, Onboarding verbessern, Führungsprinzipien operationalisieren.', owner:'GL', status:'aktiv',  from:'2025-01', to:'2025-12', ergebnis:'Führungsleitbild, Onboarding v2, Feedback-System',         created:'2025-01-15', completed:null },
  { id:'ini4', hf:'HF4', title:'Digitale Arbeitsplattform 2025',           desc:'CRM, Projekttool und KPI-Dashboard als strategische Grundinfrastruktur aufbauen.',       owner:'GL', status:'aktiv',  from:'2025-01', to:'2025-09', ergebnis:'CRM live, Projekttool eingeführt, Dashboard stabil',       created:'2025-01-15', completed:null },
  { id:'ini5', hf:'HF5', title:'Liquidität & Finanzsteuerung',             desc:'Cashflow-Planung professionalisieren, Eigenkapitalquote optimieren.',                   owner:'GL', status:'aktiv',  from:'2025-02', to:'2025-06', ergebnis:'Monatliches Finanz-Reporting, Liquiditätsplanung 18 Mon.',  created:'2025-02-01', completed:null },
];

const INIT_CARDS = [
  {
    id:'c1', title:'Kundensegmentierung neu definieren', hf:'HF1', initiativeId:'ini1',
    owner:'MV', prio:'wichtig', swimlane:'gemeinsam', col:'analyse', effort:3,
    desc:'Analyse & neues Zielgruppenmodell erarbeiten',
    aktivitaeten:[
      { id:'a1', title:'Bestehende Kundendaten auswerten',    owner:'MV', col:'in-arbeit', effort:1 },
      { id:'a2', title:'Benchmarking Wettbewerb durchführen', owner:'GL', col:'offen',     effort:1 },
      { id:'a3', title:'Segmentierungsmodell entwerfen',      owner:'MV', col:'offen',     effort:1 },
    ],
    qChecks:{}, retro:null, log:[{date:'2025-03-15',action:'Erstellt',by:'GL'}], created:'2025-03-15', completed:null,
  },
  {
    id:'c2', title:'CRM-Anforderungen strukturieren', hf:'HF4', initiativeId:'ini4',
    owner:'GL', prio:'wichtig', swimlane:'bereichsspezifisch', col:'analyse', effort:2,
    desc:'Anforderungsdefinition CRM — Basis für Evaluation',
    aktivitaeten:[
      { id:'a4', title:'Use-Case-Liste erstellen',       owner:'GL', col:'offen', effort:0.5 },
      { id:'a5', title:'Stakeholder-Interviews MV/OP',   owner:'GL', col:'offen', effort:0.5 },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-15', completed:null,
  },
  {
    id:'c3', title:'Prozesslandkarte Stufe 1', hf:'HF2', initiativeId:'ini2',
    owner:'OP', prio:'mittel', swimlane:'bereichsspezifisch', col:'geplant', effort:2,
    desc:'Visualisierung der Kernleistungsprozesse Level 1',
    aktivitaeten:[
      { id:'a6', title:'Prozess-Interviews durchführen', owner:'OP', col:'offen', effort:1 },
      { id:'a7', title:'Visualisierung erstellen',       owner:'OP', col:'offen', effort:1 },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-10', completed:null,
  },
  {
    id:'c4', title:'Feedback-Runden Führungskräfte planen', hf:'HF3', initiativeId:'ini3',
    owner:'GL', prio:'mittel', swimlane:'gemeinsam', col:'geplant', effort:1,
    desc:'Konzept und Terminplanung für strukturierte Feedback-Runden',
    aktivitaeten:[
      { id:'a8', title:'Konzept Feedback-Runden erstellen', owner:'PE', col:'offen', effort:0.5 },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-10', completed:null,
  },
  {
    id:'c5', title:'Jahresstrategie: Kundenpräsentation', hf:'HF1', initiativeId:'ini1',
    owner:'GL', prio:'wichtig', swimlane:'vv', col:'bearbeitung', effort:3,
    desc:'Strategische Positionierung für Schlüsselkunden aufbereiten',
    aktivitaeten:[
      { id:'a9',  title:'Struktur & Storyline entwickeln', owner:'GL', col:'done',     effort:0.5 },
      { id:'a10', title:'Präsentation erstellen',          owner:'MV', col:'in-arbeit',effort:1   },
      { id:'a11', title:'Review durch GL',                 owner:'GL', col:'offen',    effort:0.5 },
      { id:'a12', title:'Finalisierung & Versand',         owner:'MV', col:'offen',    effort:0.5 },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-12', completed:null,
  },
  {
    id:'c6', title:'Onboarding-Leitfaden v2', hf:'HF3', initiativeId:'ini3',
    owner:'PE', prio:'wichtig', swimlane:'bereichsspezifisch', col:'bearbeitung', effort:3,
    desc:'Überarbeitetes Einführungskonzept — Pilotgruppe gibt Feedback',
    aktivitaeten:[
      { id:'a13', title:'Pilotgruppen-Feedback einsammeln', owner:'PE', col:'done',     effort:0.5 },
      { id:'a14', title:'Überarbeitung Dokument v2',        owner:'PE', col:'in-arbeit',effort:1   },
      { id:'a15', title:'Finales Review durch GL',          owner:'GL', col:'offen',    effort:0.5 },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-01', completed:null,
  },
  {
    id:'c7', title:'Mitarbeiterzufriedenheitsumfrage Q1', hf:'HF3', initiativeId:'ini3',
    owner:'PE', prio:'mittel', swimlane:'gemeinsam', col:'bearbeitung', effort:2,
    desc:'Kurzumfrage durchführen, Ergebnisse auswerten, Massnahmen ableiten',
    aktivitaeten:[
      { id:'a16', title:'Umfrage erstellen & versenden', owner:'PE', col:'done',    effort:0.5 },
      { id:'a17', title:'Auswertung & Bericht',          owner:'PE', col:'in-arbeit',effort:1  },
    ],
    qChecks:{}, retro:null, log:[], created:'2025-03-05', completed:null,
  },
  {
    id:'c8', title:'Liquiditätsplanung 18 Monate', hf:'HF5', initiativeId:'ini5',
    owner:'GL', prio:'wichtig', swimlane:'vv', col:'qualitaet', effort:2,
    desc:'Rollierende Cashflow-Planung — Abnahme durch GL erforderlich',
    aktivitaeten:[
      { id:'a18', title:'IST-Analyse Cashflow',             owner:'GL', col:'done', effort:0.5 },
      { id:'a19', title:'Planungsmodell aufbauen',          owner:'GL', col:'done', effort:1   },
    ],
    qChecks:{GL:{understood:true,documented:false,decision:false,delegation:false,nextSteps:false,risks:false,communication:false}},
    retro:null, log:[], created:'2025-02-15', completed:null,
  },
  {
    id:'c9', title:'Wettbewerbsanalyse Kernmärkte', hf:'HF1', initiativeId:'ini1',
    owner:'MV', prio:'wichtig', swimlane:'gemeinsam', col:'done', effort:4,
    desc:'Abgeschlossen',
    aktivitaeten:[
      { id:'a20', title:'Marktdaten recherchieren',   owner:'MV', col:'done', effort:1 },
      { id:'a21', title:'Wettbewerbs-Benchmarks',     owner:'MV', col:'done', effort:1 },
      { id:'a22', title:'Analyse-Dokument erstellen', owner:'MV', col:'done', effort:1 },
      { id:'a23', title:'Präsentation & Beschluss',   owner:'GL', col:'done', effort:1 },
    ],
    qChecks:{
      GL:{understood:true,documented:true,decision:true,delegation:true,nextSteps:true,risks:true,communication:true},
      MV:{understood:true,documented:true,decision:true,delegation:true,nextSteps:true,risks:true,communication:true},
      OP:{understood:true,documented:true,decision:true,delegation:false,nextSteps:true,risks:true,communication:true},
      PE:{understood:true,documented:true,decision:true,delegation:false,nextSteps:true,risks:false,communication:true},
    },
    retro:{gut:'Gute Zusammenarbeit',schlecht:'Externe Daten spät',anders:'Früher externe Quellen einbeziehen',beschluesse:'Jährliche Wiederholung',actions:'Erkenntnisse in Vertriebsstrategie einfliessen lassen',date:'2025-03-01'},
    log:[], created:'2025-02-01', completed:'2025-03-01',
  },
];

const INIT_SCORES = [
  { id:'sc1', date:'2026-01-15', quarter:'Q4 2025', vals:{GL:4,MV:5,OP:4.5,PE:4},    avg:4.375, context:'Baseline' },
  { id:'sc2', date:'2026-03-12', quarter:'Q1 2026', vals:{GL:6,MV:4.5,OP:5.5,PE:5.7}, avg:5.425, context:'Quarterly Q1' },
];

const INIT_SESSIONS = [
  { id:'ses1', type:'quarterly', date:'2026-03-12', participants:['GL','MV','OP','PE'], highlights:'Leitgedanke eingeführt. HF5 Fokus auf Liquidität für Q2 bestätigt.', decisions:'CRM-Evaluation als Priorität. Mitarbeiterbefragung Q1 starten.', open:'Ressourcen OP für Q2 noch klären.', score:5.4 },
  { id:'ses2', type:'weekly',    date:'2026-03-18', participants:['GL','MV','OP','PE'], highlights:'Blocker bei Prozesslandkarte. PE überlastet durch parallele Projekte.', decisions:'Kein neues Thema für PE diese Woche.', open:'Input OP zu Schnittstellen bis Freitag.', score:null },
];

// ══ HELPERS ══════════════════════════════════════════════════════
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function today() { return new Date().toISOString().slice(0,10); }
function hf(id)       { return HFS.find(h=>h.id===id)||HFS[0]; }
function person(id)   { return PERSONS.find(p=>p.id===id)||PERSONS[0]; }
function colDef(id)   { return COLS.find(c=>c.id===id)||COLS[0]; }
function swimDef(id)  { return SWIMLANES.find(s=>s.id===id)||SWIMLANES[0]; }
function iniStatusDef(id){ return INI_STATUS.find(s=>s.id===id)||INI_STATUS[2]; }

// Alle Aktivitäten einer Massnahme erledigt?
function allAktDone(card) {
  if (!card.aktivitaeten || card.aktivitaeten.length === 0) return true;
  return card.aktivitaeten.every(a => a.col === 'done');
}

// Alle Massnahmen einer Initiative abgeschlossen?
function allMassnahmenDone(ini, cards) {
  const iniCards = cards.filter(c => c.initiativeId === ini.id);
  if (iniCards.length === 0) return true;
  return iniCards.every(c => c.col === 'done');
}

// Capacity
function capacityDays(cap) {
  return {
    blocked:   parseFloat(((cap.totalDays * cap.intern)               / 100).toFixed(1)),
    bs:        parseFloat(((cap.totalDays * cap.bereichsspezifisch)   / 100).toFixed(1)),
    gemeinsam: parseFloat(((cap.totalDays * cap.gemeinsam)            / 100).toFixed(1)),
    vv:        parseFloat(((cap.totalDays * cap.vv)                   / 100).toFixed(1)),
    available: parseFloat(((cap.totalDays * (100 - cap.intern))       / 100).toFixed(1)),
  };
}
function usedDays(cards, personId, swimlane) {
  return cards.filter(c=>c.col!=='done'&&c.owner===personId&&c.swimlane===swimlane).reduce((s,c)=>s+(c.effort||1),0);
}

// ══ STORAGE ══════════════════════════════════════════════════════
async function sGet(key, def) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : def; }
  catch { return def; }
}
async function sSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); } catch {}
}

// ══ STYLE HELPERS ════════════════════════════════════════════════
const s = {
  btn: (bg, color='white', border=null) => ({
    background:bg, color, border:border||`1px solid ${bg}`,
    borderRadius:6, padding:'7px 16px', fontSize:12, fontWeight:600,
    cursor:'pointer', fontFamily:'inherit', transition:'opacity .15s',
  }),
  input: { width:'100%', background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, padding:'8px 10px', fontSize:13, color:C.text, fontFamily:'inherit', outline:'none' },
  label: { fontSize:11, fontWeight:700, color:C.textSoft, display:'block', marginBottom:4 },
  card:  (bc) => ({ background:C.surface, border:`1px solid ${C.border}`, borderLeft:`3px solid ${bc}`, borderRadius:8, padding:'9px 11px', boxShadow:'0 1px 3px rgba(0,0,0,.06)', marginBottom:5, cursor:'pointer' }),
  tag:   (c,p) => ({ background:p, color:c, fontSize:9, fontWeight:700, padding:'2px 6px', borderRadius:4, display:'inline-block' }),
  section: { background:C.surface, border:`1px solid ${C.border}`, borderRadius:10, overflow:'hidden', boxShadow:'0 1px 4px rgba(0,0,0,.05)' },
};

// ══ SHARED COMPONENTS ════════════════════════════════════════════
function PersonAvatar({ id, size=26 }) {
  const p = person(id);
  return <div style={{width:size,height:size,borderRadius:'50%',background:p.color,display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontSize:size*.38,fontWeight:700,flexShrink:0}}>{id}</div>;
}

function PrioTag({ prio }) {
  const m = { wichtig:[C.coral,C.coralP,'Wichtig'], mittel:[C.amber,C.amberP,'Mittel'], nachrangig:[C.green,C.greenP,'Nachrangig'] };
  const [c,p,l] = m[prio]||[C.textSoft,C.bg,prio];
  return <span style={s.tag(c,p)}>{l}</span>;
}

function QualityProgress({ checks }) {
  const total = PERSONS.length * Q_ITEMS.length;
  const done = PERSONS.reduce((sum,p) => sum + Q_ITEMS.filter(q=>checks[p.id]?.[q.id]).length, 0);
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

// Zeigt Kaskaden-Pfad: HF > Initiative > Massnahme
function KaskadenBadge({ initiativeId, initiatives, hfId, small=false }) {
  const ini = initiatives?.find(i=>i.id===initiativeId);
  const h = hf(hfId);
  const fs = small ? 8 : 9;
  return (
    <div style={{display:'flex',alignItems:'center',gap:3,flexWrap:'wrap'}}>
      <span style={{...s.tag(h.color,h.pale),fontSize:fs}}>{h.label.split('·')[0].trim()}</span>
      {ini && <>
        <span style={{fontSize:fs,color:C.textSoft}}>›</span>
        <span style={{...s.tag(C.blue,C.blueP),fontSize:fs,maxWidth:120,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{KASKADE_META.initiative.icon} {ini.title.substring(0,28)}{ini.title.length>28?'…':''}</span>
      </>}
    </div>
  );
}

// Aktivitäts-Status-Badge
function AktStatusBadge({ col }) {
  const st = AKT_STATUS.find(a=>a.id===col)||AKT_STATUS[0];
  return <span style={{...s.tag(st.color,st.bg),fontSize:8}}>{st.label}</span>;
}

// ══ BLOCKING INDICATOR ═══════════════════════════════════════════
function BlockingIndicator({ card }) {
  if (!card.aktivitaeten || card.aktivitaeten.length === 0) return null;
  const open = card.aktivitaeten.filter(a=>a.col!=='done');
  if (open.length === 0) return null;
  return (
    <span title={`${open.length} Aktivität(en) noch offen — Abschluss blockiert`}
      style={{...s.tag(C.coral,C.coralP),fontSize:8}}>🔒 {open.length} offen</span>
  );
}

// ══ CAPACITY SIDEBAR ═════════════════════════════════════════════
function CapacitySidebar({ capacity, cards, month='april', onEdit }) {
  const cap = capacity[month] || capacity.april;
  return (
    <div style={{padding:'14px 16px', borderBottom:`1px solid ${C.border}`}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
        <div style={{fontSize:9,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.textSoft}}>Kapazitätsübersicht</div>
        <button onClick={onEdit} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),padding:'3px 8px',fontSize:9}}>✏ Anpassen</button>
      </div>
      {PERSONS.map(p => {
        const pc = cap[p.id]; if (!pc) return null;
        const days = capacityDays(pc);
        const usedBS = usedDays(cards, p.id, 'bereichsspezifisch');
        const usedG  = usedDays(cards, p.id, 'gemeinsam');
        const usedVV = usedDays(cards, p.id, 'vv');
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
              {pc.vv>0&&<div style={{width:`${pc.vv}%`,background:C.amber,flexShrink:0}} />}
            </div>
            {[
              {key:'bs',label:'Bereichs',avail:days.bs,used:usedBS,color:C.blue,pale:C.blueP},
              {key:'g',label:'Gemeinsam',avail:days.gemeinsam,used:usedG,color:C.teal,pale:C.tealP},
              ...(days.vv>0?[{key:'vv',label:'GL',avail:days.vv,used:usedVV,color:C.amber,pale:C.amberP}]:[]),
            ].map(({key,label,avail,used,color})=>{
              const pct = avail>0?Math.min(100,Math.round(used/avail*100)):0;
              const over = used>avail;
              return (
                <div key={key} style={{display:'flex',alignItems:'center',gap:5,marginBottom:2}}>
                  <span style={{fontSize:9,color:C.textSoft,width:58,flexShrink:0}}>{label}</span>
                  <div style={{flex:1,height:4,background:`${color}20`,borderRadius:2,overflow:'hidden'}}>
                    <div style={{height:'100%',width:`${pct}%`,background:over?C.coral:color,borderRadius:2}} />
                  </div>
                  <span style={{fontSize:9,fontWeight:700,color:over?C.coral:color,minWidth:52}}>{used}/{avail} AT {over&&'⚠️'}</span>
                </div>
              );
            })}
            <div style={{fontSize:9,color:C.textSoft,marginTop:4,paddingTop:4,borderTop:`1px solid ${C.border}`}}>
              🔒 Intern: <strong>{days.blocked} AT</strong> ({pc.intern}%)
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ══ CAPACITY EDIT MODAL ══════════════════════════════════════════
function CapacityModal({ capacity, month, onSave, onClose }) {
  const init = JSON.parse(JSON.stringify(capacity[month]||capacity.april));
  const [vals, setVals] = useState(init);
  const upd=(pid,key,rawVal)=>{const val=Math.max(0,Math.min(100,parseInt(rawVal)||0));setVals(prev=>({...prev,[pid]:{...prev[pid],[key]:val}}));};
  const valid=(pid)=>{const v=vals[pid];return (v.intern+v.bereichsspezifisch+v.gemeinsam+v.vv)===100&&v.intern<=80&&v.bereichsspezifisch<=20&&v.gemeinsam<=80;};
  const allValid=PERSONS.every(p=>valid(p.id));
  const ROWS=[
    {key:'intern',label:'1) Bereichsintern (blockiert)',max:80,color:C.slate,note:'Max 80%'},
    {key:'bereichsspezifisch',label:'2) Bereichsthemen',max:20,color:C.blue,note:'Max 20%'},
    {key:'gemeinsam',label:'3) Gemeinsame Themen',max:80,color:C.teal,note:'Max 80%'},
    {key:'vv',label:'4) VV-Entscheidungen',max:null,color:C.amber,note:''},
  ];
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:12}}>Summe aller 4 Kategorien muss exakt 100 ergeben.</p>
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead>
            <tr>
              <th style={{textAlign:'left',padding:'8px 10px',background:C.bg,borderBottom:`2px solid ${C.border}`,fontSize:10,fontWeight:700,color:C.textSoft,minWidth:200}}>Kategorie</th>
              {PERSONS.map(p=><th key={p.id} style={{padding:'8px 10px',background:C.bg,borderBottom:`2px solid ${C.border}`,textAlign:'center',minWidth:110}}><PersonAvatar id={p.id} size={24}/><div style={{fontSize:9,fontWeight:700,color:p.color,marginTop:3}}>{p.id}</div></th>)}
            </tr>
            <tr>
              <td style={{padding:'6px 10px',background:C.bg,borderBottom:`1px solid ${C.border}`,fontSize:11,fontWeight:600}}>Arbeitstage</td>
              {PERSONS.map(p=><td key={p.id} style={{padding:'4px 8px',background:C.bg,borderBottom:`1px solid ${C.border}`,textAlign:'center'}}><input type="number" min="1" max="31" value={vals[p.id]?.totalDays||20} onChange={e=>upd(p.id,'totalDays',e.target.value)} style={{...s.input,textAlign:'center',width:64,padding:'5px 6px',fontSize:13,fontWeight:700,marginBottom:0}}/></td>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row,ri)=>(
              <tr key={row.key} style={{background:ri%2===0?C.surface:'#FAFBFC'}}>
                <td style={{padding:'8px 10px',borderBottom:`1px solid ${C.border}`}}><div style={{display:'flex',alignItems:'center',gap:6}}><div style={{width:10,height:10,borderRadius:2,background:row.color}}/><div><div style={{fontSize:12,fontWeight:600}}>{row.label}</div><div style={{fontSize:10,color:C.textSoft}}>{row.note}</div></div></div></td>
                {PERSONS.map(p=>{const val=vals[p.id]?.[row.key]||0;const over=row.max&&val>row.max;return(<td key={p.id} style={{padding:'6px 8px',borderBottom:`1px solid ${C.border}`,textAlign:'center'}}><div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:2}}><div style={{display:'flex',alignItems:'center',gap:2}}><input type="number" min="0" max="100" value={val} onChange={e=>upd(p.id,row.key,e.target.value)} style={{...s.input,textAlign:'center',width:56,padding:'5px 4px',fontSize:13,fontWeight:700,marginBottom:0,borderColor:over?C.coral:C.border,color:over?C.coral:C.text}}/><span style={{fontSize:11,color:C.textSoft}}>%</span></div><span style={{fontSize:9,color:C.textSoft}}>{parseFloat(((vals[p.id]?.totalDays||20)*val/100).toFixed(1))} AT</span>{over&&<span style={{fontSize:9,color:C.coral}}>Max {row.max}%</span>}</div></td>);}) }
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{background:C.bg}}>
              <td style={{padding:'8px 10px',fontWeight:700,fontSize:12}}>Summe</td>
              {PERSONS.map(p=>{const v=vals[p.id];const sum=(v?.intern||0)+(v?.bereichsspezifisch||0)+(v?.gemeinsam||0)+(v?.vv||0);const ok=sum===100;return(<td key={p.id} style={{padding:'8px',textAlign:'center'}}><div style={{fontSize:16,fontWeight:800,color:ok?C.green:C.coral}}>{sum}%</div><div style={{fontSize:9,color:ok?C.green:C.coral}}>{ok?'✓ OK':'≠ 100'}</div></td>);})}
            </tr>
          </tfoot>
        </table>
      </div>
      {!allValid&&<div style={{background:C.coralP,border:`1px solid ${C.coral}`,borderRadius:8,padding:'10px 14px',marginTop:12,fontSize:12,color:C.coral}}>⚠ Summe je Person = 100%, Bereichsintern ≤80%, Bereichsthemen ≤20%.</div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>{if(allValid)onSave(vals);}} style={{...s.btn(allValid?C.teal:C.border),opacity:allValid?1:.5}}>Speichern →</button>
      </div>
    </>
  );
}

// ══ NEW INITIATIVE MODAL (Ebene 2) ═══════════════════════════════
function NewInitiativeModal({ defaultHf, onSave, onClose }) {
  const [title,setTitle]=useState('');
  const [desc,setDesc]=useState('');
  const [ergebnis,setErgebnis]=useState('');
  const [hfId,setHfId]=useState(defaultHf||'HF1');
  const [owner,setOwner]=useState('GL');
  const [from,setFrom]=useState('2026-04');
  const [to,setTo]=useState('2026-12');
  const [status,setStatus]=useState('aktiv');
  const inp={...s.input,marginBottom:0};
  const sel={...inp,cursor:'pointer'};
  return (
    <>
      <div style={{background:C.blueP,border:`1px solid ${C.blue}30`,borderRadius:8,padding:'10px 14px',marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,color:C.blue,marginBottom:2}}>🚀 Ebene 2 · Initiative · Zeithorizont: 3–12 Monate</div>
        <div style={{fontSize:11,color:C.textMid}}>Strategisches Vorhaben unter einem Handlungsfeld. Wird im Quartals-Workshop erstellt und priorisiert.</div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Bezeichnung *</label>
          <input style={inp} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Was soll diese Initiative konkret erreichen?" />
        </div>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Ziel & Beschreibung</label>
          <textarea style={{...inp,resize:'vertical',minHeight:60}} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Was soll in 6–12 Monaten konkret anders sein?" />
        </div>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Erwartetes Ergebnis (was liegt am Ende vor?)</label>
          <input style={inp} value={ergebnis} onChange={e=>setErgebnis(e.target.value)} placeholder="z.B. Entscheid, Konzept, neuer Prozess, Pilotprojekt" />
        </div>
        <div>
          <label style={s.label}>Handlungsfeld</label>
          <select style={sel} value={hfId} onChange={e=>setHfId(e.target.value)}>
            {HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}
          </select>
        </div>
        <div>
          <label style={s.label}>Verantwortlich</label>
          <select style={sel} value={owner} onChange={e=>setOwner(e.target.value)}>
            {PERSONS.map(p=><option key={p.id} value={p.id}>{p.id} – {p.role}</option>)}
          </select>
        </div>
        <div>
          <label style={s.label}>Von (YYYY-MM)</label>
          <input style={inp} value={from} onChange={e=>setFrom(e.target.value)} placeholder="2026-04" />
        </div>
        <div>
          <label style={s.label}>Bis (YYYY-MM)</label>
          <input style={inp} value={to} onChange={e=>setTo(e.target.value)} placeholder="2026-12" />
        </div>
        <div>
          <label style={s.label}>Status</label>
          <select style={sel} value={status} onChange={e=>setStatus(e.target.value)}>
            {INI_STATUS.map(st=><option key={st.id} value={st.id}>{st.label}</option>)}
          </select>
        </div>
      </div>
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>{if(!title.trim())return; onSave({id:genId(),hf:hfId,title:title.trim(),desc,ergebnis,owner,status,from,to,created:today(),completed:null});}} disabled={!title.trim()} style={s.btn(title.trim()?C.blue:C.border)}>
          Initiative erfassen →
        </button>
      </div>
    </>
  );
}

// ══ NEW MASSNAHME MODAL (Ebene 3) ════════════════════════════════
function NewThemaModal({ initiatives, onSave, onClose }) {
  const [title,setTitle]=useState('');
  const [desc,setDesc]=useState('');
  const [hfId,setHfId]=useState('HF1');
  const [iniId,setIniId]=useState(initiatives[0]?.id||'');
  const [owner,setOwner]=useState('GL');
  const [prio,setPrio]=useState('mittel');
  const [swimlane,setSwimlane]=useState('gemeinsam');
  const [effort,setEffort]=useState(1);
  const [aktivitaeten,setAkt]=useState([]);

  const filteredInis = initiatives.filter(i=>i.hf===hfId&&i.status!=='abgeschlossen');

  const addAkt=()=>setAkt(p=>[...p,{id:genId(),title:'',owner:'GL',col:'offen',effort:0.5}]);
  const removeAkt=(id)=>setAkt(p=>p.filter(a=>a.id!==id));
  const updAkt=(id,k,v)=>setAkt(p=>p.map(a=>a.id===id?{...a,[k]:v}:a));

  const inp={...s.input,marginBottom:0};
  const sel={...inp,cursor:'pointer'};
  const sw = swimDef(swimlane);

  return (
    <>
      <div style={{background:C.amberP,border:`1px solid ${C.amber}30`,borderRadius:8,padding:'10px 14px',marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,color:C.amber,marginBottom:2}}>🔧 Ebene 3 · Massnahme · Zeithorizont: 5–20 Tage</div>
        <div style={{fontSize:11,color:C.textMid}}>Konkrete Umsetzungseinheit unter einer Initiative. Wird im Monatstreffen geplant und nachverfolgt.</div>
      </div>

      {/* Swimlane */}
      <div style={{marginBottom:14}}>
        <label style={s.label}>Entscheidungsebene *</label>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
          {SWIMLANES.map(sl=>(
            <div key={sl.id} onClick={()=>setSwimlane(sl.id)} style={{border:`2px solid ${swimlane===sl.id?sl.color:C.border}`,borderRadius:8,padding:'10px 12px',cursor:'pointer',background:swimlane===sl.id?sl.pale:C.bg}}>
              <div style={{fontSize:15,marginBottom:3}}>{sl.icon}</div>
              <div style={{fontSize:12,fontWeight:700,color:swimlane===sl.id?sl.color:C.text}}>{sl.label}</div>
              <div style={{fontSize:9,color:C.textSoft,lineHeight:1.3,marginTop:2}}>{sl.sublabel}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:12}}>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Bezeichnung (Verb + Ergebnis) *</label>
          <input style={inp} value={title} onChange={e=>setTitle(e.target.value)} placeholder="z.B. «Onboarding-Leitfaden v2 erstellen und abstimmen»" />
        </div>
        <div style={{gridColumn:'1/-1'}}>
          <label style={s.label}>Was genau soll erarbeitet werden?</label>
          <textarea style={{...inp,resize:'vertical',minHeight:52}} value={desc} onChange={e=>setDesc(e.target.value)} />
        </div>
        <div>
          <label style={s.label}>Handlungsfeld</label>
          <select style={sel} value={hfId} onChange={e=>{setHfId(e.target.value);setIniId('');}} >
            {HFS.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}
          </select>
        </div>
        <div>
          <label style={s.label}>Initiative (Ebene 2)</label>
          <select style={{...sel,borderColor:!iniId?C.coral:C.border}} value={iniId} onChange={e=>setIniId(e.target.value)}>
            <option value="">— keine Zuordnung —</option>
            {filteredInis.map(i=><option key={i.id} value={i.id}>{i.title.substring(0,40)}</option>)}
          </select>
          {!iniId&&<div style={{fontSize:10,color:C.coral,marginTop:3}}>Empfehlung: Massnahmen sollten einer Initiative zugeordnet sein</div>}
        </div>
        <div>
          <label style={s.label}>Verantwortlich</label>
          <select style={sel} value={owner} onChange={e=>setOwner(e.target.value)}>
            {PERSONS.map(p=><option key={p.id} value={p.id}>{p.id} – {p.role}</option>)}
          </select>
        </div>
        <div>
          <label style={s.label}>Priorität</label>
          <select style={sel} value={prio} onChange={e=>setPrio(e.target.value)}>
            <option value="wichtig">Wichtig</option>
            <option value="mittel">Mittel</option>
            <option value="nachrangig">Nachrangig</option>
          </select>
        </div>
        <div>
          <label style={s.label}>Aufwand (AT)</label>
          <input type="number" min="0.5" max="20" step="0.5" style={{...inp,textAlign:'center'}} value={effort} onChange={e=>setEffort(parseFloat(e.target.value)||1)} />
        </div>
      </div>

      {/* Aktivitäten (Ebene 4) */}
      <div style={{borderTop:`1px solid ${C.border}`,paddingTop:12}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
          <div>
            <span style={{fontWeight:700,fontSize:13}}>✅ Aktivitäten</span>
            <span style={{...s.tag(C.violet,C.violetP),fontSize:9,marginLeft:6}}>Ebene 4 · Wochenrunde · 1–10 Tage</span>
          </div>
          <button onClick={addAkt} style={s.btn(C.violetP,C.violet,`1px solid ${C.violet}30`)}>+ Aktivität</button>
        </div>
        {aktivitaeten.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Noch keine Aktivitäten. Empfohlen: Massnahme in konkrete Schritte herunterbrechen.</div>}
        {aktivitaeten.map((a,i)=>(
          <div key={a.id} style={{display:'grid',gridTemplateColumns:'1fr 130px 80px 28px',gap:6,marginBottom:6,alignItems:'center'}}>
            <input style={inp} placeholder={`Aktivität ${i+1} — Was genau?`} value={a.title} onChange={e=>updAkt(a.id,'title',e.target.value)} />
            <select style={{...inp,cursor:'pointer'}} value={a.owner} onChange={e=>updAkt(a.id,'owner',e.target.value)}>
              {PERSONS.map(p=><option key={p.id} value={p.id}>{p.id}</option>)}
            </select>
            <input type="number" min="0.5" max="10" step="0.5" style={{...inp,textAlign:'center'}} value={a.effort} onChange={e=>updAkt(a.id,'effort',parseFloat(e.target.value)||0.5)} placeholder="AT" />
            <button onClick={()=>removeAkt(a.id)} style={{background:'none',border:`1px solid ${C.border}`,borderRadius:5,cursor:'pointer',color:C.textSoft,fontSize:14,padding:'4px 6px'}}>×</button>
          </div>
        ))}
      </div>

      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:16,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>{if(!title.trim())return; onSave({id:genId(),title:title.trim(),desc,hf:hfId,initiativeId:iniId||null,owner,prio,swimlane,effort,col:'analyse',aktivitaeten:aktivitaeten.filter(a=>a.title.trim()),qChecks:{},retro:null,log:[{date:today(),action:'Erstellt',by:owner}],created:today(),completed:null});}} disabled={!title.trim()} style={s.btn(title.trim()?sw.color:C.border)}>
          Massnahme in «{sw.label}» erfassen →
        </button>
      </div>
    </>
  );
}

// ══ VIEW CARD MODAL (Massnahme Ebene 3 mit Aktivitäten Ebene 4) ══
function ViewCardModal({ card, initiatives, onClose, moveCard, setModal, onUpdateAkt }) {
  if (!card) return null;
  const h=hf(card.hf); const sw=swimDef(card.swimlane); const col=colDef(card.col);
  const ini=initiatives?.find(i=>i.id===card.initiativeId);
  const blocked = !allAktDone(card) && (card.col==='retro'||COL_NEXT[card.col]==='retro'||COL_NEXT[card.col]==='done');
  const openCount = (card.aktivitaeten||[]).filter(a=>a.col!=='done').length;

  return (
    <>
      {/* Kaskaden-Pfad */}
      <div style={{background:C.bg,borderRadius:8,padding:'8px 12px',marginBottom:12,display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',fontSize:11}}>
        <span style={{...s.tag(h.color,h.pale)}}>{KASKADE_META.hf.icon} {h.label}</span>
        {ini&&<><span style={{color:C.textSoft}}>›</span><span style={{...s.tag(C.blue,C.blueP)}}>{KASKADE_META.initiative.icon} {ini.title.substring(0,35)}{ini.title.length>35?'…':''}</span></>}
        <span style={{color:C.textSoft}}>›</span>
        <span style={{...s.tag(C.amber,C.amberP)}}>{KASKADE_META.massnahme.icon} Massnahme</span>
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
          <div style={{fontSize:11,color:C.textSoft,marginTop:6}}>Aufwand: <strong>{card.effort||1} AT</strong></div>
        </div>
        <PersonAvatar id={card.owner} size={36}/>
      </div>

      {/* Aktivitäten (Ebene 4) */}
      <div style={{marginBottom:12}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
          <div style={{fontSize:11,fontWeight:700,color:C.violet,display:'flex',alignItems:'center',gap:6}}>
            {KASKADE_META.aktivitaet.icon} Aktivitäten
            <span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>Ebene 4 · Wochenrunde</span>
          </div>
          {(card.aktivitaeten||[]).length>0&&(
            <div style={{fontSize:10,color:allAktDone(card)?C.green:C.amber,fontWeight:600}}>
              {(card.aktivitaeten||[]).filter(a=>a.col==='done').length}/{(card.aktivitaeten||[]).length} erledigt
            </div>
          )}
        </div>
        {(!card.aktivitaeten||card.aktivitaeten.length===0)&&(
          <div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine Aktivitäten definiert.</div>
        )}
        {(card.aktivitaeten||[]).map(a=>{
          const ast = AKT_STATUS.find(st=>st.id===a.col)||AKT_STATUS[0];
          return (
            <div key={a.id} style={{display:'flex',gap:8,padding:'8px 10px',background:a.col==='done'?C.greenP:C.bg,borderRadius:6,marginBottom:4,border:`1px solid ${C.border}`,alignItems:'center'}}>
              <div style={{flex:1}}>
                <div style={{fontSize:12,color:a.col==='done'?C.green:C.text,fontWeight:a.col==='done'?400:500,textDecoration:a.col==='done'?'line-through':'none'}}>{a.title}</div>
                <div style={{fontSize:10,color:C.textSoft,marginTop:1}}>{a.effort||0.5} AT</div>
              </div>
              <PersonAvatar id={a.owner} size={18}/>
              {/* Status-Cycle */}
              <button onClick={()=>{
                const order=['offen','in-arbeit','done'];
                const next=order[(order.indexOf(a.col)+1)%order.length];
                onUpdateAkt(card.id,a.id,next);
              }} style={{...s.btn(ast.bg,ast.color,`1px solid ${ast.color}30`),padding:'3px 8px',fontSize:9,flexShrink:0}}>
                {ast.label} →
              </button>
            </div>
          );
        })}
      </div>

      {/* Qualitätscheck */}
      {card.col==='qualitaet'&&(
        <div style={{marginBottom:12}}>
          <QualityProgress checks={card.qChecks||{}}/>
          <button onClick={()=>{onClose();setModal({type:'quality',cardId:card.id});}} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}`),marginTop:6,width:'100%'}}>Qualitätscheck öffnen</button>
        </div>
      )}

      {/* Retro */}
      {card.retro&&(
        <div style={{background:C.coralP,borderRadius:8,padding:'10px 14px',marginBottom:10}}>
          <div style={{fontSize:11,fontWeight:700,color:C.coral,marginBottom:4}}>Retrospektive · {card.retro.date}</div>
          <div style={{fontSize:11,color:C.textMid}}>✅ {card.retro.gut}</div>
        </div>
      )}

      {/* Blocking warning */}
      {blocked&&openCount>0&&(
        <div style={{background:C.coralP,border:`1px solid ${C.coral}`,borderRadius:8,padding:'10px 14px',marginBottom:12}}>
          <div style={{fontSize:12,fontWeight:700,color:C.coral,marginBottom:4}}>🔒 Abschluss blockiert</div>
          <div style={{fontSize:11,color:C.textMid}}>{openCount} Aktivität(en) noch nicht erledigt. Bitte alle Aktivitäten auf «Erledigt» setzen, bevor die Massnahme abgeschlossen werden kann.</div>
        </div>
      )}

      {/* Navigation */}
      {COL_NEXT[card.col]&&(
        <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14,paddingTop:10,borderTop:`1px solid ${C.border}`}}>
          <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
          <button
            onClick={()=>{if(blocked)return; moveCard(card.id,COL_NEXT[card.col]);onClose();}}
            style={{...s.btn(blocked?C.border:colDef(COL_NEXT[card.col]).color),opacity:blocked?0.4:1,cursor:blocked?'not-allowed':'pointer'}}
            title={blocked?`Erst ${openCount} Aktivität(en) erledigen`:''}
          >
            Weiter: {colDef(COL_NEXT[card.col]).label} →
          </button>
        </div>
      )}
    </>
  );
}

// ══ QUALITY MODAL ════════════════════════════════════════════════
function QualityModal({ card, onSave, onClose }) {
  const init=card?.qChecks?JSON.parse(JSON.stringify(card.qChecks)):{};
  PERSONS.forEach(p=>{if(!init[p.id])init[p.id]={};});
  const [checks,setChecks]=useState(init);
  const toggle=(pid,qid)=>setChecks(prev=>{const n=JSON.parse(JSON.stringify(prev));n[pid][qid]=!n[pid][qid];return n;});
  const allDone=PERSONS.every(p=>Q_ITEMS.every(q=>checks[p.id][q.id]));
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:12}}><strong>{card?.title}</strong></p>
      <div style={{display:'grid',gridTemplateColumns:`180px repeat(${PERSONS.length},1fr)`,border:`1px solid ${C.border}`,borderRadius:8,overflow:'hidden'}}>
        <div style={{background:C.bg,padding:'8px 10px',borderRight:`1px solid ${C.border}`,borderBottom:`1px solid ${C.border}`,fontSize:10,fontWeight:700,color:C.textSoft}}>Kriterium</div>
        {PERSONS.map(p=>{const done=Q_ITEMS.every(q=>checks[p.id][q.id]);return <div key={p.id} style={{background:done?C.greenP:C.bg,padding:'8px 4px',textAlign:'center',borderRight:`1px solid ${C.border}`,borderBottom:`1px solid ${C.border}`}}><PersonAvatar id={p.id} size={22}/><div style={{fontSize:9,fontWeight:700,color:done?C.green:person(p.id).color,marginTop:2}}>{done?'✓':p.id}</div></div>;})}
        {Q_ITEMS.map((q,i)=>[
          <div key={q.id+'l'} style={{padding:'8px 10px',fontSize:11,borderRight:`1px solid ${C.border}`,borderBottom:i<Q_ITEMS.length-1?`1px solid ${C.border}`:'none',background:i%2===0?'#FAFBFC':C.surface}}>{q.label}</div>,
          ...PERSONS.map(p=><div key={p.id+q.id} onClick={()=>toggle(p.id,q.id)} style={{display:'flex',alignItems:'center',justifyContent:'center',borderRight:`1px solid ${C.border}`,borderBottom:i<Q_ITEMS.length-1?`1px solid ${C.border}`:'none',background:checks[p.id][q.id]?C.greenP:i%2===0?'#FAFBFC':C.surface,cursor:'pointer'}}><span style={{fontSize:16,color:checks[p.id][q.id]?C.green:C.border}}>{checks[p.id][q.id]?'☑':'☐'}</span></div>)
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

// ══ RETRO MODAL ══════════════════════════════════════════════════
function RetroModal({ card, onSave, onClose }) {
  const [f,setF]=useState(card?.retro||{gut:'',schlecht:'',anders:'',beschluesse:'',actions:'',date:today()});
  const upd=(k,v)=>setF(p=>({...p,[k]:v}));
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:14}}><strong>{card?.title}</strong></p>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div>
          {[['gut','✅ Was lief gut?',C.green],['schlecht','⚠️ Was lief nicht gut?',C.coral],['anders','🔄 Was nächstes Mal anders?',C.amber]].map(([k,l,c])=>(
            <div key={k} style={{marginBottom:12}}><label style={{...s.label,color:c}}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:60}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>
          ))}
        </div>
        <div>
          {[['beschluesse','📌 Beschlüsse & Erkenntnisse',C.tealD],['actions','➡️ Nächste Schritte / Aufträge',C.blue]].map(([k,l,c])=>(
            <div key={k} style={{marginBottom:12}}><label style={{...s.label,color:c}}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:60}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>
          ))}
          <div><label style={s.label}>Datum</label><input type="date" style={{...s.input,marginBottom:0}} value={f.date} onChange={e=>upd('date',e.target.value)}/></div>
        </div>
      </div>
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Schliessen</button>
        <button onClick={()=>onSave(f)} style={s.btn(C.coral)}>Retro speichern & Abschliessen →</button>
      </div>
    </>
  );
}

// ══ SESSION MODAL ════════════════════════════════════════════════
function SessionModal({ onSave, onClose }) {
  const [f,setF]=useState({type:'weekly',date:today(),participants:['GL','MV','OP','PE'],highlights:'',decisions:'',open:'',score:''});
  const upd=(k,v)=>setF(p=>({...p,[k]:v}));
  const toggleP=(id)=>setF(p=>({...p,participants:p.participants.includes(id)?p.participants.filter(x=>x!==id):[...p.participants,id]}));
  return (
    <>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:12}}>
        <div><label style={s.label}>Typ</label><select style={{...s.input,cursor:'pointer'}} value={f.type} onChange={e=>upd('type',e.target.value)}><option value="weekly">Wochenrunde</option><option value="monthly">Monatstreffen</option><option value="quarterly">Quartals-Workshop</option></select></div>
        <div><label style={s.label}>Datum</label><input type="date" style={{...s.input,marginBottom:0}} value={f.date} onChange={e=>upd('date',e.target.value)}/></div>
        <div><label style={s.label}>Score (1–10)</label><input type="number" min="1" max="10" step="0.1" style={{...s.input,marginBottom:0}} value={f.score} onChange={e=>upd('score',e.target.value)}/></div>
      </div>
      <div style={{marginBottom:12}}><label style={s.label}>Anwesend</label><div style={{display:'flex',gap:6}}>{PERSONS.map(p=><div key={p.id} onClick={()=>toggleP(p.id)} style={{display:'flex',alignItems:'center',gap:4,padding:'5px 10px',borderRadius:6,border:`1px solid ${f.participants.includes(p.id)?p.color:C.border}`,background:f.participants.includes(p.id)?`${p.color}15`:C.bg,cursor:'pointer'}}><PersonAvatar id={p.id} size={18}/><span style={{fontSize:11,fontWeight:600}}>{p.id}</span></div>)}</div></div>
      {[['highlights','📋 Highlights'],['decisions','📌 Beschlüsse'],['open','⏳ Offene Punkte']].map(([k,l])=>(<div key={k} style={{marginBottom:10}}><label style={s.label}>{l}</label><textarea style={{...s.input,resize:'vertical',minHeight:52}} value={f[k]} onChange={e=>upd(k,e.target.value)}/></div>))}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>onSave({id:genId(),...f,score:f.score?parseFloat(f.score):null})} style={s.btn(C.teal)}>Speichern →</button>
      </div>
    </>
  );
}

// ══ SCORE INPUT MODAL ════════════════════════════════════════════
function ScoreInputModal({ onSave, onClose }) {
  const [vals,setVals]=useState({GL:'',MV:'',OP:'',PE:''});
  const [ctx,setCtx]=useState('');const [q,setQ]=useState('Q1 2026');
  const upd=(id,v)=>setVals(p=>({...p,[id]:v}));
  const filled=Object.values(vals).every(v=>v!=='');
  const avg=filled?(Object.values(vals).reduce((s,v)=>s+parseFloat(v),0)/4).toFixed(3):null;
  return (
    <>
      <p style={{fontSize:12,color:C.textMid,marginBottom:14}}>Abfrage zum Leitgedanken <strong>{MOTTO}</strong></p>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
        <div><label style={s.label}>Quartal</label><input style={{...s.input,marginBottom:0}} value={q} onChange={e=>setQ(e.target.value)}/></div>
        <div><label style={s.label}>Kontext</label><input style={{...s.input,marginBottom:0}} value={ctx} onChange={e=>setCtx(e.target.value)} placeholder="z.B. Quarterly Eröffnung"/></div>
      </div>
      {PERSONS.map(p=>(
        <div key={p.id} style={{display:'flex',alignItems:'center',gap:10,marginBottom:8,background:C.bg,borderRadius:8,padding:'9px 12px',border:`1px solid ${C.border}`}}>
          <PersonAvatar id={p.id} size={28}/><div style={{flex:1}}><div style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</div></div>
          <div style={{display:'flex',gap:3}}>
            {[1,2,3,4,5,6,7,8,9,10].map(n=>(
              <button key={n} onClick={()=>upd(p.id,n)} style={{width:24,height:24,borderRadius:4,border:`1px solid ${parseFloat(vals[p.id])===n?p.color:C.border}`,background:parseFloat(vals[p.id])===n?p.color:C.surface,color:parseFloat(vals[p.id])===n?'white':C.textMid,fontSize:10,fontWeight:700,cursor:'pointer'}}>{n}</button>
            ))}
          </div>
          <div style={{width:28,textAlign:'center',fontWeight:800,fontSize:15,color:p.color}}>{vals[p.id]||'–'}</div>
        </div>
      ))}
      {filled&&<div style={{background:C.tealP,border:`1px solid ${C.tealM}`,borderRadius:8,padding:'10px 14px',fontSize:13,color:C.tealD,fontWeight:600,marginTop:4}}>Ø Gesamt: <strong style={{fontSize:18}}>{avg}</strong> / 10</div>}
      <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:14}}>
        <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
        <button onClick={()=>onSave({id:genId(),date:today(),quarter:q,vals:Object.fromEntries(Object.entries(vals).map(([k,v])=>[k,parseFloat(v)])),avg:parseFloat(avg),context:ctx})} disabled={!filled} style={s.btn(filled?C.teal:C.border)}>Speichern →</button>
      </div>
    </>
  );
}

// ══ KANBAN CARD (Massnahme Ebene 3) ══════════════════════════════
function KanbanCard({ card, initiatives, onClick }) {
  const h=hf(card.hf); const sw=swimDef(card.swimlane);
  const [hov,setHov]=useState(false);
  const aktTotal=(card.aktivitaeten||[]).length;
  const aktDone=(card.aktivitaeten||[]).filter(a=>a.col==='done').length;
  const ini=initiatives?.find(i=>i.id===card.initiativeId);
  const isBlocked=aktTotal>0&&aktDone<aktTotal&&(card.col==='retro');
  return (
    <div onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{...s.card(h.color),boxShadow:hov?'0 4px 14px rgba(0,0,0,.12)':'0 1px 3px rgba(0,0,0,.06)',transform:hov?'translateY(-1px)':'none',background:hov?'#FEFEFE':C.surface,borderLeft:`3px solid ${isBlocked?C.coral:h.color}`}}>
      {/* Initiative breadcrumb */}
      {ini&&<div style={{fontSize:8,color:C.blue,fontWeight:600,marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>🚀 {ini.title.substring(0,32)}{ini.title.length>32?'…':''}</div>}
      <div style={{fontSize:9,fontWeight:700,color:h.color,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:3}}>{h.label.split('·')[0].trim()}</div>
      <div style={{fontSize:11,fontWeight:500,color:C.text,lineHeight:1.4,marginBottom:6}}>{card.title}</div>
      <div style={{display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'}}>
        <PersonAvatar id={card.owner} size={16}/>
        <PrioTag prio={card.prio}/>
        <span style={{fontSize:9,color:C.textSoft,marginLeft:'auto'}}>{card.effort||1} AT</span>
        {aktTotal>0&&(
          <span style={{fontSize:9,color:aktDone===aktTotal?C.green:aktDone>0?C.amber:C.textSoft,fontWeight:600}}>
            ✅ {aktDone}/{aktTotal}
          </span>
        )}
        {isBlocked&&<BlockingIndicator card={card}/>}
        {card.col==='qualitaet'&&<div style={{flex:1,minWidth:40}}><QualityProgress checks={card.qChecks||{}}/></div>}
      </div>
    </div>
  );
}

// ══ SWIMLANE KANBAN (Massnahmen Ebene 3) ═════════════════════════
function SwimlanesKanban({ cards, initiatives, setModal, moveCard, capacity, month='april', admin }) {
  const cap=capacity[month]||capacity.april;
  const swimUsedDays=(slId)=>cards.filter(c=>c.col!=='done'&&c.swimlane===slId).reduce((s,c)=>s+(c.effort||1),0);
  const swimAvailDays=(slId,capKey)=>PERSONS.reduce((s,p)=>{const pc=cap[p.id];if(!pc)return s;return s+parseFloat(((pc.totalDays*(pc[capKey]||0))/100).toFixed(1));},0);
  return (
    <div style={{flex:1,overflow:'auto',padding:'0 16px 16px'}}>
      <div style={{display:'grid',gridTemplateColumns:'140px repeat(6,1fr)',gap:6,marginBottom:0,position:'sticky',top:0,zIndex:10,background:C.bg,paddingBottom:4,paddingTop:12,borderBottom:`1px solid ${C.border}`}}>
        <div style={{padding:'6px 8px',fontSize:9,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.08em'}}>Ebene · Swimlane</div>
        {COLS.map(col=>(
          <div key={col.id} style={{padding:'6px 8px',background:C.surface,borderRadius:6,border:`1px solid ${C.border}`,textAlign:'center'}}>
            <div style={{fontSize:10,fontWeight:700,color:col.color,textTransform:'uppercase',letterSpacing:'.05em'}}>{col.label}</div>
          </div>
        ))}
      </div>
      {SWIMLANES.map(sl=>{
        const slCards=cards.filter(c=>c.swimlane===sl.id);
        const usedD=swimUsedDays(sl.id);
        const availD=swimAvailDays(sl.id,sl.capacityKey);
        const capOver=usedD>availD;
        return (
          <div key={sl.id} style={{display:'grid',gridTemplateColumns:'140px repeat(6,1fr)',gap:6,marginTop:6,minHeight:100}}>
            <div style={{background:sl.pale,border:`1px solid ${sl.color}30`,borderLeft:`3px solid ${sl.color}`,borderRadius:8,padding:'10px 8px',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
              <div>
                <div style={{fontSize:15,marginBottom:3}}>{sl.icon}</div>
                <div style={{fontSize:11,fontWeight:700,color:sl.color,lineHeight:1.3}}>{sl.label}</div>
                <div style={{fontSize:9,color:C.textSoft,lineHeight:1.4,marginTop:3}}>{sl.sublabel}</div>
              </div>
              <div style={{marginTop:8}}>
                {sl.capacityKey&&(
                  <>
                    <div style={{fontSize:9,color:C.textSoft,marginBottom:2}}>Kapazität total</div>
                    <div style={{height:4,background:`${sl.color}20`,borderRadius:2,overflow:'hidden',marginBottom:2}}>
                      <div style={{height:'100%',width:`${availD>0?Math.min(100,usedD/availD*100):0}%`,background:capOver?C.coral:sl.color,borderRadius:2}} />
                    </div>
                    <div style={{fontSize:9,fontWeight:700,color:capOver?C.coral:sl.color}}>{usedD}/{availD.toFixed(1)} AT {capOver&&'⚠️'}</div>
                  </>
                )}
              </div>
            </div>
            {COLS.map(col=>{
              const colSlCards=cards.filter(c=>c.swimlane===sl.id&&c.col===col.id);
              const wipLimit=admin?.wipLimits?.[col.id] ?? col.wip;
              const wipActive=wipLimit&&wipLimit>0;
              const wipOver=wipActive&&colSlCards.length>wipLimit;
              const wipAt=wipActive&&colSlCards.length===wipLimit;
              const wipColor=wipOver?C.coral:wipAt?C.amber:C.green;
              return (
                <div key={col.id} style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:6,minHeight:80}}>
                  {wipActive&&colSlCards.length>0&&(
                    <div style={{fontSize:8,fontWeight:700,padding:'1px 5px',borderRadius:8,border:`1px solid ${wipColor}`,color:wipColor,background:`${wipColor}10`,marginBottom:4,display:'inline-block'}}>{colSlCards.length}/{wipLimit}</div>
                  )}
                  {colSlCards.map(c=><KanbanCard key={c.id} card={c} initiatives={initiatives} onClick={()=>setModal({type:'viewCard',cardId:c.id})}/>)}
                  {col.id==='analyse'&&(
                    <button onClick={()=>setModal({type:'newThema',defaultSwimlane:sl.id})} style={{width:'100%',padding:'5px 6px',background:'transparent',border:`1px dashed ${C.border}`,borderRadius:5,color:C.textSoft,fontSize:9,cursor:'pointer',fontFamily:'inherit',marginTop:colSlCards.length?4:0}} className="addbtnsm">
                      + Massnahme
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ══ QUARTERLY VIEW (Ebene 1+2: HF + Initiativen) ═════════════════
function QuarterlyView({ scores, cards, initiatives, setModal, onUpdateInitiative, startModeration }) {
  const [activeTab, setActiveTab] = useState('kaskade'); // 'kaskade' | 'agenda'
  const latest=scores[scores.length-1];
  const chartData=scores.map(sc=>({name:sc.quarter,...sc.vals,avg:sc.avg}));

  return (
    <div style={{display:'grid',gridTemplateColumns:'320px 1fr',minHeight:'calc(100vh - 56px)'}}>

      {/* LEFT: Score + HF Übersicht */}
      <div style={{background:C.surface,borderRight:`1px solid ${C.border}`,overflowY:'auto'}}>
        {/* Score */}
        <div style={{padding:'16px',borderBottom:`1px solid ${C.border}`,background:C.tealP}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.teal,marginBottom:6}}>Leitgedanke · Q1 2026</div>
          <div style={{fontFamily:'Georgia,serif',fontSize:14,fontWeight:700,color:C.text,lineHeight:1.35,marginBottom:12}}>{MOTTO}</div>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
            <div style={{flex:1,position:'relative',height:8,background:C.border,borderRadius:4}}>
              <div style={{height:'100%',width:`${(latest?.avg||0)/10*100}%`,background:`linear-gradient(90deg,${C.coral},${C.amber},${C.teal})`,borderRadius:4}}/>
              <div style={{position:'absolute',top:-5,left:`${(latest?.avg||0)/10*100}%`,transform:'translateX(-50%)',width:16,height:16,background:'white',border:`3px solid ${C.teal}`,borderRadius:'50%',boxShadow:'0 2px 8px rgba(0,0,0,.18)'}}/>
            </div>
            <div style={{fontSize:24,fontWeight:700,color:C.teal}}>{latest?.avg?.toFixed(3)||'–'}<span style={{fontSize:11,color:C.textSoft}}>/10</span></div>
          </div>
          <div style={{display:'flex',gap:6}}>
            {latest&&PERSONS.map(p=>(
              <div key={p.id} style={{flex:1,background:'white',border:`1px solid ${C.border}`,borderRadius:6,padding:'5px 4px',textAlign:'center'}}>
                <PersonAvatar id={p.id} size={18}/>
                <div style={{fontSize:13,fontWeight:700,color:p.color,marginTop:2}}>{latest.vals[p.id]}</div>
              </div>
            ))}
          </div>
          <button onClick={()=>setModal({type:'scoreInput'})} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),marginTop:10,width:'100%',fontSize:11}}>+ Neue Ziel-Abfrage</button>
        </div>

        {/* HF Übersicht mit Zählern */}
        <div style={{padding:'12px 16px'}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.textSoft,marginBottom:8}}>Handlungsfelder & Fortschritt</div>
          {HFS.map(h=>{
            const hfInis=initiatives.filter(i=>i.hf===h.id);
            const hfDone=hfInis.filter(i=>i.status==='abgeschlossen').length;
            const hfMassn=cards.filter(c=>c.hf===h.id);
            const hfMassnDone=hfMassn.filter(c=>c.col==='done').length;
            return (
              <div key={h.id} style={{background:h.pale,border:`1px solid ${h.color}30`,borderLeft:`4px solid ${h.color}`,borderRadius:8,padding:'10px 12px',marginBottom:8}}>
                <div style={{fontWeight:700,fontSize:12,color:h.color,marginBottom:4}}>{h.label}</div>
                <div style={{display:'flex',gap:12,fontSize:10,color:C.textMid}}>
                  <span>🚀 {hfInis.length} Initiativen ({hfDone} done)</span>
                  <span>🔧 {hfMassn.length} Massnahmen ({hfMassnDone} done)</span>
                </div>
                <div style={{height:3,background:`${h.color}20`,borderRadius:2,marginTop:6,overflow:'hidden'}}>
                  <div style={{height:'100%',background:h.color,width:`${hfMassn.length?Math.round(hfMassnDone/hfMassn.length*100):0}%`,borderRadius:2}}/>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Kaskade or Agenda */}
      <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>

        {/* Tab bar */}
        <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'8px 16px',display:'flex',gap:8,alignItems:'center'}}>
          <div style={{display:'flex',gap:2,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`}}>
            {[['kaskade','🎯 Kaskade (HF → Initiative)'],['agenda','📋 Workshop-Agenda'],['chart','📈 Score-Verlauf']].map(([id,l])=>(
              <button key={id} onClick={()=>setActiveTab(id)} style={{...s.btn(activeTab===id?C.surface:C.bg,activeTab===id?C.text:C.textMid,`1px solid ${activeTab===id?C.border:'transparent'}`),padding:'5px 12px',fontSize:11,boxShadow:activeTab===id?'0 1px 3px rgba(0,0,0,.07)':'none'}}>{l}</button>
            ))}
          </div>
          <div style={{marginLeft:'auto',display:'flex',gap:8}}>
            <button onClick={()=>startModeration('quarterly')} style={{...s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`),fontWeight:700}}>▶ Moderation starten</button>
            <button onClick={()=>setModal({type:'newInitiative'})} style={s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`)}>+ Initiative (Ebene 2)</button>
            <button onClick={()=>setModal({type:'scoreInput'})} style={s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`)}>+ Score-Abfrage</button>
          </div>
        </div>

        <div style={{flex:1,overflow:'auto',padding:'16px'}}>

          {/* KASKADE TAB: HF → Initiativen → Massnahmen Zähler */}
          {activeTab==='kaskade'&&(
            <div>
              {/* Kaskade Legende */}
              <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',gap:16,alignItems:'center',flexWrap:'wrap'}}>
                <div style={{fontSize:11,fontWeight:700,color:C.textSoft,marginRight:4}}>Inhaltskaskade:</div>
                {Object.entries(KASKADE_META).map(([k,m])=>(
                  <div key={k} style={{display:'flex',alignItems:'center',gap:5}}>
                    <span style={{...s.tag(m.color,`${m.color}18`),fontSize:9}}>{m.icon} Ebene {m.ebene} · {m.label}</span>
                    <span style={{fontSize:9,color:C.textSoft}}>{m.horizon}</span>
                    <span style={{fontSize:8,color:C.textSoft,background:C.bg,padding:'1px 5px',borderRadius:8,border:`1px solid ${C.border}`}}>{m.ort}</span>
                  </div>
                ))}
              </div>

              {/* HF → Initiativen Cards */}
              {HFS.map(h=>{
                const hfInis=initiatives.filter(i=>i.hf===h.id);
                return (
                  <div key={h.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderLeft:`4px solid ${h.color}`,borderRadius:10,marginBottom:16,overflow:'hidden'}}>
                    {/* HF Header */}
                    <div style={{background:h.pale,padding:'12px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <span style={{fontSize:18}}>{KASKADE_META.hf.icon}</span>
                        <div>
                          <div style={{fontWeight:700,fontSize:14,color:h.color}}>{h.label}</div>
                          <div style={{fontSize:10,color:C.textSoft,marginTop:1}}>Ebene 1 · Zeithorizont &gt;1 Jahr · {hfInis.length} Initiative(n)</div>
                        </div>
                      </div>
                      <button onClick={()=>setModal({type:'newInitiative',defaultHf:h.id})} style={{...s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`),fontSize:10}}>+ Initiative</button>
                    </div>

                    {/* Initiativen */}
                    <div style={{padding:'10px 16px'}}>
                      {hfInis.length===0&&(
                        <div style={{fontSize:11,color:C.textSoft,fontStyle:'italic',padding:'8px 0'}}>Noch keine Initiative — im Quartals-Workshop erfassen.</div>
                      )}
                      {hfInis.map(ini=>{
                        const iniCards=cards.filter(c=>c.initiativeId===ini.id);
                        const iniDone=iniCards.filter(c=>c.col==='done').length;
                        const canClose=allMassnahmenDone(ini,cards);
                        const st=iniStatusDef(ini.status);
                        return (
                          <div key={ini.id} style={{background:C.bg,border:`1px solid ${C.border}`,borderLeft:`3px solid ${C.blue}`,borderRadius:8,padding:'10px 12px',marginBottom:8}}>
                            <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                              <span style={{fontSize:14,marginTop:2}}>{KASKADE_META.initiative.icon}</span>
                              <div style={{flex:1}}>
                                <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:4}}>
                                  <span style={{fontWeight:700,fontSize:12,color:C.text}}>{ini.title}</span>
                                  <span style={{...s.tag(st.color,`${st.color}15`),fontSize:8}}>{st.label}</span>
                                  <span style={{fontSize:10,color:C.textSoft}}>{ini.from} → {ini.to}</span>
                                </div>
                                {ini.ergebnis&&<div style={{fontSize:11,color:C.textMid,marginBottom:4}}>📦 {ini.ergebnis}</div>}
                                <div style={{display:'flex',gap:12,fontSize:10,color:C.textSoft,alignItems:'center'}}>
                                  <div style={{display:'flex',alignItems:'center',gap:4}}><PersonAvatar id={ini.owner} size={14}/> {ini.owner}</div>
                                  <span>🔧 {iniCards.length} Massnahmen ({iniDone} abgeschlossen)</span>
                                  {!canClose&&iniCards.length>0&&<span style={{color:C.coral,fontWeight:600}}>🔒 {iniCards.length-iniDone} Massnahme(n) noch offen</span>}
                                  {canClose&&iniCards.length>0&&ini.status!=='abgeschlossen'&&<span style={{color:C.green,fontWeight:600}}>✅ Alle Massnahmen done — kann abgeschlossen werden</span>}
                                </div>
                                {/* Massnahmen Fortschritt */}
                                {iniCards.length>0&&(
                                  <div style={{marginTop:6}}>
                                    <div style={{height:4,background:`${C.blue}20`,borderRadius:2,overflow:'hidden'}}>
                                      <div style={{height:'100%',width:`${Math.round(iniDone/iniCards.length*100)}%`,background:canClose?C.green:C.blue,borderRadius:2}}/>
                                    </div>
                                    <div style={{fontSize:9,color:C.textSoft,marginTop:2}}>{Math.round(iniDone/iniCards.length*100)}% Massnahmen abgeschlossen</div>
                                  </div>
                                )}
                              </div>
                              {/* Status Toggle */}
                              {ini.status!=='abgeschlossen'&&canClose&&(
                                <button onClick={()=>onUpdateInitiative(ini.id,{status:'abgeschlossen',completed:today()})} style={{...s.btn(C.greenP,C.green,`1px solid ${C.green}30`),fontSize:9,flexShrink:0}}>✓ Abschliessen</button>
                              )}
                              {ini.status!=='abgeschlossen'&&!canClose&&(
                                <button onClick={()=>setModal({type:'newThema',defaultIniId:ini.id})} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}30`),fontSize:9,flexShrink:0}}>+ Massnahme</button>
                              )}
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

          {/* AGENDA TAB */}
          {activeTab==='agenda'&&(
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              {/* Tag 1 */}
              <div style={{...s.section}}>
                <div style={{padding:'12px 16px',background:C.teal,color:'white'}}><div style={{fontWeight:700,fontSize:13}}>Tag 1 · 18. März · Rückblick & Orientierung</div></div>
                <div style={{padding:'14px 16px'}}>
                  {[['09:00','Check-in & Energie','Persönliche Runde'],['09:20','Rückblick letztes Quartal','Was erreicht? Was offen? Ampel je HF'],['10:00','⭐ Ziel-Abfrage (1–10)','Gemeinsame Verantwortung erleben'],['10:45','Pause',''],['11:00','Geschäftskontext-Runde','MV · OP · PE · GL je 5 Min'],['12:30','Mittagspause',''],['13:30','Handlungsfelder justieren','Schwerpunkte nächstes Quartal · Neuer Leitgedanke'],['15:30','Themenpool priorisieren','Wirkung vs. Machbarkeit · Swimlane-Zuordnung'],].map(([t,tit,desc],i)=>(
                    <div key={i} style={{display:'flex',gap:8,marginBottom:9}}>
                      <span style={{fontSize:10,color:C.textSoft,width:46,flexShrink:0,fontWeight:500}}>{t}</span>
                      <div><div style={{fontSize:11,fontWeight:600,color:C.text}}>{tit}</div><div style={{fontSize:10,color:C.textMid,lineHeight:1.4}}>{desc}</div></div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Tag 2 */}
              <div style={{...s.section}}>
                <div style={{padding:'12px 16px',background:C.amber,color:'white'}}><div style={{fontWeight:700,fontSize:13}}>Tag 2 · 19. März · Planung & Commitment</div></div>
                <div style={{padding:'14px 16px'}}>
                  {[['08:30','Einstieg & Recap',''],['09:00','Kaskade aktualisieren','Initiativen überprüfen · Neue Massnahmen erfassen'],['10:00','Monatsplanung März','Massnahmen je Swimlane · Kapazität prüfen'],['11:00','Wochenplanung KW 12','Erste Aktivitäten konkret planen'],['11:30','Abhängigkeiten klären','Wer braucht was von wem?'],['13:30','Zusammenarbeit reflektieren','Was läuft gut? Was anders nächstes Quartal?'],['15:00','Board aktualisieren','Gemeinsam eintragen · Commitments'],['15:45','⭐ Check-out Score','Bin ich zufrieden mit dem Ergebnis?'],].map(([t,tit,desc],i)=>(
                    <div key={i} style={{display:'flex',gap:8,marginBottom:9}}>
                      <span style={{fontSize:10,color:C.textSoft,width:46,flexShrink:0,fontWeight:500}}>{t}</span>
                      <div><div style={{fontSize:11,fontWeight:600,color:C.text}}>{tit}</div><div style={{fontSize:10,color:C.textMid,lineHeight:1.4}}>{desc}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CHART TAB */}
          {activeTab==='chart'&&(
            <div style={{...s.section,padding:22}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Entwicklung: {MOTTO}</div>
              <div style={{fontSize:11,color:C.textSoft,marginBottom:16}}>Skala 1–10 · Ziel: 7.0</div>
              <LineChart width={860} height={260} data={chartData} margin={{top:5,right:20,left:0,bottom:5}}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="name" tick={{fontSize:11,fill:C.textSoft}}/>
                  <YAxis domain={[0,10]} tick={{fontSize:11,fill:C.textSoft}}/>
                  <Tooltip contentStyle={{fontSize:11,borderRadius:8,border:`1px solid ${C.border}`}}/>
                  <Legend wrapperStyle={{fontSize:11}}/>
                  <ReferenceLine y={7} stroke={C.teal} strokeDasharray="6 3" label={{value:'Ziel 7.0',position:'right',fontSize:10,fill:C.teal}}/>
                  <Line type="monotone" dataKey="avg" name="Ø Gesamt" stroke={C.teal} strokeWidth={2.5} dot={{r:5,fill:C.teal}}/>
                  {PERSONS.map(p=><Line key={p.id} type="monotone" dataKey={p.id} name={p.id} stroke={p.color} strokeWidth={1.5} dot={{r:3}} strokeDasharray="4 2"/>)}
                </LineChart>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// ══ MONTHLY VIEW (Massnahmen Ebene 3) ════════════════════════════
function MonthlyView({ cards, initiatives, setModal, moveCard, capacity, setCapacity, startModeration, admin }) {
  const [filterIni, setFilterIni] = useState('alle');
  const dates=[{d:'10. Apr 2026',t:'Kundenpräsentation Strategie',c:C.coral},{d:'22. Apr 2026',t:'Teamevent & Klausur',c:C.amber},{d:'02. Mai 2026',t:'Monthly-Treffen',c:C.teal},{d:'10. Mai 2026',t:'Messe / Netzwerkanlass',c:C.blue}];
  const filteredCards = filterIni==='alle' ? cards : cards.filter(c=>c.initiativeId===filterIni);

  return (
    <div style={{display:'grid',gridTemplateColumns:'248px 1fr',minHeight:'calc(100vh - 56px)'}}>
      {/* Sidebar */}
      <div style={{background:C.surface,borderRight:`1px solid ${C.border}`,overflowY:'auto'}}>
        <CapacitySidebar capacity={capacity} cards={cards} month="april" onEdit={()=>setModal({type:'capacity'})}/>

        {/* Initiative Filter */}
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
          <div style={{fontSize:9,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.textSoft,marginBottom:8}}>Filter nach Initiative</div>
          <div onClick={()=>setFilterIni('alle')} style={{padding:'6px 10px',borderRadius:6,background:filterIni==='alle'?C.blueP:C.bg,border:`1px solid ${filterIni==='alle'?C.blue:C.border}`,cursor:'pointer',marginBottom:4,fontSize:11,fontWeight:filterIni==='alle'?700:400,color:filterIni==='alle'?C.blue:C.textMid}}>
            Alle Massnahmen
          </div>
          {initiatives.filter(i=>i.status!=='abgeschlossen').map(ini=>{
            const h=hf(ini.hf);
            return (
              <div key={ini.id} onClick={()=>setFilterIni(ini.id)} style={{padding:'6px 10px',borderRadius:6,background:filterIni===ini.id?C.blueP:C.bg,border:`1px solid ${filterIni===ini.id?C.blue:C.border}`,cursor:'pointer',marginBottom:4}}>
                <div style={{fontSize:9,fontWeight:700,color:h.color,marginBottom:1}}>{h.label.split('·')[0].trim()}</div>
                <div style={{fontSize:11,color:filterIni===ini.id?C.blue:C.text,fontWeight:filterIni===ini.id?700:400,lineHeight:1.3}}>{ini.title.substring(0,36)}{ini.title.length>36?'…':''}</div>
              </div>
            );
          })}
        </div>

        {/* Termine */}
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
          <div style={{fontSize:9,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.textSoft,marginBottom:8}}>Wichtige Termine</div>
          {dates.map(({d,t,c},i)=>(
            <div key={i} style={{display:'flex',gap:7,alignItems:'flex-start',padding:'6px 8px',background:C.bg,borderRadius:6,borderLeft:`3px solid ${c}`,marginBottom:5,border:`1px solid ${C.border}`}}>
              <span style={{fontSize:10,color:C.textSoft,minWidth:42,fontWeight:600}}>{d}</span>
              <span style={{fontSize:11,color:C.text,lineHeight:1.35}}>{t}</span>
            </div>
          ))}
        </div>

        {/* Agenda */}
        <div style={{padding:'12px 16px'}}>
          <div style={{fontSize:9,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase',color:C.textSoft,marginBottom:8}}>Ablauf Monatstreffen</div>
          <div style={{background:C.blueP,borderRadius:8,padding:'10px 12px',border:`1px solid ${C.blue}30`,fontSize:10,color:C.textMid,lineHeight:1.7}}>
            {[['09:00','Check-in'],['09:15','Rückblick Monat'],['10:00','⭐ Score-Abfrage'],['10:30','Massnahmen-Review (Ebene 3)'],['11:30','Neue Massnahmen planen'],['12:30','Mittagspause'],['13:30','Aktivitäten (Ebene 4) besprechen'],['14:30','Wochenplanung'],['15:00','Board & Retro'],['15:30','Check-out']].map(([t,l])=>(
              <div key={t}><strong style={{color:C.textSoft}}>{t}</strong> {l}</div>
            ))}
          </div>
        </div>
      </div>

      {/* Kanban */}
      <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>
        {/* Header */}
        <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'10px 16px',display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
          <span style={{fontSize:10,fontWeight:700,letterSpacing:'.08em',textTransform:'uppercase',color:C.textSoft,whiteSpace:'nowrap'}}>Monatsfokus März 2026 · Massnahmen (Ebene 3)</span>
          <div style={{flex:1,background:C.amberP,border:`1px solid ${C.amber}30`,borderRadius:6,padding:'6px 12px',fontSize:12,fontWeight:600,color:C.amber}}>
            {filterIni!=='alle'
              ? `Initiative: ${initiatives.find(i=>i.id===filterIni)?.title||'–'}`
              : 'Kundenstrategie finalisieren & Onboarding-Leitfaden verabschieden'}
          </div>
          <div style={{display:'flex',gap:5,flexShrink:0}}>
            {[['Aktiv',filteredCards.filter(c=>c.col!=='done').length],['Done',filteredCards.filter(c=>c.col==='done').length]].map(([l,v])=>(
              <div key={l} style={{fontSize:10,padding:'4px 9px',background:C.bg,border:`1px solid ${C.border}`,borderRadius:20,whiteSpace:'nowrap',color:C.textMid}}>{l}: <strong style={{color:C.text}}>{v}</strong></div>
            ))}
            <button onClick={()=>startModeration('monthly')} style={{...s.btn(C.blueP,C.blue,`1px solid ${C.blue}30`),fontWeight:700}}>▶ Moderation</button>
          </div>
        </div>

        {/* Swimlane legend */}
        <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:'5px 16px',display:'flex',gap:14,alignItems:'center',flexWrap:'wrap'}}>
          <span style={{fontSize:9,fontWeight:700,color:C.textSoft,textTransform:'uppercase'}}>Ebenen:</span>
          {SWIMLANES.map(sl=>(
            <div key={sl.id} style={{display:'flex',alignItems:'center',gap:5}}>
              <div style={{width:10,height:10,borderRadius:2,background:sl.color}}/>
              <span style={{fontSize:10,fontWeight:600,color:sl.color}}>{sl.icon} {sl.label}</span>
            </div>
          ))}
          <div style={{marginLeft:'auto',fontSize:9,color:C.textSoft}}>🔒 = Aktivitäten noch offen</div>
        </div>

        <SwimlanesKanban cards={filteredCards} initiatives={initiatives} setModal={setModal} moveCard={moveCard} capacity={capacity} month="april" admin={admin}/>
      </div>
    </div>
  );
}

// ══ WEEKLY VIEW (Aktivitäten Ebene 4) ════════════════════════════
function WeeklyView({ cards, initiatives, setModal, onUpdateAkt, startModeration }) {
  const active=cards.filter(c=>c.col==='bearbeitung'||c.col==='qualitaet');
  const statusMap={GL:{s:'Ausgelastet',c:C.amber,b:C.amberP},MV:{s:'Kapazität frei',c:C.green,b:C.greenP},OP:{s:'Im Blick',c:C.coral,b:C.coralP},PE:{s:'Ausgelastet',c:C.amber,b:C.amberP}};

  // Aktivitäten dieser Woche: alle Akt aus aktiven Massnahmen, die nicht 'done' sind
  const weekAkt = active.flatMap(c=>(c.aktivitaeten||[]).filter(a=>a.col!=='done').map(a=>({...a,massnahme:c})));

  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 310px',minHeight:'calc(100vh - 56px)'}}>
      <div style={{padding:'18px 22px',overflowY:'auto'}}>
        {/* Header */}
        <div style={{background:C.surface,borderRadius:10,padding:'13px 16px',marginBottom:12,boxShadow:'0 1px 4px rgba(0,0,0,.06)',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}>
          <div>
            <div style={{fontSize:14,fontWeight:700}}>Wochenrunde · KW 12</div>
            <div style={{fontSize:11,color:C.textMid,marginTop:1}}>Mi, 18. März 2026 · 09:00–11:00</div>
          </div>
          <div style={{display:'flex',gap:7}}>
            {[['Aktive Massnahmen',active.length,C.teal],['Offene Aktivitäten',weekAkt.length,C.violet]].map(([l,n,c])=>(
              <div key={l} style={{textAlign:'center',background:C.bg,borderRadius:8,padding:'7px 12px',border:`1px solid ${C.border}`}}>
                <div style={{fontSize:18,fontWeight:700,color:c}}>{n}</div>
                <div style={{fontSize:9,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em'}}>{l}</div>
              </div>
            ))}
            <button onClick={()=>startModeration('weekly')} style={{...s.btn(C.amberP,C.amber,`1px solid ${C.amber}40`),fontWeight:700,alignSelf:'center'}}>▶ Moderation</button>
          </div>
        </div>

        {/* Person Status Cards */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
          {PERSONS.map(p=>{
            const pc=active.filter(c=>c.owner===p.id);
            const sm=statusMap[p.id];
            return (
              <div key={p.id} style={{...s.section}}>
                <div style={{padding:'9px 13px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:7}}>
                  <PersonAvatar id={p.id} size={28}/>
                  <div style={{flex:1}}>
                    <div style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</div>
                    <div style={{fontSize:9,color:C.textSoft}}>{p.area}</div>
                  </div>
                  <span style={{fontSize:10,padding:'2px 7px',borderRadius:10,fontWeight:600,background:sm.b,color:sm.c}}>{sm.s}</span>
                </div>
                <div style={{padding:'10px 13px'}}>
                  {pc.length===0&&<div style={{fontSize:11,color:C.textSoft,fontStyle:'italic'}}>Keine aktiven Massnahmen.</div>}
                  {pc.map(c=>{
                    const sw=swimDef(c.swimlane);
                    const ini=initiatives?.find(i=>i.id===c.initiativeId);
                    const openAkt=(c.aktivitaeten||[]).filter(a=>a.col!=='done').length;
                    return (
                      <div key={c.id} onClick={()=>setModal({type:'viewCard',cardId:c.id})} style={{display:'flex',gap:6,marginBottom:5,cursor:'pointer',alignItems:'flex-start'}}>
                        <div style={{width:6,height:6,borderRadius:'50%',background:sw.color,marginTop:4,flexShrink:0}}/>
                        <div style={{flex:1}}>
                          <div style={{fontSize:11,color:C.text,lineHeight:1.4}}>{c.title}</div>
                          {ini&&<div style={{fontSize:9,color:C.textSoft}}>🚀 {ini.title.substring(0,30)}</div>}
                        </div>
                        {openAkt>0&&<span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>{openAkt} Akt.</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* AKTIVITÄTEN BOARD (Ebene 4) */}
        <div style={{background:C.surface,border:`2px solid ${C.violet}30`,borderRadius:10,overflow:'hidden'}}>
          <div style={{background:C.violetP,borderBottom:`1px solid ${C.violet}30`,padding:'10px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:C.violet}}>✅ Aktivitäten diese Woche <span style={{...s.tag(C.violet,`${C.violet}15`),fontSize:9}}>Ebene 4 · 1–10 Tage</span></div>
              <div style={{fontSize:11,color:C.textMid,marginTop:2}}>Alle offenen Aktivitäten aus aktiven Massnahmen — direkt hier auf «In Arbeit» oder «Erledigt» setzen</div>
            </div>
          </div>

          {weekAkt.length===0&&(
            <div style={{padding:'20px',textAlign:'center',fontSize:11,color:C.textSoft,fontStyle:'italic'}}>
              Keine offenen Aktivitäten — alle Massnahmen vollständig durchgearbeitet! 🎉
            </div>
          )}

          {weekAkt.length>0&&(
            <div style={{padding:'12px 16px'}}>
              {/* Grouped by person */}
              {PERSONS.map(p=>{
                const pAkt=weekAkt.filter(a=>a.owner===p.id);
                if(pAkt.length===0)return null;
                return (
                  <div key={p.id} style={{marginBottom:12}}>
                    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
                      <PersonAvatar id={p.id} size={20}/>
                      <span style={{fontSize:12,fontWeight:700,color:p.color}}>{p.id} · {p.role}</span>
                      <span style={{...s.tag(C.violet,C.violetP),fontSize:8}}>{pAkt.length} offen</span>
                    </div>
                    {pAkt.map(a=>{
                      const sw=swimDef(a.massnahme.swimlane);
                      const ini=initiatives?.find(i=>i.id===a.massnahme.initiativeId);
                      const ast=AKT_STATUS.find(st=>st.id===a.col)||AKT_STATUS[0];
                      return (
                        <div key={a.id} style={{display:'flex',gap:8,padding:'8px 10px',background:a.col==='in-arbeit'?C.blueP:C.bg,borderRadius:6,marginBottom:4,border:`1px solid ${a.col==='in-arbeit'?C.blue:C.border}`,alignItems:'center'}}>
                          <div style={{flex:1}}>
                            <div style={{fontSize:11,fontWeight:500,color:C.text}}>{a.title}</div>
                            <div style={{fontSize:9,color:C.textSoft,marginTop:1,display:'flex',gap:6}}>
                              <span style={{color:sw.color}}>{sw.icon} {a.massnahme.title.substring(0,30)}{a.massnahme.title.length>30?'…':''}</span>
                              {ini&&<span>🚀 {ini.title.substring(0,20)}…</span>}
                              <span>{a.effort||0.5} AT</span>
                            </div>
                          </div>
                          <button onClick={()=>onUpdateAkt(a.massnahme.id,a.id,a.col==='offen'?'in-arbeit':'done')} style={{...s.btn(ast.bg,ast.color,`1px solid ${ast.color}30`),padding:'4px 10px',fontSize:9,flexShrink:0}}>
                            {a.col==='offen'?'▶ Starten':'✓ Erledigen'}
                          </button>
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

      {/* Right: Agenda */}
      <div style={{...s.section,borderRadius:0,borderTop:'none',borderRight:'none',borderBottom:'none',borderLeft:`1px solid ${C.border}`}}>
        <div style={{padding:'12px 14px',background:C.tealD,color:'white'}}><div style={{fontWeight:700,fontSize:12}}>⚡ Wochenrunde · Ablauf</div><div style={{fontSize:10,opacity:.8,marginTop:1}}>2 Stunden · 18. März</div></div>
        <div style={{padding:'12px 14px',overflowY:'auto'}}>
          {[['09:00','Einstieg (5 Min)','Energie 1–3.'],['09:05','Status-Runde (30 Min)','Was gemacht? Massnahmen-Status prüfen.'],['09:35','Aktivitäten (20 Min)','Ebene 4 durchgehen — wer macht was bis wann?'],['09:55','Blocker & Abhängigkeiten (15 Min)','Was hängt voneinander ab?'],['10:10','Kapazitäten (10 Min)','Wer hat Luft? Wer ist am Limit?'],['10:20','Abstimmungen (25 Min)','Nur was heute entschieden werden muss.'],['10:45','Ausblick (10 Min)','Board anpassen.'],['10:55','Check-out (5 Min)','Eine Sache mitnehmen.']].map(([t,tit,desc],i)=>(
            <div key={i} style={{display:'flex',gap:7,marginBottom:9}}>
              <span style={{fontSize:10,color:C.textSoft,width:46,flexShrink:0,fontWeight:500}}>{t}</span>
              <div><div style={{fontSize:11,fontWeight:600,color:C.text}}>{tit}</div><div style={{fontSize:10,color:C.textMid,lineHeight:1.4,marginTop:1}}>{desc}</div></div>
            </div>
          ))}
          <div style={{background:C.coralP,borderRadius:7,padding:'9px 11px',marginTop:8,fontSize:10,color:C.coral,lineHeight:1.5}}><strong style={{display:'block',marginBottom:1}}>Spielregeln</strong>📵 Handy weg · 💻 Laptop nur fürs Board · ⏱ Thema &gt;5 Min → Folgetermin</div>
          {/* Kaskaden Reminder */}
          <div style={{background:C.violetP,borderRadius:7,padding:'9px 11px',marginTop:8,fontSize:10,color:C.violet,lineHeight:1.6}}>
            <strong style={{display:'block',marginBottom:3}}>Kaskaden-Fokus Weekly</strong>
            <div>✅ <strong>Ebene 4</strong> Aktivitäten: status setzen</div>
            <div>🔧 <strong>Ebene 3</strong> Massnahmen: Fortschritt prüfen</div>
            <div style={{marginTop:2,fontSize:9,color:C.textSoft}}>Ebene 1+2 → im Quarterly / Monthly</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══ HISTORY VIEW ═════════════════════════════════════════════════
function HistoryView({ cards, sessions, scores, initiatives }) {
  const [tab,setTab]=useState('scores');
  const chartData=scores.map(sc=>({name:sc.quarter,...sc.vals,avg:sc.avg}));
  const done=cards.filter(c=>c.col==='done').sort((a,b)=>(b.completed||'').localeCompare(a.completed||''));
  const typeMeta={quarterly:{label:'Quartals-Workshop',color:C.teal},monthly:{label:'Monatstreffen',color:C.blue},weekly:{label:'Wochenrunde',color:C.amber}};

  return (
    <div style={{padding:'20px 24px',maxWidth:1100,margin:'0 auto'}}>
      <div style={{marginBottom:16}}><div style={{fontSize:17,fontWeight:700}}>Verlauf & Dokumentation</div><div style={{fontSize:12,color:C.textMid,marginTop:2}}>Historische Entwicklung · Kaskade · Treffen · Erkenntnisse</div></div>
      <div style={{display:'flex',gap:3,background:C.bg,padding:3,borderRadius:8,marginBottom:18,border:`1px solid ${C.border}`,width:'fit-content'}}>
        {[['scores','📈 Ziel-Entwicklung'],['kaskade','🎯 Kaskade gesamt'],['sessions','📋 Protokolle'],['retros','🔄 Retrospektiven'],['done','✅ Abgeschlossen']].map(([id,l])=>(
          <button key={id} onClick={()=>setTab(id)} style={{...s.btn(tab===id?C.surface:C.bg,tab===id?C.text:C.textMid,`1px solid ${tab===id?C.border:'transparent'}`),boxShadow:tab===id?'0 1px 3px rgba(0,0,0,.07)':'none',padding:'6px 14px',fontSize:12}}>{l}</button>
        ))}
      </div>

      {tab==='scores'&&(
        <div>
          <div style={{...s.section,padding:22,marginBottom:14}}>
            <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>{MOTTO}</div>
            <LineChart width={900} height={220} data={chartData} margin={{top:5,right:20,left:0,bottom:5}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fontSize:11,fill:C.textSoft}}/>
                <YAxis domain={[0,10]} tick={{fontSize:11,fill:C.textSoft}}/>
                <Tooltip contentStyle={{fontSize:11,borderRadius:8,border:`1px solid ${C.border}`}}/>
                <Legend wrapperStyle={{fontSize:11}}/>
                <ReferenceLine y={7} stroke={C.teal} strokeDasharray="6 3" label={{value:'Ziel 7.0',position:'right',fontSize:10,fill:C.teal}}/>
                <Line type="monotone" dataKey="avg" name="Ø Gesamt" stroke={C.teal} strokeWidth={2.5} dot={{r:5,fill:C.teal}}/>
                {PERSONS.map(p=><Line key={p.id} type="monotone" dataKey={p.id} name={p.id} stroke={p.color} strokeWidth={1.5} dot={{r:3}} strokeDasharray="4 2"/>)}
              </LineChart>
          </div>
        </div>
      )}

      {tab==='kaskade'&&(
        <div>
          {HFS.map(h=>{
            const hfInis=initiatives.filter(i=>i.hf===h.id);
            return (
              <div key={h.id} style={{...s.section,marginBottom:12,overflow:'visible'}}>
                <div style={{padding:'10px 16px',background:h.pale,borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:8}}>
                  <span style={{fontWeight:700,fontSize:13,color:h.color}}>{KASKADE_META.hf.icon} {h.label}</span>
                  <span style={{fontSize:10,color:C.textSoft}}>Ebene 1</span>
                </div>
                {hfInis.map(ini=>{
                  const iniCards=cards.filter(c=>c.initiativeId===ini.id);
                  const iniDone=iniCards.filter(c=>c.col==='done').length;
                  const st=iniStatusDef(ini.status);
                  return (
                    <div key={ini.id} style={{padding:'10px 16px 10px 28px',borderBottom:`1px solid ${C.border}`}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                        <span style={{fontSize:11}}>{KASKADE_META.initiative.icon}</span>
                        <span style={{fontWeight:600,fontSize:12}}>{ini.title}</span>
                        <span style={{...s.tag(st.color,`${st.color}15`),fontSize:8}}>{st.label}</span>
                        <span style={{fontSize:10,color:C.textSoft}}>{ini.from} → {ini.to}</span>
                        <span style={{fontSize:10,color:C.textSoft,marginLeft:'auto'}}>{iniDone}/{iniCards.length} Massnahmen done</span>
                      </div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:4,paddingLeft:20}}>
                        {iniCards.map(c=>(
                          <span key={c.id} style={{...s.tag(c.col==='done'?C.green:C.amber,c.col==='done'?C.greenP:C.amberP),fontSize:8}}>
                            {KASKADE_META.massnahme.icon} {c.title.substring(0,25)}{c.title.length>25?'…':''} {c.col==='done'?'✓':''}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {tab==='sessions'&&(
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {[...sessions].reverse().map(ses=>{
            const tm=typeMeta[ses.type]||typeMeta.weekly;
            return (
              <div key={ses.id} style={{...s.section}}>
                <div style={{padding:'9px 14px',background:`${tm.color}10`,borderBottom:`1px solid ${C.border}`,display:'flex',gap:10,alignItems:'center'}}>
                  <span style={s.tag(tm.color,`${tm.color}15`)}>{tm.label}</span>
                  <span style={{fontSize:13,fontWeight:700}}>{ses.date}</span>
                  <div style={{display:'flex',gap:3}}>{ses.participants.map(p=><PersonAvatar key={p} id={p} size={18}/>)}</div>
                  {ses.score&&<span style={{marginLeft:'auto',fontSize:12,fontWeight:700,color:C.teal}}>Score: {ses.score}/10</span>}
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr'}}>
                  {[['📋 Highlights',ses.highlights],['📌 Beschlüsse',ses.decisions],['⏳ Offenes',ses.open]].map(([l,v],i)=>(
                    <div key={l} style={{padding:'11px 14px',borderRight:i<2?`1px solid ${C.border}`:'none'}}>
                      <div style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:5}}>{l}</div>
                      <div style={{fontSize:12,color:C.textMid,lineHeight:1.5}}>{v||'–'}</div>
                    </div>
                  ))}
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
                <div style={{display:'flex',gap:5,marginBottom:6}}>
                  <span style={s.tag(h.color,h.pale)}>{h.label}</span>
                  <span style={s.tag(sw.color,sw.pale)}>{sw.icon} {sw.label}</span>
                </div>
                <div style={{fontSize:13,fontWeight:700,marginBottom:8}}>{c.title}</div>
                {[['✅ Gut',c.retro.gut,C.green],['⚠️ Verbesserung',c.retro.schlecht,C.coral],['📌 Beschlüsse',c.retro.beschluesse,C.tealD]].map(([l,v,col])=>v&&(
                  <div key={l} style={{marginBottom:5}}><div style={{fontSize:10,fontWeight:700,color:col,marginBottom:1}}>{l}</div><div style={{fontSize:11,color:C.textMid,lineHeight:1.4}}>{v}</div></div>
                ))}
              </div>
            );
          })}
          {done.filter(c=>c.retro).length===0&&<div style={{...s.section,padding:24,color:C.textSoft,gridColumn:'1/-1',textAlign:'center'}}>Noch keine Retrospektiven.</div>}
        </div>
      )}

      {tab==='done'&&(
        <div style={{display:'flex',flexDirection:'column',gap:5}}>
          {done.map(c=>{
            const h=hf(c.hf);const sw=swimDef(c.swimlane);
            const ini=initiatives?.find(i=>i.id===c.initiativeId);
            return (
              <div key={c.id} style={{...s.section,padding:'10px 14px',display:'flex',alignItems:'center',gap:10}}>
                <div style={{width:4,height:32,background:h.color,borderRadius:2,flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:13,fontWeight:600}}>{c.title}</div>
                  <div style={{display:'flex',gap:6,marginTop:3,flexWrap:'wrap'}}>
                    <span style={s.tag(h.color,h.pale)}>{h.label}</span>
                    {ini&&<span style={s.tag(C.blue,C.blueP)}>🚀 {ini.title.substring(0,25)}</span>}
                    <span style={s.tag(sw.color,sw.pale)}>{sw.icon} {sw.label}</span>
                    <span style={{fontSize:10,color:C.textSoft}}>Done: {c.completed||'–'}</span>
                    {c.retro&&<span style={s.tag(C.coral,C.coralP)}>Retro ✓</span>}
                  </div>
                </div>
                <PersonAvatar id={c.owner} size={24}/>
              </div>
            );
          })}
          {done.length===0&&<div style={{...s.section,padding:24,textAlign:'center',color:C.textSoft}}>Noch keine abgeschlossenen Massnahmen.</div>}
        </div>
      )}
    </div>
  );
}

// ══ COCKPIT DATA ═════════════════════════════════════════════════
const MONTHS = ['Okt','Nov','Dez','Jan','Feb','Mär'];
const KPI_MAIN = [
  { id:'ebit', label:'EBIT-Marge',             value:11.4, unit:'%',   trend:'green', delta:'▲ +1.2 pp', ziel:'Ziel: 12%',  color:C.teal,  spark:[9.2,9.8,10.1,10.5,11.0,11.4] },
  { id:'umw',  label:'Umsatzwachstum (YTD)',   value:8.3,  unit:'%',   trend:'green', delta:'+8.3%',     ziel:'Plan: 7%',   color:C.teal,  spark:[2.1,3.8,5.2,6.1,7.4,8.3] },
  { id:'nps',  label:'Net Promoter Score',     value:42,   unit:'',    trend:'green', delta:'▲ +6',      ziel:'Ziel: +40',  color:C.blue,  spark:[28,31,33,36,38,42] },
  { id:'maz',  label:'Mitarbeiterzufriedenheit',value:7.4, unit:'/10', trend:'amber', delta:'▼ –0.3',    ziel:'Ziel: 7.8',  color:C.amber, spark:[7.9,7.8,7.7,7.6,7.7,7.4] },
];
const KPI_MINI = [
  { id:'liq',  label:'Liquidität (Grad 2)',    value:1.24, unit:'',    trend:'green', delta:'solide',    ziel:'Ziel: >1.0',  color:C.teal,   spark:[1.05,1.08,1.12,1.18,1.21,1.24] },
  { id:'kb',   label:'Kundenbindungsrate',     value:88.2, unit:'%',   trend:'amber', delta:'▼ –0.8 pp', ziel:'Ziel: 90%',   color:C.blue,   spark:[89.5,89.4,89.0,88.8,88.5,88.2] },
  { id:'pal',  label:'Personalauslastung',     value:84.0, unit:'%',   trend:'green', delta:'▲ +2 pp',   ziel:'Ziel: 80–90', color:C.amber,  spark:[79,80,81,82,83,84] },
  { id:'flu',  label:'Fluktuation (12 Mon.)',  value:8.5,  unit:'%',   trend:'amber', delta:'▲ +1.5 pp', ziel:'Ziel: <8%',   color:C.coral,  spark:[6.2,6.5,7.0,7.5,8.0,8.5] },
  { id:'aue',  label:'Auftragseingang vs. Plan',value:104, unit:'%',   trend:'green', delta:'+4%',       ziel:'Plan: 100%',  color:C.teal,   spark:[96,98,101,100,103,104] },
  { id:'pue',  label:'Projektpünktlichkeit',   value:73,   unit:'%',   trend:'amber', delta:'▼ –4 pp',   ziel:'Ziel: 80%',   color:C.violet, spark:[82,80,79,77,75,73] },
  { id:'wei',  label:'Weiterempfehlungsrate',  value:68,   unit:'%',   trend:'green', delta:'▲ +5 pp',   ziel:'Ziel: 65%',   color:C.blue,   spark:[58,60,62,63,65,68] },
  { id:'inn',  label:'Innovationsprojekte',    value:4,    unit:'aktiv',trend:'green', delta:'neu: 1',    ziel:'Ziel: 3–5',   color:C.violet, spark:[2,2,3,3,4,4] },
];
const INIT_RESSORTS = {
  GL:{ name:'Geschäftsleitung', role:'Strategie · Finanzen · Markt · Gesamtverantwortung', status:'green', statusLabel:'auf Kurs',
    highlights:'EBIT-Marge erstmals über 11%. Umsatzwachstum läuft 1.3 pp über Plan. Strategiegespräch mit Investoren erfolgreich abgeschlossen.',
    risiken:'Eigenkapitalquote leicht unter Zielband — Haupttreiber: Wachstumsinvestitionen Q1. Planung für H2 läuft.',
    entscheid:'Freigabe CRM-Investition bis 15. April (Budget: CHF 45k)', entscheidUrgent:true },
  MV:{ name:'Marketing & Vertrieb', role:'Kundengewinnung · Kommunikation · Marktentwicklung', status:'green', statusLabel:'auf Kurs',
    highlights:'NPS neuer Höchststand (+42). Auftragseingang 4% über Plan. Neuer Grosskunde gewonnen (Vertrag ab Mai).',
    risiken:'Kundenbindungsrate leicht unter Ziel — Churn-Analyse läuft. Bestandskundenprogramm in Vorbereitung.',
    entscheid:'Zur Kenntnis: Neuer Vertriebskanal (Online) in Pilotphase ab April', entscheidUrgent:false },
  OP:{ name:'Operations & Qualität', role:'Leistungserbringung · Prozesse · Qualitätssicherung', status:'amber', statusLabel:'im Blick',
    highlights:'Prozesshandbuch v1 finalisiert. Qualitätsstandards in 3 Bereichen eingeführt. Durchlaufzeit Kernprozess um 15% reduziert.',
    risiken:'Projektpünktlichkeit unter Ziel (73% statt 80%) — Hauptursache: Ressourcenengpass in Q1. Massnahme: externe Unterstützung prüfen.',
    entscheid:'Entscheid über Kapazitätserweiterung OP (1.0 FTE) für Q3 nötig', entscheidUrgent:true },
  PE:{ name:'Personal & Entwicklung', role:'HR · Führungskultur · Kompetenzentwicklung · Talente', status:'amber', statusLabel:'im Blick',
    highlights:'Onboarding v2 pilotiert — positives Feedback. Führungstraining Q1 abgeschlossen (12 Teilnehmende). 2 neue Stellen besetzt.',
    risiken:'Mitarbeiterzufriedenheit leicht gesunken (7.4). Fluktuation über Ziel. Ursachen-Analyse Q2 geplant. Retention-Massnahmen priorisiert.',
    entscheid:'Genehmigung Weiterbildungsbudget +CHF 20k für Führungskräfte', entscheidUrgent:false },
};
const TREND_DATA = MONTHS.map((m,i)=>({name:m,
  EBIT:[9.2,9.8,10.1,10.5,11.0,11.4][i],
  Umw_ist:[2.1,3.8,5.2,6.1,7.4,8.3][i], Umw_plan:[2.0,3.5,5.0,5.8,7.0,7.0][i],
  NPS:[28,31,33,36,38,42][i], MaZ:[7.9,7.8,7.7,7.6,7.7,7.4][i],
  Pue:[82,80,79,77,75,73][i],
}));

function Sparkline({ data, color }) {
  const w=80, h=20;
  const min=Math.min(...data), max=Math.max(...data);
  const range=max-min||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-min)/range)*(h-4)+2}`).join(' ');
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{flex:1}}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function KpiCard({ kpi, mini=false }) {
  const tc = {green:{bg:'#EAF3DE',color:'#3B6D11'},amber:{bg:'#FAEEDA',color:'#854F0B'},red:{bg:'#FCEBEB',color:'#A32D2D'}}[kpi.trend]||{bg:C.bg,color:C.textSoft};
  return (
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:mini?'10px 12px':'12px 14px',position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:kpi.color,borderRadius:'10px 10px 0 0'}}/>
      <div style={{fontSize:11,color:C.textSoft,marginBottom:4,marginTop:2}}>{kpi.label}</div>
      <div style={{fontSize:mini?17:22,fontWeight:500,color:C.text,lineHeight:1}}>
        {typeof kpi.value==='number'&&kpi.value>=1000?kpi.value.toLocaleString('de-CH'):kpi.value}
        <span style={{fontSize:13,color:C.textSoft,marginLeft:2}}>{kpi.unit}</span>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:6,marginTop:8}}>
        <span style={{background:tc.bg,color:tc.color,fontSize:11,fontWeight:500,padding:'2px 7px',borderRadius:20,flexShrink:0}}>{kpi.delta}</span>
        <div style={{flex:1,height:20,display:'flex',alignItems:'center'}}>
          <Sparkline data={kpi.spark} color={kpi.color}/>
        </div>
        <span style={{fontSize:11,color:C.textSoft,whiteSpace:'nowrap'}}>{kpi.ziel}</span>
      </div>
    </div>
  );
}

function RessortCard({ pid, data, onChange }) {
  const p=person(pid);
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState(data);
  const tc={green:{bg:'#EAF3DE',color:'#3B6D11'},amber:{bg:'#FAEEDA',color:'#854F0B'},red:{bg:'#FCEBEB',color:'#A32D2D'}}[data.status]||{bg:C.bg,color:C.textSoft};
  const inp={width:'100%',background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,padding:'6px 8px',fontSize:11,color:C.text,fontFamily:'inherit',outline:'none',resize:'vertical',minHeight:50,marginTop:3};
  const save=()=>{onChange(pid,draft);setEditing(false);};
  return (
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,overflow:'hidden'}}>
      <div style={{padding:'9px 14px',display:'flex',alignItems:'center',gap:8,borderBottom:`1px solid ${C.border}`,background:`${p.color}08`}}>
        <div style={{width:28,height:28,borderRadius:'50%',background:`${p.color}20`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:600,color:p.color,flexShrink:0}}>{pid}</div>
        <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:C.text}}>{data.name}</div><div style={{fontSize:11,color:C.textSoft}}>{data.role}</div></div>
        <span style={{fontSize:11,fontWeight:500,padding:'2px 8px',borderRadius:20,background:tc.bg,color:tc.color}}>{data.statusLabel}</span>
        <button onClick={()=>{setDraft(data);setEditing(!editing);}} style={{...s.btn(editing?C.tealP:C.bg,editing?C.tealD:C.textMid,`1px solid ${C.border}`),padding:'3px 8px',fontSize:9}}>{editing?'×':'✏'}</button>
      </div>
      <div style={{padding:'10px 14px'}}>
        {editing?(
          <>
            {[['highlights','📋 Highlights'],['risiken','⚠️ Risiken / Blocker'],['entscheid','📌 Entscheidungsbedarf']].map(([k,l])=>(
              <div key={k} style={{marginBottom:8}}>
                <div style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:2}}>{l}</div>
                <textarea style={inp} value={draft[k]} onChange={e=>setDraft(p=>({...p,[k]:e.target.value}))}/>
              </div>
            ))}
            <div style={{display:'flex',gap:8,alignItems:'center',marginTop:4,flexWrap:'wrap'}}>
              <label style={{fontSize:11,color:C.textSoft,display:'flex',alignItems:'center',gap:4,cursor:'pointer'}}>
                <input type="checkbox" checked={draft.entscheidUrgent} onChange={e=>setDraft(p=>({...p,entscheidUrgent:e.target.checked}))}/> Dringend
              </label>
              <select style={{...s.input,width:'auto',padding:'4px 8px',fontSize:11,marginBottom:0}} value={draft.status} onChange={e=>setDraft(p=>({...p,status:e.target.value,statusLabel:e.target.value==='green'?'auf Kurs':e.target.value==='amber'?'im Blick':'kritisch'}))}>
                <option value="green">auf Kurs</option>
                <option value="amber">im Blick</option>
                <option value="red">kritisch</option>
              </select>
              <button onClick={save} style={s.btn(C.teal)}>Speichern</button>
            </div>
          </>
        ):(
          <>
            {[['highlights','📋 Highlights'],['risiken','⚠️ Risiken / Blocker']].map(([k,l])=>(
              <div key={k} style={{marginBottom:8}}>
                <div style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:3}}>{l}</div>
                <div style={{fontSize:12,color:C.text,lineHeight:1.5}}>{data[k]}</div>
              </div>
            ))}
            <div style={{fontSize:10,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:4}}>📌 Entscheidungsbedarf</div>
            <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,padding:'3px 10px',borderRadius:20,
              background:data.entscheidUrgent?'#FCEBEB':'#EAF3DE',color:data.entscheidUrgent?'#A32D2D':'#3B6D11',
              border:`1px solid ${data.entscheidUrgent?'#F7C1C1':'#C0DD97'}`}}>
              {data.entscheidUrgent?'⚡ Dringend:':'✓'} {data.entscheid}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function CockpitView({ ressorts, onRessortChange, cards, setView }) {
  const [tab,setTab]=useState('overview');
  const blockedCards=cards.filter(c=>c.col!=='done'&&(c.aktivitaeten||[]).some(a=>a.col!=='done')&&(c.col==='retro'||c.col==='qualitaet'));
  const urgentEntscheide=Object.entries(ressorts).filter(([,r])=>r.entscheidUrgent);
  const ChartBox=({title,children,legend})=>(
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'14px 16px'}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
        <span style={{fontSize:13,fontWeight:600}}>{title}</span>
        {legend&&<div style={{display:'flex',gap:8,marginLeft:'auto'}}>{legend.map(([l,c])=><span key={l} style={{display:'flex',alignItems:'center',gap:4,fontSize:11,color:C.textSoft}}><span style={{width:10,height:10,borderRadius:2,background:c,display:'inline-block'}}/>{l}</span>)}</div>}
      </div>
      {children}
    </div>
  );
  return (
    <div style={{padding:'16px 24px',maxWidth:980,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
        <div style={{display:'flex',gap:4,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`,width:'fit-content'}}>
          {[['overview','📊 Gesamtübersicht'],['ressorts','👤 Ressort-Updates'],['trends','📈 Trends'],['rhythmus','🔄 Steuerungsrhythmus']].map(([id,l])=>(
            <button key={id} onClick={()=>setTab(id)} style={{...s.btn(tab===id?C.surface:C.bg,tab===id?C.text:C.textMid,`1px solid ${tab===id?C.border:'transparent'}`),padding:'5px 14px',fontSize:12,boxShadow:tab===id?'0 1px 3px rgba(0,0,0,.07)':'none'}}>{l}</button>
          ))}
        </div>
        <button onClick={()=>setView('quarterly')} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),fontSize:11,padding:'5px 12px'}}>← Zurück zum Board</button>
      </div>

      {tab==='overview'&&(<>
        {(urgentEntscheide.length>0||blockedCards.length>0)&&(
          <div style={{background:'#FCEBEB',border:'1px solid #F7C1C1',borderRadius:10,padding:'10px 16px',marginBottom:14,display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
            <div style={{fontSize:11,fontWeight:700,color:'#A32D2D'}}>⚡ Dringend</div>
            {urgentEntscheide.map(([pid,r])=><span key={pid} style={{fontSize:11,padding:'2px 10px',borderRadius:20,background:'#FCEBEB',color:'#A32D2D',border:'1px solid #F7C1C1'}}>{pid}: {r.entscheid}</span>)}
            {blockedCards.map(c=><span key={c.id} style={{fontSize:11,padding:'2px 10px',borderRadius:20,background:C.amberP,color:C.amber,border:`1px solid ${C.amber}30`}}>🔒 {c.title.substring(0,30)}</span>)}
          </div>
        )}
        <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.08em',marginBottom:8}}>Gesamtsteuerung · Führungsebene</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:14}}>{KPI_MAIN.map(k=><KpiCard key={k.id} kpi={k}/>)}</div>
        <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.08em',marginBottom:8}}>Ressort-Indikatoren</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:14}}>{KPI_MINI.map(k=><KpiCard key={k.id} kpi={k} mini/>)}</div>
        <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:'14px 16px'}}>
          <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:10}}>Verbindung Cockpit — Inhaltskaskade</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8}}>
            {[[C.teal,C.tealP,'🎯 Handlungsfeld (Ebene 1)','Strategische KPIs als Zielbild (EBIT-Marge, Umsatzwachstum, NPS)'],
              [C.amber,C.amberP,'🚀 Initiative (Ebene 2)','Initiativen als Fortschrittsindikator (z.B. CRM)'],
              [C.blue,C.blueP,'🔧 Massnahme (Ebene 3)','Ressort-Updates spiegeln Massnahmenfortschritt'],
              [C.violet,C.violetP,'✅ Aktivität (Ebene 4)','Wöchentliche Blocker direkt sichtbar'],
            ].map(([c,p,title,desc])=>(
              <div key={title} style={{background:p,borderRadius:8,padding:'10px 12px',borderLeft:`3px solid ${c}`}}>
                <div style={{fontSize:11,fontWeight:700,color:c,marginBottom:4}}>{title}</div>
                <div style={{fontSize:11,color:C.textMid,lineHeight:1.4}}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </>)}

      {tab==='ressorts'&&(<>
        <div style={{fontSize:11,color:C.textSoft,marginBottom:14}}>Qualitative Ressort-Updates · März 2026 — Felder direkt bearbeitbar (✏)</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          {['GL','MV','OP','PE'].map(pid=><RessortCard key={pid} pid={pid} data={ressorts[pid]} onChange={onRessortChange}/>)}
        </div>
      </>)}

      {tab==='trends'&&(
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <ChartBox title="EBIT-Marge (%)" legend={[['IST',C.teal],['Ziel 12%',C.border]]}>
            <LineChart width={440} height={180} data={TREND_DATA} margin={{top:5,right:10,left:-10,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/><YAxis domain={[8,14]} tick={{fontSize:10,fill:C.textSoft}}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/><ReferenceLine y={12} stroke={C.border} strokeDasharray="5 3"/>
              <Line type="monotone" dataKey="EBIT" stroke={C.teal} strokeWidth={2} dot={{r:3}} name="IST"/>
            </LineChart>
          </ChartBox>
          <ChartBox title="Umsatzwachstum YTD (%)" legend={[['IST',C.blue],['Plan',C.border]]}>
            <BarChart width={440} height={180} data={TREND_DATA} margin={{top:5,right:10,left:-10,bottom:5}} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/><YAxis domain={[0,10]} tick={{fontSize:10,fill:C.textSoft}}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/>
              <Bar dataKey="Umw_ist" fill={C.blue} name="IST" radius={[3,3,0,0]}/><Bar dataKey="Umw_plan" fill={C.border} name="Plan" radius={[3,3,0,0]}/>
            </BarChart>
          </ChartBox>
          <ChartBox title="NPS & Mitarbeiterzufriedenheit" legend={[['NPS',C.blue],['MaZ ×10',C.amber]]}>
            <LineChart width={440} height={180} data={TREND_DATA} margin={{top:5,right:10,left:-10,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/><YAxis domain={[20,50]} tick={{fontSize:10,fill:C.textSoft}}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/>
              <Line type="monotone" dataKey="NPS" stroke={C.blue} strokeWidth={2} dot={{r:3}} name="NPS"/>
              <Line type="monotone" dataKey={(d)=>d.MaZ*5} stroke={C.amber} strokeWidth={2} dot={{r:3}} name="MaZ ×5"/>
            </LineChart>
          </ChartBox>
          <ChartBox title="Projektpünktlichkeit (%)">
            <LineChart width={440} height={180} data={TREND_DATA} margin={{top:5,right:10,left:-10,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fontSize:10,fill:C.textSoft}}/><YAxis domain={[65,90]} tick={{fontSize:10,fill:C.textSoft}}/>
              <Tooltip contentStyle={{fontSize:11,borderRadius:8}}/><ReferenceLine y={80} stroke={C.border} strokeDasharray="5 3" label={{value:'Ziel 80%',position:'right',fontSize:9,fill:C.textSoft}}/>
              <Line type="monotone" dataKey="Pue" stroke={C.violet} strokeWidth={2} dot={{r:3}} name="IST (%)"/>
            </LineChart>
          </ChartBox>
        </div>
      )}

      {tab==='rhythmus'&&(
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12}}>
          {[
            {title:'Wochenrunde',sub:'Asynchron + 30 Min.',color:C.blue,fokus:'Abweichungen · operative Blocker',items:[['Cockpit vor dem Treffen lesen','10 Min. Vorab-Check, kein Briefing nötig'],['Ampel-Status + Abweichungen besprechen','Nur rote / amber KPIs kommen auf die Agenda'],['Blocker + Entscheidungsbedarf klären','Qualitative Felder im Ressort-Tab vorbefüllt']]},
            {title:'Monatstreffen',sub:'90–120 Min. synchron',color:C.teal,fokus:'Monatstrendanalyse · Massnahmen',items:[['Cockpit-Review eröffnet das Treffen','Trends-Tab + Ressort-Updates, 15 Min.'],['KPI-Kommentierung je Bereich','Jede Person kommentiert die eigenen Indikatoren'],['Entscheidungsbedarf strukturiert behandeln','Aus Flags im Ressort-Tab priorisieren']]},
            {title:'Quartals-Workshop',sub:'1–2 Tage, strategisch',color:C.amber,fokus:'Strategische Steuerung · Kurskorrektur',items:[['Quartalsrückblick: alle KPIs im Jahresvergleich','Trends-Tab mit erweitertem Zeitraum'],['Neue Ziele + Handlungsfelder setzen','Zielwerte im Cockpit aktualisieren'],['Board-Kaskade mit Cockpit verknüpfen','KPIs direkt mit Initiativen und Massnahmen verbinden']]},
          ].map(({title,sub,color,fokus,items})=>(
            <div key={title} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,overflow:'hidden'}}>
              <div style={{padding:'10px 14px',borderBottom:`1px solid ${C.border}`,borderLeft:`3px solid ${color}`}}>
                <div style={{fontSize:13,fontWeight:600,color:C.text}}>{title}</div>
                <div style={{fontSize:11,color:C.textSoft,marginTop:1}}>{sub}</div>
              </div>
              <div style={{padding:'10px 14px'}}>
                {items.map(([text,note],i)=>(
                  <div key={i} style={{display:'flex',gap:8,marginBottom:10}}>
                    <div style={{width:20,height:20,borderRadius:4,background:`${color}15`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1}}>
                      <div style={{width:6,height:6,borderRadius:'50%',background:color}}/>
                    </div>
                    <div><div style={{fontSize:11,fontWeight:500,color:C.text,lineHeight:1.4}}>{text}</div><div style={{fontSize:10,color:C.textSoft,marginTop:1}}>{note}</div></div>
                  </div>
                ))}
                <div style={{height:1,background:C.border,margin:'8px 0'}}/>
                <div style={{fontSize:11,color:C.textSoft}}>Fokus: {fokus}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══ AGENDAS ═══════════════════════════════════════════════════════
const AGENDAS = {
  quarterly: {
    label: 'Quartals-Workshop',
    color: C.teal,
    icon: '🗓',
    intro: 'Geführter Quartals-Workshop · 2 Tage · Strategische Planung & Commitment',
    steps: [
      { id:'q1',  tag:'Tag 1', title:'Check-in & Energie', duration:15,
        moderation:'Begrüssungsrunde. Jede Person antwortet auf eine Frage: «Wie komme ich heute an — auf einer Skala von 1 (wenig Energie) bis 3 (voll dabei)?» GL moderiert, gibt selbst zuerst die Antwort. Kein Kommentar zu den Antworten — nur zuhören und ankommen.',
        hinweis:'Ziel ist nicht Effizienz, sondern echte Präsenz. Wer nicht richtig da ist, sollte das sagen dürfen.',
        actions:[] },
      { id:'q2',  tag:'Tag 1', title:'Rückblick letztes Quartal', duration:40,
        moderation:'Gemeinsame Ampelbewertung der Handlungsfelder: Grün = auf Kurs, Amber = Aufmerksamkeit nötig, Rot = Handlungsbedarf. Jede Person bewertet kurz aus ihrer Perspektive. Dann: Was haben wir erreicht? Was ist offen geblieben? Keine Schuldzuweisungen — nur Fakten und Learnings.',
        hinweis:'Die offenen Punkte aus dem letzten Quartal sichtbar machen — nicht unter den Tisch kehren. Das schafft Vertrauen.',
        actions:[{ label:'Treffen dokumentieren', type:'session' }] },
      { id:'q3',  tag:'Tag 1', title:'⭐ Leitgedanke Score-Abfrage', duration:25,
        moderation:'Stille Abfrage: Jede Person bewertet auf einer Skala 1–10, wie sie «Gemeinsame Verantwortung für das Ganze leben» im letzten Quartal erlebt hat. Werte einsammeln, Durchschnitt berechnen. Dann: Wer möchte, teilt kurz seine Begründung. Keine Diskussion — nur Zuhören.',
        hinweis:'Der Score ist kein Leistungsurteil — er ist ein Gesprächsöffner. Ein niedriger Wert ist wertvoller als ein geschönter hoher.',
        actions:[{ label:'Score-Abfrage starten', type:'scoreInput' }] },
      { id:'q4',  tag:'Tag 1', title:'Pause', duration:15,
        moderation:'Pause. Handy erlaubt — aber das Gespräch sollte nicht schon im Gang beginnen. Bewusste Unterbrechung.',
        hinweis:'',
        actions:[] },
      { id:'q5',  tag:'Tag 1', title:'Geschäftskontext-Runde', duration:80,
        moderation:'Jede Person hat 5 Minuten für ein Update aus ihrem Bereich: Was bewegt uns gerade? Was kommt auf uns zu? Was sehen wir, was andere vielleicht nicht sehen? Reihenfolge: MV → OP → PE → GL (fasst zusammen). Keine Fragen während der Updates — erst danach 10 Min. offene Diskussion.',
        hinweis:'Diese Runde ist oft der wertvollste Teil des Workshops — weil hier das stille Wissen im Raum sichtbar wird.',
        actions:[{ label:'Führungscockpit öffnen', type:'cockpit' }] },
      { id:'q6',  tag:'Tag 1', title:'Handlungsfelder justieren', duration:90,
        moderation:'Welche Handlungsfelder bleiben? Welche verändern sich? Gibt es neue strategische Themen, die ein eigenes Feld brauchen? Neuen Leitgedanken für das nächste Quartal formulieren — gemeinsam, nicht durch die GL allein. Ergebnis: aktualisierte HF und ein Leitgedanke, hinter dem alle stehen.',
        hinweis:'Weniger ist mehr: Lieber 4 echte Handlungsfelder als 7 halbherzige.',
        actions:[{ label:'Initiative erfassen', type:'newInitiative' }, { label:'Score-Abfrage', type:'scoreInput' }] },
      { id:'q7',  tag:'Tag 2', title:'Einstieg & Recap Tag 1', duration:20,
        moderation:'Kurzer Einstieg: Was hat sich über Nacht gesetzt? Gibt es etwas, das jemand ergänzen oder korrigieren möchte? GL gibt kurzes Recap der Ergebnisse von Tag 1.',
        hinweis:'Manchmal entstehen die wichtigsten Gedanken erst nach einer Nacht Schlaf.',
        actions:[] },
      { id:'q8',  tag:'Tag 2', title:'Monatsplanung', duration:80,
        moderation:'Konkrete Vorhaben für den nächsten Monat planen. Je Swimlane (Gemeinsame Themen, Bereichsthemen, GL-Entscheidungen): Welche Massnahmen nehmen wir in Angriff? Wer trägt die Verantwortung? Kapazitäten prüfen — nicht mehr einplanen als realistisch möglich.',
        hinweis:'Lieber 3 Massnahmen, die wirklich passieren, als 8 die auf halbem Weg steckenbleiben.',
        actions:[{ label:'Massnahme erfassen', type:'newThema' }, { label:'Initiative erfassen', type:'newInitiative' }] },
      { id:'q9',  tag:'Tag 2', title:'Abhängigkeiten & Abstimmungen', duration:40,
        moderation:'Wer braucht was von wem? Wo gibt es Schnittstellen zwischen den Bereichen? Diese explizit benennen — nicht stillschweigend voraussetzen. Ergebnis: Klare Vereinbarungen, wer bis wann was liefert.',
        hinweis:'Die meisten Verzögerungen entstehen nicht aus fehlendem Willen, sondern aus ungeklärten Abhängigkeiten.',
        actions:[] },
      { id:'q10', tag:'Tag 2', title:'Zusammenarbeit reflektieren', duration:30,
        moderation:'Kurze Retrospektive zur Zusammenarbeit im Gremium: Was läuft gut? Was soll im nächsten Quartal anders werden? Jede Person äussert sich — GL hört zuletzt zu und fasst zusammen.',
        hinweis:'Diese Runde ist mutig — sie braucht psychologische Sicherheit. Wer sie weglässt, verliert wertvolles Feedback.',
        actions:[] },
      { id:'q11', tag:'Tag 2', title:'⭐ Check-out Score & Board finalisieren', duration:30,
        moderation:'Board aktualisieren: Alle Commitments eintragen, Verantwortlichkeiten bestätigen. Dann Check-out Score: «Bin ich mit dem Ergebnis dieses Workshops zufrieden?» 1–10. Kurze Begründung. Abschluss durch GL.',
        hinweis:'Der Abschluss-Score ist gleichzeitig der nächste Baseline-Wert — er zeigt, ob der Workshop das Vertrauen gestärkt hat.',
        actions:[{ label:'Score-Abfrage (Check-out)', type:'scoreInput' }, { label:'Workshop dokumentieren', type:'session' }] },
    ]
  },
  monthly: {
    label: 'Monatstreffen',
    color: C.blue,
    icon: '📋',
    intro: 'Geführtes Monatstreffen · 90–120 Min · Steuerung & Koordination',
    steps: [
      { id:'m1', tag:'Einstieg', title:'Check-in (Energie 1–3)', duration:5,
        moderation:'Blitzrunde: Jede Person sagt eine Zahl (1–3) und optional ein Wort. Kein Kommentar. GL moderiert, gibt selbst zuerst die Antwort.',
        hinweis:'',
        actions:[] },
      { id:'m2', tag:'Lage', title:'Cockpit-Review', duration:15,
        moderation:'Gemeinsam durch den Gesamtübersicht-Tab: Welche KPIs sind grün? Welche amber oder rot? Nur Abweichungen kommentieren — kein vollständiges Vorlesen der Zahlen. Ressort-Updates kurz durchscrollen: Gibt es dringende Flags?',
        hinweis:'Das Cockpit ersetzt das Briefing — wer es vorher gelesen hat, spart 15 Minuten.',
        actions:[] },
      { id:'m3', tag:'Score', title:'⭐ Score-Abfrage Leitgedanke', duration:15,
        moderation:'Monatliche Messung: Wie erleben wir «Gemeinsame Verantwortung für das Ganze leben» in diesem Monat? Stille Abfrage, Werte einsammeln, Trend besprechen. Hat sich etwas verändert? Warum?',
        hinweis:'Der Score allein ist weniger wertvoll als die Begründung dahinter.',
        actions:[{ label:'Score-Abfrage starten', type:'scoreInput' }] },
      { id:'m4', tag:'Rückblick', title:'Board-Status Vormonat', duration:20,
        moderation:'Board-Durchsicht: Welche Massnahmen wurden abgeschlossen? Welche überziehen? Wo gibt es Blocker? Keine Rechtfertigungen — nur Status. Offene Punkte notieren.',
        hinweis:'Wer überbucht ist, soll das hier sagen können — ohne Konsequenzen zu fürchten.',
        actions:[{ label:'Treffen dokumentieren', type:'session' }] },
      { id:'m5', tag:'Planung', title:'Fokus nächster Monat', duration:30,
        moderation:'Welche Massnahmen nehmen wir diesen Monat an? Kapazitäten prüfen. Neue Massnahmen aus dem Themenpool in die Planung aufnehmen. Swimlane-Zuordnung bestätigen.',
        hinweis:'Nicht mehr als 2–3 neue Massnahmen pro Swimlane — sonst verliert das Board seine Steuerungsfunktion.',
        actions:[{ label:'Massnahme erfassen', type:'newThema' }] },
      { id:'m6', tag:'Entscheide', title:'Offene Entscheidungspunkte', duration:20,
        moderation:'Aus den Ressort-Updates: Welche Entscheidungen müssen heute getroffen werden? Strukturiert durchgehen: Entscheidung formulieren → Kontext kurz → Entscheid durch Gremium. Alles, was mehr als 5 Minuten braucht, bekommt einen separaten Termin.',
        hinweis:'Qualität der Entscheide steigt, wenn der Rahmen klar ist: Wer entscheidet? Wer hat Mitsprache? Wer wird informiert?',
        actions:[] },
      { id:'m7', tag:'Abschluss', title:'Check-out & Dokumentation', duration:10,
        moderation:'Ein-Satz-Check-out: Was nehme ich aus diesem Treffen mit? Treffen dokumentieren. Nächster Termin bestätigen.',
        hinweis:'',
        actions:[{ label:'Treffen dokumentieren', type:'session' }] },
    ]
  },
  weekly: {
    label: 'Wochenrunde',
    color: C.amber,
    icon: '⚡',
    intro: 'Geführte Wochenrunde · 60–90 Min · Operative Steuerung',
    steps: [
      { id:'w1', tag:'Einstieg', title:'Energie-Check (5 Min)', duration:5,
        moderation:'Blitzrunde: Energie 1–3. Eine Zahl, kein Kommentar. Wer möchte, ergänzt ein Wort. Dann: Hat jemand etwas Dringendes, das die Agenda verändern sollte?',
        hinweis:'Wenn jemand 1 sagt, kurz nachfragen — manchmal steckt dahinter ein Blocker, der die ganze Runde betrifft.',
        actions:[] },
      { id:'w2', tag:'Status', title:'Status-Runde (40 Min)', duration:40,
        moderation:'Jede Person: Was habe ich letzte Woche gemacht? Was kommt diese Woche? Wo bin ich blockiert? Board live aktualisieren — Massnahmen weiterschieben, Aktivitäten als erledigt markieren. Zeitlimit: 8 Minuten pro Person.',
        hinweis:'Nur aktive Massnahmen (In Bearbeitung + Qualitätscheck) besprechen — keine Analyse von Done-Items.',
        actions:[] },
      { id:'w3', tag:'Blocker', title:'Blocker & Abhängigkeiten (20 Min)', duration:20,
        moderation:'Was hängt voneinander ab? Wer wartet auf wen? Explizit benennen und sofort lösen — oder als offenen Punkt notieren. Faustregel: Wenn ein Blocker nicht in 2 Minuten lösbar ist, bekommt er einen separaten Termin.',
        hinweis:'Blocker, die schweigend getragen werden, werden nicht sichtbar.',
        actions:[] },
      { id:'w4', tag:'Kapazität', title:'Kapazitäten klären (10 Min)', duration:10,
        moderation:'Wer hat diese Woche Luft? Wer ist am Limit? Offen ansprechen — keine Mutmassungen. Falls jemand überlastet ist: Was kann verschoben oder delegiert werden?',
        hinweis:'Überlastung, die nicht ausgesprochen wird, führt zu stillem Abbrennen.',
        actions:[] },
      { id:'w5', tag:'Entscheide', title:'Abstimmungen (15 Min)', duration:15,
        moderation:'Nur was heute entschieden werden muss. Alles andere → separater Termin. Pro Entscheid: Worum geht es? Was wird entschieden? Wer entscheidet? Ergebnis festhalten.',
        hinweis:'Wenn ein Punkt länger als 5 Minuten dauert, hat er in der Wochenrunde nichts verloren.',
        actions:[] },
      { id:'w6', tag:'Ausblick', title:'Nächste Woche planen (10 Min)', duration:10,
        moderation:'Board anpassen: Neue Aktivitäten einplanen, Prioritäten setzen. Wer macht was bis wann? Konkrete Commitments aussprechen.',
        hinweis:'',
        actions:[{ label:'Massnahme erfassen', type:'newThema' }] },
      { id:'w7', tag:'Abschluss', title:'Check-out & Dokumentation (5 Min)', duration:5,
        moderation:'Eine Sache, die ich aus dieser Runde mitnehme. Treffen dokumentieren — kurz, aber vollständig: Was wurde entschieden? Was ist offen?',
        hinweis:'',
        actions:[{ label:'Treffen dokumentieren', type:'session' }] },
    ]
  }
};

// ══ MODERATION PANEL ══════════════════════════════════════════════
function ModerationPanel({ type, step, onStepChange, onClose, setModal, navigateTo }) {
  const agenda = AGENDAS[type];
  const currentStep = agenda.steps[step];
  const totalSteps = agenda.steps.length;
  const isFirst = step === 0;
  const isLast = step === totalSteps - 1;

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLeft, setTimerLeft]       = useState(currentStep.duration * 60);

  // Reset timer when step changes
  useEffect(() => {
    setTimerRunning(false);
    setTimerLeft(currentStep.duration * 60);
  }, [step, currentStep.duration]);

  // Countdown
  useEffect(() => {
    if (!timerRunning) return;
    if (timerLeft <= 0) { setTimerRunning(false); return; }
    const t = setTimeout(() => setTimerLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timerRunning, timerLeft]);

  const mins = Math.floor(timerLeft / 60);
  const secs = timerLeft % 60;
  const timerPct = (timerLeft / (currentStep.duration * 60)) * 100;
  const timerOver = timerLeft <= 0;
  const timerWarn = timerLeft <= 60 && timerLeft > 0;
  const timerColor = timerOver ? C.coral : timerWarn ? C.amber : agenda.color;

  const actionLabels = { newThema:'🔧 Massnahme erfassen', newInitiative:'🚀 Initiative erfassen', scoreInput:'⭐ Score-Abfrage', session:'📋 Treffen dokumentieren', cockpit:'📊 Führungscockpit öffnen' };

  const handleAction = (action) => {
    if (action.type === 'cockpit') { navigateTo('cockpit'); return; }
    setModal({ type: action.type });
  };

  // Tag group label
  const prevTag = step > 0 ? agenda.steps[step - 1].tag : null;
  const showTagLabel = currentStep.tag !== prevTag;

  return (
    <div style={{
      position:'fixed', right:0, top:52, bottom:0, width:400,
      background:C.surface, borderLeft:`2px solid ${agenda.color}`,
      boxShadow:'-4px 0 24px rgba(0,0,0,.12)',
      display:'flex', flexDirection:'column', zIndex:300, fontFamily:'"Segoe UI",system-ui,sans-serif'
    }}>
      {/* Header */}
      <div style={{background:agenda.color, padding:'12px 16px', flexShrink:0}}>
        <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6}}>
          <div style={{display:'flex', alignItems:'center', gap:8}}>
            <span style={{fontSize:16}}>{agenda.icon}</span>
            <div>
              <div style={{fontSize:13, fontWeight:700, color:'white'}}>{agenda.label}</div>
              <div style={{fontSize:10, color:'rgba(255,255,255,.75)'}}>{agenda.intro.split('·')[1]?.trim()}</div>
            </div>
          </div>
          <button onClick={onClose} style={{background:'rgba(255,255,255,.2)', border:'none', borderRadius:6, color:'white', fontSize:16, cursor:'pointer', padding:'4px 8px', lineHeight:1}}>×</button>
        </div>
        {/* Progress bar */}
        <div style={{height:4, background:'rgba(255,255,255,.25)', borderRadius:2, overflow:'hidden'}}>
          <div style={{height:'100%', width:`${((step + 1) / totalSteps) * 100}%`, background:'white', borderRadius:2, transition:'width .3s'}}/>
        </div>
        <div style={{display:'flex', justifyContent:'space-between', marginTop:4}}>
          <span style={{fontSize:10, color:'rgba(255,255,255,.75)'}}>Schritt {step + 1} von {totalSteps}</span>
          <span style={{fontSize:10, color:'rgba(255,255,255,.75)'}}>{Math.round(((step + 1) / totalSteps) * 100)}%</span>
        </div>
      </div>

      {/* Step dots */}
      <div style={{padding:'8px 16px', background:`${agenda.color}10`, borderBottom:`1px solid ${C.border}`, display:'flex', gap:4, flexWrap:'wrap'}}>
        {agenda.steps.map((st, i) => (
          <div key={st.id} onClick={() => onStepChange(i)} title={st.title}
            style={{width:i===step?24:8, height:8, borderRadius:4, background:i<step?agenda.color:i===step?agenda.color:C.border,
              opacity:i===step?1:i<step?.7:.4, cursor:'pointer', transition:'all .2s', flexShrink:0}}/>
        ))}
      </div>

      {/* Content — scrollable */}
      <div style={{flex:1, overflowY:'auto', padding:'14px 16px'}}>

        {/* Tag label */}
        {showTagLabel && (
          <div style={{fontSize:9, fontWeight:700, letterSpacing:'.1em', textTransform:'uppercase', color:agenda.color, marginBottom:6}}>— {currentStep.tag} —</div>
        )}

        {/* Step title */}
        <div style={{fontSize:16, fontWeight:700, color:C.text, marginBottom:4, lineHeight:1.3}}>{currentStep.title}</div>
        <div style={{fontSize:11, color:C.textSoft, marginBottom:14}}>{currentStep.duration} Minuten</div>

        {/* Timer */}
        <div style={{background:timerOver?C.coralP:timerWarn?C.amberP:`${agenda.color}0D`, border:`1px solid ${timerColor}40`, borderRadius:10, padding:'12px 16px', marginBottom:14}}>
          <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8}}>
            <span style={{fontSize:11, fontWeight:700, color:timerColor, textTransform:'uppercase', letterSpacing:'.06em'}}>
              {timerOver ? '⏰ Zeit abgelaufen' : timerWarn ? '⚡ Letzte Minute' : '⏱ Timer'}
            </span>
            <div style={{display:'flex', gap:6}}>
              <button onClick={() => setTimerRunning(r => !r)} style={{...s.btn(timerRunning?C.amberP:timerColor, timerRunning?C.amber:'white', 'none'), padding:'4px 12px', fontSize:11}}>
                {timerRunning ? '⏸ Pause' : timerOver ? '↺ Reset' : timerLeft < currentStep.duration * 60 ? '▶ Weiter' : '▶ Start'}
              </button>
              {!timerOver && <button onClick={() => { setTimerRunning(false); setTimerLeft(currentStep.duration * 60); }} style={{...s.btn(C.bg, C.textMid, `1px solid ${C.border}`), padding:'4px 8px', fontSize:11}}>↺</button>}
            </div>
          </div>
          <div style={{fontSize:36, fontWeight:700, color:timerColor, textAlign:'center', lineHeight:1, marginBottom:8, fontVariantNumeric:'tabular-nums'}}>
            {String(mins).padStart(2,'0')}:{String(secs).padStart(2,'0')}
          </div>
          <div style={{height:6, background:`${timerColor}20`, borderRadius:3, overflow:'hidden'}}>
            <div style={{height:'100%', width:`${timerPct}%`, background:timerColor, borderRadius:3, transition:'width 1s linear'}}/>
          </div>
        </div>

        {/* Moderation text */}
        <div style={{marginBottom:12}}>
          <div style={{fontSize:10, fontWeight:700, color:C.textSoft, textTransform:'uppercase', letterSpacing:'.08em', marginBottom:6}}>Moderationsanleitung</div>
          <div style={{fontSize:12, color:C.text, lineHeight:1.65, background:C.bg, borderRadius:8, padding:'10px 12px', border:`1px solid ${C.border}`}}>
            {currentStep.moderation}
          </div>
        </div>

        {/* Hinweis */}
        {currentStep.hinweis && (
          <div style={{background:`${agenda.color}0D`, border:`1px solid ${agenda.color}30`, borderRadius:8, padding:'10px 12px', marginBottom:12, display:'flex', gap:8}}>
            <span style={{fontSize:14, flexShrink:0}}>💡</span>
            <div style={{fontSize:11, color:C.textMid, lineHeight:1.6, fontStyle:'italic'}}>{currentStep.hinweis}</div>
          </div>
        )}

        {/* Actions */}
        {currentStep.actions.length > 0 && (
          <div>
            <div style={{fontSize:10, fontWeight:700, color:C.textSoft, textTransform:'uppercase', letterSpacing:'.08em', marginBottom:6}}>Direkte Aktionen</div>
            <div style={{display:'flex', flexDirection:'column', gap:6}}>
              {currentStep.actions.map((action, i) => (
                <button key={i} onClick={() => handleAction(action)}
                  style={{...s.btn(agenda.color), textAlign:'left', padding:'9px 14px', fontSize:12, borderRadius:8, display:'flex', alignItems:'center', gap:8}}>
                  <span style={{flex:1}}>{actionLabels[action.type] || action.label}</span>
                  <span style={{opacity:.7}}>→</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div style={{padding:'12px 16px', borderTop:`1px solid ${C.border}`, background:C.bg, flexShrink:0, display:'flex', gap:8}}>
        <button onClick={() => onStepChange(step - 1)} disabled={isFirst}
          style={{...s.btn(C.bg, isFirst?C.border:C.textMid, `1px solid ${C.border}`), flex:1, opacity:isFirst?.4:1}}>
          ← Zurück
        </button>
        {isLast ? (
          <button onClick={onClose} style={{...s.btn(agenda.color), flex:2, fontWeight:700}}>
            ✓ Workshop abschliessen
          </button>
        ) : (
          <button onClick={() => onStepChange(step + 1)}
            style={{...s.btn(agenda.color), flex:2}}>
            Weiter → <span style={{opacity:.8, fontSize:10}}>{agenda.steps[step+1]?.title.substring(0,20)}</span>
          </button>
        )}
      </div>
    </div>
  );
}

// ══ ADMIN SETTINGS ═══════════════════════════════════════════════
const INIT_ADMIN = {
  wipLimits: { analyse:3, geplant:3, bearbeitung:3, qualitaet:3, retro:3, swimlane_gemeinsam:3, swimlane_vv:2, swimlane_bereichsspezifisch:3 },
  scoreDefaults: { ziel:7.0, skala_max:10, motto:'Gemeinsame Verantwortung für das Ganze leben' },
  meetingTitles: { quarterly:'Quartals-Workshop', monthly:'Monatstreffen', weekly:'Wochenrunde' },
};

function AdminModal({ admin, onSave, onClose }) {
  const [tab,setTab]=useState('wip');
  const [draft,setDraft]=useState(JSON.parse(JSON.stringify(admin)));
  const upd=(section,key,val)=>setDraft(p=>({...p,[section]:{...p[section],[key]:val}}));
  const inp={...s.input,width:80,textAlign:'center',padding:'5px 8px',marginBottom:0};
  return (<>
    <div style={{display:'flex',gap:3,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`,marginBottom:16,width:'fit-content'}}>
      {[['wip','📊 WIP-Limits'],['score','⭐ Score-Einstellungen'],['meetings','📋 Meeting-Titel']].map(([id,l])=>(
        <button key={id} onClick={()=>setTab(id)} style={{...s.btn(tab===id?C.surface:C.bg,tab===id?C.text:C.textMid,`1px solid ${tab===id?C.border:'transparent'}`),padding:'5px 14px',fontSize:12}}>{l}</button>
      ))}
    </div>
    {tab==='wip'&&(<>
      <div style={{fontSize:12,color:C.textMid,marginBottom:14}}>WIP-Limits bestimmen, wie viele Karten gleichzeitig in einer Spalte/Swimlane sein dürfen. <strong>0 = kein Limit.</strong></div>
      <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:8}}>Kanban-Spalten</div>
      <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:16}}>
        {[['analyse','In Analyse'],['geplant','Geplant'],['bearbeitung','In Bearbeitung'],['qualitaet','Qualitätscheck'],['retro','Retrospektive']].map(([k,l])=>(
          <div key={k} style={{display:'flex',alignItems:'center',gap:12,padding:'8px 12px',background:C.bg,borderRadius:7,border:`1px solid ${C.border}`}}>
            <span style={{flex:1,fontSize:12,color:C.text}}>{l}</span>
            <input type="number" min="0" max="20" style={inp} value={draft.wipLimits[k]} onChange={e=>upd('wipLimits',k,parseInt(e.target.value)||0)}/>
            <span style={{fontSize:11,color:C.textSoft,minWidth:40}}>Karten</span>
          </div>
        ))}
      </div>
      <div style={{fontSize:11,fontWeight:700,color:C.textSoft,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:8}}>Swimlanes</div>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {[['swimlane_gemeinsam','🤝 Gemeinsame Themen'],['swimlane_vv','⭐ VV-Entscheidungen'],['swimlane_bereichsspezifisch','ℹ️ Bereichsthemen']].map(([k,l])=>(
          <div key={k} style={{display:'flex',alignItems:'center',gap:12,padding:'8px 12px',background:C.bg,borderRadius:7,border:`1px solid ${C.border}`}}>
            <span style={{flex:1,fontSize:12,color:C.text}}>{l}</span>
            <input type="number" min="0" max="20" style={inp} value={draft.wipLimits[k]} onChange={e=>upd('wipLimits',k,parseInt(e.target.value)||0)}/>
            <span style={{fontSize:11,color:C.textSoft,minWidth:40}}>Karten</span>
          </div>
        ))}
      </div>
    </>)}
    {tab==='score'&&(<>
      <div style={{fontSize:12,color:C.textMid,marginBottom:14}}>Standardwerte für die Score-Abfrage zum Leitgedanken.</div>
      <div style={{display:'flex',flexDirection:'column',gap:10}}>
        <div style={{padding:'12px 14px',background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
          <label style={s.label}>Leitgedanke / Motto</label>
          <input style={{...s.input,marginBottom:0,fontStyle:'italic'}} value={draft.scoreDefaults.motto} onChange={e=>upd('scoreDefaults','motto',e.target.value)}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
          <div style={{padding:'12px 14px',background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
            <label style={s.label}>Zielwert (1–10)</label>
            <input type="number" min="1" max="10" step="0.5" style={{...s.input,marginBottom:0}} value={draft.scoreDefaults.ziel} onChange={e=>upd('scoreDefaults','ziel',parseFloat(e.target.value)||7)}/>
          </div>
          <div style={{padding:'12px 14px',background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
            <label style={s.label}>Skalierung Maximum</label>
            <input type="number" min="5" max="10" style={{...s.input,marginBottom:0}} value={draft.scoreDefaults.skala_max} onChange={e=>upd('scoreDefaults','skala_max',parseInt(e.target.value)||10)}/>
          </div>
        </div>
      </div>
    </>)}
    {tab==='meetings'&&(<>
      <div style={{fontSize:12,color:C.textMid,marginBottom:14}}>Bezeichnungen der drei Meeting-Typen in Protokollen und Verlauf.</div>
      <div style={{display:'flex',flexDirection:'column',gap:10}}>
        {[['quarterly','🗓 Quartalsformat'],['monthly','📋 Monatsformat'],['weekly','⚡ Wochenformat']].map(([k,l])=>(
          <div key={k} style={{padding:'12px 14px',background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
            <label style={{...s.label,color:C.textMid}}>{l}</label>
            <input style={{...s.input,marginBottom:0}} value={draft.meetingTitles[k]} onChange={e=>upd('meetingTitles',k,e.target.value)}/>
          </div>
        ))}
      </div>
    </>)}
    <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:20,paddingTop:14,borderTop:`1px solid ${C.border}`}}>
      <button onClick={onClose} style={s.btn(C.bg,C.textMid,`1px solid ${C.border}`)}>Abbrechen</button>
      <button onClick={()=>onSave(draft)} style={s.btn(C.teal)}>Speichern →</button>
    </div>
  </>);
}

function TopBar({ view, setView, openSession, openAdmin }) {
  const tabs=[
    {id:'cockpit',  label:'📊 Cockpit', sub:'KPIs & Lage'},
    {id:'quarterly',label:'🗓 Quartal', sub:'Ebene 1+2'},
    {id:'monthly',  label:'📋 Monat',  sub:'Ebene 3'},
    {id:'weekly',   label:'⚡ Woche',  sub:'Ebene 4'},
    {id:'history',  label:'📁 Verlauf',sub:'Alle'},
  ];
  return (
    <div style={{background:C.surface,borderBottom:`2px solid ${C.teal}`,padding:'0 20px',display:'flex',alignItems:'center',justifyContent:'space-between',height:52,position:'sticky',top:0,zIndex:200,boxShadow:'0 1px 5px rgba(0,0,0,.07)'}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{width:28,height:28,borderRadius:5,background:C.teal,display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:800,fontSize:11}}>TM</div>
        <div>
          <div style={{fontWeight:700,fontSize:13,color:C.text}}>Führungsteam · Strategisches Arbeitsboard</div>
          <div style={{fontSize:9,color:C.textSoft}}>transformind · Inhaltskaskade: HF → Initiative → Massnahme → Aktivität</div>
        </div>
      </div>
      <div style={{display:'flex',gap:2,background:C.bg,padding:3,borderRadius:8,border:`1px solid ${C.border}`}}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setView(t.id)} style={{background:view===t.id?C.surface:'transparent',border:`1px solid ${view===t.id?C.border:'transparent'}`,borderRadius:5,padding:'4px 13px',cursor:'pointer',fontFamily:'inherit',boxShadow:view===t.id?'0 1px 3px rgba(0,0,0,.07)':'none',transition:'all .12s'}}>
            <div style={{fontSize:12,fontWeight:600,color:view===t.id?C.teal:C.textMid}}>{t.label}</div>
            <div style={{fontSize:9,color:C.textSoft,textAlign:'center'}}>{t.sub}</div>
          </button>
        ))}
      </div>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <button onClick={openSession} style={s.btn(C.tealP,C.tealD,`1px solid ${C.tealM}`)}>+ Treffen dokumentieren</button>
        <button onClick={openAdmin} style={{...s.btn(C.bg,C.textMid,`1px solid ${C.border}`),padding:'7px 10px'}} title="Admin">⚙</button>
        <span style={{fontSize:10,color:C.textSoft,background:C.bg,padding:'4px 9px',borderRadius:20,border:`1px solid ${C.border}`}}>Q1 · Jan–Mär 2026</span>
      </div>
    </div>
  );
}

// ══ APP ═══════════════════════════════════════════════════════════
export default function App() {
  const [view,       setView]       = useState('cockpit');
  const [cards,      setCards]      = useState(INIT_CARDS);
  const [initiatives,setInitiatives]= useState(INIT_INITIATIVES);
  const [sessions,   setSessions]   = useState(INIT_SESSIONS);
  const [scores,     setScores]     = useState(INIT_SCORES);
  const [capacity,   setCapacity]   = useState(INIT_CAPACITY);
  const [ressorts,   setRessorts]   = useState(INIT_RESSORTS);
  const [modal,      setModal]      = useState(null);
  const [moderation, setModeration] = useState(null); // { type, step }
  const [admin,      setAdmin]      = useState(INIT_ADMIN);
  const [loaded,     setLoaded]     = useState(false);

  useEffect(()=>{
    (async()=>{
      const sc  = await sGet('board5:cards',null);
      const si  = await sGet('board5:initiatives',null);
      const ss  = await sGet('board5:sessions',null);
      const sq  = await sGet('board5:scores',null);
      const cap = await sGet('board5:capacity',null);
      const res = await sGet('board5:ressorts',null);
      if(sc)  setCards(sc);
      if(si)  setInitiatives(si);
      if(ss)  setSessions(ss);
      if(sq)  setScores(sq);
      if(cap) setCapacity(cap);
      if(res) setRessorts(res);
      const adm = await sGet('board5:admin',null);
      if(adm) setAdmin(adm);
      setLoaded(true);
    })();
  },[]);

  useEffect(()=>{ if(loaded) sSet('board5:cards',cards); },[cards,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:initiatives',initiatives); },[initiatives,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:sessions',sessions); },[sessions,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:scores',scores); },[scores,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:capacity',capacity); },[capacity,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:ressorts',ressorts); },[ressorts,loaded]);
  useEffect(()=>{ if(loaded) sSet('board5:admin',admin); },[admin,loaded]);

  // Massnahme weiterschalten (Blocking prüfen)
  const moveCard=(cardId, newCol)=>{
    const card=cards.find(c=>c.id===cardId);
    if(!card) return;
    // Blocking: darf nicht in retro/done wenn Aktivitäten offen
    if((newCol==='retro'||newCol==='done')&&!allAktDone(card)){
      alert(`🔒 Abschluss blockiert: Bitte zuerst alle ${(card.aktivitaeten||[]).filter(a=>a.col!=='done').length} offenen Aktivitäten erledigen.`);
      return;
    }
    setCards(prev=>prev.map(c=>{
      if(c.id!==cardId) return c;
      return {...c,col:newCol,completed:newCol==='done'?today():c.completed,log:[...(c.log||[]),{date:today(),action:`→ ${colDef(newCol).label}`,by:''}]};
    }));
    if(newCol==='qualitaet') setTimeout(()=>setModal({type:'quality',cardId}),120);
    if(newCol==='retro')     setTimeout(()=>setModal({type:'retro',cardId}),120);
  };

  // Aktivität Status updaten
  const onUpdateAkt=(cardId, aktId, newCol)=>{
    setCards(prev=>prev.map(c=>{
      if(c.id!==cardId) return c;
      return {...c,aktivitaeten:(c.aktivitaeten||[]).map(a=>a.id===aktId?{...a,col:newCol}:a)};
    }));
  };

  // Initiative updaten
  const onUpdateInitiative=(iniId, updates)=>{
    setInitiatives(prev=>prev.map(i=>i.id===iniId?{...i,...updates}:i));
  };

  const onRessortChange=(pid, updated)=>{
    setRessorts(prev=>({...prev,[pid]:{...prev[pid],...updated}}));
  };

  const startModeration=(type)=>setModeration({type, step:0});

  const addCard=(card)=>setCards(prev=>[...prev,card]);
  const updateCard=(id,upd)=>setCards(prev=>prev.map(c=>c.id===id?{...c,...upd}:c));

  const handleQualitySave=(checks,cardId)=>{
    const allDone=PERSONS.every(p=>Q_ITEMS.every(q=>checks[p.id]?.[q.id]));
    updateCard(cardId,{qChecks:checks});
    setModal(null);
    if(allDone) setTimeout(()=>setModal({type:'retro',cardId}),200);
  };

  const modalTitles={
    admin:'⚙ Admin-Einstellungen',
    newInitiative:'Initiative erfassen (Ebene 2)',
    newThema:'Massnahme erfassen (Ebene 3)',
    quality:'Qualitätscheck',
    retro:'Retrospektive durchführen',
    session:'Treffen dokumentieren',
    scoreInput:'Ziel-Abfrage',
    viewCard:'Massnahme anzeigen',
    capacity:'Kapazitätsplanung anpassen',
  };
  const modalWide={admin:true,quality:true,retro:true,capacity:true,viewCard:true};

  return (
    <div style={{fontFamily:'"Segoe UI",system-ui,sans-serif',background:C.bg,minHeight:'100vh',color:C.text,fontSize:13}}>
      <style>{`.addbtnsm:hover{border-color:${C.teal}!important;color:${C.teal}!important;background:${C.tealP}!important}`}</style>
      <TopBar view={view} setView={setView} openSession={()=>setModal({type:'session'})} openAdmin={()=>setModal({type:'admin'})}/>

      {view==='cockpit'   &&<CockpitView ressorts={ressorts} onRessortChange={onRessortChange} cards={cards} setView={setView}/>}
      {view==='quarterly'&&<QuarterlyView scores={scores} cards={cards} initiatives={initiatives} setModal={setModal} onUpdateInitiative={onUpdateInitiative} startModeration={startModeration}/>}
      {view==='monthly'  &&<MonthlyView cards={cards} initiatives={initiatives} setModal={setModal} moveCard={moveCard} capacity={capacity} setCapacity={setCapacity} startModeration={startModeration} admin={admin}/>}
      {view==='weekly'   &&<WeeklyView cards={cards} initiatives={initiatives} setModal={setModal} onUpdateAkt={onUpdateAkt} startModeration={startModeration}/>}
      {view==='history'  &&<HistoryView cards={cards} sessions={sessions} scores={scores} initiatives={initiatives}/>}

      {moderation&&(
        <ModerationPanel
          type={moderation.type}
          step={moderation.step}
          onStepChange={(s)=>setModeration(prev=>({...prev,step:s}))}
          onClose={()=>setModeration(null)}
          setModal={setModal}
          navigateTo={(v)=>setView(v)}
        />
      )}

      {modal&&(
        <div onClick={()=>setModal(null)} style={{position:'fixed',inset:0,background:'rgba(28,43,58,.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:C.surface,borderRadius:12,boxShadow:'0 20px 60px rgba(0,0,0,.18)',width:'100%',maxWidth:modalWide[modal.type]?800:560,maxHeight:'90vh',overflow:'hidden',display:'flex',flexDirection:'column'}}>
            <div style={{padding:'13px 18px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'space-between',background:C.bg,flexShrink:0}}>
              <span style={{fontWeight:700,fontSize:13}}>{modalTitles[modal.type]||'Dialog'}</span>
              <button onClick={()=>setModal(null)} style={{background:'none',border:'none',fontSize:18,cursor:'pointer',color:C.textSoft,lineHeight:1}}>×</button>
            </div>
            <div style={{overflow:'auto',padding:'16px 18px',flex:1}}>
              {modal.type==='admin'        && <AdminModal admin={admin} onSave={(a)=>{setAdmin(a);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='newInitiative' && <NewInitiativeModal defaultHf={modal.defaultHf} onSave={(ini)=>{setInitiatives(p=>[...p,ini]);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='newThema'      && <NewThemaModal initiatives={initiatives} onSave={(c)=>{addCard(c);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='quality'       && <QualityModal card={cards.find(c=>c.id===modal.cardId)} onSave={(checks)=>handleQualitySave(checks,modal.cardId)} onClose={()=>setModal(null)}/>}
              {modal.type==='retro'         && <RetroModal card={cards.find(c=>c.id===modal.cardId)} onSave={(retro)=>{updateCard(modal.cardId,{retro,col:'done',completed:today()});setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='session'       && <SessionModal onSave={(ses)=>{setSessions(p=>[...p,ses]);if(ses.score){setScores(p=>[...p,{id:genId(),date:ses.date,quarter:'Q1 2026',vals:{GL:ses.score,MV:ses.score,OP:ses.score,PE:ses.score},avg:ses.score,context:ses.type}]);}setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='scoreInput'    && <ScoreInputModal onSave={(sc)=>{setScores(p=>[...p,sc]);setModal(null);}} onClose={()=>setModal(null)}/>}
              {modal.type==='viewCard'      && <ViewCardModal card={cards.find(c=>c.id===modal.cardId)} initiatives={initiatives} onClose={()=>setModal(null)} moveCard={moveCard} setModal={setModal} onUpdateAkt={onUpdateAkt}/>}
              {modal.type==='capacity'      && <CapacityModal capacity={capacity} month="april" onSave={(vals)=>{setCapacity(p=>({...p,april:vals}));setModal(null);}} onClose={()=>setModal(null)}/>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
