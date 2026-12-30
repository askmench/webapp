/* where the official text of a section stands, for each government: the page of the section, or of its chapter with the section's place on it */
const pad = (s, n) => String(s).padStart(n, '0');
const HRS = [[1,'Vol01_Ch0001-0042F'],[43,'Vol02_Ch0046-0115'],[116,'Vol03_Ch0121-0200D'],[201,'Vol04_Ch0201-0257'],[258,'Vol05_Ch0261-0319'],[320,'Vol06_Ch0321-0344'],[345,'Vol07_Ch0346-0398'],[399,'Vol09_Ch0431-0435H'],[436,'Vol10_Ch0436-0474'],[475,'Vol11_Ch0476-0490'],[491,'Vol11_Ch0476-0490'],[501,'Vol12_Ch0501-0588'],[601,'Vol13_Ch0601-0676'],[701,'Vol14_Ch0701-0853']];
const LAW_CA = { GOV: 'GOV', RTC: 'RTC', CIV: 'CIV', PEN: 'PEN', HSC: 'HSC', BPC: 'BPC', LAB: 'LAB' };
const URL = {
  AZ: s => { const [t, r] = s.split('-'); const [a, b] = r.split('.'); return `https://www.azleg.gov/ars/${t}/${pad(a, 5)}${b ? '-' + b : ''}.htm` },
  CA: s => { const [c, n] = s.split(' '); return `https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=${LAW_CA[c]}&sectionNum=${n}.` },
  CT: s => `https://www.cga.ct.gov/current/pub/chap_${s.split(' ')[0].padStart(3, '0')}.htm`,
  DC: s => `https://code.dccouncil.gov/us/dc/council/code/sections/${s}`,
  DE: s => { const [t, n] = s.split(' § '); return `https://delcode.delaware.gov/title${t}/c${pad(n.replace(/-.*/, '').replace(/^(\d+)(\d\d)([A-Z]*)$/, '$1$3'), 3)}/index.html` },
  FL: s => `https://www.flsenate.gov/Laws/Statutes/2026/${s}`,
  HI: s => { const [c, n] = s.split('-'); const num = parseInt(c, 10), l = c.replace(/^\d+/, ''); let v = HRS[0][1]; for (const [f, d] of HRS) if (num >= f) v = d; const [a, b] = n.split('.'); return `https://www.capitol.hawaii.gov/hrscurrent/${v}/HRS${pad(num, 4)}${l}/HRS_${pad(num, 4)}${l}-${pad(a, 4)}${b ? '_' + pad(b, 4) : ''}.htm` },
  KS: s => { const m = /^(\d+)-(\w+)$/.exec(s), [, c, n] = m, a = n.length > 2 ? n.replace(/^(\d+)([a-z]*)(\d\d)$/, '$1$2') : '0', l = a.replace(/^\d+/, ''); return `https://ksrevisor.gov/statutes/chapters/ch${pad(c, 2)}/${pad(c, 3)}_${pad(parseInt(a, 10), 3)}${l}_${pad(n.slice(-2), 4)}.html` },
  ME: s => { const [t, n] = s.split(' § '); return `https://legislature.maine.gov/statutes/${t}/title${t}sec${n}.html` },
  MD: s => { const [a, n] = s.split(' '); return `https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=${a}&section=${n}&enactments=false` },
  MA: s => { const [c, n] = s.split(' § '); const P = c => { const k = parseInt(c, 10); return k < 23 ? 'PartI/TitleII' : k < 65 && k >= 58 ? 'PartI/TitleIX' : k < 112 || (k >= 94 && k < 111) ? 'PartI/TitleXV' : k < 142 && k >= 135 ? 'PartI/TitleXX' : k < 149 && k >= 143 ? 'PartI/TitleXX' : k < 155 && k >= 149 ? 'PartI/TitleXXI' : k >= 175 && k < 179 ? 'PartI/TitleXXII' : k >= 263 && k < 275 ? 'PartIV/TitleI' : 'PartI/TitleXV' }; return `https://malegislature.gov/Laws/GeneralLaws/${/^11[2]/.test(c) ? 'PartI/TitleXVI' : P(c)}/Chapter${c}/Section${n.replace('/', '~')}` },
  MI: s => `https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-${s}`,
  MN: s => `https://www.revisor.mn.gov/statutes/cite/${s}`,
  MO: s => `https://revisor.mo.gov/main/OneSection.aspx?section=${s}`,
  MT: s => { const [t, c, p] = s.split('-'); const part = p.length > 2 ? p.slice(0, -2) : '0'; return `https://mca.legmt.gov/bills/mca/title_${pad(t, 3)}0/chapter_${pad(c, 3)}0/part_${pad(part, 3)}0/section_${pad(p.slice(-2), 3)}0/${pad(t, 3)}0-${pad(c, 3)}0-${pad(part, 3)}0-${pad(p.slice(-2), 3)}0.html` },
  NE: s => `https://nebraskalegislature.gov/laws/statutes.php?statute=${s}`,
  NV: s => `https://www.leg.state.nv.us/nrs/nrs-${s.split('.')[0].toLowerCase()}.html`,
  NH: s => `https://gc.nh.gov/rsa/html/`,
  NY: s => `https://www.nysenate.gov/legislation/laws/${s.replace(' ', '/').replace('*', '')}`,
  OH: s => `https://codes.ohio.gov/ohio-revised-code/section-${s}`,
  OR: s => `https://www.oregonlegislature.gov/bills_laws/ors/ors${pad(s.split('.')[0], 3)}.html`,
  PA: s => 'https://www.palegis.us/statutes/consolidated',
  SC: s => { const [t, c] = s.split('-'); return `https://www.scstatehouse.gov/code/t${pad(t, 2)}c${pad(c, 3)}.php` },
  SD: s => `https://sdlegislature.gov/Statutes/${s}`,
  TX: s => { const [c, n] = s.split(' '); return `https://${typeof window === 'undefined' ? 'statutes.capitol.texas.gov/Docs' : 'tcss.legis.texas.gov/resources'}/${c}/htm/${c}.${n.split('.')[0]}.htm` },
  WA: s => `https://app.leg.wa.gov/rcw/default.aspx?cite=${s}`,
  WI: s => `https://docs.legis.wisconsin.gov/document/statutes/${s}`,
  WV: s => `https://code.wvlegislature.gov/${s}/`,
  UT: s => { const [t, c, n] = s.split('-'); return `https://le.utah.gov/xcode/Title${t}/Chapter${c}/${t}-${c}-S${n}.html` },
  IN: s => `https://iga.in.gov/ic/2026/Title_${s.split('-')[0]}.html`,
  IA: s => `https://www.legis.iowa.gov/docs/code/${s}.pdf`
};
module.exports = { URL };
