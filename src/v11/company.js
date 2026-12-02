// ══ DEMO-FIRMA «LIVE-CONSULTING AG» ══════════════════════════════
// Fiktive Beratungsfirma in zwei Szenarien: «heute» (13 Personen, drei Bereiche
// plus Leitung) und «in3jahren» (38 Personen, sechs Bereiche plus Querschnitt).
// Keine Namen: Personen tragen Rollen, Kunden heissen «Kunde A» bis «Kunde F».

// status: aktiv | geplant · autonomy: 1 | 2 | 3 (Stufe der Selbststeuerung, nur aktive Bereiche)
// targetPersons und targetAutonomy beschreiben das Bild in drei Jahren.
const UNITS_BASE = [
  { id:'GL', name:'Leitung',                              short:'Leitung',        kind:'gremium',     level:1, lead:'CEO', targetPersons:2,  targetAutonomy:null },
  { id:'CO', name:'Change und Organisationsberatung',     short:'Change',         kind:'bereich',     level:2, lead:'LCO', targetPersons:10, targetAutonomy:3 },
  { id:'UM', name:'Umsetzung',                            short:'Umsetzung',      kind:'bereich',     level:2, lead:'LUM', targetPersons:15, targetAutonomy:2 },
  { id:'CK', name:'Change Kommunikation',                 short:'Kommunikation',  kind:'bereich',     level:2, lead:null,  targetPersons:5,  targetAutonomy:2 },
  { id:'EC', name:'Executive Coaching',                   short:'Coaching',       kind:'bereich',     level:2, lead:null,  targetPersons:3,  targetAutonomy:3 },
  { id:'XC', name:'Exclusive Circle',                     short:'Circle',         kind:'bereich',     level:2, lead:null,  targetPersons:0,  targetAutonomy:2, carriedBy:'EC' },
  { id:'RD', name:'Forschung und Entwicklung',            short:'Entwicklung',    kind:'querschnitt', level:2, lead:null,  targetPersons:2,  targetAutonomy:2 },
  { id:'AD', name:'Administration',                       short:'Administration', kind:'querschnitt', level:2, lead:'LAD', targetPersons:1,  targetAutonomy:2 },
];

// Weekly und Monthly je Bereich (1 = Montag … 5 = Freitag)
const RHYTHM = {
  GL:{ weeklyDay:1, weeklyTime:'08:00', monthlyDay:2, monthlyTime:'13:30' },
  CO:{ weeklyDay:3, weeklyTime:'08:30', monthlyDay:2, monthlyTime:'09:00' },
  UM:{ weeklyDay:1, weeklyTime:'09:00', monthlyDay:4, monthlyTime:'09:00' },
  CK:{ weeklyDay:2, weeklyTime:'08:30', monthlyDay:3, monthlyTime:'14:00' },
  EC:{ weeklyDay:4, weeklyTime:'08:00', monthlyDay:4, monthlyTime:'14:00' },
  XC:{ weeklyDay:4, weeklyTime:'08:30', monthlyDay:5, monthlyTime:'09:00' },
  RD:{ weeklyDay:2, weeklyTime:'09:00', monthlyDay:3, monthlyTime:'09:00' },
  AD:{ weeklyDay:5, weeklyTime:'08:00', monthlyDay:5, monthlyTime:'10:00' },
};

const HEUTE_UNIT_STATE = {
  GL:{ status:'aktiv', autonomy:null }, CO:{ status:'aktiv', autonomy:1 }, UM:{ status:'aktiv', autonomy:1 },
  CK:{ status:'geplant', autonomy:null }, EC:{ status:'geplant', autonomy:null }, XC:{ status:'geplant', autonomy:null },
  RD:{ status:'geplant', autonomy:null }, AD:{ status:'aktiv', autonomy:1 },
};
const IN3J_UNIT_STATE = {
  GL:{ status:'aktiv', autonomy:null }, CO:{ status:'aktiv', autonomy:3 }, UM:{ status:'aktiv', autonomy:2 },
  CK:{ status:'aktiv', autonomy:2 }, EC:{ status:'aktiv', autonomy:3 }, XC:{ status:'aktiv', autonomy:2 },
  RD:{ status:'aktiv', autonomy:2 }, AD:{ status:'aktiv', autonomy:2 },
};

// Personen: id ist technisch, name ist die Anzeige (Rolle), short der Text im Kreis.
// unitIds: Zugehörigkeit mit Anteil (Summe 100). unitId = erster Bereich.
function P(id, name, short, unitIds, extra = {}) {
  const list = unitIds.map(([unitId, share]) => ({ unitId, share }));
  return { id, name, short, role:name, area:'', unitId:list[0].unitId, unitIds:list, gl:false, ...extra };
}

