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
  irreg: {
    n: 'Irregular verbs: fill in the forms',
    t: () => 'Irregular verbs: write the missing forms.',
    h: 'Base form - past simple - past participle (the "-ed" form).',
    k: 6
  },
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
  warm: '{"q":a Catalan STATEMENT (never a question, no question mark),"l":"Where?" (one Wh-word + ?, vary them),"a":the full English question (Wh-word first),"m":[the 1-3 words to blank out: only auxiliary/verb words such as "is","swimming", NEVER the Wh-word, nouns or names],"n":"","alt":"","c":""}',
  trans: '{"q":Catalan sentence,"a":English translation,"n":"","alt":"","c":""}',
  transf: '{"q":Catalan sentence,"rows":[["Positive","..."],["Negative","..."],["Question","..."],["Who?","..."],["What?","..."]],"n":"","alt":"","c":""} (last two rows are Wh-questions: "Who?" plus What?/Where?/When?/How many?; 5 rows for most items, 4 rows without Positive for at most one)',
  tense: '{"q":English sentence with a blank like "Usually, Leo ____________ (ride) his bike to school.","a":the same sentence fully completed (the usual answer),"n":"","alt":"another correct completion of the SAME blank ONLY if one really exists (for example riding for to ride), otherwise empty","c":""} (start with a time clue: Look!/Usually/Tomorrow/Yesterday/Right now...). The time clue decides the tense: just now, a moment ago, yesterday and last ... ALWAYS mean Past Simple (never use Look! or right now together with a past form)',
  wh: '{"q":English sentence,"l":"Where?" (the Wh-word asked about: use a DIFFERENT one for each item - Where?/When?/What?/Who?/How many?/Why?/How? - and make the sentence contain that information),"a":the correct question, keeping ALL the describing words of the noun that How many / What / Which asks about (for example How many green apples does Leo have?),"b":false,"m":[],"n":"","alt":"","c":""}',
  order: '{"q":the words of the sentence scrambled, separated by " / ","a":the correct sentence,"n":"","alt":"","c":""}',
  chg: '{"q":English sentence,"l":"Negative:" or "Question:" (mix),"a":the changed sentence,"n":"","alt":"","c":""}',
  err: '{"q":English sentence with ONE typical Catalan-speaker mistake (e.g. "Leo have a bike", "She not like milk"),"a":the corrected sentence,"n":"","alt":"","c":""}',
  gap: '{"q":sentence with a ____________ gap for ONE word (am/is/are, a/an, in/on/at, this/these, has/have),"a":the full sentence completed,"n":"","alt":"","c":""}',
  punct: '{"q":a short English sentence about someone speaking, with the comma, ALL quotation marks and the punctuation inside the speech REMOVED (keep the capital letter of the spoken words), e.g. Leo asked the shopkeeper Can I have an apple please,"a":the correct sentence, e.g. Leo asked the shopkeeper, "Can I have an apple, please?","n":"","alt":"","c":""}',
  speech: '{"q":a Catalan sentence reporting speech with the spoken words in quotation marks, e.g. En Leo va preguntar al botiguer: "Quant costa això?","a":the STANDARD neutral English sentence (not slangy) with a comma before the opening quotes and the end punctuation inside the quotes, e.g. Leo asked the shopkeeper, "How much is this?","n":"","alt":"","c":""}',
  answer: '{"q":an English question for a 9-year-old (about his day, family, likes or the time),"a":a model answer as a full sentence,"n":"","alt":"","c":""}',
  clock: '{"t":"3:30\" (H:MM; mix o\'clock, half past, "a quarter past/to" (always with "a") and five-minute steps like 10 past / 20 to),"a":"It\'s **half past** three.","n":"","alt":"","c":""}',
  dclock: '{"t":"07:45" (HH:MM, two digits; same mix of times),"a":"It\'s a **quarter to** eight.","n":"","alt":"","c":""}',
  draw: '{"q":"It\'s quarter to eight." (the time in words),"t":"7:45","n":"","alt":"","c":""}'
};

// ======================================================================
// STYLES SHARED BY THE SCREEN, THE PRINTOUT AND THE WORD EXPORT
// ======================================================================
const PCSS = '.pg{font-family:Aptos,Calibri,Arial,sans-serif;font-size:11pt;line-height:1.35}.pg h1{font-size:12pt;text-align:center;margin:0 0 10pt}.pg p{margin:0 0 6pt}.pg .ex{font-size:10pt;margin:0 0 2pt}.pg .h{font-weight:bold;margin:14pt 0 4pt}.pg .hint{font-size:10pt;font-style:italic}.pg .it{margin:0 0 9pt}.pg .ul{display:inline-block;max-width:100%;overflow:hidden;white-space:nowrap;vertical-align:bottom}.pg .dt{text-align:right;font-size:8pt}.pg .warn{color:#b3261e;font-weight:bold;font-size:10pt}.pg .hf{display:inline-block;width:49.5%;vertical-align:top;box-sizing:border-box;padding-right:8px}.pg .it{overflow-wrap:anywhere}.pg .iv{display:inline-block;width:96px;margin-right:4px;vertical-align:bottom}.pg .fl{display:inline-block;vertical-align:top;max-width:100%;margin-right:18px}.pg .ck{display:flex;align-items:flex-end;gap:6px}.pg .hn{overflow-wrap:anywhere;flex:1;min-width:0;padding-bottom:4px;line-height:1.9}.pg .dg{font:bold 13pt Consolas,monospace;border:2px solid #000;padding:0 6px;background:#f2f2f2;letter-spacing:1px}';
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
S = {
  o: {s: {pn: 0, br: 1}, t: {pn: 0, br: 1}},
  len: 'mixed',
  clip: 1,
  ac: '#c00000',
  noEx: [],
  same: 1,
  objs: [],
  th: 'Teacher Copy (Answer Key)',
  irrV: [],
  irrX: [],
  exOn: true,
  irrN: 8,
  irrStyle: 'long',
  irrCustom: '',
  irrLimit: 0,
  irrLesson: [],
  irrPrev: [],
  irrF: {b: 0, p: 1, pp: 1},
  ...S
};

