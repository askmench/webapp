/* where the official text of a section stands, for each government: the page of the section, or of its chapter with the section's place on it */
const pad = (s, n) => String(s).padStart(n, '0');
const HRS = [[1,'Vol01_Ch0001-0042F'],[43,'Vol02_Ch0046-0115'],[116,'Vol03_Ch0121-0200D'],[201,'Vol04_Ch0201-0257'],[258,'Vol05_Ch0261-0319'],[320,'Vol06_Ch0321-0344'],[345,'Vol07_Ch0346-0398'],[399,'Vol09_Ch0431-0435H'],[436,'Vol10_Ch0436-0474'],[475,'Vol11_Ch0476-0490'],[491,'Vol11_Ch0476-0490'],[501,'Vol12_Ch0501-0588'],[601,'Vol13_Ch0601-0676'],[701,'Vol14_Ch0701-0853']];
const LAW_CA = { GOV: 'GOV', RTC: 'RTC', CIV: 'CIV', PEN: 'PEN', HSC: 'HSC', BPC: 'BPC', LAB: 'LAB' };
const LA = { 'CC 2945': 109977,'14:283':78391,'14:67':78605,'15:1303':78938,'15:541.1':814465,'21:21':81991,'21:52':82000,'21:75':82001,'21:76':82002,'23:1168':83392,'23:1472':83555,'33:4721':91118,'37:1431':93260,'37:1436':93265,'40:1581':97690,'46:1953':100503,'46:1956':100506,'47:301':101815,'47:306.4':1017761,'47:302':101816,'47:321':101952,'47:321.1':1017779,'47:331':102001,'47:340.1':1186690,'51:2247':104291,'51:3074':322030,'9:3258':107472};
/* Pennsylvania's acts that are no part of its consolidated statutes, by the year, the session and the number of each */
const PA = { '53 P.S.': '1968/0/0247', '72 P.S.': '1971/0/0002', '43 P.S. § 955': '1955/0/0222', '43 P.S. § 753': '1936/2/0001', '73 P.S.': '2005/0/0094', '63 P.S.': '1980/0/0009', '77 P.S.': '1915/0/0338' }
/* the numbers Kentucky's sections have on its own pages, Vermont's chapters, and New Mexico's */
const KY = { '219.021': 48450, '219.011': 47048, '100.201': 26717, '139.200': 58186, '142.400': 53347, '91A.390': 56378, '91A.345': 53336, '383.535': 35724, '514.060': 51040, '344.120': 32614, '258.500': 55105, '531.100': 20014, '531.090': 43301, '365.732': 43326, '526.010': 19948, '324.010': 53889, '324.111': 31565, '342.630': 32533, '306.030': 30305, '306.020': 30304 }
const VT = { '24 2291': '061', '24 138': '005', 32: '225', '9 4452': '137', '9 2882': '077', '9 2883': '077', '9 4502': '139', '9 2435': '062', '9 3141': '083', '9 3142': '083', '13 2582': '057', '13 2605': '059', '21 1301': '017', '21 687': '009', 18: '085' }
const NM = { 3: 4362, 7: 4340, 28: 4365, 30: 4371, 47: 4408, 51: 4425, 52: 4394, 57: 4423, 61: 4397 }
/* the title each chapter of New Hampshire's statutes stands in */
const NH = { '78-A': 'V', 674: 'LXIV', '540-C': 'LV', 540: 'LV', 353: 'XXXI', 637: 'LXII', 153: 'XII', '354-A': 'XXXI', '167-D': 'XII', 644: 'LXII', '359-C': 'XXXI', '507-H': 'LII', '570-A': 'LVIII', '331-A': 'XXX', '281-A': 'XXIII' }
const URL = {
  IL: s => { const m = /^(\d+) ILCS (\d+)\/(.+)$/.exec(s); return `https://www.ilga.gov/documents/legislation/ilcs/documents/${pad(m[1], 4)}${pad(m[2], 4)}0K${m[3]}.htm` },
  KY: s => KY[s] ? `https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=${KY[s]}` : '',
  VT: s => { const [t, n] = s.split(' § '), c = VT[t + ' ' + n] || VT[t]; return c ? `https://legislature.vermont.gov/statutes/section/${pad(t, 2)}/${c}/${pad(n, 5)}` : `https://legislature.vermont.gov/statutes/title/${pad(t, 2)}` },
  NM: s => { const n = NM[s.split('-')[0]]; return n ? `https://nmonesource.com/nmos/nmsa/en/item/${n}/index.do` : '' },
  CO: s => `https://olls.info/crs/crs2026-title-${pad(s.split('-')[0], 2)}.pdf`,
  WY: s => `https://wyoleg.gov/statutes/compress/title${pad(s.split('-')[0], 2)}.pdf`,
  OK: s => `https://www.oklegislature.gov/OK_Statutes/CompleteTitles/os${s.split(' § ')[0].toLowerCase()}.pdf`,
  AZ: s => { const [t, r] = s.split('-'); const [a, b] = r.split('.'); return `https://www.azleg.gov/ars/${t}/${pad(a, 5)}${b ? '-' + b : ''}.htm` },
  CA: s => { const [c, n] = s.split(' '); return `https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=${LAW_CA[c]}&sectionNum=${n}.` },
  CT: s => `https://www.cga.ct.gov/current/pub/chap_${s.split(' ')[0].padStart(3, '0')}.htm`,
  DC: s => `https://code.dccouncil.gov/us/dc/council/code/sections/${s}`,
  DE: s => { const [t, n] = s.split(' § '), num = n.replace(/-.*/, ''), letter = /[A-Z]$/.test(num), ch = t === '11' && +n >= 501 && +n < 1500 ? '005' : letter ? pad(num.slice(0, -1), 3) + num.slice(-1) : pad(num.slice(0, -2), 3), sub = { '9/081': 'sc01', '22/003': 'sc01', '25/051': 'sc01', '24/029': 'sc01', '19/033': 'sc01', '19/023': 'sc01', '11/024': 'sc01' }[t + '/' + ch] || (ch === '005' ? (+n < 1000 ? 'sc03' : 'sc07') : ''); return `https://delcode.delaware.gov/title${t}/c${ch}/${sub ? sub + '/' : ''}index.html` },
  FL: s => `https://www.flsenate.gov/Laws/Statutes/2026/${s}`,
  HI: s => { const [c, n] = s.split('-'); const num = parseInt(c, 10), l = c.replace(/^\d+/, ''); let v = HRS[0][1]; for (const [f, d] of HRS) if (num >= f) v = d; const [a, b] = n.split('.'); return `https://data.capitol.hawaii.gov/hrscurrent/${v}/HRS${pad(num, 4)}${l}/HRS_${pad(num, 4)}${l}-${pad(a, 4)}${b ? '_' + pad(b, 4) : ''}.htm` },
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
  NH: s => { const [a, b] = s.split(':'); return NH[a] ? `https://gc.nh.gov/rsa/html/${NH[a]}/${a}/${a}-${b}.htm` : 'https://gc.nh.gov/rsa/html/NHTOC.htm' },
  NY: s => `https://www.nysenate.gov/legislation/laws/${s.replace(' ', '/').replace('*', '')}`,
  OH: s => `https://codes.ohio.gov/ohio-revised-code/section-${s}`,
  OR: s => `https://www.oregonlegislature.gov/bills_laws/ors/ors${pad(s.split('.')[0], 3)}.html`,
  PA: s => { const [t, n] = s.split(' § '); if (/P\.S\./.test(t)) { const act = PA[s] || PA[t]; return act ? `https://www.legis.state.pa.us/WU01/LI/LI/US/HTM/${act}..HTM` : 'https://www.palegis.us/statutes/unconsolidated' }; const [a, b = 0] = n.split('.'); return typeof window === 'undefined' ? `https://www.palegis.us/statutes/consolidated/view-statute?txtType=HTM&ttl=${t}&div=0&chpt=${a.slice(0, -2)}&sctn=${+a.slice(-2)}&subsctn=${b}` : `https://www.palegis.us/statutes/consolidated/view-statute?45&iFrame=true&txtType=HTM&ttl=${t}&div=00.&chpt=${pad(a.slice(0, -2), 3)}.&sctn=${pad(a.slice(-2), 3)}.&subsctn=${pad(b, 3)}.` },
  SC: s => { const [t, c] = s.split('-'); return `https://www.scstatehouse.gov/code/t${pad(t, 2)}c${pad(c, 3)}.php` },
  SD: s => `https://sdlegislature.gov/Statutes/${s}`,
  TX: s => { const [c, n] = s.split(' '); return `https://${typeof window === 'undefined' ? 'statutes.capitol.texas.gov/Docs' : 'tcss.legis.texas.gov/resources'}/${c}/htm/${c}.${n.split('.')[0]}.htm` },
  WA: s => `https://app.leg.wa.gov/rcw/default.aspx?cite=${s}`,
  WI: s => `https://docs.legis.wisconsin.gov/document/statutes/${s}`,
  WV: s => `https://code.wvlegislature.gov/${s}/`,
  UT: s => { const [t, c, n] = s.split('-'); return `https://le.utah.gov/xcode/Title${t}/Chapter${c}/${t}-${c}-S${n}.html` },
  LA: s => `https://legis.la.gov/legis/${LA[s] ? 'Law.aspx?d=' + LA[s] : 'LawsContents.aspx'}`,
  AL: s => `https://alaleg.gov/code-of-alabama?section=${s}`,
  IN: s => `https://iga.in.gov/ic/2026/Title_${s.split('-')[0]}.html`,
  IA: s => `https://www.legis.iowa.gov/docs/code/${s}.pdf`,
  VA: s => `https://law.lis.virginia.gov/vacode/${s}/`,
  ID: s => { const p = s.split('-'), t = p[0], n = p[p.length - 1], c = p.length > 2 ? p[1] : n.length > 2 ? n.replace(/[A-Z]+$/, '').slice(0, -2) : '0'; return `https://legislature.idaho.gov/statutesrules/idstat/Title${t}/T${t}CH${c}/SECT${s}/` },
  NC: s => `https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_${s.split('-')[0]}/GS_${s}.html`,
  RI: s => { const [t, c] = s.split('-'); return `https://webserver.rilegislature.gov/Statutes/TITLE${t}/${t}-${c}/${s}.htm` },
  AK: s => `https://www.akleg.gov/basis/statutes.asp?media=print&secStart=${s}&secEnd=${s}`,
  ND: s => { const [t, c] = s.split('-'); return `https://ndlegis.gov/cencode/t${pad(t.split('.')[0], 2)}${t.includes('.') ? '-' + t.split('.')[1] : ''}c${pad(c.split('.')[0], 2)}${c.includes('.') ? '-' + c.split('.')[1] : ''}.pdf` }
};
/* the parts some acts of British Columbia are published in: each by the first section in it */
const PARTS = { PST: ['12035', [1, 28, 34, 104, 115, 137, 146, 168, 194, 211, 216, 226, 230, 236]], PSTX: ['97_2013', [1, 3, 64, 71, 90, 121, 135, 140, 148]], SPA: ['98043', [1, 2, 5, 25, 66, 91, 119, 139, 149, 163, 190, 199, 217, 239, 257, 272, 290]], LGA: ['r15001', [1, 3, 47, 169, 185, 193, 250, 263, 297, 332, 373, 413, 426, 455, 586, 622, 673, 735, 754]], BPCPA: ['04002', [1, 4, 15, 17, 56.1, 57, 106, 112.01, 113, 129, 142, 149, 174, 180]], WCA: ['19001', [1, 13, 118, 134, 239, 267, 277, 316]] }
/* where a program reads a section, where that is not the page people open: [place, section, its page] */
const PROGRAM = {
  // California and New Jersey turn programs away from the pages of their code, and hand all of it out to them as one archive (apps/9347229.archive.js)
  'CA-S': s => { const [c, n] = s.split(' '); return `https://downloads.leginfo.legislature.ca.gov/?lawCode=${LAW_CA[c]}&sectionNum=${n}.` },
  NJ: s => `https://pub.njleg.gov/statutes/?section=${s}`,
  TX: s => { const [c, n] = s.split(' '); return `https://tcss.legis.texas.gov/resources/${c}/htm/${c}.${n.split('.')[0]}.htm` },
  SD: s => `https://sdlegislature.gov/api/Statutes/${s}.html`,
  /* Pennsylvania shows a section in a frame of its page: the frame is what a program reads */
  PA: (s, page) => { const [t, n] = s.split(' § '); if (/P\.S\./.test(t)) return page; const [x, b = '0'] = n.split('.'); return `https://www.palegis.us/statutes/consolidated/view-statute?iFrame=true&txtType=HTM&ttl=${t}&div=00.&chpt=${pad(x.slice(0, -2), 3)}.&sctn=${pad(x.slice(-2), 3)}.&subsctn=${pad(b, 3)}.`; },
  /* the laws of New York as the Senate's Open Legislation hands them out, a PDF for each section */
  NY: s => 'https://legislation.nysenate.gov/pdf/laws/' + s.replace(' ', '').toUpperCase(),
  ON: (s, page) => page.replace('https://www.ontario.ca/laws/', 'https://www.ontario.ca/laws/api/v2/legislation/en/doc-search/'),
  /* the acts of the Northwest Territories, each a PDF on the territory's own site */
  NT: (s, page) => { const f = { TA: 'tourism/tourism', CTV: 'cities-towns-and-villages/cities-towns-and-villages', HRA: 'human-rights/human-rights', HKA: 'hotel-keepers/hotel-keepers' }[s.split(' ')[0]]; return f ? 'https://www.justice.gov.nt.ca/en/files/legislation/' + f + '.a.pdf' : page },
  BC: (s, page) => { const [k, n] = s.split(' '), of = PARTS[k]; return of ? 'https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/' + of[0] + '_' + pad(of[1].filter(x => x <= parseFloat(n)).length, 2) : page }
};
module.exports = { URL, PROGRAM };