function personsHeute() {
  return [
    P('CEO', 'CEO', 'CEO', [['GL',100]], { gl:true, mod:true, area:'Strategie, Schlüsselkunden, Akquise' }),
    P('COO', 'COO', 'COO', [['GL',100]], { gl:true, area:'Betrieb, Zahlen, Arbeitsweise, Management-OS' }),
    P('LCO', 'Leitung Change', 'LC', [['CO',100]], { lead:true, area:'Bereich Change und Organisationsberatung' }),
    ...[1,2,3,4,5].map(n => P(`B${n}`, `Beratung ${n}`, `B${n}`, [['CO',100]])),
    P('B6', 'Beratung 6', 'B6', [['CO',80],['UM',20]], { area:'Brücke zwischen Beratung und Umsetzung' }),
    P('LUM', 'Leitung Umsetzung', 'LU', [['UM',100]], { lead:true, area:'Bereich Umsetzung' }),
    P('U1', 'Umsetzung 1', 'U1', [['UM',100]]),
    P('U2', 'Umsetzung 2', 'U2', [['UM',100]]),
    P('LAD', 'Leitung Administration', 'LA', [['AD',100]], { lead:true, area:'Finanzen, Personal, Infrastruktur' }),
  ];
}

function personsIn3Jahren() {
  const list = [
    P('CEO', 'CEO', 'CEO', [['GL',100]], { gl:true, mod:true, area:'Strategie, Eigentümer, Verwaltungsrat' }),
    P('COO', 'COO', 'COO', [['GL',100]], { gl:true, area:'Betrieb, Zahlen, Management-OS' }),
    P('LCO', 'Leitung Change', 'LC', [['CO',100]], { lead:true }),
    ...[1,2,3,4,5,6,7,8,9].map(n => P(`B${n}`, `Beratung ${n}`, `B${n}`, [['CO',100]])),
    P('LUM', 'Leitung Umsetzung', 'LU', [['UM',100]], { lead:true }),
  ];
  // Umsetzung: drei Teams mit je einer Teamleitung
  [1,2,3].forEach(t => {
    list.push(P(`T${t}`, `Teamleitung Umsetzung ${t}`, `T${t}`, [['UM',100]], { team:`Team ${t}` }));
  });
  for (let n = 1; n <= 11; n++) list.push(P(`U${n}`, `Umsetzung ${n}`, `U${n}`, [['UM',100]], { team:`Team ${((n - 1) % 3) + 1}` }));
  list.push(P('LCK', 'Leitung Kommunikation', 'LK', [['CK',100]], { lead:true }));
  for (let n = 1; n <= 4; n++) list.push(P(`K${n}`, `Kommunikation ${n}`, `K${n}`, [['CK',100]]));
  list.push(P('LEC', 'Leitung Coaching', 'LE', [['EC',60],['XC',40]], { lead:true, area:'Trägt den Exclusive Circle' }));
  list.push(P('C1', 'Coaching 1', 'C1', [['EC',70],['XC',30]]));
  list.push(P('C2', 'Coaching 2', 'C2', [['EC',100]]));
  list.push(P('LRD', 'Leitung Entwicklung', 'LF', [['RD',100]], { lead:true }));
  list.push(P('F1', 'Entwicklung 1', 'F1', [['RD',100]]));
  list.push(P('LAD', 'Leitung Administration', 'LA', [['AD',100]], { lead:true }));
  return list;
}

export const COMPANY_HFS = [
  { id:'HF1', name:'Kundenbindung',          focus:'Schlüsselkunden breiter tragen, Wiederbeauftragung, wiederkehrende Formate' },
  { id:'HF2', name:'Angebot und Fokus',      focus:'Neue Bereiche aus Optionen aufbauen, Segmentabhängigkeit senken' },
  { id:'HF3', name:'Arbeitsweise und KI',    focus:'Gemeinsamer Takt, Zahlen je Bereich, KI im Beratungsalltag' },
  { id:'HF4', name:'Menschen und Führung',   focus:'Rollen, Entscheidungsrechte, zweite Führungsgeneration, Rekrutierung' },
  { id:'HF5', name:'Markt und Profil',       focus:'Akquise breiter verteilen, Profil der Bereiche schärfen' },
];

export const COMPANY_CAPABILITIES = [
  { id:'cap1', name:'Akquise und Angebot' },
  { id:'cap2', name:'Mandatsführung' },
  { id:'cap3', name:'Moderation und Workshops' },
  { id:'cap4', name:'Umsetzungsbegleitung' },
  { id:'cap5', name:'Kommunikation in Veränderungen' },
  { id:'cap6', name:'Coaching von Führungskräften' },
  { id:'cap7', name:'Arbeiten mit KI' },
  { id:'cap8', name:'Zahlen und Steuerung' },
];

export function companyOrg(scenario = 'heute') {
  const state = scenario === 'in3jahren' ? IN3J_UNIT_STATE : HEUTE_UNIT_STATE;
  const units = UNITS_BASE.map(u => ({ ...u, ...state[u.id], rhythm:{ ...RHYTHM[u.id] } }));
  if (scenario === 'in3jahren') {
    const leads = { CK:'LCK', EC:'LEC', XC:'LEC', RD:'LRD' };
    units.forEach(u => { if (leads[u.id]) u.lead = leads[u.id]; });
    units.find(u => u.id === 'UM').teams = ['Team 1', 'Team 2', 'Team 3'];
  }
  return {
    units,
    persons: scenario === 'in3jahren' ? personsIn3Jahren() : personsHeute(),
    hfs: COMPANY_HFS,
    capabilities: COMPANY_CAPABILITIES,
  };
}