// ======================================================================
// DEFAULT PROMPT PROFILE (neutral). Your own profile is kept in the browser or loaded from profile.json
// ======================================================================
const PD = {
  "ban": "",
  "l1": "Catalan",
  "l2": "English",
  "head": "ENGLISH - ",
  "intro": "You create printable English exercise sheets for a 9-year-old Catalan-speaking student, beginner level (A1).",
  "topics": "Present Simple\nPresent Continuous\nFuture Simple\nPast Simple\nFuture (going to)\nPast Continuous\nPresent Perfect",
  "grammar": "Forms: Present Simple (do/does, doesn't, 3rd person -s), Present Continuous (am/is/are + -ing), Future Simple (will/won't), Past Simple (did/didn't, -ed and irregular verbs), Future (going to) = am/is/are going to + verb, Past Continuous = was/were + -ing, Present Perfect = have/has + past participle.",
  "src": "CATALAN RULES: natural everyday Catalan, no Castilian calques or barbarisms (use the standard Catalan word, for example plegar and not doblar for folding paper). Add your regional variety here (for example \"Central Catalan, never Barcelona-style\") and any naming conventions, such as the personal article \"en\"/\"la\" before names. These notes apply ONLY to the Catalan sentences.",
  "tgt": "ENGLISH RULES: all English text (answers, English questions, examples) must be 100% English: NEVER write En/La/El before a name; say the name only (\"Leo plays football\", not \"En Leo plays\"). Simple vocabulary a 9-year-old knows. Use the family names from the Student notes often, plus at most one or two other English names. VARIETY: mix many everyday topics (feelings and states like \"I am cold\" or \"Leo is hungry\", family, school, food, animals, weather, clothes, home, hobbies, routines). Use local places and festivals from the Student notes in at most about one sentence in five and never repeat the same place or event twice in a lesson. A time clue (every day, now, tomorrow, yesterday...) is needed when a sentence tests a tense, but simple \"to be\" / \"to have\" sentences (I am cold, Leo is tired) need none. Spread the taught tenses evenly in a group. A different verb in every item. Answers must be correct English; a Who/What question about the subject takes no do/does/did. TRANSLATION FIDELITY: the English must say exactly what the Catalan says. Translate every part (times and periods of the day such as \"a les cinc de la tarda\" = \"at five in the afternoon\", places, adjectives, numbers) and never drop or add information. For blanked Wh-questions, the full English question must contain all the information of the Catalan question. CATALAN INTERFERENCE: \"tenir gana / set / fred / calor / por / son / vergonya\" = \"be hungry / thirsty / cold / hot / scared / sleepy / shy\" with am/is/are, NEVER \"have hunger/thirst/cold\". After does/did/will/can the verb is always the plain base form (does Tom play, did Mia study, will Anna cook). NATURAL SENTENCES: every sentence must describe something a child would really say or do in an everyday situation; avoid random object + place combinations. TENSE CLUES: use Present Simple only with habit words (every day, always, usually, on Mondays); Present Continuous with now / right now / Look!; future with tomorrow / next week / tonight; past with yesterday / last night. Never use \"today\", \"this afternoon\" or \"this evening\" with the Present Simple. CATALAN TENSES: a Catalan Present Continuous sentence ALWAYS uses \"estar + gerund\" (\"està menjant\", \"estan cantant\"), never the plain present (\"menja\"). A plain present is only used for habits and needs a habit word (cada dia, sempre, normalment...)."
};
S.p = {...PD, ...S.p};
if (S.p.src && !/doblar|barbarism/i.test(S.p.src)) S.p.src += ' Avoid barbarisms: use the standard Catalan word, not one borrowed from Spanish (for example plegar, not doblar, for folding paper).';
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
const pl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '$1').replace(/__([A-Za-z']{1,5})__/g, '$1');
const uend = w => {
  if (/\s/.test(w) || /^(is|was|does|has|goes|this|yes|its|his|us)$/i.test(w)) return w;
  const a = w.replace(/^(.{2,}?(?:ss|x|z|ch|sh|o))(es)$/i, '$1<u>$2</u>');
  return a != w ? a : w.replace(/^(.{3,}?)(ing|ed|s)$/i, '$1<u>$2</u>')
};
const KEEPW = /^(a|an|the|to|in|on|at|of|for|with|from|my|your|his|her|their|our|its|and|or)$/i;
function mkStem(a, lv, m) {
  if (!lv || lv == 'easy') return blk(a, m || []);
  const ms = new Set((m || []).map(x => String(x).toLowerCase())), hard = lv == 'hard';
  let any = false;
  const out = a.split(' ').map((w, i) => {
    const core = w.replace(/[.,!?;:]+$/, ''), p = w.slice(core.length), lw = core.toLowerCase();
    if (i == 0 || !core) return w;
    const content = !KEEPW.test(core) && core.length > 2, blank = ms.has(lw) || (hard ? content : content && Math.random() < .45) || (hard && KEEPW.test(core) && Math.random() < .2);
    if (!blank) return w;
    any = true;
    if (core.length >= 7 && Math.random() < (hard ? .7 : .35)) return core.slice(0, 2) + '_'.repeat(Math.max(3, core.length - 3)) + core.slice(-1) + p;
    return '_'.repeat(Math.max(4, Math.min(12, core.length + 1))) + p
  });
  return any ? out.join(' ') : blk(a, m || [])
}
function restem() {
  S.groups.forEach(g => {
    if (g.type == 'warm') g.items.forEach(it => {
      if (it.a) it.s = mkStem(nm(tx(it.a)), S.wd || 'easy', it.mw)
    })
  });
  render()
}

// ======================================================================
// CLEANING WHAT THE AI RETURNS (quote stems, bold key words, blanks, names)
// ======================================================================
function speechStem(a) {
  const t = String(a).replace(/\*\*/g, '').replace(/[“”]/g, '"'), m = t.match(/^([^"]*?)\s*"([^"]*)"(.*)$/), easy = () => t.replace(/"([^"]*?)([.?!,]?)"/, '"' + '_'.repeat(26) + '$2"');
  if (!m) return easy();
  const pre = m[1].replace(/[,:]\s*$/, ''), inner = m[2], post = m[3], r = Math.random();
  if (!pre || r < .4) return easy();
  if (r < .75) {
    const w = inner.split(/\s+/).filter(Boolean), small = /^(a|an|the|to|in|on|at|of|for|with|my|your|his|her|is|are|am)$/i, idx = w.map((x, i) => small.test(x.replace(/[^\w']/g, '')) ? i : -1).filter(i => i >= 0).sort(() => Math.random() - .5).slice(0, Math.random() < .5 ? 1 : 2);
    return pre + ', "' + w.map((x, i) => {
      const core = x.replace(/[.,!?;:]+$/, ''), punc = x.slice(core.length);
      return (idx.includes(i) ? core : '_'.repeat(Math.max(3, Math.min(10, core.length + 1)))) + punc
    }).join(' ') + '"' + post
  }
  return pre + ' ' + '_'.repeat(32) + post
}
function tenseWarn(q, a) {
  const qt = tx(q).toLowerCase(), mid = tx((String(a).match(/<b>(.*?)<\/b>/) || [])[1] || '').toLowerCase().trim();
  if (!mid) return '';
  const last = mid.split(/\s+/).pop(), past = /(^|\s)(was|were|did|had|wasn't|weren't|didn't)(\s|$)/.test(mid) || (/[a-z]ed$/.test(last) && !/^(need|feed|speed|bleed|breed|seed|weed|bed|red|shed|sled)$/.test(last)) || IRR_ALL().some(r => r[1].toLowerCase().split(' / ').includes(last)), cont = /\b(am|is|are|isn't|aren't)\b.*ing\b/.test(mid), fut = /\b(will|won't|going to)\b/.test(mid);
  if (/\b(yesterday|last (night|week|month|year|summer|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|just now|earlier)\b/.test(qt)) return past && !cont ? '' : 'Check the tense: this time word points to the Past Simple.';
  if (/\b(tomorrow|next (week|month|year|weekend)|tonight|soon)\b/.test(qt)) return fut ? '' : 'Check the tense: this time word points to the future.';
  if (/\b(right now|at the moment|now|look!|listen!|shh!)/.test(qt) && !/\b(usually|every|always|often|never)\b/.test(qt)) return cont ? '' : 'Check the tense: now / Look! points to the Present Continuous.';
  if (/\b(usually|every|always|often|never|sometimes)\b/.test(qt)) return cont || fut || past ? 'Check the tense: this word points to the Present Simple.' : '';
  return ''
}
function fillBold(q, a) {
  const qt = tx(q).replace(/\s+/g, ' '), at = tx(String(a).replace(/\*\*/g, '')).replace(/\s+/g, ' '), m = qt.match(/^(.*?)_{3,}\s*(?:\([^)]*\))?(.*)$/);
  if (!m) return null;
  const pre = m[1], p = m[2].trim();
  if (!at.startsWith(pre)) return null;
  const rest = at.slice(pre.length);
  if (!rest.endsWith(p)) return null;
  const mid = rest.slice(0, rest.length - p.length).trim();
  if (!mid) return null;
  return nm(bd(pre + '**' + mid + '**' + (p ? (/^[.,!?;:]/.test(p) ? '' : ' ') + p : '')))
}

// ======================================================================
// IRREGULAR VERBS: the verb list, the settings checklist, the printable table and the exercise (built by code, no AI)
// ======================================================================
const IRR_L = 'be|was / were|been;become|became|become;begin|began|begun;bend|bent|bent;bet|bet|bet;bite|bit|bitten;bleed|bled|bled;blow|blew|blown;break|broke|broken;bring|brought|brought;build|built|built;buy|bought|bought;catch|caught|caught;choose|chose|chosen;come|came|come;cost|cost|cost;cut|cut|cut;deal|dealt|dealt;dig|dug|dug;do|did|done;draw|drew|drawn;drink|drank|drunk;drive|drove|driven;eat|ate|eaten;fall|fell|fallen;feed|fed|fed;feel|felt|felt;fight|fought|fought;find|found|found;fly|flew|flown;forget|forgot|forgotten;forgive|forgave|forgiven;freeze|froze|frozen;get|got|got;give|gave|given;go|went|gone;grow|grew|grown;have|had|had;hear|heard|heard;hide|hid|hidden;hit|hit|hit;hold|held|held;hurt|hurt|hurt;keep|kept|kept;know|knew|known;lead|led|led;leave|left|left;lend|lent|lent;let|let|let;lose|lost|lost;make|made|made;mean|meant|meant;meet|met|met;pay|paid|paid;put|put|put;quit|quit|quit;read|read|read;ride|rode|ridden;ring|rang|rung;rise|rose|risen;run|ran|run;say|said|said;see|saw|seen;seek|sought|sought;sell|sold|sold;send|sent|sent;set|set|set;shake|shook|shaken;shine|shone|shone;shoot|shot|shot;show|showed|shown;shut|shut|shut;sing|sang|sung;sink|sank|sunk;sit|sat|sat;sleep|slept|slept;slide|slid|slid;speak|spoke|spoken;spend|spent|spent;spread|spread|spread;stand|stood|stood;steal|stole|stolen;stick|stuck|stuck;sting|stung|stung;swear|swore|sworn;sweep|swept|swept;swim|swam|swum;swing|swung|swung;take|took|taken;teach|taught|taught;tear|tore|torn;tell|told|told;think|thought|thought;throw|threw|thrown;understand|understood|understood;wake|woke|woken;wear|wore|worn;win|won|won;write|wrote|written;beat|beat|beaten;breed|bred|bred;burn|burned / burnt|burned / burnt;dream|dreamed / dreamt|dreamed / dreamt;lay|laid|laid;shoe|shod|shod;shrink|shrank|shrunk;speed|sped / speeded|sped / speeded;spill|spilled / spilt|spilled / spilt;stink|stank / stunk|stunk'.split(';').map(x => x.split('|')).sort((a, b) => a[0].localeCompare(b[0]));
const IRR_ALL = () => IRR_L.concat(S.irrX || []).sort((a, b) => a[0].localeCompare(b[0]));
const banHint = () => {
  const w = (S.p.ban || '').split(/[\n,]+/).map(x => x.trim()).filter(Boolean);
  return w.length ? '\nBANNED WORDS (never use these words or forms of them anywhere: they are not natural for this student; choose a different word): ' + w.join(', ') + '.' : ''
};
async function reph() {
  const z = getSelection(), part = z.toString().trim();
  if (!z.rangeCount || z.isCollapsed || !part) return 'Highlight the part of the sentence you want to change first';
  const n = z.getRangeAt(0).startContainer, el = (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable][data-g][data-i]');
  if (!el || !el.closest('#sheet')) return 'Highlight part of a question on the student sheet';
  const g = G(el.dataset.g), i = g ? g.items.findIndex(x => x.id == el.dataset.i) : -1;
  if (i < 0) return 'Could not find that question';
  const it = g.items[i], cur = {q: tx(it.q || ''), a: tx(it.a || ''), l: it.l ? tx(it.l) : undefined, t: it.t, rows: it.rows ? it.rows.map(r => [tx(r[0]), tx(r[1])]) : undefined};
  const r = await gem(`You edit ONE worksheet item for a 9-year-old Catalan boy learning English. The teacher highlighted this part of the sentence: "${part}". Replace ONLY that part with something DIFFERENT that sounds natural, realistic and kid-friendly (a normal thing a child would say or do, in correct standard Catalan, no Spanish-sounding words). Keep the rest of the sentence, the tense and the structure of the exercise (keep the blank and the verb in brackets if there are any, keep the same Wh-word and the same exercise type). Then update every English field so it translates or answers the NEW sentence (row labels stay the same). Never create odd combinations (for example a past form with "right now"). Item type: ${g.type}. Item format: ${SP[g.type]}. Rules: ${S.p.src} ${S.p.tgt}${banHint()} Wrap each whole grammar key word (auxiliary and verb) in **double asterisks** in "a" and row answers. Existing item: ${JSON.stringify(cur)}. Return ONLY JSON {"groups":[[the updated item in the same format]]}.`.replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2));
  g.items.splice(i, 1, ...fix(r.groups[0], g.type));
  render();
  return 'Rephrased the highlighted part'
}
const CORE = ['be', 'have', 'do', 'go', 'make', 'say', 'see', 'come', 'take', 'get', 'give', 'know'];
const pickLesson = () => {
  const N = S.irrN || 8, pool = S.irrV.filter(v => IRR_ALL().some(r => r[0] == v));
  if (pool.length <= N) return [...pool];
  const sh = a => [...a].sort(() => Math.random() - .5), prev = S.irrPrev || [];
  let pick = sh(pool.filter(v => !prev.includes(v))).slice(0, N);
  if (pick.length < N) pick = pick.concat(sh(pool.filter(v => !pick.includes(v))).slice(0, N - pick.length));
  return pick
};
const lessonVerbs = () => {
  if (!S.irrV.length) return [];
  if (!S.irrLesson || !S.irrLesson.length || S.irrLesson.some(v => !S.irrV.includes(v))) S.irrLesson = pickLesson();
  return S.irrLesson
};
const limHint = () => S.irrLimit && S.irrV.length && S.irrV.length <= 60 ? '\nIRREGULAR VERBS LIMIT: in past tenses (Past Simple, Past Continuous, Present Perfect) use ONLY regular verbs, the verbs ' + CORE.join(', ') + ' and these irregular verbs: ' + S.irrV.join(', ') + '. Present and future forms of any verb are always allowed.' : '';
function limitWarn(txt) {
  if (!S.irrLimit || !S.irrV.length || S.irrV.length > 60) return '';
  const bad = [];
  String(txt).toLowerCase().replace(/[a-z']+/g, w => {
    for (const r of IRR_ALL()) {
      if (w == r[0].toLowerCase() || CORE.includes(r[0]) || S.irrV.includes(r[0])) continue;
      if ([...r[1].split(' / '), ...r[2].split(' / ')].map(x => x.toLowerCase()).includes(w) && !bad.includes(w)) bad.push(w)
    }
    return w
  });
  return bad.length ? 'Irregular form not in your ticked list: ' + bad.join(', ') : ''
}
function irrFind(text) {
  const out = [], re = /\(?[A-Za-z']+\)?/g;
  let m;
  while (m = re.exec(text)) {
    const raw = m[0], w = raw.replace(/[()]/g, '').toLowerCase(), inB = raw.startsWith('(') && raw.endsWith(')');
    for (const r of IRR_ALL()) {
      const base = r[0].toLowerCase(), forms = [...r[1].split(' / '), ...r[2].split(' / ')].map(x => x.toLowerCase());
      if ((inB && w == base) || (!inB && w != base && forms.includes(w))) {
        out.push({word: raw.replace(/[()]/g, ''), r, inB});
        break
      }
    }
  }
  return out
}
const irrHint = () => S.irrV.length ? '\nIrregular verbs chosen by the teacher for this lesson (use several of them, ONLY in natural everyday sentences a child would really say (for example Yesterday, Pau became very tired; never became the best player in the match); skip a verb rather than force it into an odd sentence, and never combine a past form with right now): ' + lessonVerbs().map(v => {
  const r = IRR_ALL().find(x => x[0] == v);
  return r ? r.join(' - ') : v
}).join(', ') + '.' : '';
const irrCount = () => {
  const n = $('ivn');
  if (n) n.textContent = S.irrV.length + ' of ' + IRR_ALL().length + ' selected'
};
const BENOTE = '<div class="be"><b>The verb <i>be</i> has several irregular forms</b><div><span>Present</span>(I) <b>am</b>, (she, he, it) <b>is</b>, (you, we, they) <b>are</b></div><div><span>Past</span>(I, she, he, it) <b>was</b>, (you, we, they) <b>were</b></div><div><span><i>-ed</i> form</span><b>been</b></div></div>';
function irrTable() {
  const only = $('itOnly').checked, two = $('itTwo').checked, rows = IRR_ALL().filter(r => !only || S.irrV.includes(r[0])), half = Math.ceil(rows.length / 2);
  const tb = a => `<table><thead><tr><th>Base form</th><th>Past simple</th><th><i>-ed</i> form</th></tr></thead><tbody>${a.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`;
  $('itBody').style.setProperty('--ls', $('itLs').value);
  $('itBody').innerHTML = '<h1 contenteditable>Table of irregular verbs</h1>' + ($('itBe').checked ? BENOTE : '') + (two ? `<div class="it2">${tb(rows.slice(0,half))}${tb(rows.slice(half))}</div>` : tb(rows))
}
function irrui() {
  $('irrui').innerHTML = `<div class="irr-top"><b>Forms the student fills in:</b>${[['b','Base form'],['p','Past simple'],['pp','-ed form (past participle)']].map(([k,t])=>`<label><input type="checkbox" data-fm="${k}" ${S.irrF[k]?'checked':''}> ${t}</label>`).join('')}<button data-t="ivall">Select all verbs</button><button data-t="ivnone">Clear</button><span id="ivn"></span><button data-t="itopen">Show printable table</button></div><div class="irr-top"><label>Use up to <input type="number" id="irrN" min="1" max="30" value="${S.irrN||8}" style="width:58px"> of the ticked verbs in each lesson</label><label><input type="checkbox" id="irrL" ${S.irrLimit?'checked':''}> In past tenses only use my ticked irregular verbs (be, have, do, go, make, say, see, come, take, get, give and know are always allowed)</label></div><div class="irr-top"><label>Hint on the sheet <select id="irrS"><option value="long" ${(S.irrStyle||'long')=='long'?'selected':''}>Full: forms and tense hint (bite - bit - bitten. Irregular past simple form.)</option><option value="forms" ${S.irrStyle=='forms'?'selected':''}>Forms only (bite - bit - bitten)</option><option value="kind" ${S.irrStyle=='kind'?'selected':''}>Short hint only (Irregular past simple form)</option><option value="custom" ${S.irrStyle=='custom'?'selected':''}>My own text</option></select></label><input id="irrC" size="42" placeholder="My own text: {base} {past} {pp} {kind} {tip}" value="${(S.irrCustom||'').split('"').join('&quot;')}"></div><div class="irr-top"><b>Add a verb:</b><input id="ixb" placeholder="base form" size="9"><input id="ixp" placeholder="past simple" size="11"><input id="ixe" placeholder="-ed form" size="11"><button data-t="ixadd">Add</button></div><div class="irr-grid">${IRR_ALL().map(r=>`<label><input type="checkbox" data-iv="${r[0]}" ${S.irrV.includes(r[0])?'checked':''}> ${r.join(' - ')}</label>`).join('')}</div>`;
  irrCount()
}
function mkIrreg(n) {
  const lv = lessonVerbs(), on = lv.length ? IRR_ALL().filter(r => lv.includes(r[0])) : IRR_ALL(), pool = [...on].sort(() => Math.random() - .5), want = ['b', 'p', 'pp'].filter(k => S.irrF[k]), w = want.length ? want : ['p', 'pp'], out = [];
  for (let i = 0; i < n; i++) {
    const r = pool[i % pool.length], bl = ['b', 'p', 'pp'].map(k => w.includes(k) ? 1 : 0);
    if (bl.every(Boolean)) bl[Math.random() * 3 | 0] = 0;
    out.push({id:++uid, v0: r[0], v1: r[1], v2: r[2], bl: bl.join('')})
  }
  return out
}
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
    for (const k in x) if (k != 'm') o[k] = k == 'rows' ? (x[k] || []).map(r => r.map(bd).map((v, j) => j ? nm(v) : v)) : typeof x[k] == 'string' ? (k == 'a' || k == 'n' || k == 'alt' ? nm(bd(x[k])) : (k == 's' || (k == 'q' && EN.test(ty))) ? nm(pl(x[k])) : pl(x[k])) : x[k];
    if (Array.isArray(x.m) && x.m.length && x.a && (!x.b || nb < 2)) {
      {
        const pa = nm(String(x.a).replace(/\*\*/g, '').replace(/__([A-Za-z']{1,5})__/g, '$1'));
        o.s = ty == 'warm' ? mkStem(pa, S.wd || 'easy', x.m) : blk(pa, x.m);
        if (ty == 'warm') o.mw = x.m
      }
      if (x.b) nb++
    } else if (x.b) delete o.s;
    if (o.t && o.a && /quarter/i.test(o.a) && !/\ba\s+(<b>)?quarter/i.test(o.a)) o.a = o.a.replace(/(<b>)?quarter/i, 'a $1quarter');
    if (ty == 'speech' && x.a) o.s = speechStem(x.a);
    if (/^(tense|gap)$/.test(ty) && x.q && x.a) {
      const h = fillBold(x.q, x.a);
      if (h) o.a = h
    }
    {
      const ws = [];
      if (ty == 'tense' && o.a) ws.push(tenseWarn(x.q, o.a));
      if (S.irrLimit) ws.push(limitWarn(tx(o.a || '') + ' ' + (EN.test(ty) ? tx(o.q || '') : '')));
      const w = ws.filter(Boolean).join(' ');
      if (w) o.warn = w
    }
    return o
  })
};
const G = id => S.groups.find(g => g.id == id);
const MEAS = (() => {
  const x = document.createElement('canvas').getContext('2d');
  x.font = '14.67px Aptos,Calibri,Arial,sans-serif';
  return t => x.measureText(t).width
})();
function fitLine(s, max = 610) {
  let t = String(s);
  for (let k = 0; k < 300 && MEAS(t.replace(/<[^>]+>/g, '')) > max; k++) {
    const m = [...t.matchAll(/_{4,}/g)].sort((a, b) => b[0].length - a[0].length)[0];
    if (!m) break;
    t = t.slice(0, m.index) + m[0].slice(1) + t.slice(m.index + m[0].length)
  }
  return t
}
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
  let h = `<h1>${E?`<span contenteditable data-tt>${S.title}</span>`:S.title}</h1><p class="ex"><b>Examples</b> (positive / negative / question)${E?`<span class="cg">${B('rex','Refresh the examples','↻')}${B('dexb','Remove the examples block (add it back from the Add group list)','✕')}${S.tenses.some(t=>!S.ex.some(x=>x.n==t))?`<select data-a="aex"><option value="">+ add tense</option>${S.tenses.filter(t=>!S.ex.some(x=>x.n==t)).map(t=>`<option>${t}</option>`).join('')}</select>`:''}</span>`:''}</p>`;
  h += (S.exOn === false ? [] : S.ex).map((x, i) => `<p class="ex"><u>${x.n}:</u> ${E?`<span contenteditable data-ex="${i}">${x.t}</span>`:x.t}${E?`<span class="cg cx">${B('dex','Remove this tense example','✕',`data-x="${i}"`)}</span>`:''}</p>`).join('');
  if (S.exOn === false) h = h.replace(/<p class="ex">.*?<\/p>/, '');
  S.groups.forEach((g, gi) => {
    const gx = `data-g="${g.id}"`;
    h += `<p class="h">${num(g,gi)}${E?`<span contenteditable data-gt ${gx}>${g.title}</span>`:g.title}` + (E ? `<span class="cg">${B('up','Move up','↑',gx)}${B('dn','Move down','↓',gx)}<select data-a="ty" ${gx}>${Object.keys(T).map(k=>`<option value="${k}" ${k==g.type?'selected':''}>${T[k].n}</option>`).join('')}</select>${B('cpgrp','Copy this group as text (to ask another AI)','📋',gx)}${B('rg','Refresh whole group','↻',gx)}${B('ai','Add a question (AI)','+',gx)}${/^(clock|dclock|draw)$/.test(g.type)?B('abl','Add a clock you set yourself (no AI)','🕒+',gx):B('abq','Add a blank question you fill in yourself (no AI)','✎+',gx)}${/^(clock|dclock|draw)$/.test(g.type)?B('swc','Switch the whole group: analogue, digital or draw the hands (keeps the same times, no AI)','⇄',gx):''}${B('dg','Delete group','✕',gx)}</span>` : '') + '</p>';
    if (g.hint) h += `<p class="hint">${E?`<span contenteditable data-gh ${gx}>${g.hint}</span>`:g.hint}</p>`;
    g.items.forEach((it, k) => {
      const ix = `${gx} data-i="${it.id}"`, e = (f, v) => ed(g, it, f, v, E), c = (/^(clock|dclock|draw)$/.test(g.type) && it.mode) || g.type;
      const b = c == 'warm' ? `<b>${e('q',it.q)}</b><br><b>${e('l',it.l)}</b> ${e('s',it.s)}` : c == 'speech' ? `${e('q',it.q)}<br>${it.s?e('s',(it.s=fitLine(it.s))):ln(it,e,'ln',fit(620))}` : /^(trans|order|err|punct|answer|speech)$/.test(c) ? `${e('q',it.q)}<br>${ln(it,e,'ln',fit(620))}` : c == 'transf' ? `<b>${e('q',it.q)}</b>` + (it.rows || []).map((r, j) => `<br><span class="rw"><b>${e('rl'+j,r[0])}:</b> ${rln(r,e,j)}${E?`<span class="cr">${B('dr','Delete line','✕',ix+` data-r="${j}"`)}</span>`:''}</span>`).join('') : c == 'irreg' ? [0, 1, 2].map(j => `<span class="iv">${it.bl[j]=='1'?'<span class="ul">'+'_'.repeat(11)+'</span>':e('v'+j,it['v'+j])}</span>`).join('') : c == 'clock' ? `<span class="ck">${clk(it.t)}<span class="hn">${hint(it,e)}</span></span>` : c == 'dclock' ? `<span class="dg">${e('t',it.t)}</span> ${hint(it,e)}` : c == 'draw' ? `<span class="ck">${clk(it.t,0,80)}<span class="hn">${e('q',it.q)}</span></span>` : /^(tense|gap)$/.test(c) ? `${k+1}. ${e('q',it.q)}` : `${e('q',it.q)}<br><b>${e('l',it.l)}</b> ${it.s?e('s',it.s):ln(it,e,'ln',fit(540))}`;
      h += `<p class="it${/^(clock|dclock|draw)$/.test(c)?' hf':c=='speech'||c=='irreg'?' fl':''}"${it.pad?` style="padding-top:${it.pad}px"`:''} data-it="${it.id}">${aobj(it.id)}${b}${E&&/^(clock|dclock|draw)$/.test(c)?`<input class="tm" data-tm data-g="${g.id}" data-i="${it.id}" value="${it.t||''}" size="5" title="Type a time such as 16:25 and press Enter: the clock, hint lines and answer update by themselves">`:''}${c!='transf'&&it.rows?it.rows.map((r,j)=>`<br><span class="rw"><b>${e('rl'+j,r[0])}:</b> ${rln(r,e,j)}${E?`<span class="cr">${B('dr','Delete line','✕',ix+` data-r="${j}"`)}</span>`:''}</span>`).join(''):''}${S.clip&&it.c?`<span class="cl w-${it.cw||'behind'}" data-g="${g.id}" data-i="${it.id}"${E?(it.cp?` style="left:${it.cp.x}px;top:${it.cp.y}px;font-size:${it.cp.s}px;transform:rotate(${it.cp.r}deg)"`:' style="visibility:hidden"'):''}>${it.c}</span>`:''}${E?`<span class="ci">${B('ri','Refresh question','↻',ix)}${/^(clock|dclock|draw)$/.test(c)?B('swi','Change THIS clock: analogue, digital or draw the hands','⇄',ix):''}${/^(clock|dclock|draw|irreg)$/.test(c)?'':B('ext','Make this sentence longer (the AI adds a detail)','⤢',ix)}${B('di','Delete question','✕',ix)}</span>${c=='transf'?`<span class="ca"><select data-a="adr" ${ix}><option value="">+ add line</option><option value="custom">✎ my own line</option>${ROWL.filter(l=>!(it.rows||[]).some(r=>tx(r[0])==l)).map(l=>`<option>${l}</option>`).join('')}</select></span>`:/^(clock|dclock|draw)$/.test(c)?'':`<span class="ca">${B('axl','Add a blank line you can label and fill in yourself','+ line',ix)}</span>`}`:''}</p>`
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
      }, nt = (it.alt ? ` <i>(Or: ${e('alt',it.alt)})</i>` : '') + (it.n ? ` <i>(${e('n',it.n)})</i>` : '') + (it.warn ? ` <span class="warn">⚠ ${esc(it.warn)}</span>` : ''), c = (/^(clock|dclock|draw)$/.test(g.type) && it.mode) || g.type;
      h += '<p class="it' + (/^(clock|dclock|draw)$/.test(c) ? ' hf' : '') + '">' + (c == 'warm' ? `• <b>${it.l??''}</b> ${e('a',it.a)}${nt}` : /^(trans|order|err|punct|answer|speech)$/.test(c) ? `• ${it.q} — <b>${e('a',it.a)}</b>${nt}` : c == 'transf' ? `• <b>${it.q}</b>${nt}` + (it.rows || []).map((r, j) => `<br>&nbsp;&nbsp;– <b>${r[0]}:</b> ${e('ra'+j,r[1])}`).join('') : c == 'irreg' ? `• ${[0,1,2].map(j=>it.bl[j]=='1'?'<b>'+it['v'+j]+'</b>':it['v'+j]).join(' – ')}` : c == 'clock' || c == 'dclock' ? `• <b>${it.t}</b> — ${e('a',it.a)}${nt}` : c == 'draw' ? `• ${it.q} ${clk(it.t,1,70)}${nt}` : /^(tense|gap)$/.test(c) ? `${k+1}. ${e('a',it.a)}${nt}` : `• ${it.q} <b>${it.l??''}</b> ${e('a',it.a)}${nt}`) + (c != 'transf' && it.rows ? it.rows.map((r, j) => `<br>&nbsp;&nbsp;– <b>${r[0]}:</b> ${e('ra'+j,r[1])}`).join('') : '') + '</p>'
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
  WITHOBJ = 1;
  const b0 = blocks(fn(0)), b1 = blocks(fn(1)), o = S.o[s];
  WITHOBJ = 0;
  return pag(b0).map((ix, k) => `<div class="sp">${ix.map(i=>b1[i]).join('')}${objs(s,k)}<button class="pc" data-a="cpg" title="Copy this page as text">📋 page</button><div class="fd">${fd()}</div>${o.pn?`<div class="fn">${k+1}</div>`:''}</div>`).join('')
}
const opt = (s, l) => `<div class="np opt"><b>${l}</b>${[['pn','Page numbers'],['br','Show page break']].map(([k,t])=>`<label><input type="checkbox" data-o="${s}.${k}" ${S.o[s][k]?'checked':''}> ${t}</label>`).join('')}</div>`;
function render() {
  SEL = [];
  S.objs = S.objs.filter(o => !o.anc || S.groups.some(g => g.items.some(i => i.id == o.anc)));
  $('sheet').className = 'pg page' + (S.o.s.br ? '' : ' nb');
  $('tch').className = 'pg page' + (S.o.t.br ? '' : ' nb');
  $('sheet').innerHTML = opt('s', 'Student sheet') + pg(sheet, 's') + `<div class="np"><select id="nt">${Object.keys(T).map(k=>`<option value="${k}">${T[k].n}</option>`).join('')}<option value="examples">Examples (tense reminders)</option></select><button data-a="ag">+ Add group</button></div>`;
  $('tch').innerHTML = opt('t', 'Teacher copy') + pg(tch, 't');
  placeClips();
  syncSize();
  hpush();
  setTitle();
  markBan();
  save()
}
let sel;

// ======================================================================
// EVENT LISTENERS: clicks, typing, keyboard, drag and drop
// ======================================================================
document.addEventListener('selectionchange', () => {
  const z = getSelection(), n = z.anchorNode;
  if (z.rangeCount && n && (n.nodeType == 1 ? n : n.parentElement).closest('[contenteditable]')) sel = z.getRangeAt(0).cloneRange();
  syncSize()
});

// ======================================================================
// TEXT FORMATTING TOOLS (bold, colour, size, highlighter)
// ======================================================================
function fmt(c, v) {
  if (c == 'fontSize' && cs && cs.isConnected && document.body.classList.contains('ce')) {
    const pt = parseFloat(v);
    (SEL.length ? SEL : [cs]).forEach(x => {
      const it = cit(x);
      if (pt >= 3 && pt <= 600 && it && it.cp) setObjPx(x, pt * 4 / 3)
    });
    save();
    hpush();
    syncSize(1);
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
let WITHOBJ = 0;
const CLIPS = [['Animals', '🐍🐢🐶🐱🐭🐰🦊🐻🐼🐸🐔🦆🐟🐬🦋🐝🐴🐮🐷🦁'], ['Food', '🍎🍌🍇🍓🍊🍕🍔🍪🍰🍦🥕🥐☕🍫🥛🍞'], ['Sport', '⚽🏀🏐🤾🏊🚲🏃⛸️🎾🏓🥅🏆'], ['School', '📚✏️📏🎒🔬🧮🎨🎭🎵🖍️📖💻'], ['Weather and nature', '☀️🌧️❄️⛄🌈🌙⭐🌳🍂🌸🌊🔥'], ['Celebrations', '🎃🦇👻🎄🎁🎂🎈🎆🎡🎠🎉🕯️'], ['Places and travel', '🏠🏫🏥🏰⛪🌉🏞️🚌🚂✈️⛵🚗'], ['Feelings', '😀😢😠😴🥶🥵😋🤒😱🤗'], ['Things', '⏰📱💡🔑🧸🔔👕👖👟🧢👓📷']].map(([n, l]) => [n, [...l.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map(m => m[0])]);
const hlCursor = () => {
  const c = $('hcol').value, svg = `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'><path d='M4 22l1.5-5.5L17 5l4.5 4.5L10 21z' fill='${c}' stroke='#333' stroke-width='1.3' stroke-linejoin='round'/><path d='M15.5 6.5l4.5 4.5' stroke='#333' stroke-width='1.3'/><path d='M4 22l1.5-5.5 4 4z' fill='#333'/></svg>`;
  document.body.style.setProperty('--hlc', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 3 22, text')
};
const FLOW = /\bw-(tb|in|sl|sr)\b/;
const objEl = o => {
  const w = o.wrap || 'front', c = o.cp, flow = /^(tb|in|sl|sr)$/.test(w), arrow = o.k == 'arrow', st = flow ? `font-size:${c.s}px;${w=='tb'?`margin-left:${c.x}px;`:''}transform:rotate(${c.r}deg)` : `left:${c.x}px;top:${c.y}px;font-size:${c.s}px;transform:rotate(${c.r}deg)`;
  return `<span class="ob${arrow?' ar':''}${o.k=='img'?' im':''}${o.i?' i':''} w-${w}" data-oid="${o.id}" style="${st}${c.mw?`;max-width:${c.mw}px`:''}">${arrow?arrowSVG(c.w??(c.w=100),o.st??0):o.k=='img'?`<img src="${o.src}" style="width:${c.w}px;display:block" alt="">`:`<span contenteditable data-ot="${o.id}">${o.t}</span>`}</span>`
};

// ======================================================================
// FLOATING OBJECTS: clip art, text boxes, arrows, pronunciation and irregular verb notes
// ======================================================================
const objs = (sec, k) => S.objs.filter(o => !o.anc && o.sec == sec && o.pg == k).map(objEl).join('');
const aobj = id => WITHOBJ ? S.objs.filter(o => o.anc == id).map(objEl).join('') : '';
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
function addObj(k, st = 0, t = 'Text', sz = 14, extra = {}) {
  const ps = [...document.querySelectorAll('.sp')], mid = innerHeight / 2, pe = ps.find(p => {
    const r = p.getBoundingClientRect();
    return r.top <= mid && r.bottom >= mid
  }) || ps[0], par = pe.parentElement, r0 = pe.getBoundingClientRect();
  S.objs.push({id:++uid, sec: par.id == 'sheet' ? 's' : 't', pg: [...par.querySelectorAll('.sp')].indexOf(pe), k, st, t, src: extra.src, cp: {x: 300, y: Math.max(20, mid - r0.top), s: sz, r: 0, w: extra.w || 100}});
  document.body.classList.add('ce');
  $('cb').style.display = 'inline-flex';
  document.querySelector('[data-t=cedit]').classList.add('on');
  render()
}
const rmObj = id => {
  const o = S.objs.find(x => x.id == id);
  S.objs = S.objs.filter(x => x.id != id && !(o && o.lk && o.k == 'text' && x.lk === o.lk))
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
function wordRel(el, word) {
  const g = geom(el, word), p = el.closest('p.it');
  if (!g || !p) return null;
  const sp = el.closest('.sp').getBoundingClientRect(), pr = p.getBoundingClientRect(), pl = pr.left - sp.left, pt = pr.top - sp.top, rs = [...el.getClientRects()];
  return {
    it: +p.dataset.it,
    pl,
    x: g.wl - pl,
    cx: (g.wl + g.wr) / 2 - pl,
    wr: g.wr - pl,
    yt: g.wt - pt,
    yb: g.wb - pt,
    end: Math.max(...rs.map(r => r.right)) - sp.left - pl,
    multi: rs.length > 1
  }
}
function placeNote(el, word, html) {
  const w = wordRel(el, word);
  if (!w) return 0;
  const lk =++uid, tw = Math.round(tx(html).length * 4.3), x0 = Math.round(w.end + 18), room = 786 - w.pl - x0;
  if (!w.multi && room >= tw && x0 - w.wr <= 170) S.objs.push({id:++uid, k: 'text', t: html, wrap: 'front', anc: w.it, lk, flag: 'irr', i: 1, cp: {x: x0, y: Math.round((w.yt + w.yb) / 2 - 6), s: 9, r: 0, mw: Math.floor(room)}}, {id:++uid, k: 'arrow', st: 4, wrap: 'front', anc: w.it, lk, flag: 'irr', cp: {x: x0 - 3, y: Math.round(w.yb - 15), s: 14, r: 180, w: Math.max(24, Math.round(x0 - 3 - w.wr))}});
  else S.objs.push({id:++uid, k: 'text', t: html, wrap: 'tb', anc: w.it, lk, flag: 'irr', i: 1, cp: {x: Math.max(0, Math.round(w.x - 2)), y: 0, s: 9, r: 0, mw: 520}}, {id:++uid, k: 'arrow', st: 4, wrap: 'front', anc: w.it, lk, flag: 'irr', cp: {x: Math.round(w.cx), y: -1, s: 14, r: 90, w: 10}});
  return 1
}
const irrTip = r => {
  const b = r[0], p = r[1].split(' / ')[0], pp = r[2].split(' / ')[0];
  if (b == p && p == pp) return 'it does not change';
  if (/t$/.test(p) && !/t$/.test(b) && p == pp) return 'remember -t';
  if (/(ought|aught)$/.test(p)) return 'remember ought / aught';
  return ''
};
function irrNoteText(f) {
  const r = f.r, w = f.word.toLowerCase(), kind = f.inB ? 'Irregular verb' : r[1].toLowerCase().split(' / ').includes(w) ? 'Irregular past simple form' : 'Irregular past participle', tip = irrTip(r), forms = r[0] + ' - ' + r[1] + ' - ' + r[2], st = S.irrStyle || 'long';
  if (st == 'forms') return forms;
  if (st == 'kind') return kind + (tip ? ', ' + tip : '');
  if (st == 'custom') return (S.irrCustom || '{base} - {past} - {pp}').split('{base}').join(r[0]).split('{past}').join(r[1]).split('{pp}').join(r[2]).split('{kind}').join(kind).split('{tip}').join(tip).replace(/\s*[(\[]\s*[)\]]/g, '').replace(/[\s,;]+$/, '').replace(/ {2,}/g, ' ');
  return forms + '. ' + kind + (tip ? ', ' + tip : '') + '.'
}
function irrNotes() {
  S.objs = S.objs.filter(o => o.flag != 'irr');
  render();
  const els = [...document.querySelectorAll('#sheet .sp [contenteditable][data-f]')].filter(x => (x.dataset.f == 'q' || x.dataset.f == 's') && /[A-Za-z]{3}/.test(tx(x.innerHTML)) && /^(tense|wh|gap|chg|err|answer|punct)$/.test((G(x.dataset.g) || {}).type)), seen = new Set(), cands = [];
  els.forEach(el => {
    const p = el.closest('p.it');
    if (!p || seen.has(p.dataset.it)) return;
    const f = irrFind(tx(el.innerHTML));
    if (!f.length) return;
    f.sort((a, b) => (S.irrV.includes(b.r[0]) ? 1 : 0) - (S.irrV.includes(a.r[0]) ? 1 : 0));
    seen.add(p.dataset.it);
    cands.push({el, f: f[0], ticked: S.irrV.includes(f[0].r[0]) ? 1 : 0})
  });
  cands.sort((a, b) => b.ticked - a.ticked);
  let c = 0;
  cands.slice(0, 10).forEach(cd => {
    c += placeNote(cd.el, cd.f.word, esc(irrNoteText(cd.f)))
  });
  render();
  return c ? c + ' irregular verb note(s) added (found by the app, no AI) - they move with their line' : 'No irregular verbs found on the student sheet'
}
const msg = t => {
  $('st').textContent = t;
  setTimeout(() => {
    if ($('st').textContent == t) $('st').textContent = ''
  }, 2500)
};
function markBan() {
  if (!window.CSS || !CSS.highlights) return 0;
  CSS.highlights.delete ('ban');
  const list = (S.p.ban || '').split(/[\n,]+/).map(x => x.trim()).filter(Boolean);
  if (!list.length) return 0;
  const re = new RegExp('(^|[^\\p{L}])(' + list.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?=$|[^\\p{L}])', 'giu'), rs = [];
  document.querySelectorAll('.sp [contenteditable]').forEach(el => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while (n = w.nextNode()) {
      let m;
      re.lastIndex = 0;
      while (m = re.exec(n.nodeValue)) {
        const a = m.index + m[1].length, r = document.createRange();
        r.setStart(n, a);
        r.setEnd(n, a + m[2].length);
        rs.push(r)
      }
    }
  });
  if (rs.length) CSS.highlights.set('ban', new Highlight(...rs));
  return rs.length
}
function setWrap(w) {
  const els = SEL.filter(x => x.isConnected);
  if (!els.length && cs && cs.isConnected) els.push(cs);
  els.forEach(x => {
    cs = x;
    setWrap1(w)
  });
  SEL = [];
  cs = 0;
  render()
}
function setWrap1(w) {
  if (!w || !cs || !cs.isConnected) return;
  const flow = /^(tb|in|sl|sr)$/.test(w), r = cs.getBoundingClientRect(), isObj = !!cs.dataset.oid, o = isObj ? S.objs.find(x => x.id == cs.dataset.oid) : null;
  if (isObj && !o) return;
  if (o && o.k == 'arrow' && flow) {
    msg('Arrows can only go behind or in front of the text');
    return
  }
  const sp = cs.closest('.sp');
  let p = cs.closest('p.it');
  if (flow && isObj && !o.anc) {
    const ps = [...sp.querySelectorAll('p.it')];
    p = ps.filter(e => e.getBoundingClientRect().top <= r.top + 2).pop() || ps[0];
    if (!p) return;
    o.anc = +p.dataset.it
  }
  const tgt = isObj ? o : cit(cs);
  if (p) {
    const pr = p.getBoundingClientRect();
    tgt.cp.x = Math.max(0, Math.round(r.left - pr.left));
    if (!flow) tgt.cp.y = Math.round(r.top - pr.top)
  }
  if (isObj) o.wrap = w;
  else tgt.cw = w
}
let CLIPB = [], PN = {}, SRCK = '';
const lastPtr = {x: 0, y: 0};
document.addEventListener('pointermove', e => {
  lastPtr.x = e.clientX;
  lastPtr.y = e.clientY
});
function targetPage() {
  const el = document.elementFromPoint(lastPtr.x, lastPtr.y), all = [...document.querySelectorAll('.sp')];
  let sp = el && el.closest ? el.closest('.sp') : null;
  if (!sp) {
    const mid = innerHeight / 2;
    sp = all.find(p => {
      const r = p.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid
    }) || all[0]
  }
  const par = sp.parentElement;
  return {sec: par.id == 'sheet' ? 's' : 't', pg: [...par.querySelectorAll('.sp')].indexOf(sp)}
}
function copySel(cut) {
  const els = (SEL.length ? SEL : cs ? [cs] : []).filter(x => x.isConnected);
  if (!els.length) return false;
  PN = {};
  CLIPB = els.map(x => {
    const sp = x.closest('.sp'), root = sp.parentElement, sec = root.id == 'sheet' ? 's' : 't', pg = [...root.querySelectorAll('.sp')].indexOf(sp);
    if (x.dataset.oid) {
      const o = S.objs.find(y => y.id == x.dataset.oid);
      if (!o) return null;
      const n = JSON.parse(JSON.stringify(o));
      let px, py;
      if (!o.anc) {
        px = o.cp.x;
        py = o.cp.y
      } else {
        const pr = sp.getBoundingClientRect(), pl = x.closest('p.it').getBoundingClientRect();
        if (/^(front|behind)$/.test(o.wrap || 'front')) {
          px = pl.left - pr.left + o.cp.x;
          py = pl.top - pr.top + o.cp.y
        } else {
          const r = x.getBoundingClientRect();
          px = r.left - pr.left;
          py = r.top - pr.top
        }
      }
      return {...n, sec, pg, _px: px, _py: py}
    }
    const it = cit(x);
    if (!it || !it.c) return null;
    return {
      k: 'text',
      t: it.c,
      wrap: /^(front|behind)$/.test(it.cw || '') ? it.cw : 'front',
      sec,
      pg,
      _px: it.cp.x || 0,
      _py: it.cp.y || 0,
      cp: {x: it.cp.x || 0, y: it.cp.y || 0, s: it.cp.s || 28, r: it.cp.r || 0}
    }
  }).filter(Boolean);
  SRCK = CLIPB.length ? CLIPB[0].sec + CLIPB[0].pg : '';
  if (cut) delSel();
  return CLIPB.length > 0
}
function pasteSel() {
  if (!CLIPB.length) return;
  const tp = targetPage(), key = tp.sec + tp.pg, off = 18 * ((PN[key] || 0) + (key == SRCK ? 1 : 0)), ids = [], lk = {};
  PN[key] = (PN[key] || 0) + 1;
  CLIPB.forEach(o => {
    const n = JSON.parse(JSON.stringify(o));
    delete n.anc;
    n.id =++uid;
    ids.push(n.id);
    if (n.lk) {
      lk[n.lk] = lk[n.lk] ||++uid;
      n.lk = lk[n.lk]
    }
    n.sec = tp.sec;
    n.pg = tp.pg;
    if (/^(tb|in|sl|sr)$/.test(n.wrap)) n.wrap = 'front';
    n.cp.x = Math.round((n._px ?? n.cp.x) + off);
    n.cp.y = Math.round((n._py ?? n.cp.y) + off);
    delete n._px;
    delete n._py;
    S.objs.push(n)
  });
  render();
  SEL = ids.map(id => document.querySelector('[data-oid="' + id + '"]')).filter(Boolean);
  cs = SEL.at(-1) || 0;
  SEL.forEach(x => x.classList.add('sel'));
  if (SEL.length == 1 && cs) hnd(cs);
  syncSize(1)
}
let ht;
const hsoon = () => {
  clearTimeout(ht);
  ht = setTimeout(hpush, 600)
};

// ======================================================================
// LESSON FILES: save to a chosen folder, the list of saved lessons, open a lesson (also from a Word file downloaded from this app)
// ======================================================================
const LKEYS = ['date', 'theme', 'tenses', 'ex', 'exOn', 'noEx', 'title', 'th', 'groups', 'objs', 'o', 'clip', 'same', 'ac', 'dname'];
const LD = {dir: null, file: '', hint: '', saved: ''};
const lessonBody = () => JSON.stringify(Object.fromEntries(LKEYS.map(k => [k, S[k]])));
const lessonText = () => JSON.stringify({app: 'lesson-generator', version: 1, saved: new Date().toISOString(), ...Object.fromEntries(LKEYS.map(k => [k, S[k]]))});
const lsName = s => String(s || '').replace(/\.lesson\.json$/i, '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 80);
const lsFile = s => (lsName(s) || 'lesson') + '.lesson.json';
const qa = s => esc(s).split('"').join('&quot;');
const lsErr = t => {
  $('st').textContent = '⚠ ' + t
};
function lsEmbed() {
  const u = new TextEncoder().encode(lessonText());
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s)
}
const idb = (mode, fn) => new Promise((res, rej) => {
  const r = indexedDB.open('lesson-generator', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onerror = () => rej(r.error);
  r.onsuccess = () => {
    try {
      const tx = r.result.transaction('kv', mode), q = fn(tx.objectStore('kv'));
      tx.oncomplete = () => res(q && q.result);
      tx.onerror = () => rej(tx.error)
    } catch (e) {
      rej(e)
    }
  }
});
async function lsPerm(ask) {
  if (!LD.dir) return false;
  const o = {mode: 'readwrite'};
  try {
    if ((await LD.dir.queryPermission(o)) == 'granted') return true;
    return!!ask && (await LD.dir.requestPermission(o)) == 'granted'
  } catch (e) {
    return false
  }
}
async function lsChoose() {
  if (!window.showDirectoryPicker) {
    lsErr('This browser cannot remember a folder. Use Chrome or Edge, or use Save and Open a file.');
    return false
  }
  try {
    LD.dir = await showDirectoryPicker({id: 'lessons', mode: 'readwrite'})
  } catch (e) {
    if (e.name != 'AbortError') lsErr('Could not choose that folder: ' + e.message);
    return false
  }
  idb('readwrite', s => s.put(LD.dir, 'dir')).catch (() => {});
  lsFill();
  return true
}
async function lsList() {
  const out = [];
  for await (const[name, h] of LD.dir.entries()) {
    if (h.kind == 'file' && /\.lesson\.json$/i.test(name)) {
      try {
        const f = await h.getFile();
        out.push({name, t: f.lastModified})
      } catch (e) {}
    }
  }
  return out.sort((a, b) => b.t - a.t)
}
const lsExists = async name => {
  try {
    await LD.dir.getFileHandle(name);
    return true
  } catch (e) {
    return false
  }
};
async function lsSave(asNew) {
  try {
    const can = !!window.showDirectoryPicker;
    if (can) {
      if (!LD.dir && !(await lsChoose())) return;
      if (!(await lsPerm(1))) {
        lsErr('Allow access to the folder first (Lessons menu), then save again.');
        return
      }
    }
    let name = LD.file;
    if (asNew || !name) {
      const v = window.prompt('Name for this lesson file:', lsName(LD.file || LD.hint) || lsName((S.dname || '').trim() || fd().replace(/\//g, '')));
      if (v === null) return;
      name = lsFile(v)
    }
    if (can && name != LD.file && await lsExists(name) && !confirm('“' + name + '” already exists in this folder. Replace it?')) return;
    const text = lessonText();
    if (can) {
      const w = await (await LD.dir.getFileHandle(name, {create: true})).createWritable();
      await w.write(text);
      await w.close()
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    }
    LD.file = name;
    LD.saved = lessonBody();
    msg('Saved ✔ ' + name + (can ? '' : ' (in your Downloads folder)'));
    lsFill()
  } catch (e) {
    lsErr('Could not save: ' + e.message)
  }
}
function lsParse(text, name) {
  let t = String(text).replace(/^\ufeff/, '');
  if (/^%PDF/.test(t) || /\.pdf$/i.test(name)) throw new Error('a PDF is only a picture of the page, so it cannot be turned back into a lesson. Open the .lesson.json file instead.');
  if (!/^\s*\{/.test(t)) {
    const m = t.match(/<meta[^>]*name=["']?lesson-generator["']?[^>]*content=["']([^"']+)["']/i);
    if (!m) throw new Error('there is no lesson inside this file. Only .lesson.json files, and Word files downloaded from this app and not re-saved in Word, can be opened.');
    t = new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/\s+/g, '')), c => c.charCodeAt(0)))
  }
  let d;
  try {
    d = JSON.parse(t)
  } catch (e) {
    throw new Error('this is not a lesson file')
  }
  if (!d || d.app != 'lesson-generator') throw new Error('this is not a lesson file made by this app');
  if (!Array.isArray(d.groups) || !d.groups.every(g => g && T[g.type] && Array.isArray(g.items))) throw new Error('the lesson in this file is damaged');
  return d
}
function lsApply(d) {
  hpush();
  LKEYS.forEach(k => {
    if (d[k] !== undefined) S[k] = d[k]
  });
  S.objs = Array.isArray(d.objs) ? d.objs : [];
  S.ex = Array.isArray(d.ex) ? d.ex : [];
  S.noEx = Array.isArray(d.noEx) ? d.noEx : [];
  S.o = {s: {pn: 0, br: 1, ...(d.o && d.o.s)}, t: {pn: 0, br: 1, ...(d.o && d.o.t)}};
  const keep = (d.tenses || []).filter(x => ALL.includes(x));
  if (keep.length) S.tenses = keep;
  else S.tenses = S.tenses.filter(x => ALL.includes(x));
  if (!S.title) S.title = ttl();
  uid = [...JSON.stringify(d).matchAll(/"(?:id|lk|anc)":(\d+)/g)].reduce((m, x) => Math.max(m, +x[1]), uid);
  tnui();
  document.querySelectorAll('input[data-s]:not([data-s=tn]),textarea[data-s],select[data-s]').forEach(x => x.value = S[x.dataset.s] || '');
  $('cx').checked = !!S.clip;
  $('sm').checked = !!S.same;
  setTitle();
  clearSel();
  render();
  save()
}
async function lsOpenText(text, name, fromDir) {
  try {
    const d = lsParse(text, name);
    if (lessonBody() !== LD.saved && !confirm('The current lesson has not been saved to a file, or has changed since it was saved.\nOpen “' + name + '” anyway? (Undo brings the current lesson back.)')) return;
    lsApply(d);
    LD.file = fromDir ? name : '';
    LD.hint = lsName(name);
    LD.saved = lessonBody();
    msg('Opened ✔ ' + name);
    lsFill()
  } catch (e) {
    lsErr('Could not open ' + name + ': ' + e.message)
  }
}
async function lsOpenName(name) {
  try {
    if (!(await lsPerm(1))) {
      lsErr('Allow access to the folder first.');
      return
    }
    const f = await (await LD.dir.getFileHandle(name)).getFile();
    await lsOpenText(await f.text(), name, true)
  } catch (e) {
    lsErr('Could not open ' + name + ': ' + e.message)
  }
}
async function lsFill() {
  const m = $('lsmenu');
  if (!m || m.style.display == 'none') return;
  const can = !!window.showDirectoryPicker, put = h => {
    const b = $('lslist');
    if (b) b.innerHTML = h
  };
  m.innerHTML = `<div class="lsh">${LD.dir?'Folder: <b>'+esc(LD.dir.name)+'</b>':can?'No folder chosen yet':'This browser saves lessons to your Downloads folder'}</div><button data-t="lssave">💾 Save<small>${esc(LD.file)}</small></button><button data-t="lssaveas">💾 Save as…</button>${can?'<button data-t="lsfolder">📁 Choose folder…</button>':''}<button data-t="lsfile">📂 Open a file…</button><div id="lslist"></div>`;
  if (!can) return put('<div class="lsh">The list of saved lessons needs Chrome or Edge. Here, use “Open a file…”.</div>');
  if (!LD.dir) return put('<div class="lsh">Choose a folder to see your saved lessons here.</div>');
  if (!(await lsPerm(0))) return put(`<button data-t="lsallow">🔓 Allow access to “${esc(LD.dir.name)}”</button>`);
  put('<div class="lsh">Loading…</div>');
  try {
    const l = await lsList();
    put('<div class="ecat">Saved lessons</div>' + (l.length ? l.map(x => `<button data-t="lsopen" data-n="${qa(x.name)}"${x.name==LD.file?' class="cur"':''}>${esc(x.name.replace(/\.lesson\.json$/i,''))}<small>${new Date(x.t).toLocaleString([], {day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</small></button>`).join('') : '<div class="lsh">No lessons in this folder yet.</div>'))
  } catch (e) {
    put('<div class="lsh">Could not read the folder: ' + esc(e.message) + '</div>')
  }
}
function lsMenu() {
  const m = $('lsmenu');
  m.style.display = m.style.display == 'none' ? 'flex' : 'none';
  lsFill()
}
idb('readonly', s => s.get('dir')).then(h => {
  if (h) LD.dir = h
}).catch (() => {});

// ======================================================================
// UNDO / REDO
// ======================================================================
let H = [], hi = -1, restoring = 0;
const curS = () => JSON.stringify({exOn: S.exOn, groups: S.groups, ex: S.ex, title: S.title, objs: S.objs, noEx: S.noEx, th: S.th});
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
  Object.assign(S, {exOn: o.exOn, groups: o.groups, ex: o.ex, title: o.title, objs: o.objs, noEx: o.noEx, th: o.th});
  restoring = 1;
  render();
  H[hi] = curS();
  restoring = 0
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() == 's') {
    e.preventDefault();
    lsSave(0);
    return
  }
  if (e.key == 'Escape') {
    clearSel();
    return
  }
  const t = e.target;
  if (t.closest && t.closest('[contenteditable],input,textarea,select')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k == 'c' || k == 'x') && (SEL.length || cs) && document.body.classList.contains('ce')) {
    if (copySel(k == 'x')) e.preventDefault();
    return
  }
  if ((e.ctrlKey || e.metaKey) && k == 'v' && CLIPB.length) {
    e.preventDefault();
    pasteSel();
    return
  }
  if (k.startsWith('arrow') && (SEL.length || cs) && document.body.classList.contains('ce')) {
    e.preventDefault();
    const st = e.shiftKey ? 10 : 1, dx = k == 'arrowleft' ? -st : k == 'arrowright' ? st : 0, dy = k == 'arrowup' ? -st : k == 'arrowdown' ? st : 0;
    (SEL.length ? SEL : [cs]).forEach(x => {
      if (!x.isConnected) return;
      const o = cit(x).cp, tb = /w-tb/.test(x.className);
      if (FLOW.test(x.className) && !tb) return;
      o.x += dx;
      if (!tb) o.y += dy;
      app(x, o)
    });
    save();
    hsoon();
    return
  }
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
let hl = 0, cs, dr, SEL = [];
const app = (c, o) => {
  c.style.cssText = (FLOW.test(c.className) ? `font-size:${o.s}px;${/w-tb/.test(c.className)?`margin-left:${o.x}px;`:''}transform:rotate(${o.r}deg)` : `left:${o.x}px;top:${o.y}px;font-size:${o.s}px;transform:rotate(${o.r}deg)`) + (o.mw ? `;max-width:${o.mw}px` : '')
};
const cit = c => c.dataset.oid ? S.objs.find(x => x.id == c.dataset.oid) : G(c.dataset.g).items.find(x => x.id == c.dataset.i);
const objPx = x => {
  const o = cit(x).cp;
  return /\b(im|ar)\b/.test(x.className) ? o.w : o.s
};
function setObjPx(x, v) {
  const it = cit(x), o = it.cp;
  if (x.classList.contains('im')) {
    o.w = Math.max(20, Math.min(760, Math.round(v)));
    x.querySelector('img').style.width = o.w + 'px'
  } else if (x.classList.contains('ar')) {
    o.w = Math.max(30, Math.min(760, Math.round(v)));
    x.querySelector('svg').outerHTML = arrowSVG(o.w, it.st)
  } else o.s = Math.max(4, Math.min(800, Math.round(v * 100) / 100));
  app(x, o)
}
const szList = els => els.length && els.every(x => /\b(im|ar)\b/.test(x.className)) ? [24, 36, 48, 72, 96, 120, 150, 200, 250, 300, 400] : [5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72, 96];
function syncSize(force) {
  const f = $('fsz');
  if (!f || (!force && document.activeElement == f)) return;
  const els = (SEL.length ? SEL : cs ? [cs] : []).filter(x => x.isConnected && cit(x) && cit(x).cp);
  let v = '', ph = 'Size';
  if (els.length) {
    const a = els.map(x => Math.round(objPx(x) * 7.5) / 10);
    if (a.every(x => x == a[0])) v = String(a[0]);
    else ph = 'Mixed'
  } else {
    const z = getSelection(), n = z.rangeCount && z.anchorNode, el = n && (n.nodeType == 1 ? n : n.parentElement);
    if (el && el.closest && el.closest('[contenteditable]')) v = String(Math.round(parseFloat(getComputedStyle(el).fontSize) * 7.5) / 10)
  }
  f.placeholder = ph;
  f.value = v
}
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
let rot = 0, szd = 0;
const hnd = c => {
  document.querySelectorAll('.rh,.ah,.sh').forEach(x => x.remove());
  const h = document.createElement('i'), ar = c.classList.contains('ar');
  h.className = ar ? 'ah' : 'rh';
  h.title = ar ? 'Drag to change the length and direction (hold Shift to snap to 90°)' : 'Drag to rotate (hold Shift to snap to 90°, Alt for 15°)';
  if (!ar) h.textContent = '⟳';
  c.appendChild(h);
  if (!ar) {
    const s = document.createElement('i');
    s.className = 'sh';
    s.title = 'Drag to change the size';
    c.appendChild(s)
  }
};
function clearSel() {
  document.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
  document.querySelectorAll('.rh,.ah,.sh').forEach(x => x.remove());
  SEL = [];
  cs = 0;
  syncSize()
}
function delSel() {
  const els = SEL.filter(x => x.isConnected);
  if (!els.length && cs && cs.isConnected) els.push(cs);
  if (!els.length) return;
  els.forEach(x => {
    if (x.dataset.oid) rmObj(x.dataset.oid);
    else {
      const it = cit(x);
      delete it.c;
      delete it.cp
    }
  });
  SEL = [];
  cs = 0;
  render()
}
document.addEventListener('pointerdown', e => {
  if (SEL.length && !e.target.closest('.cl,.ob,.rh,.ah,.sh,#bar,#set,#irrview')) clearSel();
  if (!document.body.classList.contains('ce')) return;
  const hd = e.target.closest('.rh,.ah,.sh');
  if (hd) {
    cs = hd.parentElement;
    rot = hd.className;
    if (rot == 'sh') {
      const b = cs.getBoundingClientRect(), tx = b.left + b.width / 2 - cs.offsetWidth / 2, ty = b.top + b.height / 2 - cs.offsetHeight / 2, hx = e.clientX - tx, hy = e.clientY - ty;
      szd = {tx, ty, hx, hy, n: Math.max(1, hx * hx + hy * hy), v: objPx(cs)}
    }
    hd.setPointerCapture(e.pointerId);
    e.preventDefault();
    return
  }
  const c = e.target.closest('.cl,.ob');
  if (!c) {
    if (!e.target.closest('#bar')) clearSel();
    return
  }
  getSelection().removeAllRanges();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const all = [...document.querySelectorAll('.cl,.ob')];
  if (e.ctrlKey || e.metaKey) SEL = SEL.includes(c) ? SEL.filter(x => x != c) : [...SEL, c];
  else if (e.shiftKey && cs && cs.isConnected) {
    const a = all.indexOf(cs), b = all.indexOf(c);
    SEL = all.slice(Math.min(a, b), Math.max(a, b) + 1)
  } else if (!SEL.includes(c)) SEL = [c];
  cs = SEL.includes(c) ? c : SEL.at(-1) || 0;
  document.querySelectorAll('.cl.sel,.ob.sel').forEach(x => x.classList.remove('sel'));
  SEL.forEach(x => x.classList.add('sel'));
  document.querySelectorAll('.rh,.ah,.sh').forEach(x => x.remove());
  if (SEL.length == 1 && cs) hnd(cs);
  syncSize(1);
  dr = cs && !e.ctrlKey && !e.shiftKey ? {
    px: e.clientX,
    py: e.clientY,
    items: SEL.filter(x => !FLOW.test(x.className) || /w-tb/.test(x.className)).map(el => {
      const o = cit(el).cp;
      return {el, o, x: o.x, y: o.y}
    })
  } : 0;
  if (c.setPointerCapture) c.setPointerCapture(e.pointerId);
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
  } else if (rot == 'sh') {
    if (szd) {
      const k = Math.max(.05, ((e.clientX - szd.tx) * szd.hx + (e.clientY - szd.ty) * szd.hy) / szd.n);
      setObjPx(cs, szd.v * k);
      syncSize(1)
    }
  } else if (dr) {
    let dx = e.clientX - dr.px, dy = e.clientY - dr.py;
    if (e.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0;
      else dx = 0
    }
    dr.items.forEach(t => {
      const tb = /w-tb/.test(t.el.className);
      t.o.x = tb ? Math.max(0, t.x + dx) : t.x + dx;
      if (!tb) t.o.y = t.y + dy;
      app(t.el, t.o)
    })
  }
});
document.addEventListener('pointerup', () => {
  if (dr || rot) {
    dr = 0;
    rot = 0;
    szd = 0;
    save();
    hpush()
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
function convertClock(g, t) {
  g.type = t;
  g.title = T[t].t();
  g.hint = T[t].h || '';
  g.items.forEach(it => {
    const[h, m] = String(it.t).split(':');
    it.t = (t == 'dclock' ? String(h).padStart(2, '0') : String(+h)) + ':' + m;
    it.a = it.a || tans(it.t);
    if (t == 'draw') it.q = tans(it.t, 0);
    else delete it.q;
    delete it.hs;
    delete it.hm;
    delete it.mode
  })
}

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
  hsoon();
  save()
}
const LP = {short: .1, mixed: .35, long: .7};
let PLAN = [];
const lens = (n, i) => {
  const a = Array.from({length: n}, () => Math.random() < LP[S.len]);
  PLAN[i] = a;
  return a.map(l => l ? 'LONG (9-13 words, MUST include a place AND a time or a person; count the words)' : 'SHORT (4-7 words)').join(', ')
};
const wc = (g, it) => tx(/^(trans|transf|warm|speech)$/.test(g.type) ? (it.a || (it.rows && it.rows[0] && it.rows[0][1]) || '') : (it.q || '')).replace(/_+/g, '').split(/\s+/).filter(Boolean).length;
async function longFix(ag) {
  if (S.len != 'long') return;
  let n = 0;
  for (let gi = 0; gi < ag.length && n < 3; gi++) {
    const g = ag[gi], pl = PLAN[gi];
    if (!pl || /^(clock|dclock|draw|irreg|order|punct|answer)$/.test(g.type)) continue;
    for (let k = 0; k < g.items.length && n < 3; k++) if (pl[k] && wc(g, g.items[k]) < 8) {
      n++;
      try {
        await extI(g, k)
      } catch (e) {
        if (e.name == 'AbortError') throw e
      }
    }
  }
}
const CLUES = {
  'Present Simple': ['every day', 'usually', 'on Mondays', 'every morning', 'always', 'often', 'every Saturday', 'every evening'],
  'Present Continuous': ['now', 'right now', 'at the moment', 'Look!', 'Listen!', 'Shh!'],
  'Future Simple': ['tomorrow', 'next week', 'tonight', 'next weekend', 'tomorrow morning', 'next Friday', 'next month'],
  'Past Simple': ['yesterday', 'last night', 'last week', 'two days ago', 'last weekend', 'yesterday afternoon', 'last Saturday', 'a week ago', 'last summer', 'this morning'],
  'Future (going to)': ['tomorrow', 'next week', 'this weekend', 'soon', 'tonight'],
  'Past Continuous': ["at six o'clock yesterday", 'last night at nine', 'this time yesterday', 'all morning yesterday'],
  'Present Perfect': ['this week', 'already', 'just', 'never', 'this month']
};
const tplan = s => {
  if (!/^(tense|wh|trans|transf|warm|gap|chg|err)$/.test(s.type) || s.ext) return '';
  const ts = S.tenses.filter(t => CLUES[t]);
  if (!ts.length) return '';
  const sh = a => [...a].sort(() => Math.random() - .5), pools = ts.map(t => sh(CLUES[t])), out = [];
  for (let i = 0; i < s.count; i++) {
    if (Math.random() < .12) {
      out.push((i + 1) + ') no time clue (a simple to be / to have sentence such as I am cold)');
      continue
    }
    const k = i % ts.length;
    let c = pools[k].shift();
    if (c == null) {
      pools[k] = sh(CLUES[ts[k]]);
      c = pools[k].shift()
    }
    out.push((i + 1) + ') ' + c + ' [' + ts[k] + ']')
  }
  return ' Time clue for each item, in order (use that clue with that tense; the clue decides the tense; never repeat a time word within this group): ' + out.join('; ') + '.'
};
const vplan = s => {
  if (!S.irrV.length || s.ext || /^(clock|dclock|draw|irreg|punct|answer|speech)$/.test(s.type)) return '';
  const v = IRR_ALL().filter(r => lessonVerbs().includes(r[0]));
  return ' Irregular verb to use in each item, in order (put it in the sentence in the tense that fits; - means any verb): ' + Array.from({length: s.count}, (_, i) => Math.random() > .65 ? (i + 1) + ') -' : (() => {
    const r = v[Math.random() * v.length | 0];
    return (i + 1) + ') ' + r[0] + ' (' + r[1] + ', ' + r[2] + ')'
  })()).join('; ') + '.'
};

// ======================================================================
// BUILDING THE AI PROMPT
// ======================================================================
const prompt = (a, b, c) => prompt0(a, b, c).replace(/Catalan/g, S.p.l1).replace(/English/g, S.p.l2);
const gotNote = t => t == 'punct' ? ' In about one item in three, the spoken words use informal British "have got" (for example "I\'ve got a new bike.") to familiarise the student with "got".' : t == 'speech' ? ' Put the standard neutral version of the quote in "a" and the other natural ways to say it in "alt", separated by " / ": contractions or full forms and the informal British "have got" version where it fits (for example a: I have a new bike. alt: I\'ve got a new bike. / I have got a new bike.).' : '';
function prompt0(specs, avoid, ex) {
  const et = S.tenses.filter(t => !S.noEx.includes(t));
  return `${S.p.intro}
Tenses/topics taught: ${S.tenses.join(', ')}. ${S.p.grammar}
Student background (use only lightly: mention the student's hobbies or local places in at most about one in five sentences; otherwise use general everyday topics and settings): ${S.ctx}
Teacher's instructions for this lesson (follow them exactly, including any proportions or limits they give; a theme or topic appears only in some sentences unless told otherwise): ${S.theme||'none'}.
${S.p.src}
${S.p.tgt}${irrHint()}${banHint()}${limHint()}
LENGTH: follow the length given for each item exactly, in order. SHORT = 4-7 words, LONG = 9-13 words (a LONG item with fewer than 9 words is wrong). Never more than 13 words.
KEY WORDS: in every "a" answer and every row answer wrap each whole grammar key word (the auxiliary and the main verb) in **double asterisks**, e.g. "Leo **rides** his bike." / "Where **does** Leo **play** football?". Write ordinary correct English first; the marking must never change a spelling or add an ending. Use ** ONLY in "a" and in row answers.
"n" = a short teacher tip written like a real answer key (do NOT add parentheses). Give one for most items, at least 2 in 3, e.g. Check for the 3rd person 's' on plays. / Irregular past verb: bought. / Or: another accepted answer. / Note: "dos quarts de set" in Catalan is 6:30. / Remind him: Who questions about the subject do not use did. / In English we ARE hungry, we do not HAVE hunger. Use "" only when nothing needs checking. "alt" = a different CORRECT way to write the answer, ONLY when one really exists (for example Present Simple or Present Continuous for a clothing sentence; "like to ride" / "like riding"); the usual answer goes in "a" and the other way(s) in "alt", otherwise "". "c" = one emoji clip art ONLY for at most one item in four, when it clearly matches the sentence (🎃 🦇 🏊 🤾 🚲 🍂 🌳 🎆), else "".
Return ONLY JSON: {${ex?`"examples":[{"n":"<tense name>","t":"Tom plays tennis every day. / Tom doesn't play tennis every day. / Does Tom play tennis every day?"}] (one per tense in: ${et.join(', ')}; ${S.same?'ALL tenses must use the SAME sentence (same subject, verb and object), only changed into each tense with a fitting time word, e.g. Tom plays tennis every day. / Tom is playing tennis now. / Tom will play tennis tomorrow. / Tom played tennis yesterday. Each line gives the positive / negative / question of that tense. Pick a fresh everyday verb and object, not tennis;':'a different verb and sentences for each tense;'} NO asterisks or underscores in examples),`:''}"groups":[one array of items per requested group, in order]}
Requested groups:
${specs.map((s,i)=>`${i+1}. ${s.count} items, type ${s.type}: ${SP[s.type]}.${gotNote(s.type)}${/^(clock|dclock|draw)$/.test(s.type)||s.ext?'':` Lengths in order: ${lens(s.count,i)}.`}${vplan(s)}${tplan(s)}${s.ext?` Rewrite this existing item instead of inventing a new one, adding ONE natural extra detail (place, time, object or adjective phrase) so both the Catalan and English sentences become longer: ${s.ext}.`:''}${s.type=='wh'?` Exactly ${s.b||0} item(s) have "b":true (word-order blank item): their "m" lists ALL words of "a" in order EXCEPT 1-2 small words (the/is/at/in/to) that stay visible; the Wh-word IS listed. Other items: "b":false, "m":[].`:''}`).join('\n')}
${avoid.length?'Do not repeat or closely copy: '+avoid.join(' | '):''}`
}
async function call0(p, txt) {
  if (p.t == 'openrouter') {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {signal: AC && AC.signal, method: 'POST', headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + p.k}, body: JSON.stringify({model: p.m, messages: [{role: 'user', content: txt}], temperature: 1})});
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(`[${r.status}] ${j.error?.message||''} ${j.error?.metadata?.raw?String(j.error.metadata.raw).slice(0,200):''}`.trim());
    const c = j.choices?.[0]?.message?.content;
    if (!c) throw new Error('empty reply from the model (try again, or use another provider)');
    return c
  }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(p.m)}:generateContent`, {signal: AC && AC.signal, method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': p.k}, body: JSON.stringify({contents: [{parts: [{text: txt}]}], generationConfig: {responseMimeType: 'application/json', temperature: 1}})});
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.status);
  return j.candidates[0].content.parts.map(x => x.text || '').join('')
}
const FOREIGN = /[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0EFF\u1100-\u11FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/;
function parseAI(t) {
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0) throw new Error('the AI did not return JSON');
  const raw = t.slice(a, b + 1);
  try {
    return JSON.parse(raw)
  } catch (err) {
    const cuts = [], st = [];
    let inS = false, bs = false;
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (inS) {
        if (bs) bs = false;
        else if (c == '\\') bs = true;
        else if (c == '"') inS = false;
        continue
      }
      if (c == '"') {
        inS = true;
        continue
      }
      if (c == '{' || c == '[') st.push(c);
      else if (c == '}' || c == ']') {
        st.pop();
        cuts.push([i + 1, st.slice().reverse().map(x => x == '{' ? '}' : ']').join('')])
      }
    }
    for (let k = cuts.length - 1; k >= 0; k--) {
      try {
        return JSON.parse(raw.slice(0, cuts[k][0]) + cuts[k][1])
      } catch (_) {}
    }
    throw err
  }
}
function okEx(list, et) {
  const ok = [];
  (list || []).forEach(x => {
    const n = String(x.n || '').trim(), t = String(x.t || ''), tn = et.find(e => e.toLowerCase() == n.toLowerCase());
    if (!tn || ok.some(y => y.n == tn) || t.split(/\s*\/\s*/).length < 2 || FOREIGN.test(t)) return;
    ok.push({n: tn, t: x.t})
  });
  return ok
}
const callR = async(p, t) => {
  for (let i = 0;; i++) {
    try {
      return await call(p, t)
    } catch (e) {
      if (i < 2 && /\[429\]|rate-limited/i.test(e.message)) {
        $('st').textContent = 'Rate-limited, retrying in 8 s…';
        await new Promise((res, rej) => {
          const to = setTimeout(res, 8000);
          if (AC) AC.signal.addEventListener('abort', () => {
            clearTimeout(to);
            rej(new DOMException('Cancelled', 'AbortError'))
          })
        })
      } else throw e
    }
  }
};
const norm0 = p => {
  const k = (p.k || '').trim(), m = (p.m || '').trim(), or = p.t == 'openrouter' || k.startsWith('sk-or-');
  return {t: or ? 'openrouter' : 'gemini', k, m: or && !m.includes('/') ? 'google/gemma-4-26b-a4b-it:free' : m}
};
let AC = null;

// ======================================================================
// AI PROVIDERS: sending requests, fall-back to the next provider, status log
// ======================================================================
const PS = {}, LOGS = [];
function plog(n, ok, msg) {
  const p = S.prov[n] || {};
  PS[n] = {ok, msg: String(msg)};
  LOGS.push({ok, l: `${new Date().toLocaleTimeString()}  ${n+1}. ${(PROV[p.t]||{n:p.t}).n} (${p.m||'?'}) - ${ok?'succeeded':'FAILED: '+msg}`});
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
const PROV = {
  gemini: {n: 'Google Gemini', m: 'gemini-3.1-flash-lite'},
  openrouter: {n: 'OpenRouter', m: 'google/gemma-4-26b-a4b-it:free', url: 'https://openrouter.ai/api/v1/chat/completions'},
  groq: {n: 'Groq', m: 'openai/gpt-oss-120b', url: 'https://api.groq.com/openai/v1/chat/completions'},
  openai: {n: 'OpenAI', m: 'gpt-4o-mini', url: 'https://api.openai.com/v1/chat/completions'},
  anthropic: {n: 'Anthropic (Claude)', m: 'claude-haiku-5-5', kind: 'anthropic'},
  mistral: {n: 'Mistral', m: 'mistral-small-latest', url: 'https://api.mistral.ai/v1/chat/completions'},
  deepseek: {n: 'DeepSeek', m: 'deepseek-chat', url: 'https://api.deepseek.com/chat/completions'},
  together: {n: 'Together AI', m: 'meta-llama/Llama-3.3-70B-Instruct-Turbo', url: 'https://api.together.xyz/v1/chat/completions'},
  cerebras: {n: 'Cerebras', m: 'llama-3.3-70b', url: 'https://api.cerebras.ai/v1/chat/completions'},
  xai: {n: 'xAI (Grok)', m: 'grok-3-mini', url: 'https://api.x.ai/v1/chat/completions'},
  fireworks: {n: 'Fireworks AI', m: 'accounts/fireworks/models/llama-v3p3-70b-instruct', url: 'https://api.fireworks.ai/inference/v1/chat/completions'},
  custom: {n: 'Other (OpenAI-compatible address)', m: '', custom: true}
};
const norm = p => {
  const k = (p.k || '').trim();
  let t = PROV[p.t] ? p.t : 'gemini';
  if (k.startsWith('sk-or-')) t = 'openrouter';
  else if (k.startsWith('gsk_')) t = 'groq';
  else if (k.startsWith('sk-ant-')) t = 'anthropic';
  else if (/^AIza/.test(k)) t = 'gemini';
  let m = (p.m || '').trim();
  if (t == 'openrouter' && m && !m.includes('/')) m = PROV.openrouter.m;
  if (!m) m = PROV[t].m || '';
  return {t, k, m, u: (p.u || '').trim()}
};
const errMsg = j => {
  const pick = x => x == null ? '' : typeof x == 'string' ? x : Array.isArray(x) ? pick(x[0]) : (pick(x.message) || pick(x.detail) || pick(x.msg));
  return j ? (pick(j.error) || pick(j.message) || pick(j.detail) || pick(j.msg) || (Array.isArray(j) ? pick(j[0] && j[0].error) : '')) : ''
};
const HTTPHINT = {
  401: 'the service did not accept the key: check that it was copied whole and belongs to this service',
  402: 'the service wants payment or credit for API use: check billing or credits in your account there',
  403: 'this key or account is not allowed to use that model',
  404: 'the service does not know that model name or address',
  413: 'the request was too large for this model',
  429: 'too many requests, or the free allowance is used up'
};
async function apiFail(r) {
  let raw = '', j;
  try {
    raw = await r.text()
  } catch (e) {}
  try {
    j = JSON.parse(raw)
  } catch (e) {}
  const m = errMsg(j) || raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  return new Error(('[' + r.status + '] ' + m).trim() + (HTTPHINT[r.status] ? ' - ' + HTTPHINT[r.status] : ''))
}
async function call(p, txt) {
  const d = PROV[p.t] || {};
  if (p.t == 'gemini' || p.t == 'openrouter') return call0(p, txt);
  let r, j;
  if (d.kind == 'anthropic') {
    r = await fetch('https://api.anthropic.com/v1/messages', {signal: AC && AC.signal, method: 'POST', headers: {'Content-Type': 'application/json', 'x-api-key': p.k, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'}, body: JSON.stringify({model: p.m, max_tokens: 8000, temperature: 1, messages: [{role: 'user', content: txt}]})});
    if (!r.ok) throw await apiFail(r);
    j = await r.json();
    if (j.error) throw new Error('[' + r.status + '] ' + (errMsg(j) || 'error'));
    const t = (j.content || []).map(x => x.text || '').join('');
    if (!t) throw new Error('empty reply from the model');
    return t
  }
  const url = d.custom ? (p.u || '').trim() : d.url;
  if (!url) throw new Error('type the service address (URL) for this provider first');
  r = await fetch(url, {signal: AC && AC.signal, method: 'POST', headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + p.k}, body: JSON.stringify({model: p.m, messages: [{role: 'user', content: txt}], temperature: 1})});
  if (!r.ok) throw await apiFail(r);
  j = await r.json();
  if (j.error) throw new Error('[' + r.status + '] ' + (errMsg(j) || 'error'));
  const c = j.choices?.[0]?.message?.content;
  if (!c) throw new Error('empty reply from the model (try again, or use another provider)');
  return c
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
      const t = await callR(p, txt);
      if (FOREIGN.test(t)) throw new Error('the AI used characters from another alphabet');
      const j = parseAI(t);
      plog(p.n, true, 'ok');
      return j
    } catch (e) {
      if (e.name == 'AbortError') throw e;
      const m = e.message + (/Failed to fetch/.test(e.message) ? ' (blocked by the network, an ad blocker or a browser extension?)' : '');
      plog(p.n, false, m);
      err = new Error((p.n + 1) + '. ' + ((PROV[p.t] || {n: p.t}).n) + ': ' + m);
      $('st').textContent = 'Trying the next provider… (' + err.message.slice(0, 70) + ')'
    }
  }
  throw err
}

// ======================================================================
// AI PROVIDERS SETTINGS PANEL
// ======================================================================
function provUI() {
  $('prov').innerHTML = '<b>AI providers</b> (tried in order; if one fails the next is used)' + S.prov.map((p, i) => `<div data-row="${i}" style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;align-items:center"><span data-dh="${i}" draggable="true" title="Drag to reorder" style="cursor:grab;font-size:18px;user-select:none">⠿</span><b>${i+1}.</b><select data-pv="${i}.t">${Object.keys(PROV).map(k=>`<option value="${k}" ${p.t==k?'selected':''}>${PROV[k].n}</option>`).join('')}</select>${p.t=='custom'?`<input data-pv="${i}.u" size="36" placeholder="https://.../v1/chat/completions" value="${p.u||''}">`:''}<input data-pv="${i}.m" size="32" placeholder="model ID" value="${p.m}"><input data-pv="${i}.k" type="password" size="30" placeholder="API key" value="${p.k}"><button data-t="eye" data-i="${i}" title="Show / hide key">👁</button><button data-t="test" data-i="${i}" title="Check this connection">Test</button><span id="ps${i}" style="font-size:12px"></span><button data-t="prm" data-i="${i}" title="Remove this provider">✕</button></div>`).join('') + '<div><button data-t="padd" style="margin-top:6px">+ Add provider</button> <button data-t="plog">Show / hide log</button></div><div id="plogbox" style="display:none;margin-top:6px;max-width:780px;max-height:170px;overflow:auto;font:12px Consolas,monospace;background:#f6f8f9;border:1px solid var(--line);padding:6px"></div>';
  provStatUI()
}
async function run(fn) {
  const s = $('st');
  s.textContent = 'Working…';
  document.body.classList.add('busy');
  AC = new AbortController();
  $('cancelbtn').style.display = 'inline-block';
  document.querySelector('[data-a=all]').style.display = 'none';
  try {
    const m = await fn();
    s.textContent = typeof m == 'string' ? m : ''
  } catch (e) {
    s.textContent = e.name == 'AbortError' ? 'Cancelled.' : '⚠ ' + e.message
  }
  AC = null;
  $('cancelbtn').style.display = 'none';
  document.querySelector('[data-a=all]').style.display = '';
  document.body.classList.remove('busy')
}
const avoid = () => S.groups.flatMap(g => g.items.map(i => tx(i.q)));
const bn = () => [0, 0, 1, 1, 2][Math.random() * 5 | 0];
const b1 = (g, i = -1) => g.type == 'wh' && g.items.filter((x, j) => x.b && j != i).length < 2 && Math.random() < .25 ? 1 : 0;
const pc = fn => {
  WITHOBJ = 1;
  const n = pag(blocks(fn(0))).length;
  WITHOBJ = 0;
  return n
};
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
  S.irrPrev = S.irrLesson || [];
  S.irrLesson = [];
  const ex = S.exOn !== false && (S.newEx || (!S.ex.length && !S.noEx.length));
  const ag = S.groups.filter(g => g.type != 'irreg'), r = await gem(prompt(ag.map(g => ({type: g.type, count: g.items.length || T[g.type].k, b: bn()})), [], ex));
  ag.forEach((g, i) => g.items = fix(r.groups[i], g.type));
  S.groups.filter(g => g.type == 'irreg').forEach(g => g.items = mkIrreg(g.items.length || T.irreg.k));
  if (ex && r.examples) {
    const et = S.tenses.filter(t => !S.noEx.includes(t)), ok = okEx(r.examples, et);
    S.ex = ok.map(exf);
    for (const t of et) if (!ok.some(y => y.n == t)) {
      try {
        await addEx(t)
      } catch (e) {
        if (e.name == 'AbortError') throw e
      }
    }
  }
  await longFix(ag);
  let n = 0;
  while ((pc(sheet) > 2 || pc(tch) > 2) && n++ < 20 && trim());
  S.objs = [];
  render();
  if (S.irr) await irrNotes();
  const nb = markBan();
  if (nb) return nb + ' banned word(s) found (highlighted in orange): edit or refresh them'
}
function irrDiff(w) {
  for (const r of IRR_ALL()) {
    const base = r[0].toLowerCase();
    if (w == base) continue;
    const forms = [...r[1].split(' / '), ...r[2].split(' / ')].map(x => x.toLowerCase());
    if (!forms.includes(w) || /^(was|were)$/.test(w)) continue;
    let p = 0;
    while (p < base.length && p < w.length && base[p] == w[p]) p++;
    let q = 0;
    while (q < base.length - p && q < w.length - p && base[base.length - 1 - q] == w[w.length - 1 - q]) q++;
    if (p >= w.length) p = w.length - 1;
    return [p, w.length - q]
  }
  return null
}
function markEx(t) {
  return String(t).split(/\s*\/\s*/).map(sent => {
    const toks = sent.match(/[A-Za-z']+|[^A-Za-z']+/g) || [], words = toks.filter(x => /[A-Za-z]/.test(x)).map(x => x.toLowerCase()), aux = words.some(x => /^(did|didn't|does|doesn't|will|won't|has|have|hasn't|haven't|is|are|am|isn't|aren't|was|were|wasn't|weren't)$/.test(x)), ing = words.some(x => /^(is|are|am|was|were|isn't|aren't|wasn't|weren't)$/.test(x));
    let n = 0, done = 0;
    return toks.map(tk => {
      if (!/[A-Za-z]/.test(tk)) return esc(tk);
      const lw = tk.toLowerCase(), i = n++;
      let m;
      if (m = lw.match(/^(did|does|will|has|have|was|were|is|are|am)(n't)?$/)) return '<u>' + esc(tk.slice(0, m[1].length)) + '</u>' + esc(tk.slice(m[1].length));
      if (lw == "won't") return '<u>' + esc(tk) + '</u>';
      if (ing && /^[a-z]{3,}ing$/.test(lw) && !/^(morning|evening|during|thing|king|spring|nothing|something|anything|everything)$/.test(lw)) return esc(tk.slice(0, -3)) + '<u>ing</u>';
      const d = irrDiff(lw);
      if (d && d[1] > d[0]) return esc(tk.slice(0, d[0])) + '<u>' + esc(tk.slice(d[0], d[1])) + '</u>' + esc(tk.slice(d[1]));
      if (/^[a-z]{3,}ed$/.test(lw) && !/^(need|bed|red|speed|feed|breed|bleed|seed|weed|indeed)$/.test(lw)) return esc(tk.slice(0, -2)) + '<u>ed</u>';
      if (!aux && i >= 1 && !done && /^[a-z]{3,}(s|es)$/.test(lw) && !/^(this|his|its|has|yes|us|always|sometimes|usually|tennis|dress|bus|glasses|news)$/.test(lw)) {
        done = 1;
        const e = /(ch|sh|ss|x|z|o)es$/.test(lw) ? 2 : 1;
        return esc(tk.slice(0, -e)) + '<u>' + esc(tk.slice(-e)) + '</u>'
      }
      return esc(tk)
    }).join('')
  }).join(' / ')
}
const exf = x => ({n: esc(x.n), t: nm(markEx(String(x.t).replace(/\*\*|__/g, '')))});
async function addEx(t) {
  const r = await gem(`Write ONE example line of the ${t} tense for a young Catalan-speaking beginner, using the family names from these student notes: ${S.ctx}.${S.same&&S.ex.length?` It MUST keep exactly the same subject, verb and object as this existing example, changing only the tense: ${tx(S.ex[0].t)}`:''} Return ONLY JSON {"examples":[{"n":"${t}","t":"..."}]} where t has three sentences like "Tom plays tennis every day. / Tom doesn't play tennis every day. / Does Tom play tennis every day?" (positive / negative / question). No asterisks or underscores.`);
  S.noEx = S.noEx.filter(x => x != t);
  const ok = okEx(r.examples, [t]);
  if (!ok.length) throw new Error('the AI did not give a usable example for ' + t);
  S.ex.push(...ok.map(exf));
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
  const et = S.tenses.filter(t => !S.noEx.includes(t)), ok = okEx(r.examples, et);
  S.ex = ok.map(exf);
  for (const t of et) if (!ok.some(y => y.n == t)) {
    try {
      await addEx(t)
    } catch (e) {
      if (e.name == 'AbortError') throw e
    }
  }
  render()
}
async function rg(g, t = g.type) {
  if (t != g.type && /^(clock|dclock|draw)$/.test(t) && /^(clock|dclock|draw)$/.test(g.type)) {
    convertClock(g, t);
    render();
    return
  }
  if (t == 'irreg') {
    const n = t == g.type && g.items.length ? g.items.length : T[t].k;
    if (t != g.type) {
      g.type = t;
      g.title = T[t].t();
      g.hint = T[t].h || ''
    }
    g.items = mkIrreg(n);
    render();
    return
  }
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
  if (g.type == 'irreg') {
    g.items.splice(i, 1, ...mkIrreg(1));
    render();
    return
  }
  const r = await gem(prompt([{type: g.type, count: 1, b: b1(g, i)}], avoid()));
  g.items.splice(i, 1, ...fix(r.groups[0], g.type));
  render()
}
async function ai1(g) {
  if (g.type == 'irreg') {
    g.items.push(...mkIrreg(1));
    render();
    return
  }
  const r = await gem(prompt([{type: g.type, count: 1, b: b1(g)}], avoid()));
  g.items.push(...fix(r.groups[0], g.type));
  render()
}
async function addG(t) {
  if (t == 'examples') {
    S.exOn = true;
    await exg();
    return
  }
  if (t == 'irreg') {
    S.groups.push(mkG(t, mkIrreg(T.irreg.k)));
    render();
    return
  }
  const r = await gem(prompt([{type: t, count: T[t].k, b: bn()}], avoid()));
  S.groups.push(mkG(t, fix(r.groups[0], t)));
  render()
}
async function sync() {
  const d = S.groups.map(g => g.type == 'irreg' ? [] : g.items.map(it => ({type: g.type, q: tx(it.q), t: it.t, l: it.l, s: it.s ? tx(it.s) : undefined, rows: it.rows?.map(r => [tx(r[0])])})));
  const r = await gem(`You are checking an English worksheet for a 9-year-old Catalan beginner. For every item below write the correct answer for the question as it is written now. Fields: "a" = answer (warm: the full English question; trans: English translation of "q"; tense: the sentence "q" fully completed (the time word decides the tense: just now, ago, yesterday, last ... = Past Simple); wh: the correct question for "q" using Wh-word "l" (keep every describing word of the noun asked about, e.g. How many green apples does Leo have?); clock/dclock: the time "t" written in words as a full sentence, e.g. It's **half past** three.); "rows" = [label, answer] for each row (a custom label asks for whatever it says about this item; answer it sensibly) (translate "q" then give Positive/Negative/Question/Wh-question answers); "n" = a short teacher tip written like a real answer key, no parentheses (3rd person -s, irregular past verb, another accepted answer, a note on Catalan telling the time, a reminder that Who-subject questions take no did) for most items, or "". "alt" = another correct way to answer, ONLY if one genuinely exists, else "". Wrap each whole grammar key word (auxiliary and verb) in **double asterisks**; write correct English first and never add endings after does/did/will. Return ONLY JSON: {"groups":[[{"a":"","n":"","alt":"","rows":[[label,answer]]}]]} with the same number of groups and items, same order.\n${JSON.stringify(d)}`);
  S.groups.forEach((g, i) => g.items.forEach((it, k) => {
    const o = r.groups[i]?.[k];
    if (!o || g.type == 'irreg') return;
    if (o.a != null) it.a = (/^(tense|gap)$/.test(g.type) && fillBold(it.q, o.a)) || nm(bd(o.a));
    {
      const ws = [];
      if (g.type == 'tense') ws.push(tenseWarn(it.q, it.a));
      if (S.irrLimit) ws.push(limitWarn(tx(it.a || '') + ' ' + (EN.test(g.type) ? tx(it.q || '') : '')));
      const w = ws.filter(Boolean).join(' ');
      if (w) it.warn = w;
      else delete it.warn
    }
    it.n = esc(o.n || '');
    it.alt = o.alt ? nm(bd(o.alt)) : '';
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
  const h = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><meta name="lesson-generator" content="${lsEmbed()}"><title>Lesson</title><style>${PCSS}@page{size:A4;margin:20mm}.cl{float:right;font-size:18pt}</style></head><body class="pg">${sheet(0)}<br clear="all" style="page-break-before:always">${tch(0)}</body></html>`;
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
function nearText(e) {
  const sp = e.target.closest('.sp'), X = e.clientX, Y = e.clientY;
  return [...sp.querySelectorAll('[contenteditable]')].some(el => [...el.getClientRects()].some(r => X >= r.left - 12 && X <= r.right + 12 && Y >= r.top - 2 && Y <= r.bottom + 2))
}
document.addEventListener('mousedown', e => {
  if (e.target.closest('[data-c],[data-t]')) e.preventDefault();
  else if (e.target.closest('.sp') && !e.target.closest('[contenteditable],[draggable],button,input,select,textarea,label,a,.ob,.cl,.rh,.ah,.sh') && !nearText(e)) {
    e.preventDefault();
    if (document.activeElement && document.activeElement != document.body && document.activeElement.blur) document.activeElement.blur();
    getSelection().removeAllRanges()
  } else if (!e.target.closest('.sp,.np,#bar,#set,#irrview,.menu,#pop,input,select,textarea,label,button')) {
    e.preventDefault();
    clearSel();
    getSelection().removeAllRanges();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
  }
});
document.addEventListener('click', e => {
  if (!e.target.closest('#add')) $('amenu').style.display = 'none';
  if (!e.target.closest('#addc')) $('cmenu').style.display = 'none';
  if (!e.target.closest('#szdd')) $('szmenu').style.display = 'none';
  if (!e.target.closest('#lsdd')) $('lsmenu').style.display = 'none';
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
      t.classList.toggle('on', hl);
      document.body.classList.toggle('hl', hl);
      hlCursor()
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
    else if (k == 'clrobj') {
      if (!S.objs.length || confirm('Remove all ' + S.objs.length + ' floating text boxes, arrows and notes?')) {
        S.objs = [];
        S.groups.forEach(g => g.items.forEach(it => {
          delete it.pad
        }));
        render()
      }
    } else if (k == 'ixadd') {
      const v = ['ixb', 'ixp', 'ixe'].map(i => $(i).value.trim());
      if (v.every(Boolean) && !IRR_ALL().some(r => r[0] == v[0])) {
        S.irrX.push(v);
        S.irrV.push(v[0]);
        S.irrLesson = [];
        save();
        irrui()
      }
    } else if (k == 'itopen') {
      $('irrview').classList.add('on');
      irrTable()
    } else if (k == 'itclose') $('irrview').classList.remove('on');
    else if (k == 'itprint') {
      document.body.classList.add('pt');
      window.print();
      document.body.classList.remove('pt')
    } else if (k == 'ivall') {
      S.irrV = IRR_ALL().map(r => r[0]);
      S.irrLesson = [];
      save();
      irrui()
    } else if (k == 'ivnone') {
      S.irrV = [];
      S.irrLesson = [];
      save();
      irrui()
    } else if (k == 'lsmenu') {
      lsMenu()
    } else if (k == 'lssave' || k == 'lssaveas') {
      $('lsmenu').style.display = 'none';
      lsSave(k == 'lssaveas')
    } else if (k == 'lsfolder') {
      lsChoose()
    } else if (k == 'lsallow') {
      lsPerm(1).then(lsFill)
    } else if (k == 'lsfile') {
      $('lsmenu').style.display = 'none';
      $('lf').click()
    } else if (k == 'lsopen') {
      $('lsmenu').style.display = 'none';
      lsOpenName(t.dataset.n)
    } else if (k == 'szmenu') {
      const m = $('szmenu'), els = (SEL.length ? SEL : cs ? [cs] : []).filter(x => x.isConnected), cur = $('fsz').value;
      m.innerHTML = szList(els).map(v => `<button data-t="szpick" data-v="${v}"${String(v)==cur?' style="font-weight:700"':''}>${v}</button>`).join('');
      m.style.display = m.style.display == 'none' ? 'flex' : 'none'
    } else if (k == 'szpick') {
      fmt('fontSize', t.dataset.v);
      $('szmenu').style.display = 'none';
      syncSize(1)
    } else if (k == 'arrmenu') {
      const m = $('amenu');
      m.innerHTML = AORD.map(i => `<button data-t="addarr" data-st="${i}">${arrowSVG(70,i)}<span>${AST[i].n}</span></button>`).join('');
      m.style.display = m.style.display == 'none' ? 'flex' : 'none';
      m.style.left = '';
      m.style.right = '';
      const rr = m.getBoundingClientRect();
      if (rr.right > innerWidth - 8) {
        m.style.left = 'auto';
        m.style.right = '0'
      }
    } else if (k == 'addarr') {
      addObj('arrow', +t.dataset.st);
      $('amenu').style.display = 'none'
    } else if (k == 'pron') run(pron);
    else if (k == 'irr') run(irrNotes);
    else if (k == 'ban') {
      const w = getSelection().toString().trim().replace(/^[.,;:!?"“”()]+|[.,;:!?"“”()]+$/g, '');
      if (!w || w.length > 40) msg('Select the word you want to ban first');
      else {
        const l = (S.p.ban || '').split(/[\n,]+/).map(x => x.trim()).filter(Boolean);
        if (!l.some(x => x.toLowerCase() == w.toLowerCase())) l.push(w);
        S.p.ban = l.join('\n');
        const ta = document.querySelector('[data-p=ban]');
        if (ta) ta.value = S.p.ban;
        save();
        markBan();
        msg('Added to the banned words: ' + w)
      }
    } else if (k == 'clipmenu') {
      const m = $('cmenu');
      m.innerHTML = CLIPS.map(([n, l]) => `<div class="ecat">${n}</div><div class="eg">${l.map(e=>`<button data-t="addclip" data-e="${e}">${e}</button>`).join('')}</div>`).join('') + '<button data-t="clipfile" style="margin-top:6px;width:100%">📁 Import your own picture…</button>';
      m.style.display = m.style.display == 'none' ? 'flex' : 'none';
      m.style.left = '';
      m.style.right = '';
      const rr = m.getBoundingClientRect();
      if (rr.right > innerWidth - 8) {
        m.style.left = 'auto';
        m.style.right = '0'
      }
    } else if (k == 'addclip') {
      addObj('text', 0, t.dataset.e, 38);
      $('cmenu').style.display = 'none'
    } else if (k == 'clipfile') $('cf').click();
    else if (k == 'cancel') {
      if (AC) AC.abort()
    } else if (k == 'reph') run(reph);
    else if (k == 'undo') hgo(-1);
    else if (k == 'redo') hgo(1);
    else if (k == 'spell') run(spell);
    else if (k == 'unspell') clearMarks();
    else if (k == 'cedit') {
      const on = document.body.classList.toggle('ce');
      if (!on) clearSel();
      t.classList.toggle('on', on);
      $('cb').style.display = on ? 'inline-flex' : 'none'
    } else if (SEL.length || cs) {
      const els = (SEL.length ? SEL : [cs]).filter(x => x.isConnected);
      if (k == 'cD') {
        delSel();
        return
      }
      els.forEach(x => {
        const o = cit(x).cp;
        if (x.classList.contains('im') && (k == 'c-' || k == 'c+')) {
          o.w = Math.max(20, Math.round(o.w * (k == 'c+' ? 1.15 : .87)));
          x.querySelector('img').style.width = o.w + 'px'
        } else if (x.classList.contains('ar') && (k == 'c-' || k == 'c+')) {
          o.w = Math.max(30, o.w + (k == 'c+' ? 20 : -20));
          x.querySelector('svg').outerHTML = arrowSVG(o.w, cit(x).st)
        } else if (k == 'c-') o.s = Math.max(5, o.s - (o.s <= 24 ? 1 : 4));
        else if (k == 'c+') o.s += o.s < 24 ? 1 : 4;
        else if (k == 'cL') o.r -= 15;
        else if (k == 'cR') o.r += 15;
        app(x, o)
      });
      save();
      hpush();
      syncSize(1)
    }
    return
  }
  const b = e.target.closest('[data-a]');
  if (!b || b.tagName == 'SELECT') return;
  const d = b.dataset, a = d.a, g = d.g && G(d.g), i = g ? g.items.findIndex(x => x.id == d.i) : -1;
  if (a == 'all') run(all);
  else if (a == 'sync') run(sync);
  else if (a == 'cfg') $('set').classList.toggle('on');
  else if (a == 'swi') {
    const it = g.items[i], cyc = ['clock', 'dclock', 'draw'], to = cyc[(cyc.indexOf(it.mode || g.type) + 1) % 3], [h, m] = String(it.t).split(':');
    if (to == g.type) delete it.mode;
    else it.mode = to;
    it.t = (to == 'dclock' ? String(h).padStart(2, '0') : String(+h)) + ':' + m;
    it.a = it.a || tans(it.t);
    if (to == 'draw') it.q = tans(it.t, 0);
    delete it.hs;
    delete it.hm;
    render()
  } else if (a == 'swc') {
    convertClock(g, {clock: 'dclock', dclock: 'draw', draw: 'clock'}[g.type]);
    render()
  } else if (a == 'ext') run(() => extI(g, i));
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
  else if (a == 'dexb') {
    S.exOn = false;
    render()
  } else if (a == 'dex') {
    S.noEx.push(S.ex[+d.x].n);
    S.ex.splice(+d.x, 1);
    render()
  } else if (a == 'print') window.print();
  else if (a == 'doc') dl()
});
document.addEventListener('input', e => {
  const t = e.target, s = t.dataset.s;
  if (['key', 'model', 'theme', 'ctx', 'date', 'len', 'ac', 'dname', 'wd'].includes(s)) {
    S[s] = t.value;
    save();
    if (s == 'wd') restem();
    if (s == 'ac') render();
    if (s == 'dname') setTitle()
  } else if (t.dataset.pv) {
    const[i, f] = t.dataset.pv.split('.');
    const old = S.prov[i][f];
    S.prov[i][f] = t.value;
    if (f == 't') {
      const dm = (PROV[old] || {}).m;
      if (!S.prov[i].m || S.prov[i].m == dm) S.prov[i].m = (PROV[t.value] || {}).m || '';
      provUI()
    }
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
      it.t = ((it.mode || g.type) == 'dclock' ? m[1].padStart(2, '0') : String(+m[1])) + ':' + m[2];
      it.a = tans(it.t);
      if ((it.mode || g.type) == 'draw') it.q = tans(it.t, 0);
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
  } else if (t.id == 'irrS') {
    S.irrStyle = t.value;
    save()
  } else if (t.id == 'irrC') {
    S.irrCustom = t.value;
    save()
  } else if (t.id == 'irrN') {
    S.irrN = Math.max(1, Math.min(30, +t.value || 8));
    S.irrLesson = [];
    save()
  } else if (t.id == 'irrL') {
    S.irrLimit = +t.checked;
    save()
  } else if (t.id == 'lf') {
    const f = t.files[0];
    t.value = '';
    if (f) f.text().then(x => lsOpenText(x, f.name, false))
  } else if (t.id == 'cf') {
    const f = t.files[0];
    if (f) {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const sc = Math.min(1, 240 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * sc));
          c.height = Math.max(1, Math.round(im.height * sc));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          addObj('img', 0, '', 14, {src: c.toDataURL('image/png'), w: c.width});
          $('cmenu').style.display = 'none'
        };
        im.src = fr.result
      };
      fr.readAsDataURL(f);
      t.value = ''
    }
  } else if (t.id == 'wrapsel') {
    setWrap(t.value);
    t.value = ''
  } else if (d.iv != null) {
    S.irrV = t.checked ? [...new Set([...S.irrV, d.iv])] : S.irrV.filter(x => x != d.iv);
    S.irrLesson = [];
    save();
    irrCount()
  } else if (d.fm != null) {
    S.irrF[d.fm] = +t.checked;
    save()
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
    if (d.k == 'fontSize') syncSize(1);
    else t.value = ''
  }
});
tnui();
document.querySelectorAll('input[data-s]:not([data-s=tn]),textarea[data-s],select[data-s]').forEach(x => x.value = S[x.dataset.s] || '');
document.querySelectorAll('[data-p]').forEach(x => x.value = S.p[x.dataset.p] || '');
$('nx').checked = !!S.newEx;
$('cx').checked = !!S.clip;
$('sm').checked = !!S.same;
$('ir').checked = !!S.irr;
irrui();
['itLs', 'itOnly', 'itTwo', 'itBe'].forEach(id => $(id).addEventListener('input', irrTable));
$('hcol').addEventListener('input', hlCursor);
hlCursor();
window.addEventListener('afterprint', () => document.body.classList.remove('pt'));
if (!S.prov.some(p => p.k)) {
  $('set').classList.add('on');
  $('st').textContent = 'Paste your free Gemini key, then press Refresh all.'
}
S.groups.forEach(g => g.items.forEach(it => {
  if (/^(tense|gap)$/.test(g.type) && it.a && !/<b>/.test(it.a)) {
    const h = fillBold(it.q, tx(it.a));
    if (h) it.a = h
  }
  if (g.type == 'tense' && it.a) {
    const w = tenseWarn(it.q, it.a);
    if (w) it.warn = w;
    else delete it.warn
  }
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
S.ex.forEach(x => {
  x.t = nm(x.t);
  if (!/<u>/.test(x.t)) x.t = nm(markEx(tx(x.t)))
});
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
if (first && location.protocol.startsWith('http')) fetch('profile.json').then(r => r.ok ? r.json() : null).then(j => {
  if (j && j.p) {
    S.p = {...PD, ...j.p};
    if (j.ctx != null) S.ctx = j.ctx;
    applyP()
  }
}).catch (() => {});
