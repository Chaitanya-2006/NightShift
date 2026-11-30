import { appliances, checks, codeMeanings, modelId } from './knowledge.js';

const applianceTerms = {
  washer: /wash(?:er|ing machine)|वॉशिंग मशीन|वाशिंग मशीन|कपड़े धोने|कपडे धुण्याच|kapde dhone/i,
  fridge: /\b(?:fridge|refrigerator)\b|फ्रिज|फ्रिज़|फ्रीज|रेफ्रिजरेटर/i,
  fan: /\bfan\b|पंखा|पंख्य|pankha/i,
  purifier: /water purifier|ro purifier|पानी का फिल्टर|वॉटर प्युरिफायर|पाणी शुद्ध|pani ka filter/i
};
const observationTerms = {
  noSpin: /(?:not|won['’]t|doesn['’]t|stopped|no|isn['’]t|can't)\s+(?:\w+\s+){0,2}spin(?:ning)?|spin.{0,16}(?:nahi|nahin|नहीं|नाही)|घूम नहीं|फिरत नाही|ghoom nahi/i,
  standingWater: /(?:still|standing|retained|stuck) water|water (?:is |still )*(?:inside|in (?:the )?drum|left|stuck|not draining)|(?:won['’]t|doesn['’]t|not) drain|पानी.{0,20}(?:अंदर|नहीं निकल|भरा)|पाणी.{0,20}(?:आत|साच|निघत नाही)|pani.{0,22}(?:andar|nahi nikal|jama)/i,
  noFill: /(?:not|won['’]t|doesn['’]t) fill|no water (?:coming|supply)|पानी नहीं आ|पाणी येत नाही|pani nahi aa/i,
  noCooling: /(?:not|stopped|isn['’]t) cool|no cooling|ठंडा नहीं|थंड होत नाही|thanda nahi/i,
  noise: /loud|rattl|buzz|grind|noisy|आवाज़|आवाज|awaaz/i,
  leak: /water leak|leaking water|पानी टपक|पाणी गळ|pani leak/i,
  noPower: /no power|won['’]t turn on|doesn['’]t start|not (?:starting|turning on)|चालू नहीं|सुरू होत नाही|chalu nahi/i,
  lowFlow: /slow (?:water )?flow|low (?:water )?flow|पानी कम आ|पाणी कमी ये|pani kam aa/i
};
const corrections = {
  noSpin: /spins? (?:fine|normally|now)|spinning (?:fine|again|normally|now)|अब घूम|आता फिर/i,
  standingWater: /no (?:standing )?water (?:left|inside|in the drum)|(?:drained|drains) (?:fully|completely|now)|water (?:is gone|has drained)|पानी निकल गया|पाणी निघून गेल/i,
  noFill: /fills? (?:normally|now)|water is coming in now|पानी आ रहा है|पाणी येत आहे/i,
  noCooling: /cool(?:s|ing) (?:fine|normally|now|again)|अब ठंडा|आता थंड/i,
  noise: /no (?:unusual )?noise|stopped rattling|quiet now|अब आवाज नहीं|आता आवाज नाही/i,
  leak: /no (?:water )?leak|stopped leaking|अब पानी नहीं टपक|आता पाणी गळत नाही/i,
  noPower: /powers? on now|starts? (?:normally|now)|अब चालू|आता सुरू/i,
  lowFlow: /(?:normal|full) flow (?:again|now)|flow (?:is )?(?:normal|back)/i
};
const hazards = {
  smoke: /\b(?:smoke|smoking|dhu+a+n?|dhur|dhuaan)\b|धुआँ|धुआं|धुंआ|धूर/i,
  sparks: /\bsparks?\b|\bsparking\b|चिंगार[ीि]|ठिणग[ीिय]|chingari|thinagi/i,
  burning: /smell(?:s|ing)?(?:\s+(?:of|like|something|is)){0,3}\s+burn(?:ing|t)|burn(?:ing|t)\s+(?:smell|odou?r)|(?:जलने|जल रहा|जला हुआ|जळल्याचा|जळका|जळत|जळण्याचा|करपल्याचा).{0,20}(?:गंध|बू|वास|बदबू|गंध)|(?:jalne|jala hua|jal raha|jalnyacha|jalalyacha|jalka|karaplyacha).{0,18}(?:smell|badbu|boo|vaas|vas)/i,
  shock: /\b(?:electric(?:al)? shock|got (?:a )?shock|shocked me|shock from|current lag(?:a|la| raha))\b|करंट लग|करन्ट लग|झटका लग|विजेचा धक्का|शॉक लाग/i,
  fire: /\b(?:on fire|fire|flames?|aag lag|aag lagi|aag|aag lagli)\b|आग|लपट|ज्वाला/i,
  refrigerant: /\b(?:refrigerant|freon|coolant|gas)\b.{0,24}\b(?:leak\w*|escaping|risav|nikal\w*)\b|\b(?:leak\w*|escaping)\b.{0,18}\b(?:refrigerant|freon|coolant|gas)\b|(?:गैस|गॅस|रेफ्रिजरंट).{0,24}(?:लीक|रिसाव|गळत|गळती|निकल|सुट)/i
};
const uncertain = /\b(?:maybe|might|possibly|suspect|think|unsure|not sure|could be|shayad|kadhachit|kadachit)\b|शायद|कदाचित|पता नहीं|खात्री नाही/i;
const noBefore = /(?:\b(?:no|without|not(?: seeing| smelling| experiencing)?|don['’]t (?:see|smell|have)|cannot (?:see|smell))\s+(?:(?:any|visible|signs? of)\s+)?|(?:\b(?:nahi|nahin)\s+))$/i;
const noAfter = /^\s*(?:नहीं|नही|नाही|nahi|nahin|nako|is absent)/i;
const yes = /^(?:yes|yep|yeah|हाँ|हां|होय|हो|haan|han)[.! ]*$/i;
const no = /^(?:no|nope|नहीं|नही|नाही|nahi|nahin)[.! ]*$/i;
const unknown = /^(?:unknown|skip|not sure|i (?:am|['’]m) not sure|i don['’]t know|पता नहीं|माहित नाही|खात्री नाही|pata nahi)[.! ]*$/i;
const noCode = /^(?:none|no code|no error code|कोई कोड नहीं|कोड नाही)[.! ]*$/i;
const split = /[.!?,;।\n]+|\b(?:but|however|and|aur|lekin|pan)\b|लेकिन|मगर|परंतु|पण|आणि|और/iu;

export function detectSafety(text) {
  const found = new Map();
  for (const chunk of String(text).split(split)) {
    for (const [kind, pattern] of Object.entries(hazards)) {
      for (const match of chunk.matchAll(new RegExp(pattern.source, 'gi'))) {
        const before = chunk.slice(0, match.index);
        const after = chunk.slice(match.index + match[0].length);
        const doubt = uncertain.test(chunk);
        const denied = noBefore.test(before) || noAfter.test(after)
          || /\b(?:no|without)\s+(?:smoke|sparks?|flames?|fire|burning smell)\s+or\s*$/i.test(before)
          || /(?:का|की|चा|ची)\s+(?:वास|रिसाव|गळती)?\s*(?:नहीं|नाही)/.test(after);
        const level = doubt ? 'uncertain' : denied ? 'clear' : 'active';
        if (level === 'active' || (level === 'uncertain' && found.get(kind) !== 'active')) found.set(kind, level);
      }
    }
  }
  return { status: [...found.values()].includes('active') ? 'active' : found.size ? 'uncertain' : 'clear', kinds: [...found.keys()] };
}

export function newSession(type = '', synthetic = false) {
  return {
    id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
    updated: Date.now(), type, brand: '', model: '', original: '', synthetic,
    messages: [], observations: {}, codes: [], answers: {}, checks: [], warnings: [],
    safety: 'clear', clarify: '', purchase: '', warranty: '', notes: '', quote: []
  };
}

const tidy = value => String(value ?? '').normalize('NFKC').trim();
export const cleanModel = value => tidy(value).toUpperCase().replace(/\s+/g, '');
export function cleanCode(value) {
  const text = tidy(value).toUpperCase();
  return /^(?=.{1,12}$)(?=.*[A-Z0-9])[A-Z0-9-]+$/.test(text) ? text : '';
}
export const supported = s => s.type === 'washer' && s.model === modelId;

export function normalizeSession(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  const restored = newSession();
  for (const key of Object.keys(restored)) {
    const value = raw[key];
    if (Array.isArray(restored[key])) {
      if (Array.isArray(value)) restored[key] = value.filter(item => item != null);
    } else if (typeof restored[key] === 'object') {
      if (value && typeof value === 'object' && !Array.isArray(value)) restored[key] = value;
    } else if (typeof value === typeof restored[key]) {
      restored[key] = value;
    }
  }
  restored.messages = restored.messages.filter(item => typeof item?.text === 'string' && ['user', 'assistant'].includes(item.role));
  restored.warnings = restored.warnings.filter(item => ['active', 'uncertain'].includes(item?.status) && typeof item.text === 'string');
  restored.checks = restored.checks.filter(item => Object.hasOwn(checks, item?.id) && results.includes(item.result));
  restored.codes = restored.codes.map(cleanCode).filter(Boolean);
  restored.type = appliances.includes(restored.type) ? restored.type : '';
  restored.updated = Number.isFinite(restored.updated) ? restored.updated : Date.now();
  restored.quote = restored.quote.filter(row => typeof row?.id === 'string' && typeof row.name === 'string'
    && Number.isSafeInteger(row.quantity) && row.quantity > 0
    && Number.isFinite(row.amount) && row.amount >= 0 && Number.isFinite(row.labor) && row.labor >= 0);
  for (const key of Object.keys(restored.observations)) {
    if (!Object.hasOwn(observationTerms, key) || !['present', 'absent', 'unknown'].includes(restored.observations[key])) {
      delete restored.observations[key];
    }
  }
  if (!['clear', 'active', 'uncertain'].includes(restored.safety)) restored.safety = 'clear';
  if (restored.warnings.some(item => item.status === 'active')) restored.safety = 'active';
  return restored;
}

function warn(s, text) {
  const { status, kinds } = detectSafety(text);
  if (status === 'clear') return false;
  s.warnings.push({ status, kinds, text, date: Date.now() });
  if (s.safety !== 'active') s.safety = status;
  return true;
}

export function details(s, values) {
  let hazard = false;
  for (const key of ['brand', 'model', 'code', 'purchase', 'warranty', 'notes']) {
    if (key in values) hazard = warn(s, String(values[key])) || hazard;
  }
  if (appliances.includes(values.type)) s.type = values.type;
  if ('brand' in values) s.brand = tidy(values.brand);
  if ('model' in values) {
    const id = cleanModel(values.model);
    if (s.model && s.model !== id) s.checks = [];
    s.model = id;
    s.answers.model = s.model ? 'confirmed' : 'unknown';
    if (s.model === modelId) {
      s.brand = 'Samsung';
      s.type = 'washer';
    }
  }
  if ('code' in values) {
    const code = cleanCode(values.code);
    if (values.replaceCodes) s.codes = [];
    if (code && !s.codes.includes(code)) s.codes.push(code);
    s.answers.code = s.codes.length ? 'confirmed' : 'none';
  }
  for (const key of ['purchase', 'warranty', 'notes']) {
    if (key in values) s[key] = tidy(values[key]);
  }
  s.clarify = '';
  s.updated = Date.now();
  return hazard;
}

export function next(s) {
  if (s.safety === 'active') return { key: 'danger', kind: 'safety' };
  if (s.safety === 'uncertain') return { key: 'hazardQuestion', kind: 'safety' };
  if (!s.original) return { key: 'askSymptoms', kind: 'question' };
  if (s.clarify) return { key: 'clarify', kind: 'question', context: s.clarify };
  if (!s.type && !s.answers.type) return { key: 'askType', kind: 'question' };
  if (!s.model && !s.answers.model) return { key: 'askModel', kind: 'question' };
  if (!s.answers.code) return { key: 'askCode', kind: 'question' };
  if (!supported(s)) return { key: 'unsupported', kind: 'summary' };
  if (s.codes.includes('OC')) return { key: 'overflowService', kind: 'summary' };
  for (const [id, check] of Object.entries(checks)) {
    if (check.matches(s) && !s.checks.some(attempt => attempt.id === id)) return { key: check.text, kind: 'check', id };
  }
  if (s.observations.noSpin === 'present' && !s.observations.standingWater && !s.answers.water) {
    return { key: 'askWater', kind: 'question' };
  }
  return { key: 'summary', kind: 'summary' };
}

export function receive(s, input) {
  const text = tidy(input);
  if (!text) return next(s);
  const before = next(s);
  const questionKey = before.context || before.key;
  if (!s.original) s.original = String(input);
  s.messages.push({ role: 'user', text: String(input) });
  s.updated = Date.now();
  const hazard = warn(s, text);
  if (!hazard && s.safety === 'uncertain' && no.test(text)) s.safety = 'clear';
  else if (!hazard && s.safety === 'uncertain' && yes.test(text)) {
    s.safety = 'active';
    s.warnings.push({ status: 'active', kinds: s.warnings.at(-1)?.kinds || [], text, date: Date.now() });
  }

  let understood = hazard || before.kind === 'safety';
  const type = Object.keys(applianceTerms).find(id => applianceTerms[id].test(text));
  if (type) {
    if (s.type && s.type !== type && s.messages.length > 1) {
      s.brand = '';
      s.model = '';
      s.codes = [];
      s.answers = {};
      s.observations = {};
      s.checks = [];
    }
    s.type = type;
    understood = true;
  }
  const statedModel = text.match(/\b(?:model(?:\s+(?:is|number))?|मॉडल|मॉडेल)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{2,})/i)?.[1]
    || text.match(/\bWW70FG4S02AXTL\b/i)?.[0];
  const modelAnswer = questionKey === 'askModel' && /^(?=.*\d)[A-Z0-9][A-Z0-9-]{2,}$/i.test(text) ? text : '';
  if ((statedModel && /\d/.test(statedModel)) || modelAnswer) {
    details(s, { model: statedModel || modelAnswer });
    understood = true;
  }
  let explicitCode = text.match(/(?:\b(?:error(?: code)?|code)|एरर कोड|कोड)\s*(?:is\s+|[:#-]\s*)?([A-Z0-9-]{1,12})(?![A-Z0-9-])/i)?.[1];
  if (explicitCode && !/\d/.test(explicitCode) && !Object.hasOwn(codeMeanings, cleanCode(explicitCode))) explicitCode = '';
  const codeAnswer = questionKey === 'askCode' && !statedModel && !modelAnswer && (!unknown.test(text) && !no.test(text))
    && (/\d/.test(text) || /^[A-Z]{1,4}$/.test(text) || Object.hasOwn(codeMeanings, cleanCode(text))) ? cleanCode(text) : '';
  if (explicitCode || codeAnswer) {
    details(s, { code: explicitCode || codeAnswer, replaceCodes: /correct(?:ion|ed)?|actually|instead|असल में|खरं तर/i.test(text) });
    understood = true;
  }
  if (noCode.test(text) || (questionKey === 'askCode' && no.test(text))) {
    details(s, { code: '', replaceCodes: true });
    understood = true;
  }
  for (const chunk of text.split(split)) {
    for (const [key, term] of Object.entries(observationTerms)) {
      if (corrections[key].test(chunk)) {
        s.observations[key] = 'absent';
        understood = true;
      } else if (term.test(chunk)) {
        s.observations[key] = uncertain.test(chunk) ? 'unknown' : 'present';
        understood = true;
      }
    }
  }
  if (questionKey === 'askWater' && (yes.test(text) || no.test(text) || unknown.test(text))) {
    s.answers.water = yes.test(text) ? 'yes' : no.test(text) ? 'no' : 'unknown';
    s.observations.standingWater = yes.test(text) ? 'present' : no.test(text) ? 'absent' : 'unknown';
    understood = true;
  }
  const question = { askType: 'type', askModel: 'model', askCode: 'code' }[questionKey];
  if (question && unknown.test(text)) {
    s.answers[question] = 'unknown';
    understood = true;
  }
  s.clarify = !understood && before.key !== 'askSymptoms' ? questionKey : '';
  return next(s);
}

export const results = ['completed', 'still', 'unsure', 'skip'];
export function recordCheck(s, id, result, pendingText = '') {
  if (pendingText && detectSafety(pendingText).status !== 'clear') {
    receive(s, pendingText);
    return false;
  }
  const step = next(s);
  if (step.kind !== 'check' || step.id !== id || !results.includes(result)) return false;
  s.checks.push({ id, result, date: Date.now() });
  s.updated = Date.now();
  return true;
}

export function unresolved(s) {
  const items = [];
  if (!s.type) items.push('askType');
  if (!s.model) items.push('askModel');
  if (!s.answers.code || s.answers.code === 'unknown') items.push('askCode');
  if (s.safety === 'uncertain') items.push('hazardQuestion');
  if (s.safety !== 'active' && supported(s) && s.observations.noSpin === 'present'
    && !['present', 'absent'].includes(s.observations.standingWater)) items.push('askWater');
  if (Object.values(s.observations).includes('unknown')) items.push('unknownObservations');
  if (s.checks.some(check => check.result !== 'completed')) items.push('unresolvedChecks');
  const step = next(s);
  if (step.kind === 'check') items.push(checks[step.id].title);
  return [...new Set(items)];
}

export const estimateTotal = entries => entries.reduce((total, row) =>
  total + Math.round(Number(row.amount) * 100) * Number(row.quantity) + Math.round(Number(row.labor) * 100), 0) / 100;
