/*
 * Lesson Generator - script.js (the behaviour)
 * Everything the app does: building the exercises, asking the AI, laying out the A4 pages,
 * editing, undo/redo, printing and exporting. Sections are marked with banners like the ones below.
 * The page structure is in index.html and the design is in style.css.
 */

const $ = id => document.getElementById(id);
const ALL = ['Present Simple', 'Present Continuous', 'Future Simple', 'Past Simple', 'Future (going to)', 'Past Continuous', 'Present Perfect'];
const join = (a, w) => a.length < 2 ? a.join() : a.slice(0, -1).join(', ') + w + a.at(-1);

// ======================================================================
// EXERCISE TYPES (T): headings and default sizes. SP: what the AI is asked to produce for each type
// ======================================================================
const T = {
  warm: {
    n: 'Warm-up (complete the Wh-question)',
    t: () => 'WARM-UP: Fill in the missing words.',
    h: 'Look at the sentence and complete the Wh-question.',
    k: 4
  },
  trans: {n: 'Translate into English', t: () => 'Translate into English.', k: 4},
  transf: {n: 'Translate and transform', t: () => 'Translate into English and transform.', k: 4},
  tense: {n: 'Choose the tense (verb in brackets)', t: () => join(S.tenses, ' or ') + '? Complete with the right form of the verb.', k: 8},
  wh: {n: 'Write the correct Wh-question', t: () => 'Write the correct Wh-question.', k: 6},
  order: {n: 'Put the words in order', t: () => 'Put the words in the correct order to make a sentence.', k: 4},
  chg: {n: 'Change the sentence', t: () => 'Change the sentence as indicated.', k: 5},
  err: {n: 'Find and fix the mistake', t: () => 'Each sentence has one mistake. Write it correctly.', k: 4},
  gap: {n: 'Fill the gap (am/is/are, a/an, in/on/at...)', t: () => 'Complete with the correct word.', k: 6},
  punct: {
    n: 'Quotes: fix the punctuation',
    t: () => 'Someone is talking! Add the missing comma ( , ) and quotation marks ( " " ) to make each sentence correct.',
    k: 3
  },
  speech: {n: 'Quotes: translate the dialogue', t: () => 'Translate the words from Catalan into English. Remember your quotation marks!', k: 3},
  answer: {n: 'Answer the question (full sentence)', t: () => 'Answer the question with a full sentence.', k: 4},
  clock: {n: 'Time: read the analogue clock', t: () => 'What time is it? Write the time in words.', k: 6},
  dclock: {n: 'Time: read the digital clock', t: () => 'What time is it? Write the time in words.', k: 6},
  draw: {n: 'Time: draw the hands', t: () => 'Draw the hands on the clocks.', k: 4}
};
const SP = {
  warm: '{"q":a Catalan STATEMENT (never a question, no question mark),"l":"Where?" (one Wh-word + ?, vary them),"a":the full English question (Wh-word first),"m":[the 1-3 words to blank out: only auxiliary/verb words such as "is","swimming", NEVER the Wh-word, nouns or names],"n":"","c":""}',
  trans: '{"q":Catalan sentence,"a":English translation,"n":"","c":""}',
  transf: '{"q":Catalan sentence,"rows":[["Positive","..."],["Negative","..."],["Question","..."],["Who?","..."],["What?","..."]],"n":"","c":""} (last two rows are Wh-questions: "Who?" plus What?/Where?/When?/How many?; 5 rows for most items, 4 rows without Positive for at most one)',
  tense: '{"q":English sentence with a blank like "Usually, Leo ____________ (ride) his bike to school.","a":the same sentence fully completed,"n":"","c":""} (start with a time clue: Look!/Usually/Tomorrow/Yesterday/Right now...)',
  wh: '{"q":English sentence,"l":"Where?" (the Wh-word asked about: use a DIFFERENT one for each item - Where?/When?/What?/Who?/How many?/Why?/How? - and make the sentence contain that information),"a":the correct question,"b":false,"m":[],"n":"","c":""}',
  order: '{"q":the words of the sentence scrambled, separated by " / ","a":the correct sentence,"n":"","c":""}',
  chg: '{"q":English sentence,"l":"Negative:" or "Question:" (mix),"a":the changed sentence,"n":"","c":""}',
  err: '{"q":English sentence with ONE typical Catalan-speaker mistake (e.g. "Leo have a bike", "She not like milk"),"a":the corrected sentence,"n":"","c":""}',
  gap: '{"q":sentence with a ____________ gap for ONE word (am/is/are, a/an, in/on/at, this/these, has/have),"a":the full sentence completed,"n":"","c":""}',
  punct: '{"q":a short English sentence about someone speaking, with the comma, ALL quotation marks and the punctuation inside the speech REMOVED (keep the capital letter of the spoken words), e.g. Leo asked the shopkeeper Can I have an apple please,"a":the correct sentence, e.g. Leo asked the shopkeeper, "Can I have an apple, please?","n":"","c":""}',
  speech: '{"q":a Catalan sentence reporting speech with the spoken words in quotation marks, e.g. En Leo va preguntar al botiguer: "Quant costa això?","a":the English sentence with a comma before the opening quotes and the end punctuation inside the quotes, e.g. Leo asked the shopkeeper, "How much is this?","n":"","c":""}',
  answer: '{"q":an English question for a 9-year-old (about his day, family, likes or the time),"a":a model answer as a full sentence,"n":"","c":""}',
  clock: '{"t":"3:30\" (H:MM; mix o\'clock, half past, "a quarter past/to" (always with "a") and five-minute steps like 10 past / 20 to),"a":"It\'s **half past** three.","n":"","c":""}',
  dclock: '{"t":"07:45" (HH:MM, two digits; same mix of times),"a":"It\'s a **quarter to** eight.","n":"","c":""}',
  draw: '{"q":"It\'s quarter to eight." (the time in words),"t":"7:45","n":"","c":""}'
};

// ======================================================================
// STYLES SHARED BY THE SCREEN, THE PRINTOUT AND THE WORD EXPORT
// ======================================================================
const PCSS = '.pg{font-family:Aptos,Calibri,Arial,sans-serif;font-size:11pt;line-height:1.35}.pg h1{font-size:12pt;text-align:center;margin:0 0 10pt}.pg p{margin:0 0 6pt}.pg .ex{font-size:10pt;margin:0 0 2pt}.pg .h{font-weight:bold;margin:14pt 0 4pt}.pg .hint{font-size:10pt;font-style:italic}.pg .it{margin:0 0 9pt}.pg .ul{display:inline-block;max-width:100%;overflow:hidden;white-space:nowrap;vertical-align:bottom}.pg .dt{text-align:right;font-size:8pt}.pg .hf{display:inline-block;width:49.5%;vertical-align:top;box-sizing:border-box;padding-right:8px}.pg .it{overflow-wrap:anywhere}.pg .fl{display:inline-block;vertical-align:top;max-width:100%;margin-right:18px}.pg .ck{display:flex;align-items:flex-end;gap:6px}.pg .hn{overflow-wrap:anywhere;flex:1;min-width:0;padding-bottom:4px;line-height:1.9}.pg .dg{font:bold 13pt Consolas,monospace;border:2px solid #000;padding:0 6px;background:#f2f2f2;letter-spacing:1px}';
document.head.insertAdjacentHTML('beforeend', '<style>' + PCSS + '</style>');
let uid = 0, S = {
  date: new Date().toISOString().slice(0, 10),
  theme: '',
  tenses: ALL.slice(0, 4),
  newEx: 0,
  key: '',
  model: 'gemini-3.1-flash-lite',
  ctx: 'Example - replace with your own student. Family: Anna (mum), Tom (dad), Leo (the student), Mia (older sister). Leo plays football and swims. Local places and festivals (the town fair, the river, the park) are only occasional background, never the main topic.',
  ex: [],
  title: '',
  groups: []
};
try {
  const d = JSON.parse(localStorage.getItem('lg1'));
  S = d.S;
  uid = d.uid
} catch (e) {}
S = {o: {s: {pn: 0, br: 1}, t: {pn: 0, br: 1}}, len: 'mixed', clip: 1, ac: '#c00000', noEx: [], same: 1, objs: [], th: 'Teacher Copy (Answer Key)', ...S};

