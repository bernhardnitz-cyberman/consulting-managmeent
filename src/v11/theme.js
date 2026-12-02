// ══ DESIGN TOKENS (aus v8 übernommen) ════════════════════════════
export const C = {
  teal:'#009EA0', tealD:'#007A7C', tealP:'#E6F5F5', tealM:'#B3DFDF',
  coral:'#D95F2B', coralP:'#FDF0EA',
  blue:'#2E6BBF', blueP:'#EBF1FA',
  amber:'#C47D0A', amberP:'#FDF5E6',
  violet:'#6B4CB5', violetP:'#F0ECFA',
  green:'#2E8B57', greenP:'#EAF5EF',
  slate:'#546E7A', slateP:'#ECEFF1',
  navy:'#1F3A5F', navyP:'#E8EDF4',
  bg:'#F4F6F9', surface:'#FFFFFF', border:'#DCE1EA',
  text:'#1C2B3A', textMid:'#4A5A6A', textSoft:'#8A9AAA',
};

// Ampelfarben für Kennzahlen und Status
export const AMPEL = {
  green: { bg:'#EAF3DE', color:'#3B6D11', label:'auf Kurs' },
  amber: { bg:'#FAEEDA', color:'#854F0B', label:'im Blick' },
  red:   { bg:'#FCEBEB', color:'#A32D2D', label:'kritisch' },
};

export const s = {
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
  caps: { fontSize:10, fontWeight:700, letterSpacing:'.1em', textTransform:'uppercase', color:C.textSoft },
};