// ======================================================================
// DEFAULT PROMPT PROFILE (neutral). Your own profile is kept in the browser or loaded from profile.json
// ======================================================================
const PD = {
  "l1": "Catalan",
  "l2": "English",
  "head": "ENGLISH - ",
  "intro": "You create printable English exercise sheets for a 9-year-old Catalan-speaking student, beginner level (A1).",
  "topics": "Present Simple\nPresent Continuous\nFuture Simple\nPast Simple\nFuture (going to)\nPast Continuous\nPresent Perfect",
  "grammar": "Forms: Present Simple (do/does, doesn't, 3rd person -s), Present Continuous (am/is/are + -ing), Future Simple (will/won't), Past Simple (did/didn't, -ed and irregular verbs), Future (going to) = am/is/are going to + verb, Past Continuous = was/were + -ing, Present Perfect = have/has + past participle.",
  "src": "CATALAN RULES: natural everyday Catalan, no Castilian calques. Add your regional variety here (for example \"Central Catalan, never Barcelona-style\") and any naming conventions, such as the personal article \"en\"/\"la\" before names. These notes apply ONLY to the Catalan sentences.",
  "tgt": "ENGLISH RULES: all English text (answers, English questions, examples) must be 100% English: NEVER write En/La/El before a name; say the name only (\"Leo plays football\", not \"En Leo plays\"). Simple vocabulary a 9-year-old knows. Use the family names from the Student notes often, plus at most one or two other English names. VARIETY: mix many everyday topics (feelings and states like \"I am cold\" or \"Leo is hungry\", family, school, food, animals, weather, clothes, home, hobbies, routines). Use local places and festivals from the Student notes in at most about one sentence in five and never repeat the same place or event twice in a lesson. A time clue (every day, now, tomorrow, yesterday...) is needed when a sentence tests a tense, but simple \"to be\" / \"to have\" sentences (I am cold, Leo is tired) need none. Spread the taught tenses evenly in a group. A different verb in every item. Answers must be correct English; a Who/What question about the subject takes no do/does/did. TRANSLATION FIDELITY: the English must say exactly what the Catalan says. Translate every part (times and periods of the day such as \"a les cinc de la tarda\" = \"at five in the afternoon\", places, adjectives, numbers) and never drop or add information. For blanked Wh-questions, the full English question must contain all the information of the Catalan question. CATALAN INTERFERENCE: \"tenir gana / set / fred / calor / por / son / vergonya\" = \"be hungry / thirsty / cold / hot / scared / sleepy / shy\" with am/is/are, NEVER \"have hunger/thirst/cold\". After does/did/will/can the verb is always the plain base form (does Tom play, did Mia study, will Anna cook). NATURAL SENTENCES: every sentence must describe something a child would really say or do in an everyday situation; avoid random object + place combinations. TENSE CLUES: use Present Simple only with habit words (every day, always, usually, on Mondays); Present Continuous with now / right now / Look!; future with tomorrow / next week / tonight; past with yesterday / last night. Never use \"today\", \"this afternoon\" or \"this evening\" with the Present Simple. CATALAN TENSES: a Catalan Present Continuous sentence ALWAYS uses \"estar + gerund\" (\"està menjant\", \"estan cantant\"), never the plain present (\"menja\"). A plain present is only used for habits and needs a habit word (cada dia, sempre, normalment...)."
};
S.p = {...PD, ...S.p};
if (!S.prov) S.prov = [{t: 'gemini', m: S.model || 'gemini-3.1-flash-lite', k: S.key || ''}, {t: 'openrouter', m: 'google/gemma-4-26b-a4b-it:free', k: ''}, {t: 'openrouter', m: '', k: ''}];
const topics = () => {
  ALL.length = 0;
  ALL.push(...S.p.topics.split('\n').map(x => x.trim()).filter(Boolean))
};
topics();
function tnui() {
  $('tn').innerHTML = ALL.map(t => `<label><input type="checkbox" data-s="tn" value="${t}" ${S.tenses.includes(t)?'checked':''}> ${t}</label>`).join('')
}
function applyP() {
  topics();
  S.tenses = S.tenses.filter(x => ALL.includes(x));
  if (!S.tenses.length) S.tenses = ALL.slice(0, 4);
  S.title = ttl();
  document.querySelectorAll('[data-p]').forEach(x => x.value = S.p[x.dataset.p] || '');
  document.querySelector('[data-s=ctx]').value = S.ctx;
  tnui();
  S.groups.forEach(g => {
    if (g.type == 'tense') g.title = T.tense.t()
  });
  render()
}
const ttl = () => S.p.head + join(S.tenses.map(x => x.toUpperCase()), ' & ');
const mkG = (type, items) => ({id:++uid, type, title: T[type].t(), hint: T[type].h || '', items});
if (!S.groups.length) S.groups = ['warm', 'trans', 'transf', 'tense', 'wh'].map(t => mkG(t, []));
if (!S.title) S.title = ttl();
const save = () => {
  try {
    localStorage.setItem('lg1', JSON.stringify({S, uid}))
  } catch (e) {}
};
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const tx = h => {
  const d = document.createElement('div');
  d.innerHTML = h ?? '';
  return d.textContent
};

// ======================================================================
// CLEANING WHAT THE AI RETURNS (bold key words, blanks, names, quote marks)
// ======================================================================
const pl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '$1').replace(/__([A-Za-z']{1,5})__/g, '$1');
const uend = w => {
  if (/\s/.test(w) || /^(is|was|does|has|goes|this|yes|its|his|us)$/i.test(w)) return w;
  const a = w.replace(/^(.{2,}?(?:ss|x|z|ch|sh|o))(es)$/i, '$1<u>$2</u>');
  return a != w ? a : w.replace(/^(.{3,}?)(ing|ed|s)$/i, '$1<u>$2</u>')
};
const bd = s => esc(s).replace(/__([A-Za-z']{1,5})__/g, '$1').replace(/\*\*(.+?)\*\*/g, (m, w) => '<b>' + uend(w) + '</b>');
const mkS = (a, m) => {
  let k = 0;
  return a.split(' ').map(w => k < m.length && w.replace(/[?.,!]/g, '').toLowerCase() == String(m[k]).toLowerCase() ? (k++, '____________' + (w.match(/[?.,!]$/) || '')) : w).join(' ')
};
const famNames = () => [...new Set([...(S.ctx || '').matchAll(/\b([A-ZÀ-Ý][\wÀ-ÿ']+)\s*\(/g)].map(m => m[1]))].filter(n => n != 'Family');
const nm = s => {
  const n = famNames();
  return n.length ? s.replace(new RegExp('\\b(En|La|El) (?=(' + n.join('|') + ')\\b)', 'gi'), '') : s
};
const EN = /^(tense|wh|order|chg|err|gap|punct|answer)$/;
const blk = (a, m) => {
  const r = mkS(a, m);
  return r.includes('____') ? r : a.replace(/\b(do|does|did|is|are|am|was|were|will|has|have)\b/i, '____________')
};
const fix = (a, ty) => {
  let nb = 0;
  return (a || []).map(x => {
    const o = {id:++uid};
    for (const k in x) if (k != 'm') o[k] = k == 'rows' ? (x[k] || []).map(r => r.map(bd).map((v, j) => j ? nm(v) : v)) : typeof x[k] == 'string' ? (k == 'a' || k == 'n' ? nm(bd(x[k])) : (k == 's' || (k == 'q' && EN.test(ty))) ? nm(pl(x[k])) : pl(x[k])) : x[k];
    if (Array.isArray(x.m) && x.m.length && x.a && (!x.b || nb < 2)) {
      o.s = blk(nm(String(x.a).replace(/\*\*/g, '').replace(/__([A-Za-z']{1,5})__/g, '$1')), x.m);
      if (x.b) nb++
    } else if (x.b) delete o.s;
    if (o.t && o.a && /quarter/i.test(o.a) && !/\ba\s+(<b>)?quarter/i.test(o.a)) o.a = o.a.replace(/(<b>)?quarter/i, 'a $1quarter');
    if (ty == 'speech' && x.a) o.s = String(x.a).replace(/\*\*/g, '').replace(/[“”]/g, '"').replace(/"([^"]*?)([.?!,]?)"/, '"' + '_'.repeat(26) + '$2"');
    return o
  })
};
const G = id => S.groups.find(g => g.id == id);
const UW = (() => {
  const x = document.createElement('canvas').getContext('2d');
  x.font = '14.67px Aptos,Calibri,Arial,sans-serif';
  return x.measureText('_').width || 8
})();
const fit = px => Math.max(20, Math.floor(px / UW));
const ln = (it, e, f, n) => e(f, it[f] ?? (it[f] = '_'.repeat(n)));
const rln = (r, e, j) => e('rn' + j, r[2] ?? (r[2] = '_'.repeat(fit(500))));
const U = n => `<span class="ul">${'_'.repeat(n)}</span>`;
const fd = () => S.date.split('-').reverse().join('/');
const setTitle = () => {
  document.title = (S.dname || '').trim() || fd().replace(/\//g, '') || 'Lesson'
};
const ed = (g, it, f, v, E) => E ? `<span contenteditable data-g="${g.id}" data-i="${it.id}" data-f="${f}">${v??''}</span>` : (v ?? '');
const B = (a, t, ic, x = '') => `<button class="ic" data-a="${a}" ${x} title="${t}">${ic}</button>`;
const num = (g, gi) => g.type == 'warm' ? '' : (S.groups.slice(0, gi).filter(x => x.type != 'warm').length + 1) + '. ';

// ======================================================================
// RENDERING THE STUDENT SHEET
// ======================================================================
function sheet(E) {
  let h = `<h1>${E?`<span contenteditable data-tt>${S.title}</span>`:S.title}</h1><p class="ex"><b>Examples</b> (positive / negative / question)${E?`<span class="cg">${B('rex','Refresh the examples','↻')}${S.tenses.some(t=>!S.ex.some(x=>x.n==t))?`<select data-a="aex"><option value="">+ add tense</option>${S.tenses.filter(t=>!S.ex.some(x=>x.n==t)).map(t=>`<option>${t}</option>`).join('')}</select>`:''}</span>`:''}</p>`;
  h += S.ex.map((x, i) => `<p class="ex"><u>${x.n}:</u> ${E?`<span contenteditable data-ex="${i}">${x.t}</span>`:x.t}${E?`<span class="cg cx">${B('dex','Remove this tense example','✕',`data-x="${i}"`)}</span>`:''}</p>`).join('');
  S.groups.forEach((g, gi) => {
    const gx = `data-g="${g.id}"`;
    h += `<p class="h">${num(g,gi)}${E?`<span contenteditable data-gt ${gx}>${g.title}</span>`:g.title}` + (E ? `<span class="cg">${B('up','Move up','↑',gx)}${B('dn','Move down','↓',gx)}<select data-a="ty" ${gx}>${Object.keys(T).map(k=>`<option value="${k}" ${k==g.type?'selected':''}>${T[k].n}</option>`).join('')}</select>${B('cpgrp','Copy this group as text (to ask another AI)','📋',gx)}${B('rg','Refresh whole group','↻',gx)}${B('ai','Add a question (AI)','+',gx)}${/^(clock|dclock|draw)$/.test(g.type)?B('abl','Add a clock you set yourself (no AI)','🕒+',gx):B('abq','Add a blank question you fill in yourself (no AI)','✎+',gx)}${B('dg','Delete group','✕',gx)}</span>` : '') + '</p>';
    if (g.hint) h += `<p class="hint">${E?`<span contenteditable data-gh ${gx}>${g.hint}</span>`:g.hint}</p>`;
    g.items.forEach((it, k) => {
      const ix = `${gx} data-i="${it.id}"`, e = (f, v) => ed(g, it, f, v, E), c = g.type;
      const b = c == 'warm' ? `<b>${e('q',it.q)}</b><br><b>${e('l',it.l)}</b> ${e('s',it.s)}` : c == 'speech' ? `${e('q',it.q)}<br>${it.s?e('s',it.s):ln(it,e,'ln',fit(620))}` : /^(trans|order|err|punct|answer|speech)$/.test(c) ? `${e('q',it.q)}<br>${ln(it,e,'ln',fit(620))}` : c == 'transf' ? `<b>${e('q',it.q)}</b>` + (it.rows || []).map((r, j) => `<br><span class="rw"><b>${e('rl'+j,r[0])}:</b> ${rln(r,e,j)}${E?`<span class="cr">${B('dr','Delete line','✕',ix+` data-r="${j}"`)}</span>`:''}</span>`).join('') : c == 'clock' ? `<span class="ck">${clk(it.t)}<span class="hn">${hint(it,e)}</span></span>` : c == 'dclock' ? `<span class="dg">${e('t',it.t)}</span> ${hint(it,e)}` : c == 'draw' ? `${e('q',it.q)}<br>${clk(it.t,0,90)}` : /^(tense|gap)$/.test(c) ? `${k+1}. ${e('q',it.q)}` : `${e('q',it.q)}<br><b>${e('l',it.l)}</b> ${it.s?e('s',it.s):ln(it,e,'ln',fit(540))}`;
      h += `<p class="it${/^(clock|dclock|draw)$/.test(c)?' hf':c=='speech'?' fl':''}">${b}${E&&/^(clock|dclock|draw)$/.test(c)?`<input class="tm" data-tm data-g="${g.id}" data-i="${it.id}" value="${it.t||''}" size="5" title="Type a time such as 16:25 and press Enter: the clock, hint lines and answer update by themselves">`:''}${c!='transf'&&it.rows?it.rows.map((r,j)=>`<br><span class="rw"><b>${e('rl'+j,r[0])}:</b> ${rln(r,e,j)}${E?`<span class="cr">${B('dr','Delete line','✕',ix+` data-r="${j}"`)}</span>`:''}</span>`).join(''):''}${S.clip&&it.c?`<span class="cl" data-g="${g.id}" data-i="${it.id}"${E?(it.cp?` style="left:${it.cp.x}px;top:${it.cp.y}px;font-size:${it.cp.s}px;transform:rotate(${it.cp.r}deg)"`:' style="visibility:hidden"'):''}>${it.c}</span>`:''}${E?`<span class="ci">${B('ri','Refresh question','↻',ix)}${/^(clock|dclock|draw)$/.test(c)?'':B('ext','Make this sentence longer (the AI adds a detail)','⤢',ix)}${B('di','Delete question','✕',ix)}</span>${c=='transf'?`<span class="ca"><select data-a="adr" ${ix}><option value="">+ add line</option><option value="custom">✎ my own line</option>${ROWL.filter(l=>!(it.rows||[]).some(r=>tx(r[0])==l)).map(l=>`<option>${l}</option>`).join('')}</select></span>`:/^(clock|dclock|draw)$/.test(c)?'':`<span class="ca">${B('axl','Add a blank line you can label and fill in yourself','+ line',ix)}</span>`}`:''}</p>`
    })
  });
  return h + `<p class="dt">${fd()}</p>`
}

// ======================================================================
// RENDERING THE TEACHER COPY
// ======================================================================
function tch(E) {
  let h = `<h1 style="color:#c00000;text-align:left">${E?`<span contenteditable data-th>${S.th}</span>`:S.th}${E?` <button class="ic" data-a="sync" title="Re-check answers against the exercises above">↻</button>`:''}</h1>`;
  S.groups.forEach((g, gi) => {
    h += `<p class="h">${num(g,gi)}${g.title}</p>`;
    g.items.forEach((it, k) => {
      const e = (f, v) => {
        const s = ed(g, it, f, v, E);
        return /^r?a/.test(f) ? `<span style="color:${S.ac}">${s}</span>` : s
      }, nt = it.n ? ` <i>(${e('n',it.n)})</i>` : '', c = g.type;
      h += '<p class="it' + (/^(clock|dclock|draw)$/.test(c) ? ' hf' : '') + '">' + (c == 'warm' ? `• <b>${it.l??''}</b> ${e('a',it.a)}${nt}` : /^(trans|order|err|punct|answer|speech)$/.test(c) ? `• ${it.q} — <b>${e('a',it.a)}</b>${nt}` : c == 'transf' ? `• <b>${it.q}</b>${nt}` + (it.rows || []).map((r, j) => `<br>&nbsp;&nbsp;– <b>${r[0]}:</b> ${e('ra'+j,r[1])}`).join('') : c == 'clock' || c == 'dclock' ? `• <b>${it.t}</b> — ${e('a',it.a)}${nt}` : c == 'draw' ? `• ${it.q} ${clk(it.t,1,70)}${nt}` : /^(tense|gap)$/.test(c) ? `${k+1}. ${e('a',it.a)}${nt}` : `• ${it.q} <b>${it.l??''}</b> ${e('a',it.a)}${nt}`) + (c != 'transf' && it.rows ? it.rows.map((r, j) => `<br>&nbsp;&nbsp;– <b>${r[0]}:</b> ${e('ra'+j,r[1])}`).join('') : '') + '</p>'
    })
  });
  return h + `<p class="dt">${fd()}</p>`
}

// ======================================================================
// PAGINATION: splitting the content into A4 pages and drawing them
// ======================================================================
function blocks(s) {
  return s.split(/(?<=<\/p>|<\/h1>)/).filter(x => x.trim() && !x.includes('class="dt"'))
}
function pag(bl) {
  const m = $('meas');
  m.innerHTML = bl.join('');
  const els = [...m.children], hs = els.map(el => {
    const c = getComputedStyle(el);
    return el.offsetHeight + parseFloat(c.marginTop) + parseFloat(c.marginBottom)
  }), out = [[]];
  let y = 0, hc = 0;
  els.forEach((el, i) => {
    if (el.classList.contains('hf')) {
      if (++hc % 2 == 0) hs[i] = 0
    } else hc = 0
  });
  let rs = -1, rt = -1;
  els.forEach((el, i) => {
    if (el.classList.contains('fl')) {
      if (rs >= 0 && el.offsetTop === rt) {
        hs[rs] = Math.max(hs[rs], hs[i]);
        hs[i] = 0
      } else {
        rs = i;
        rt = el.offsetTop
      }
    } else rs = -1
  });
  els.forEach((el, i) => {
    let n = hs[i];
    const c = el.className;
    if (c == 'h' || c == 'hint') {
      n += hs[i + 1] || 0;
      if (c == 'h' && els[i + 1]?.className == 'hint') n += hs[i + 2] || 0
    }
    if (y + n > 1005 && y > 0) {
      out.push([]);
      y = 0
    }
    out.at(-1).push(i);
    y += hs[i]
  });
  return out
}
function pg(fn, s) {
  const b0 = blocks(fn(0)), b1 = blocks(fn(1)), o = S.o[s];
  return pag(b0).map((ix, k) => `<div class="sp">${ix.map(i=>b1[i]).join('')}${objs(s,k)}<button class="pc" data-a="cpg" title="Copy this page as text">📋 page</button><div class="fd">${fd()}</div>${o.pn?`<div class="fn">${k+1}</div>`:''}</div>`).join('')
}
const opt = (s, l) => `<div class="np opt"><b>${l}</b>${[['pn','Page numbers'],['br','Show page break']].map(([k,t])=>`<label><input type="checkbox" data-o="${s}.${k}" ${S.o[s][k]?'checked':''}> ${t}</label>`).join('')}</div>`;
function render() {
  $('sheet').className = 'pg page' + (S.o.s.br ? '' : ' nb');
  $('tch').className = 'pg page' + (S.o.t.br ? '' : ' nb');
  $('sheet').innerHTML = opt('s', 'Student sheet') + pg(sheet, 's') + `<div class="np"><select id="nt">${Object.keys(T).map(k=>`<option value="${k}">${T[k].n}</option>`).join('')}</select><button data-a="ag">+ Add group</button></div>`;
  $('tch').innerHTML = opt('t', 'Teacher copy') + pg(tch, 't');
  placeClips();
  hpush();
  setTitle();
  save()
}
let sel;

// ======================================================================
// EVENT LISTENERS: clicks, typing, keyboard, drag and drop
// ======================================================================
document.addEventListener('selectionchange', () => {
  const z = getSelection(), n = z.anchorNode;
  if (z.rangeCount && n && (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]')) sel = z.getRangeAt(0).cloneRange()
});

// ======================================================================
// TEXT FORMATTING TOOLS (bold, colour, size, highlighter)
// ======================================================================
function fmt(c, v) {
  if (c == 'fontSize' && cs && cs.isConnected && document.body.classList.contains('ce')) {
    const pt = parseFloat(v), it = cit(cs);
    if (pt >= 3 && pt <= 200 && it && it.cp && !cs.classList.contains('ar')) {
      it.cp.s = Math.round(pt * 1.333);
      app(cs, it.cp);
      save()
    }
    return
  }
  if (!sel || !v) return;
  const z = getSelection(), n0 = sel.startContainer, h0 = (n0.nodeType == 1 ? n0 : n0.parentElement).closest('[contenteditable]');
  if (h0) h0.focus();
  z.removeAllRanges();
  z.addRange(sel);
  document.execCommand('styleWithCSS', false, true);
  if (c == 'fontSize') {
    const pt = parseFloat(v);
    if (!(pt >= 3 && pt <= 200) || z.isCollapsed) return;
    const r = z.getRangeAt(0), sp = document.createElement('span');
    sp.style.fontSize = pt + 'pt';
    sp.appendChild(r.extractContents());
    sp.querySelectorAll('[style*="font-size"]').forEach(x => x.style.fontSize = '');
    r.insertNode(sp);
    z.removeAllRanges();
    const nr = document.createRange();
    nr.selectNodeContents(sp);
    z.addRange(nr)
  } else document.execCommand(c, false, v);
  const n = getSelection().anchorNode;
  sv(n && (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]'))
}
const AST = [{n: 'Thin', sw: 1.4, hs: 7}, {n: 'Bold', sw: 4, hs: 14}, {n: 'Dashed', sw: 1.5, hs: 7, d: '6 4'}, {n: 'Double-headed', sw: 1.5, hs: 7, dbl: 1}, {n: 'Hairline', sw: .9, hs: 6}, {n: 'Medium', sw: 2.6, hs: 10}, {n: 'Dotted', sw: 2.4, hs: 8, d: '0.1 5'}, {n: 'Line only', sw: 1.5, hs: 0}, {n: 'Open head', sw: 1.5, hs: 9, open: 1}];
const AORD = [4, 0, 5, 1, 2, 6, 3, 8, 7];
const arrowSVG = (w, st = 0) => {
  const a = AST[st] || AST[0], m = 12, h = a.hs, d = a.d ? ` stroke-dasharray="${a.d}"` : '', hd = (x0, x1) => a.open ? `<polyline points="${x0},${m-h*.6} ${x1},${m} ${x0},${m+h*.6}" fill="none" stroke="#000" stroke-width="${a.sw}" stroke-linecap="round" stroke-linejoin="round"/>` : `<polygon points="${x0},${m-h*.55} ${x1},${m} ${x0},${m+h*.55}" fill="#000"/>`;
  return `<svg width="${w}" height="24" style="display:block"><line x1="${a.dbl?h+2:2}" y1="${m}" x2="${w-(h?h-1:2)}" y2="${m}" stroke="#000" stroke-width="${a.sw}" stroke-linecap="round"${d}/>${h?hd(w-h-3,w-1):''}${a.dbl?hd(h+3,1):''}</svg>`
};

// ======================================================================
// FLOATING OBJECTS: clip art, text boxes, arrows, pronunciation and irregular verb notes
// ======================================================================
const objs = (sec, k) => S.objs.filter(o => o.sec == sec && o.pg == k).map(o => `<div class="ob${o.k=='arrow'?' ar':''}" data-oid="${o.id}" style="left:${o.cp.x}px;top:${o.cp.y}px;font-size:${o.cp.s}px;transform:rotate(${o.cp.r}deg)${o.cp.mw?`;max-width:${o.cp.mw}px`:''}">${o.k=='arrow'?arrowSVG(o.cp.w??(o.cp.w=100),o.st??0):`<span contenteditable data-ot="${o.id}">${o.t}</span>`}</div>`).join('');
function cp(t) {
  const ok = () => {
    $('st').textContent = 'Copied ✔';
    setTimeout(() => $('st').textContent = '', 2000)
  };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok).catch (() => fb());
  else fb();
  function fb() {
    const a = document.createElement('textarea');
    a.value = t;
    document.body.appendChild(a);
    a.select();
    document.execCommand('copy');
    a.remove();
    ok()
  }
}
function pageText(sp) {
  const c = sp.cloneNode(true);
  c.querySelectorAll('.ctl,.ci,.cr,.cg,.ca,.tm,.pc,.fd,.fn,.ob,.cl,button,select,input').forEach(x => x.remove());
  c.style.cssText = 'position:absolute;left:-9999px;width:642px';
  document.body.appendChild(c);
  const t = c.innerText;
  c.remove();
  return t.trim()
}
const grpText = (g, gi) => num(g, gi) + tx(g.title) + '\n' + g.items.map((it, k) => `${k+1}. ${tx(it.q||it.t||'')}${it.l?' ['+tx(it.l)+']':''}${it.s?' | '+tx(it.s):''}\n   Answer: ${tx(it.a||'')}` + (it.rows || []).map(r => `\n   ${tx(r[0])}: ${tx(r[1])}`).join('')).join('\n');
function clearMarks() {
  document.querySelectorAll('.bad').forEach(x => {
    x.classList.remove('bad');
    delete x.dataset.issue;
    delete x.dataset.fix
  });
  const p = $('pop');
  if (p) p.remove()
}
async function spell() {
  clearMarks();
  const els = [...document.querySelectorAll('.sp [contenteditable]')].filter(x => /[A-Za-zÀ-ÿ]{3}/.test(tx(x.innerHTML)));
  els.forEach((x, i) => x.dataset.sk = i);
  const r = await gem(`Proofread this worksheet text for a 9-year-old Catalan boy learning English. Each item is [id, text]; text is Catalan or English. Report ONLY real spelling or grammar mistakes (ignore blank lines of underscores, first names, and style preferences). Return ONLY JSON {"issues":[{"id":0,"issue":"short explanation","fix":"the full corrected text"}]} (an empty list if everything is fine). Items: ${JSON.stringify(els.map((x,i)=>[i,tx(x.innerHTML)]))}`);
  (r.issues || []).forEach(o => {
    const el = els[o.id];
    if (!el) return;
    el.classList.add('bad');
    el.dataset.issue = o.issue;
    el.dataset.fix = o.fix
  });
  return (r.issues || []).length ? (r.issues.length + ' possible problem(s) underlined in red - click one') : 'No problems found ✔'
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-pop]'), b = e.target.closest('.bad');
  let p = $('pop');
  if (a) {
    const el = document.querySelector('[data-sk="' + a.dataset.pop + '"]');
    if (el) {
      if (a.dataset.act == 'apply') {
        el.textContent = el.dataset.fix;
        sv(el)
      }
      el.classList.remove('bad')
    }
    if (p) p.remove();
    return
  }
  if (p && !b) p.remove();
  if (!b) return;
  if (p) p.remove();
  p = document.createElement('div');
  p.id = 'pop';
  const r = b.getBoundingClientRect();
  p.style.cssText = `position:fixed;left:${Math.min(r.left,innerWidth-300)}px;top:${r.bottom+4}px;z-index:20;background:#fff;border:1px solid #b3261e;border-radius:6px;padding:8px;width:280px;font-size:13px;box-shadow:0 2px 8px #0003`;
  p.innerHTML = `<div><b>${esc(b.dataset.issue||'')}</b></div><div style="margin:4px 0">Suggestion: <i>${esc(b.dataset.fix||'')}</i></div><button data-pop="${b.dataset.sk}" data-act="apply">Apply</button> <button data-pop="${b.dataset.sk}" data-act="dismiss">Dismiss</button>`;
  document.body.appendChild(p)
});
function addObj(k, st = 0) {
  const ps = [...document.querySelectorAll('.sp')], mid = innerHeight / 2, pe = ps.find(p => {
    const r = p.getBoundingClientRect();
    return r.top <= mid && r.bottom >= mid
  }) || ps[0], par = pe.parentElement, r0 = pe.getBoundingClientRect();
  S.objs.push({id:++uid, sec: par.id == 'sheet' ? 's' : 't', pg: [...par.querySelectorAll('.sp')].indexOf(pe), k, st, t: 'Text', cp: {x: 300, y: Math.max(20, mid - r0.top), s: 14, r: 0, w: 100}});
  document.body.classList.add('ce');
  $('cb').style.display = 'inline-flex';
  document.querySelector('[data-t=cedit]').classList.add('on');
  render()
}
const rmObj = id => {
  const o = S.objs.find(x => x.id == id);
  S.objs = S.objs.filter(x => x.id != id && !(o && o.lk && x.lk === o.lk))
};
function geom(el, word) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n;
  while (n = w.nextNode()) {
    const i = n.nodeValue.toLowerCase().indexOf(word.toLowerCase());
    if (i < 0) continue;
    const r = document.createRange();
    r.setStart(n, i);
    r.setEnd(n, i + word.length);
    const b = r.getBoundingClientRect();
    if (!b.width) continue;
    const sp = el.closest('.sp'), par = sp.parentElement, pr = sp.getBoundingClientRect();
    return {
      sec: par.id == 'sheet' ? 's' : 't',
      pg: [...par.querySelectorAll('.sp')].indexOf(sp),
      wl: b.left - pr.left,
      wr: b.right - pr.left,
      wt: b.top - pr.top,
      wb: b.bottom - pr.top
    }
  }
  return null
}
function place(g, html, o = {}) {
  const lk =++uid, mid = (g.wt + g.wb) / 2, side = 698 - g.wr, H = o.h || 30;
  let T, A;
  if (side >= 50 && side <= 170) {
    T = {x: 700, y: mid - 9, mw: o.mw || 90};
    A = {x: 698, y: mid - 12, w: Math.max(30, Math.round(side - 2)), r: 180}
  } else {
    T = {x: Math.max(10, g.wl - 4), y: g.wt - H - 12, mw: o.amw || 240};
    A = {x: g.wl + 10, y: g.wt - 26, w: 16, r: 90}
  }
  S.objs.push({id:++uid, sec: g.sec, pg: g.pg, k: 'text', t: html, lk, flag: o.flag, cp: {x: T.x, y: T.y, s: o.s || 12, r: 0, mw: T.mw}}, {id:++uid, sec: g.sec, pg: g.pg, k: 'arrow', st: 0, lk, flag: o.flag, cp: {x: A.x, y: A.y, s: 14, r: A.r, w: A.w}})
}
async function pron() {
  const z = getSelection(), word = z.toString().trim().replace(/[.,;:!?"()]/g, '');
  if (!z.rangeCount || z.isCollapsed || !word || /\s/.test(word)) return 'Select ONE word first, then press Pronunciation';
  const n = z.getRangeAt(0).startContainer, el = (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]');
  if (!el || !el.closest('.sp')) return 'Select a word inside the sheet first';
  fmt('underline', true);
  const g = geom(el, word);
  if (!g) return 'Could not find that word';
  const r = await gem(`Give a respelling to help a 9-year-old Catalan speaker pronounce the English word "${word}": hyphenated syllables with the STRESSED syllable in CAPITALS, using simple English-like spelling (for example IN-ter-est-ing). Add a "tip" (maximum 8 words) ONLY if the word is a known trap for Catalan speakers (silent letters, th, v/b, final -ed, ...); otherwise "". Return ONLY JSON {"p":"...","tip":"..."}`.replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2));
  place(g, esc(r.p || word) + (r.tip ? '<br><i>' + esc(r.tip) + '</i>' : ''), {s: 12, mw: 90, amw: 200, h: r.tip ? 44 : 30});
  render();
  return 'Added - turn on "Edit clip art" to move it'
}
async function irrNotes() {
  S.objs = S.objs.filter(o => o.flag != 'irr');
  render();
  const els = [...document.querySelectorAll('#sheet .sp [contenteditable][data-f]')].filter(x => (x.dataset.f == 'q' || x.dataset.f == 's') && /[A-Za-z]{3}/.test(tx(x.innerHTML)));
  const r = await gem(`Below are texts from a worksheet for a 9-year-old Catalan-speaking beginner learning English. Items are [id, text]; ignore Catalan text; ____ marks a blank. Find IRREGULAR English verbs that appear (in any form, including a base form in brackets such as (swim)), at most 5 in total, choosing the most useful for these tenses: ${S.tenses.join(', ')}. For each give the exact word as written in the text and a very brief note (max 12 words): its forms (e.g. swim - swam - swum) and one useful tip. Return ONLY JSON {"notes":[{"id":0,"word":"swim","note":"swim - swam - swum. Irregular: no -ed."}]} (empty list if none). Items: ${JSON.stringify(els.map((x,i)=>[i,tx(x.innerHTML)]))}`.replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2));
  let c = 0;
  (r.notes || []).slice(0, 6).forEach(o => {
    const el = els[o.id];
    if (!el || !o.word) return;
    const g = geom(el, String(o.word));
    if (g) {
      place(g, esc(o.note || ''), {flag: 'irr', s: 10, mw: 88, amw: 230, h: 30});
      c++
    }
  });
  render();
  return c ? c + ' irregular verb note(s) added - turn on "Edit clip art" to move them' : 'No irregular verbs found'
}

// ======================================================================
// UNDO / REDO
// ======================================================================
let H = [], hi = -1, restoring = 0;
const curS = () => JSON.stringify({groups: S.groups, ex: S.ex, title: S.title, objs: S.objs, noEx: S.noEx, th: S.th, uid});
function hpush() {
  if (restoring) return;
  const c = curS();
  if (H[hi] === c) return;
  H = H.slice(0, hi + 1);
  H.push(c);
  if (H.length > 60) H.shift();
  hi = H.length - 1
}
function hgo(d) {
  hpush();
  const j = hi + d;
  if (j < 0 || j >= H.length) {
    $('st').textContent = d < 0 ? 'Nothing more to undo' : 'Nothing to redo';
    setTimeout(() => $('st').textContent = '', 1500);
    return
  }
  hi = j;
  const o = JSON.parse(H[j]);
  Object.assign(S, {groups: o.groups, ex: o.ex, title: o.title, objs: o.objs, noEx: o.noEx, th: o.th});
  uid = Math.max(uid, o.uid);
  restoring = 1;
  render();
  restoring = 0
}
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.closest && t.closest('[contenteditable],input,textarea,select')) return;
  const k = e.key.toLowerCase();
  if ((k == 'delete' || k == 'backspace') && cs && cs.isConnected && document.body.classList.contains('ce')) {
    e.preventDefault();
    delSel();
    return
  }
  if ((e.ctrlKey || e.metaKey) && k == 'z') {
    e.preventDefault();
    hgo(e.shiftKey ? 1 : -1)
  } else if ((e.ctrlKey || e.metaKey) && k == 'y') {
    e.preventDefault();
    hgo(1)
  }
});
let hl = 0, cs, dr;
const app = (c, o) => {
  c.style.cssText = `left:${o.x}px;top:${o.y}px;font-size:${o.s}px;transform:rotate(${o.r}deg)` + (o.mw ? `;max-width:${o.mw}px` : '')
};
const cit = c => c.dataset.oid ? S.objs.find(x => x.id == c.dataset.oid) : G(c.dataset.g).items.find(x => x.id == c.dataset.i);
function placeClips() {
  document.querySelectorAll('#sheet .cl').forEach(c => {
    const it = cit(c);
    if (!it || it.cp) return;
    const p = c.closest('.it'), q = p.querySelector('[data-f=q]'), r = q && q.getClientRects(), b = p.getBoundingClientRect();
    let x = r && r.length ? r[r.length - 1].right - b.left + 8 : 400;
    it.cp = {x: Math.min(x, b.width - 30), y: -6, s: 28, r: 0};
    app(c, it.cp)
  })
}
let rot = 0;
const hnd = c => {
  document.querySelectorAll('.rh,.ah').forEach(x => x.remove());
  const h = document.createElement('i'), ar = c.classList.contains('ar');
  h.className = ar ? 'ah' : 'rh';
  h.title = ar ? 'Drag to change the length and direction (hold Shift to snap to 90°)' : 'Drag to rotate (hold Shift to snap to 90°, Alt for 15°)';
  if (!ar) h.textContent = '⟳';
  c.appendChild(h)
};
function delSel() {
  if (!cs || !cs.isConnected) return;
  if (cs.dataset.oid) rmObj(cs.dataset.oid);
  else {
    const it = cit(cs);
    delete it.c;
    delete it.cp
  }
  cs = 0;
  render()
}
document.addEventListener('pointerdown', e => {
  if (!document.body.classList.contains('ce')) return;
  const hd = e.target.closest('.rh,.ah');
  if (hd) {
    cs = hd.parentElement;
    rot = hd.className;
    hd.setPointerCapture(e.pointerId);
    e.preventDefault();
    return
  }
  const c = e.target.closest('.cl,.ob');
  if (!c) {
    if (!e.target.closest('#bar')) {
      document.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      document.querySelectorAll('.rh,.ah').forEach(x => x.remove());
      cs = 0
    }
    return
  }
  document.querySelectorAll('.cl.sel,.ob.sel').forEach(x => x.classList.remove('sel'));
  c.classList.add('sel');
  cs = c;
  hnd(c);
  const o = cit(c).cp;
  dr = {x: e.clientX - o.x, y: e.clientY - o.y};
  c.setPointerCapture(e.pointerId);
  e.preventDefault()
});
document.addEventListener('pointermove', e => {
  if (!cs || !cs.isConnected) return;
  const o = cit(cs).cp;
  if (rot == 'rh') {
    const b = cs.getBoundingClientRect(), a = Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180 / Math.PI + 90;
    const st = e.shiftKey ? 90 : e.altKey ? 15 : 0;
    o.r = Math.round(st ? Math.round(a / st) * st : a);
    app(cs, o)
  } else if (rot == 'ah') {
    const pr = cs.offsetParent.getBoundingClientRect(), dx = e.clientX - (pr.left + o.x), dy = e.clientY - (pr.top + o.y + 12);
    o.w = Math.max(30, Math.round(Math.hypot(dx, dy)));
    {
      let ag = Math.atan2(dy, dx) * 180 / Math.PI;
      const st = e.shiftKey ? 90 : e.altKey ? 15 : 0;
      if (st) ag = Math.round(ag / st) * st;
      o.r = Math.round(ag)
    };
    cs.querySelector('svg').outerHTML = arrowSVG(o.w, cit(cs).st);
    app(cs, o)
  } else if (dr) {
    o.x = e.clientX - dr.x;
    o.y = e.clientY - dr.y;
    app(cs, o)
  }
});
document.addEventListener('pointerup', () => {
  if (dr || rot) {
    dr = 0;
    rot = 0;
    save()
  }
});
document.addEventListener('mouseup', () => {
  if (!hl) return;
  const z = getSelection(), n = z.anchorNode;
  if (z.rangeCount && !z.isCollapsed && n && (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]')) {
    sel = z.getRangeAt(0).cloneRange();
    fmt('hiliteColor', $('hcol').value);
    getSelection().collapseToEnd()
  }
});
const NW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const nw = n => n <= 20 ? NW[n] : 'twenty-' + NW[n - 20];
function tans(t, b = 1) {
  const[h, m] = String(t).split(':').map(Number), H = x => nw((x % 12) || 12), K = x => b ? `<b>${x}</b>` : x, u = m % 5 ? ' minutes' : '';
  let p;
  if (m == 0) return `It's ${H(h)} ${K("o'clock")}.`;
  if (m == 15) p = 'a ' + K('quarter past') + ' ' + H(h);
  else if (m == 30) p = K('half past') + ' ' + H(h);
  else if (m == 45) p = 'a ' + K('quarter to') + ' ' + H(h + 1);
  else if (m < 30) p = K(nw(m) + u + ' past') + ' ' + H(h);
  else p = K(nw(60 - m) + u + ' to') + ' ' + H(h + 1);
  return `It's ${p}.`
}
const mkBlank = t => ({id:++uid, ...({wh: {q: 'Type the sentence here.', l: 'Where?', a: ''}, warm: {q: 'Type the Catalan statement.', l: 'What?', s: 'What ____________ ?', a: ''}, trans: {q: 'Type the Catalan sentence.', a: ''}, transf: {q: 'Type the Catalan sentence.', rows: [['Positive', ''], ['Negative', ''], ['Question', '']]}, tense: {q: 'Type a sentence with ____________ (verb).', a: ''}, order: {q: 'words / in / scrambled / order', a: ''}, chg: {q: 'Type the sentence.', l: 'Negative:', a: ''}, err: {q: 'Type the sentence with a mistake.', a: ''}, gap: {q: 'Type a sentence with a ____________ gap.', a: ''}}[t] || {q: '', a: ''})});
const mkClock = g => {
  const t = g.type == 'dclock' ? '03:00' : '3:00';
  return {id:++uid, t, a: tans(t), q: g.type == 'draw' ? tans(t, 0) : ''}
};

// ======================================================================
// TIME EXERCISES: clock faces, hint lines, time in words
// ======================================================================
function hint(it, e) {
  if (it.hs == null) {
    const w = tx(it.a || '').replace(/[.?!]$/, '').split(/\s+/).filter(Boolean);
    const qi = w.findIndex(x => /^quarter$/i.test(x));
    if (qi > 0 && !/^a$/i.test(w[qi - 1])) w.splice(qi, 0, 'a');
    it.hm ??= [0, 0, 1, 1, 1, 2, 2][Math.random() * 7 | 0];
    if (!w.length || !it.hm) it.hs = '_'.repeat(28) + (Math.random() < .5 ? '.' : '');
    else {
      const lead = /^it'?s$/i.test(w[0]) ? w.shift() : "It's", ks = w.map((x, i) => /^(to|past|o'clock|half|a)$/i.test(x) ? i : -1).filter(i => i >= 0), keep = it.hm == 2 && ks.length ? ks[Math.random() * ks.length | 0] : -1;
      it.hs = lead + ' ' + w.map((x, i) => i == keep ? x : '_'.repeat(/^a$/i.test(x) ? 2 : Math.max(5, Math.min(9, x.length + 1)))).join(' ') + (Math.random() < .5 ? '.' : '')
    }
  }
  return e ? e('hs', it.hs) : it.hs
}
function clk(t, hands = 1, sz = 70) {
  const[h, m] = String(t).split(':').map(Number);
  let g = `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" style="vertical-align:middle"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#000" stroke-width="3"/>`;
  for (let i = 1; i <= 12; i++) {
    const a = i * Math.PI / 6;
    g += `<text x="${50+36*Math.sin(a)}" y="${54-36*Math.cos(a)}" font-size="12" text-anchor="middle" font-family="Arial">${i}</text>`
  }
  if (hands) {
    const ln = (d, l, w) => `<line x1="50" y1="50" x2="${50+l*Math.sin(d*Math.PI/180)}" y2="${50-l*Math.cos(d*Math.PI/180)}" stroke="#000" stroke-width="${w}" stroke-linecap="round"/>`;
    g += ln((h % 12 + m / 60) * 30, 22, 4.5) + ln(m * 6, 33, 3)
  }
  return g + '<circle cx="50" cy="50" r="3"/></svg>'
}

// ======================================================================
// EDITING: saving what you type back into the app state S
// ======================================================================
function setF(it, f, v) {
  const m = f.match(/^r([lan])(\d+)$/);
  m ? it.rows[+m[2]][m[1] == 'l' ? 0 : m[1] == 'a' ? 1 : 2] = v : it[f] = v
}
function sv(el) {
  if (!el || !el.dataset) return;
  const d = el.dataset, v = el.innerHTML;
  if (d.i != null) setF(G(d.g).items.find(x => x.id == d.i), d.f, v);
  else if (d.gt != null) G(d.g).title = v;
  else if (d.gh != null) G(d.g).hint = v;
  else if (d.ex != null) S.ex[d.ex].t = v;
  else if (d.tt != null) S.title = v;
  else if (d.th != null) S.th = v;
  else if (d.ot != null) S.objs.find(x => x.id == d.ot).t = v;
  save()
}
const LP = {short: .1, mixed: .35, long: .6};
const lens = n => Array.from({length: n}, () => Math.random() < LP[S.len] ? 'LONG (8-12 words)' : 'SHORT (4-7 words)').join(', ');

// ======================================================================
// BUILDING THE AI PROMPT
// ======================================================================
const prompt = (a, b, c) => prompt0(a, b, c).replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2);
function prompt0(specs, avoid, ex) {
  const et = S.tenses.filter(t => !S.noEx.includes(t));
  return `${S.p.intro}
Tenses/topics taught: ${S.tenses.join(', ')}. ${S.p.grammar}
Student background (use only lightly: mention the student's hobbies or local places in at most about one in five sentences; otherwise use general everyday topics and settings): ${S.ctx}
Teacher's instructions for this lesson (follow them exactly, including any proportions or limits they give; a theme or topic appears only in some sentences unless told otherwise): ${S.theme||'none'}.
${S.p.src}
${S.p.tgt}
LENGTH: follow the length given for each item exactly, in order. SHORT = 4-7 words, LONG = 8-12 words (add a place, time or detail). Never more than 12 words.
KEY WORDS: in every "a" answer and every row answer wrap each whole grammar key word (the auxiliary and the main verb) in **double asterisks**, e.g. "Leo **rides** his bike." / "Where **does** Leo **play** football?". Write ordinary correct English first; the marking must never change a spelling or add an ending. Use ** ONLY in "a" and in row answers.
"n" = a short teacher tip written like a real answer key (do NOT add parentheses). Give one for most items, at least 2 in 3, e.g. Check for the 3rd person 's' on plays. / Irregular past verb: bought. / Or: another accepted answer. / Note: "dos quarts de set" in Catalan is 6:30. / Remind him: Who questions about the subject do not use did. / In English we ARE hungry, we do not HAVE hunger. Use "" only when nothing needs checking. "c" = one emoji clip art ONLY for at most one item in four, when it clearly matches the sentence (🎃 🦇 🏊 🤾 🚲 🍂 🌳 🎆), else "".
Return ONLY JSON: {${ex?`"examples":[{"n":"<tense name>","t":"Tom plays tennis every day. / Tom doesn't play tennis every day. / Does Tom play tennis every day?"}] (one per tense in: ${et.join(', ')}; ${S.same?'ALL tenses must use the SAME sentence (same subject, verb and object), only changed into each tense with a fitting time word, e.g. Tom plays tennis every day. / Tom is playing tennis now. / Tom will play tennis tomorrow. / Tom played tennis yesterday. Each line gives the positive / negative / question of that tense. Pick a fresh everyday verb and object, not tennis;':'a different verb and sentences for each tense;'} NO asterisks or underscores in examples),`:''}"groups":[one array of items per requested group, in order]}
Requested groups:
${specs.map((s,i)=>`${i+1}. ${s.count} items, type ${s.type}: ${SP[s.type]}.${/^(clock|dclock|draw)$/.test(s.type)||s.ext?'':` Lengths in order: ${lens(s.count)}.`}${s.ext?` Rewrite this existing item instead of inventing a new one, adding ONE natural extra detail (place, time, object or adjective phrase) so both the Catalan and English sentences become longer: ${s.ext}.`:''}${s.type=='wh'?` Exactly ${s.b||0} item(s) have "b":true (word-order blank item): their "m" lists ALL words of "a" in order EXCEPT 1-2 small words (the/is/at/in/to) that stay visible; the Wh-word IS listed. Other items: "b":false, "m":[].`:''}`).join('\n')}
${avoid.length?'Do not repeat or closely copy: '+avoid.join(' | '):''}`
}
async function call(p, txt) {
  if (p.t == 'openrouter') {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + p.k}, body: JSON.stringify({model: p.m, messages: [{role: 'user', content: txt}], temperature: 1})});
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(`[${r.status}] ${j.error?.message||''} ${j.error?.metadata?.raw?String(j.error.metadata.raw).slice(0,200):''}`.trim());
    const c = j.choices?.[0]?.message?.content;
    if (!c) throw new Error('empty reply from the model (try again, or use another provider)');
    return c
  }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(p.m)}:generateContent`, {method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': p.k}, body: JSON.stringify({contents: [{parts: [{text: txt}]}], generationConfig: {responseMimeType: 'application/json', temperature: 1}})});
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.status);
  return j.candidates[0].content.parts.map(x => x.text || '').join('')
}
const callR = async(p, t) => {
  for (let i = 0;; i++) {
    try {
      return await call(p, t)
    } catch (e) {
      if (i < 2 && /\[429\]|rate-limited/i.test(e.message)) {
        $('st').textContent = 'Rate-limited, retrying in 8 s…';
        await new Promise(r => setTimeout(r, 8000))
      } else throw e
    }
  }
};
const norm = p => {
  const k = (p.k || '').trim(), m = (p.m || '').trim(), or = p.t == 'openrouter' || k.startsWith('sk-or-');
  return {t: or ? 'openrouter' : 'gemini', k, m: or && !m.includes('/') ? 'google/gemma-4-26b-a4b-it:free' : m}
};

// ======================================================================
// AI PROVIDERS: sending requests, fall-back to the next provider, status log
// ======================================================================
const PS = {}, LOGS = [];
function plog(n, ok, msg) {
  const p = S.prov[n] || {};
  PS[n] = {ok, msg: String(msg)};
  LOGS.push({ok, l: `${new Date().toLocaleTimeString()}  ${n+1}. ${p.t=='openrouter'?'OpenRouter':'Gemini'} (${p.m||'?'}) - ${ok?'succeeded':'FAILED: '+msg}`});
  provStatUI()
}
function provStatUI() {
  S.prov.forEach((p, i) => {
    const el = $('ps' + i), x = PS[i];
    if (el) el.innerHTML = x ? (x.ok ? '<span style="color:#0a7a2f;font-weight:600">✔ worked</span>' : '<span style="color:#b3261e;font-weight:600" title="' + esc(x.msg).replace(/"/g, "'") + '">✖ failed</span>') : ''
  });
  const b = $('plogbox');
  if (b) b.innerHTML = LOGS.map(x => `<div style="color:${x.ok?'#0a7a2f':'#b3261e'}">${esc(x.l)}</div>`).join('') || '<i>No messages yet.</i>'
}
async function gem(txt) {
  const ps = S.prov.map((p, i) => ({...norm(p), n: i})).filter(p => p.k && p.m);
  if (!ps.length) {
    $('set').classList.add('on');
    throw new Error('Add an API key and model ID in Settings first.')
  }
  let err;
  for (const p of ps) {
    try {
      const t = await callR(p, txt), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      plog(p.n, true, 'ok');
      return j
    } catch (e) {
      const m = e.message + (/Failed to fetch/.test(e.message) ? ' (blocked by the network, an ad blocker or a browser extension?)' : '');
      plog(p.n, false, m);
      err = new Error((p.n + 1) + '. ' + (p.t == 'openrouter' ? 'OpenRouter' : 'Gemini') + ': ' + m);
      $('st').textContent = 'Trying the next provider… (' + err.message.slice(0, 70) + ')'
    }
  }
  throw err
}

// ======================================================================
// AI PROVIDERS SETTINGS PANEL
// ======================================================================
function provUI() {
  $('prov').innerHTML = '<b>AI providers</b> (tried in order; if one fails the next is used)' + S.prov.map((p, i) => `<div data-row="${i}" style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;align-items:center"><span data-dh="${i}" draggable="true" title="Drag to reorder" style="cursor:grab;font-size:18px;user-select:none">⠿</span><b>${i+1}.</b><select data-pv="${i}.t"><option value="gemini" ${p.t=='gemini'?'selected':''}>Google Gemini</option><option value="openrouter" ${p.t=='openrouter'?'selected':''}>OpenRouter</option></select><input data-pv="${i}.m" size="32" placeholder="model ID" value="${p.m}"><input data-pv="${i}.k" type="password" size="30" placeholder="API key" value="${p.k}"><button data-t="eye" data-i="${i}" title="Show / hide key">👁</button><button data-t="test" data-i="${i}" title="Check this connection">Test</button><span id="ps${i}" style="font-size:12px"></span><button data-t="prm" data-i="${i}" title="Remove this provider">✕</button></div>`).join('') + '<div><button data-t="padd" style="margin-top:6px">+ Add provider</button> <button data-t="plog">Show / hide log</button></div><div id="plogbox" style="display:none;margin-top:6px;max-width:780px;max-height:170px;overflow:auto;font:12px Consolas,monospace;background:#f6f8f9;border:1px solid var(--line);padding:6px"></div>';
  provStatUI()
}
async function run(fn) {
  const s = $('st');
  s.textContent = 'Working…';
  document.body.classList.add('busy');
  try {
    const m = await fn();
    s.textContent = typeof m == 'string' ? m : ''
  } catch (e) {
    s.textContent = '⚠ ' + e.message
  }
  document.body.classList.remove('busy')
}
const avoid = () => S.groups.flatMap(g => g.items.map(i => tx(i.q)));
const bn = () => [0, 0, 1, 1, 2][Math.random() * 5 | 0];
const b1 = (g, i = -1) => g.type == 'wh' && g.items.filter((x, j) => x.b && j != i).length < 2 && Math.random() < .25 ? 1 : 0;
const pc = fn => pag(blocks(fn(0))).length;
function trim() {
  const tr = S.groups.flatMap(g => g.items).filter(i => i.rows && i.rows.length > 3);
  if (tr.length) {
    const it = tr.at(-1), j = it.rows.findIndex(r => /^(Positive|Negative)/.test(tx(r[0])));
    it.rows.splice(j < 0 ? it.rows.length - 1 : j, 1);
    return 1
  }
  const g = [...S.groups].sort((a, b) => b.items.length - a.items.length)[0];
  if (g.items.length > 3) {
    g.items.pop();
    return 1
  }
}

// ======================================================================
// AI ACTIONS: refresh all / group / question, extend a sentence, sync the teacher copy
// ======================================================================
async function all() {
  const ex = S.newEx || (!S.ex.length && !S.noEx.length);
  const r = await gem(prompt(S.groups.map(g => ({type: g.type, count: g.items.length || T[g.type].k, b: bn()})), [], ex));
  S.groups.forEach((g, i) => g.items = fix(r.groups[i], g.type));
  if (ex && r.examples) S.ex = r.examples.map(exf);
  let n = 0;
  while ((pc(sheet) > 2 || pc(tch) > 2) && n++ < 20 && trim());
  render();
  if (S.irr) await irrNotes()
}
const exf = x => ({n: esc(x.n), t: nm(bd(x.t)).replace(/\*/g, '')});
async function addEx(t) {
  const r = await gem(`Write ONE example line of the ${t} tense for a young Catalan-speaking beginner, using the family names from these student notes: ${S.ctx}.${S.same&&S.ex.length?` It MUST keep exactly the same subject, verb and object as this existing example, changing only the tense: ${tx(S.ex[0].t)}`:''} Return ONLY JSON {"examples":[{"n":"${t}","t":"..."}]} where t has three sentences like "Tom plays tennis every day. / Tom doesn't play tennis every day. / Does Tom play tennis every day?" (positive / negative / question). No asterisks or underscores.`);
  S.noEx = S.noEx.filter(x => x != t);
  S.ex.push(...r.examples.map(exf));
  S.ex.sort((a, b) => S.tenses.indexOf(a.n) - S.tenses.indexOf(b.n));
  render()
}
const ROWL = ['Positive', 'Negative', 'Question', 'Who?', 'What?', 'Where?', 'When?', 'How many?', 'Why?', 'How?'];
function addRow(g, i, l) {
  const it = g.items[i], k = x => {
    const n = ROWL.indexOf(x);
    return n < 0 ? 99 : n
  };
  it.rows = it.rows || [];
  it.rows.push([l, '']);
  it.rows.sort((a, b) => k(tx(a[0])) - k(tx(b[0])));
  render()
}
async function extI(g, i) {
  const it = g.items[i], cur = {q: tx(it.q || ''), a: tx(it.a || ''), l: it.l ? tx(it.l) : undefined, t: it.t, rows: it.rows ? it.rows.map(r => [tx(r[0]), tx(r[1])]) : undefined}, kinds = ['a period of the day or an exact time', 'who it is for or who it is done with', 'a place', 'an object or an adjective detail'], kind = kinds[Math.random() * 4 | 0];
  const r = await gem(`You edit ONE worksheet item for a 9-year-old Catalan boy learning English. Make the sentence in "q" longer by ADDING exactly one natural detail and KEEP every original word, the subject, the verb and the tense. This time the added detail should be about: ${kind}. Examples of the idea (only to show what "adding a detail" means, never copy them): "En Leo va anar a la biblioteca ahir" -> "En Leo va anar a la biblioteca ahir a la tarda"; "La Mia cuina el sopar cada dilluns" -> "La Mia cuina el sopar cada dilluns per la seva família"; "En Leo juga a handbol" -> "En Leo juga a handbol amb els seus amics al pavelló". Do NOT invent a new sentence. Then update the English fields so they translate/answer the NEW sentence (row labels stay the same). ${S.theme?`Teacher's instructions for this lesson (use them if they help choose the detail): ${S.theme}. `:''}Item type: ${g.type}. Item format: ${SP[g.type]}. Rules: ${S.p.src} ${S.p.tgt} Wrap each whole grammar key word (auxiliary and verb) in **double asterisks** in "a" and row answers. Existing item: ${JSON.stringify(cur)}. Return ONLY JSON {"groups":[[the updated item in the same format]]}.`.replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2));
  g.items.splice(i, 1, ...fix(r.groups[0], g.type));
  render()
}
async function exg() {
  const r = await gem(prompt([], [], 1));
  S.ex = (r.examples || []).map(exf);
  render()
}
async function rg(g, t = g.type) {
  const r = await gem(prompt([{type: t, count: t == g.type && g.items.length ? g.items.length : T[t].k, b: bn()}], avoid()));
  if (t != g.type) {
    g.type = t;
    g.title = T[t].t();
    g.hint = T[t].h || ''
  }
  g.items = fix(r.groups[0], g.type);
  render()
}
async function ri(g, i) {
  const r = await gem(prompt([{type: g.type, count: 1, b: b1(g, i)}], avoid()));
  g.items.splice(i, 1, ...fix(r.groups[0], g.type));
  render()
}
async function ai1(g) {
  const r = await gem(prompt([{type: g.type, count: 1, b: b1(g)}], avoid()));
  g.items.push(...fix(r.groups[0], g.type));
  render()
}
async function addG(t) {
  const r = await gem(prompt([{type: t, count: T[t].k, b: bn()}], avoid()));
  S.groups.push(mkG(t, fix(r.groups[0], t)));
  render()
}
async function sync() {
  const d = S.groups.map(g => g.items.map(it => ({type: g.type, q: tx(it.q), t: it.t, l: it.l, s: it.s ? tx(it.s) : undefined, rows: it.rows?.map(r => [tx(r[0])])})));
  const r = await gem(`You are checking an English worksheet for a 9-year-old Catalan beginner. For every item below write the correct answer for the question as it is written now. Fields: "a" = answer (warm: the full English question; trans: English translation of "q"; tense: the sentence "q" fully completed; wh: the correct question for "q" using Wh-word "l"; clock/dclock: the time "t" written in words as a full sentence, e.g. It's **half past** three.); "rows" = [label, answer] for each row (a custom label asks for whatever it says about this item; answer it sensibly) (translate "q" then give Positive/Negative/Question/Wh-question answers); "n" = a short teacher tip written like a real answer key, no parentheses (3rd person -s, irregular past verb, another accepted answer, a note on Catalan telling the time, a reminder that Who-subject questions take no did) for most items, or "". Wrap each whole grammar key word (auxiliary and verb) in **double asterisks**; write correct English first and never add endings after does/did/will. Return ONLY JSON: {"groups":[[{"a":"","n":"","rows":[[label,answer]]}]]} with the same number of groups and items, same order.\n${JSON.stringify(d)}`);
  S.groups.forEach((g, i) => g.items.forEach((it, k) => {
    const o = r.groups[i]?.[k];
    if (!o) return;
    if (o.a != null) it.a = nm(bd(o.a));
    it.n = esc(o.n || '');
    if (it.rows && o.rows) it.rows.forEach((x, j) => {
      if (o.rows[j]) x[1] = nm(bd(o.rows[j][1]))
    })
  }));
  render()
}

// ======================================================================
// EXPORT TO WORD
// ======================================================================
function dl() {
  const h = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Lesson</title><style>${PCSS}@page{size:A4;margin:20mm}.cl{float:right;font-size:18pt}</style></head><body class="pg">${sheet(0)}<br clear="all" style="page-break-before:always">${tch(0)}</body></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + h], {type: 'application/msword'}));
  a.download = ((S.dname || '').trim() || fd().replace(/\//g, '')) + '.doc';
  a.click()
}
let dragRow;
document.addEventListener('dragstart', e => {
  const h = e.target.closest && e.target.closest('[data-dh]');
  if (!h) return;
  dragRow = h.closest('[data-row]');
  e.dataTransfer.setData('text/plain', 'prov');
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(() => dragRow && (dragRow.style.opacity = '.45'), 0)
});
document.addEventListener('dragover', e => {
  const r = e.target.closest && e.target.closest('[data-row]');
  if (!dragRow || !r) return;
  e.preventDefault();
  if (r === dragRow) return;
  const rows = [...document.querySelectorAll('#prov [data-row]')], first = new Map(rows.map(x => [x, x.getBoundingClientRect().top])), b = r.getBoundingClientRect();
  r.parentNode.insertBefore(dragRow, e.clientY > b.top + b.height / 2 ? r.nextSibling : r);
  rows.forEach(x => {
    if (x === dragRow) return;
    const d = first.get(x) - x.getBoundingClientRect().top;
    if (d) {
      x.style.transition = 'none';
      x.style.transform = `translateY(${d}px)`;
      requestAnimationFrame(() => {
        x.style.transition = 'transform .15s';
        x.style.transform = ''
      })
    }
  })
});
document.addEventListener('dragend', () => {
  if (!dragRow) return;
  const order = [...document.querySelectorAll('#prov [data-row]')].map(x => +x.dataset.row);
  dragRow = null;
  if (order.some((v, i) => v !== i)) {
    const old = S.prov.slice();
    S.prov = order.map(i => old[i]);
    for (const k in PS) delete PS[k]
  }
  provUI();
  save()
});
document.addEventListener('mousedown', e => {
  if (e.target.closest('[data-c],[data-t]')) e.preventDefault()
});
document.addEventListener('click', e => {
  if (!e.target.closest('#add')) $('amenu').style.display = 'none';
  const c = e.target.closest('[data-c]');
  if (c) {
    document.execCommand(c.dataset.c);
    const n = getSelection().anchorNode;
    sv(n && (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]'));
    return
  }
  const t = e.target.closest('[data-t]');
  if (t) {
    const k = t.dataset.t;
    if (k == 'fc') fmt('foreColor', $('fcol').value);
    else if (k == 'hle') fmt('hiliteColor', 'transparent');
    else if (k == 'hlt') {
      hl = !hl;
      t.classList.toggle('on', hl)
    } else if (k == 'plog') {
      const b = $('plogbox');
      b.style.display = b.style.display == 'none' ? 'block' : 'none'
    } else if (k == 'padd') {
      S.prov.push({t: 'openrouter', m: '', k: ''});
      provUI();
      save()
    } else if (k == 'prm') {
      if (S.prov.length > 1) {
        S.prov.splice(+t.dataset.i, 1);
        provUI();
        save()
      }
    } else if (k == 'pup' || k == 'pdn') {
      const n = +t.dataset.i, j = k == 'pup' ? n - 1 : n + 1;
      if (S.prov[j]) {
        [S.prov[n], S.prov[j]] = [S.prov[j], S.prov[n]];
        provUI();
        save()
      }
    } else if (k == 'test') {
      const n = +t.dataset.i, o = norm(S.prov[n]);
      $('st').textContent = 'Testing ' + (n + 1) + '…';
      call(o, 'Reply with exactly {"ok":true}').then(r => {
        plog(n, true, 'test ok');
        $('st').textContent = ''
      }).catch (e => {
        plog(n, false, e.message);
        $('st').textContent = '⚠ ' + (n + 1) + '. ' + o.t + ': ' + e.message
      })
    } else if (k == 'eye') {
      const i = document.querySelector(`[data-pv="${t.dataset.i}.k"]`);
      i.type = i.type == 'password' ? 'text' : 'password'
    } else if (k == 'pex') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({p: S.p, ctx: S.ctx}, null, 2)], {type: 'application/json'}));
      a.download = 'lesson-profile.json';
      a.click()
    } else if (k == 'pim') $('pf').click();
    else if (k == 'prs') {
      S.p = {...PD};
      applyP()
    } else if (k == 'otext') addObj('text');
    else if (k == 'arrmenu') {
      const m = $('amenu');
      m.innerHTML = AORD.map(i => `<button data-t="addarr" data-st="${i}">${arrowSVG(70,i)}<span>${AST[i].n}</span></button>`).join('');
      m.style.display = m.style.display == 'none' ? 'flex' : 'none'
    } else if (k == 'addarr') {
      addObj('arrow', +t.dataset.st);
      $('amenu').style.display = 'none'
    } else if (k == 'pron') run(pron);
    else if (k == 'irr') run(irrNotes);
    else if (k == 'undo') hgo(-1);
    else if (k == 'redo') hgo(1);
    else if (k == 'spell') run(spell);
    else if (k == 'unspell') clearMarks();
    else if (k == 'cedit') {
      const on = document.body.classList.toggle('ce');
      if (!on) {
        document.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
        document.querySelectorAll('.rh,.ah').forEach(x => x.remove());
        cs = 0
      }
      t.classList.toggle('on', on);
      $('cb').style.display = on ? 'inline-flex' : 'none'
    } else if (cs && cs.isConnected) {
      const it = cit(cs), o = it.cp;
      if (k == 'cD') {
        if (cs.dataset.oid) {
          rmObj(cs.dataset.oid);
          cs = 0;
          render();
          return
        }
        delete it.c;
        delete it.cp;
        cs = 0;
        render();
        return
      }
      if (cs.classList.contains('ar') && (k == 'c-' || k == 'c+')) {
        o.w = Math.max(30, o.w + (k == 'c+' ? 20 : -20));
        cs.querySelector('svg').outerHTML = arrowSVG(o.w, cit(cs).st)
      } else if (k == 'c-') o.s = Math.max(5, o.s - (o.s <= 24 ? 1 : 4));
      else if (k == 'c+') o.s += o.s < 24 ? 1 : 4;
      else if (k == 'cL') o.r -= 15;
      else if (k == 'cR') o.r += 15;
      app(cs, o);
      save()
    }
    return
  }
  const b = e.target.closest('[data-a]');
  if (!b || b.tagName == 'SELECT') return;
  const d = b.dataset, a = d.a, g = d.g && G(d.g), i = g ? g.items.findIndex(x => x.id == d.i) : -1;
  if (a == 'all') run(all);
  else if (a == 'sync') run(sync);
  else if (a == 'cfg') $('set').classList.toggle('on');
  else if (a == 'ext') run(() => extI(g, i));
  else if (a == 'cpg') cp(pageText(b.closest('.sp')));
  else if (a == 'cpgrp') cp(grpText(g, S.groups.indexOf(g)));
  else if (a == 'ri') run(() => ri(g, i));
  else if (a == 'rg') run(() => rg(g));
  else if (a == 'ai') run(() => ai1(g));
  else if (a == 'ag') run(() => addG($('nt').value));
  else if (a == 'dg') {
    S.groups = S.groups.filter(x => x != g);
    render()
  } else if (a == 'abq') {
    g.items.push(mkBlank(g.type));
    render()
  } else if (a == 'abl') {
    g.items.push(mkClock(g));
    render()
  } else if (a == 'axl') {
    const it = g.items[i];
    it.rows = it.rows || [];
    it.rows.push(['', '']);
    render()
  } else if (a == 'di') {
    g.items.splice(i, 1);
    render()
  } else if (a == 'dr') {
    g.items[i].rows.splice(+d.r, 1);
    render()
  } else if (a == 'up' || a == 'dn') {
    const k = S.groups.indexOf(g), j = a == 'up' ? k - 1 : k + 1;
    if (S.groups[j]) {
      [S.groups[k], S.groups[j]] = [S.groups[j], S.groups[k]];
      render()
    }
  } else if (a == 'rex') run(exg);
  else if (a == 'dex') {
    S.noEx.push(S.ex[+d.x].n);
    S.ex.splice(+d.x, 1);
    render()
  } else if (a == 'print') window.print();
  else if (a == 'doc') dl()
});
document.addEventListener('input', e => {
  const t = e.target, s = t.dataset.s;
  if (['key', 'model', 'theme', 'ctx', 'date', 'len', 'ac', 'dname'].includes(s)) {
    S[s] = t.value;
    save();
    if (s == 'ac') render();
    if (s == 'dname') setTitle()
  } else if (t.dataset.pv) {
    const[i, f] = t.dataset.pv.split('.');
    S.prov[i][f] = t.value;
    save()
  } else if (t.dataset.p) {
    S.p[t.dataset.p] = t.value;
    save()
  } else if (t.dataset.k) {
    if (t.type == 'color') fmt(t.dataset.k, t.value);
    else if (t.dataset.k == 'fontSize' && e.inputType == 'insertReplacementText') {
      fmt('fontSize', t.value);
      t.value = ''
    }
  } else sv(t.closest && t.closest('[contenteditable]'))
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.a == 'ty') run(() => rg(G(d.g), t.value)).then(render);
  else if (d.tm != null) {
    const g = G(d.g), it = g.items.find(x => x.id == d.i), m = t.value.trim().match(/^(\d{1,2})[:.h]?(\d{2})$/);
    if (m && +m[1] < 24 && +m[2] < 60) {
      it.t = (g.type == 'dclock' ? m[1].padStart(2, '0') : String(+m[1])) + ':' + m[2];
      it.a = tans(it.t);
      if (g.type == 'draw') it.q = tans(it.t, 0);
      delete it.hm;
      delete it.hs;
      render()
    } else t.value = it.t
  } else if (d.a == 'adr') {
    if (t.value) {
      const g = G(d.g), i = g.items.findIndex(x => x.id == d.i), l = t.value == 'custom' ? '' : t.value;
      addRow(g, i, l)
    }
  } else if (d.a == 'aex') {
    if (t.value) run(() => addEx(t.value))
  } else if (d.p == 'topics') applyP();
  else if (t.id == 'pf') {
    const f = t.files[0];
    if (f) f.text().then(x => {
      const j = JSON.parse(x);
      S.p = {...PD, ...j.p};
      if (j.ctx != null) S.ctx = j.ctx;
      applyP();
      t.value = ''
    })
  } else if (d.s == 'date') render();
  else if (d.s == 'tn') {
    S.tenses = [...document.querySelectorAll('[data-s=tn]:checked')].map(x => x.value);
    S.title = ttl();
    S.noEx = S.noEx.filter(x => S.tenses.includes(x));
    S.groups.forEach(g => {
      if (g.type == 'tense') g.title = T.tense.t()
    });
    render()
  } else if (t.id == 'nx') {
    S.newEx = +t.checked;
    save()
  } else if (t.id == 'sm') {
    S.same = +t.checked;
    save()
  } else if (d.o) {
    const[a, k] = d.o.split('.');
    S.o[a][k] = +t.checked;
    render()
  } else if (t.id == 'cx') {
    S.clip = +t.checked;
    render()
  } else if (t.id == 'ir') {
    S.irr = +t.checked;
    save()
  } else if (t.id == 'asel') {
    if (t.value !== '') {
      addObj('arrow', +t.value);
      t.value = ''
    }
  } else if (d.k && t.type != 'color') {
    fmt(d.k, t.value);
    t.value = ''
  }
});
tnui();
document.querySelectorAll('input[data-s]:not([data-s=tn]),textarea[data-s],select[data-s]').forEach(x => x.value = S[x.dataset.s] || '');
document.querySelectorAll('[data-p]').forEach(x => x.value = S.p[x.dataset.p] || '');
$('nx').checked = !!S.newEx;
$('cx').checked = !!S.clip;
$('sm').checked = !!S.same;
$('ir').checked = !!S.irr;
if (!S.prov.some(p => p.k)) {
  $('set').classList.add('on');
  $('st').textContent = 'Paste your free Gemini key, then press Refresh all.'
}
S.groups.forEach(g => g.items.forEach(it => {
  if (g.type == 'speech' && it.s) it.s = it.s.replace(/_{6,14}/, '_'.repeat(26));
  if (/^_+$/.test(it.ln || '')) {
    const mx = /^(wh|chg)$/.test(g.type) ? fit(540) : fit(620);
    if (it.ln.length > mx) it.ln = '_'.repeat(mx)
  }(it.rows || []).forEach(r => {
    if (/^_+$/.test(r[2] || '') && r[2].length > fit(500)) r[2] = '_'.repeat(fit(500))
  });
  if (g.type == 'warm' && it.s && /[a-z]__[a-z]/i.test(it.s) && it.a) it.s = tx(it.a).replace(/\b(do|does|did|is|are|am|was|were|will|has|have)\b/i, '____________');
  for (const k of ['a', 's']) if (it[k]) it[k] = nm(it[k]);
  if (EN.test(g.type) && it.q) it.q = nm(it.q);
  it.rows && it.rows.forEach(r => r[1] = nm(r[1]))
}));
S.ex.forEach(x => x.t = nm(x.t));
S.groups.forEach(g => {
  g.title = String(g.title).replace(/\b[A-Z]\w+['’]s words/, 'the words').replace(/^\w+ is talking!/, 'Someone is talking!')
});
provUI();

// ======================================================================
// START-UP
// ======================================================================
const first = (() => {
  try {
    return!localStorage.getItem('lg1')
  } catch (e) {
    return true
  }
})();
render();
if (first) fetch('profile.json').then(r => r.ok ? r.json() : null).then(j => {
  if (j && j.p) {
    S.p = {...PD, ...j.p};
    if (j.ctx != null) S.ctx = j.ctx;
    applyP()
  }
}).catch (() => {});
