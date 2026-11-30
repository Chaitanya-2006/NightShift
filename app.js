import { appliances, checks, codes, codeMeanings, example, manual, model, modelId, wisprUrl } from './knowledge.js';
import { cleanCode, details, estimateTotal, newSession, next, normalizeSession, receive, recordCheck, results, supported, unresolved, detectSafety } from './engine.js';
import { languages, locales, translate } from './translations.js';

const $ = id => document.getElementById(id);
const main = $('main');
const storageKey = 'fixmate.history.v1';
const settingsKey = 'fixmate.settings.v1';

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function put(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast('storageFail');
    return false;
  }
}

const prefs = read(settingsKey, {});
let lang = Object.hasOwn(languages, prefs?.lang) ? prefs.lang : 'en';
let theme = prefs?.theme === 'dark' ? 'dark' : 'light';
let autoSpeech = prefs?.autoSpeech === true;
let history = read(storageKey, []);
history = Array.isArray(history) ? history.map(normalizeSession).filter(Boolean) : [];
let session = null;
let selected = '';
let homeText = '';
let replyText = '';
let toastTimer;
let speakingText = '';
let recognition = null;
let quoteId = null;
let scanSequence = 0;
let scanScript;
let moreOpen = false;
const scan = { file: null, url: '', text: '', model: '', code: '', status: '', progress: 0, busy: false };
const s = () => session || (session = newSession(selected));
const tr = key => translate(lang, key);
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const display = value => safe(value || tr('unknown'));

const paths = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  diagnosis: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  details: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  scan: '<path d="M8 4H5a1 1 0 0 0-1 1v3m12-4h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m12-4v3a1 1 0 0 1-1 1h-3M4 12h16"/>',
  report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 13h8m-8 4h6"/>',
  estimate: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6m-6 5h.01m6 0h.01M9 16h.01m6 0h.01"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 7v5h5m4-5v5l3 2"/>',
  models: '<path d="M12 6c-2-2-6-3-9-2v15c3-1 7 0 9 2 2-2 6-3 9-2V4c-3-1-7 0-9 2v15"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.3-2 .9-2.2-1.1-2 3.4L5 10v3l-1.9 1.5 2 3.4 2.2-1.1 2 .9.7 2.3h4l.7-2.3 2-.9 2.2 1.1 2-3.4L19 13v-3l1.9-1.5-2-3.4-2.2 1.1-2-.9L14 3z"/>',
  washer: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M4 7h16m-12-2h.01m3 0h.01"/><circle cx="12" cy="14" r="4.5"/><path d="M8 14c2-2 4 2 8 0"/>',
  fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 10h12M9 6v1m0 6v3"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10C6 4 14 2 17 5c2 2 0 5-3 6m0 2c8-1 7 6 3 8-3 1-5-2-5-7m-2-2c-4 7-9 2-8-2 1-3 4-3 8 0"/>',
  purifier: '<rect x="4" y="3" width="16" height="17" rx="3"/><path d="M8 20v2m8-2v2m-4-15s-3 3-3 5a3 3 0 0 0 6 0c0-2-3-5-3-5z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-3 0h6"/>',
  flow: '<path d="M3 11v2m4-5v8m5-13v18m5-13v8m4-5v2"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  volume: '<path d="M3 9v6h4l5 4V5L7 9zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  moon: '<path d="M20 15a8.5 8.5 0 0 1-11-11A8.5 8.5 0 1 0 20 15z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  shield: '<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3 2 20h20zM12 9v4m0 3h.01"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  photo: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
const logo = '<img src="logo.svg" alt="" width="40" height="40">';
const routes = ['home', 'diagnosis', 'details', 'scan', 'report', 'estimate', 'history', 'models', 'settings'];
const route = () => routes.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
const link = (page, label = page, style = '') => `<a href="#${page}" class="${style}">${tr(label)}</a>`;
const button = (action, key, style = 'secondary', image = '', extra = '') => `<button type="button" class="btn ${style}" data-action="${action}" ${extra}>${image ? icon(image) : ''}<span>${tr(key)}</span></button>`;
const submit = (key, image = '') => `<button class="btn primary" type="submit">${tr(key)}${image ? icon(image) : ''}</button>`;
const nav = page => `<a class="nav-item ${route() === page ? 'current' : ''}" href="#${page}" ${route() === page ? 'aria-current="page"' : ''}>${icon(page)}<span>${tr(page)}</span></a>`;
const sourceLink = source => `<a class="reference" href="${source.url}" target="_blank" rel="noopener noreferrer">${safe(source.title)}${source.section ? ' · ' + safe(source.section) : ''} <span aria-hidden="true">↗</span></a>`;

function toast(key) {
  const node = $('toast');
  clearTimeout(toastTimer);
  node.textContent = tr(key);
  node.hidden = false;
  toastTimer = setTimeout(() => { node.hidden = true; }, 4500);
}

function go(page, focus = true) {
  if (route() === page && location.hash) {
    render(focus);
    return;
  }
  location.hash = page;
}

function renderShell() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  $('sidebar').innerHTML = `<a class="brand" href="#home">${logo}<span>FixMate<small>TEAM NIGHTSHIFT</small></span></a>
    <nav class="desktop-nav" aria-label="${tr('workspace')}">
      <div class="nav-label">${tr('workspace')}</div>${routes.slice(0, 6).map(nav).join('')}
      <div class="nav-label second">${tr('resources')}</div>${routes.slice(6).map(nav).join('')}
    </nav>
    <div class="sidebar-foot"><span class="status-dot"></span><span>${tr('local')}<small>${tr('privacy')}</small></span></div>`;
  $('top').innerHTML = `<div class="top-path"><a class="brand mobile-brand" href="#home">${logo}<span>FixMate</span></a><span class="desktop-path">FixMate ${icon('chevron')} <strong>${tr(route())}</strong></span></div>
    <div class="top-actions"><label class="top-language">${icon('globe')}<select aria-label="${tr('language')}" data-pref="lang">${languageOptions()}</select></label>
      <button class="icon-btn" type="button" data-action="theme" aria-label="${tr('theme')}: ${tr(theme === 'dark' ? 'light' : 'dark')}">${icon(theme === 'dark' ? 'sun' : 'moon')}</button></div>`;
  $('bottom').innerHTML = `${['home', 'diagnosis', 'scan', 'report'].map(nav).join('')}
    <button class="nav-item" type="button" data-action="more" aria-expanded="${moreOpen}" aria-controls="mobile-more">${icon('more')}<span>${tr('more')}</span></button>
    <div class="mobile-more" id="mobile-more" ${moreOpen ? '' : 'hidden'}>${['details', 'estimate', 'history', 'models', 'settings'].map(nav).join('')}</div>`;
}

function languageOptions() {
  return Object.entries(languages).map(([key, label]) => `<option value="${key}" ${key === lang ? 'selected' : ''}>${label}</option>`).join('');
}

function flowButton(target, primary = false) {
  return button('flow', 'flow', primary ? 'flow-btn' : 'quiet', 'flow', `data-target="${target}"`);
}

function flowHelp() {
  return `<details class="flow-help"><summary>${tr('flowHow')}</summary>
    <p>${tr('flowWindows')}<br>${tr('flowAndroid')}<br>${tr('flowIphone')}</p><a href="${wisprUrl}" target="_blank" rel="noopener noreferrer">Wispr Flow Help Center ↗</a></details>`;
}

function pageHead(key, intro, actions = '') {
  return `<div class="page-head"><div><h1>${tr(key)}</h1>${intro ? `<p>${tr(intro)}</p>` : ''}</div><div class="actions">${actions}</div></div>`;
}

function field(key, value = '', attr = '') {
  return `<label class="field">${tr(key)}<input name="${key}" value="${safe(value)}" ${attr}></label>`;
}

function area(key, value = '', id = key, rows = 3) {
  return `<label class="field">${tr(key)}<textarea name="${key}" id="${id}" rows="${rows}">${safe(value)}</textarea></label>`;
}

function flowField(key, value, id) {
  return `<div>${field(key, value, `id="${id}" maxlength="48" autocomplete="off" spellcheck="false"`)}${flowButton(id)}</div>`;
}

function applianceOption(value) {
  return `<label class="field">${tr('device')}<select name="type">
    <option value="">${tr('choose')}</option>${appliances.map(key => `<option value="${key}" ${value === key ? 'selected' : ''}>${tr(key)}</option>`).join('')}
    </select></label>`;
}

function home() {
  const recent = history.slice(0, 3);
  return `<section class="hero">
    <div class="hero-content"><div class="eyebrow">${icon('flow')} ${tr('voiceFirst')}</div><h1>${tr('headline')}</h1><p>${tr('tagline')}</p></div>
    <div class="hero-art" aria-hidden="true"><svg viewBox="0 0 330 232" fill="none">
      <circle cx="210" cy="119" r="100" stroke="#58cab8" opacity=".22"/><circle cx="210" cy="119" r="78" stroke="#58cab8" opacity=".25"/>
      <circle cx="210" cy="119" r="56" fill="#13444a" stroke="#4fbaaa" stroke-opacity=".7"/>
      <path d="M108 118h20m164 0h20M210 19v12m0 175v13" stroke="#64b8ab" stroke-opacity=".6"/>
      <path d="M174 115v9m12-18v27m12-37v47m12-57v67m12-55v43m12-34v25m12-16v8" stroke="#9ff1d5" stroke-width="4" stroke-linecap="round"/>
      <circle cx="210" cy="19" r="3" fill="#9ff1d5"/><circle cx="292" cy="174" r="4" fill="#6ecbbd"/>
      <circle cx="138" cy="49" r="3" fill="#6ecbbd"/><path d="M104 170h-23m11-11v23m211-126h-15m7-7v14" stroke="#88d7cb" opacity=".45"/>
    </svg></div>
  </section>
  <form class="card composer home-composer" id="home-form">
    <label class="field" for="symptoms">${tr('describe')}</label>
    <textarea id="symptoms" name="symptoms" rows="3" required maxlength="4000" placeholder="${tr('placeholder')}">${safe(homeText)}</textarea>
    <div class="composer-actions"><div class="actions">${flowButton('symptoms', true)}${button('mic', 'mic', 'secondary icon-only', 'mic', `data-target="symptoms" aria-label="${tr('mic')}" title="${tr('mic')}"`)}</div>
    <div class="actions">${button('example', 'example', 'secondary', 'play')}${submit('start', 'arrow')}</div></div>${flowHelp()}
  </form>
  <section class="section"><h2>${tr('chooseAppliance')}</h2><div class="appliance-grid">${appliances.map(type => `<button class="appliance-card card ${selected === type ? 'selected' : ''}" type="button" data-action="appliance" data-type="${type}" aria-pressed="${selected === type}">
    <span class="appliance-icon ${type}">${icon(type)}</span><span class="card-arrow">${icon(selected === type ? 'check' : 'chevron')}</span><strong>${tr(type)}</strong><small>${tr(type + 'Hint')}</small></button>`).join('')}</div></section>
  <div class="home-bottom"><section class="card home-info"><div class="split-heading"><h2>${tr('recent')}</h2>${link('history', 'allHistory', 'text-link')}</div>
    ${recent.length ? recent.map(item => historyRow(item, true)).join('') : `<p class="empty-inline">${icon('history')} ${tr('emptyHistory')}</p>`}</section>
    <section class="card home-info how"><div class="about-icon">${icon('shield')}</div><h2>${tr('about')}</h2><p>${tr('aboutText')}</p></section></div>`;
}

function warning(item = session) {
  if (!item || item.safety === 'clear') return '';
  return `<div class="danger" role="alert">${warningContent(item.safety)}</div>`;
}

function warningContent(status) {
  const key = status === 'active' ? 'danger' : 'hazardQuestion';
  return `${icon('alert')}<div><strong>${tr('dangerTitle')}</strong><p>${tr(key)}</p></div>`;
}

function voiceActions(report = false) {
  return `<div class="actions voice-actions">
    ${button(report ? 'speak-report' : 'speak', 'speak', 'secondary', 'volume')}
    ${button(report ? 'replay-report' : 'replay', 'replay', 'quiet', 'history')}
    ${button('stop', 'stop', 'quiet', 'stop')}</div>`;
}

function observations(item) {
  return Object.entries(item.observations).map(([key, value]) => tr(key) + ' · ' + tr(value));
}

function reportedCodes(item) {
  return item.codes.map(code => {
    const meaning = supported(item) && Object.hasOwn(codeMeanings, code) && codeMeanings[code];
    return meaning ? code + ' · ' + tr(meaning.label) : code;
  });
}

function caseSummary(item) {
  const obs = observations(item);
  return `<aside class="card case-summary"><h2>${tr('activeSession')}</h2>
    <dl><dt>${tr('device')}</dt><dd>${item.type ? tr(item.type) : tr('unknown')}</dd>
    <dt>${tr('modelNumber')}</dt><dd>${display(item.model)}</dd><dt>${tr('codeObserved')}</dt><dd>${reportedCodes(item).map(text => '<div>' + safe(text) + '</div>').join('') || tr('none')}</dd></dl>
    ${obs.length ? `<h3>${tr('observed')}</h3><ul>${obs.map(text => `<li>${safe(text)}</li>`).join('')}</ul>` : ''}
    <div class="stack-links">${link('details', 'details', 'text-link')}${link('scan', 'scan', 'text-link')}${link('report', 'viewReport', 'text-link')}</div></aside>`;
}

function checkCard(step) {
  const check = checks[step.id];
  return `<div class="check-card"><div class="eyebrow">${icon('shield')} ${tr('guidance')}</div>
    <h3>${tr(check.title)}</h3><p>${tr(step.key)}</p><p class="muted"><strong>${tr('possible')}</strong> · ${tr(check.possible)}</p>
    ${sourceLink(check.source)}
    ${check.extraSource ? '<br>' + sourceLink(check.extraSource) : ''}
    <div class="actions check-actions">${results.map((result, index) => button('check', result, index ? 'secondary' : 'primary', '', `data-check="${step.id}" data-result="${result}"`)).join('')}</div>
  </div>`;
}

function quickAnswers(step) {
  if (step.context) return quickAnswers({ key: step.context });
  if (step.key === 'askModel') return `<div class="actions">${link('details', 'details', 'btn primary')}${button('answer', 'unknown', 'secondary', '', 'data-answer="unknown"')}</div>`;
  if (step.key === 'askCode') return `<div class="actions">${link('scan', 'scan', 'btn secondary')}${button('answer', 'no', 'secondary', '', 'data-answer="no"')}${button('answer', 'unknown', 'secondary', '', 'data-answer="unknown"')}</div>`;
  if (step.key === 'askWater' || step.key === 'hazardQuestion') return `<div class="actions">${['yes', 'no', 'unknown'].map(key => button('answer', key, 'secondary', '', `data-answer="${key}"`)).join('')}</div>`;
  if (step.kind === 'summary') return link('report', 'viewReport', 'btn primary');
  return '';
}

function diagnosis() {
  const item = s();
  const step = next(item);
  const entries = item.messages.slice(-6).filter(entry => entry.role === 'user');
  return `${pageHead('diagnosis', 'diagnosisIntro', button('save', 'save', 'secondary') + button('new', 'newSession', 'quiet', 'plus'))}
    ${item.synthetic ? `<p class="demo-label">${tr('synthetic')} · ${tr('demoModel')}</p>` : ''}
    ${warning(item)}<div id="draft-warning" class="danger" role="alert" hidden></div>
    <div class="diagnosis-grid"><section class="card conversation">
      <div class="thread" aria-label="${tr('reportHistory')}">
        ${entries.map(entry => `<div class="message user-message"><small>${tr('you')}</small><p>${safe(entry.text)}</p></div>`).join('')}
        <div class="assistant-row"><span class="avatar">${logo}</span><div class="message assistant-message"><small>FixMate · ${tr('local')}</small>
        ${step.kind === 'check' ? checkCard(step) : `<p>${tr(step.key)}</p>${quickAnswers(step)}`}
        </div></div>
        ${voiceActions()}
      </div>
      <form class="reply" id="reply-form">
        <label class="field" for="reply">${tr('reply')}</label>
        <textarea id="reply" name="reply" rows="2" maxlength="4000" required placeholder="${tr('replyHint')}">${safe(replyText)}</textarea>
        <div class="composer-actions"><div class="actions">${flowButton('reply')}${button('mic', 'mic', 'secondary icon-only', 'mic', `data-target="reply" aria-label="${tr('mic')}" title="${tr('mic')}"`)}</div>${submit('send', 'arrow')}</div>
        ${flowHelp()}
      </form>
    </section>${caseSummary(item)}</div><p class="fine">${tr('safetyLimit')}</p>`;
}

function detailPage() {
  const item = s();
  const demo = item.synthetic && !item.model;
  return `${pageHead('details', 'modelHelp', link('scan', 'scan', 'btn secondary'))}${warning(item)}
    <form id="details-form" class="card content-card">
      <div class="field-grid">${applianceOption(item.type)}${field('brand', item.brand || (demo ? 'Samsung' : ''), 'maxlength="64"')}
        ${flowField('modelNumber', item.model || (demo ? modelId : ''), 'detail-model')}
        ${flowField('errorCode', '', 'detail-code')}</div>
      <p class="fine">${tr('newerCode')} ${safe(item.codes.join(', '))}</p>
      <label class="check-label"><input type="checkbox" name="replaceCodes"> ${tr('replaceCodes')}</label>
      <div class="field-grid">${field('purchase', item.purchase, 'maxlength="200"')}${field('warranty', item.warranty, 'maxlength="200"')}</div>
      ${flowHelp()}<div class="form-end">${submit('confirm', 'arrow')}</div>
    </form>`;
}

function scanPage() {
  return `${pageHead('scan', 'scanIntro')}${warning()}
    <div class="two-col"><section class="card content-card">
      <div class="scan-zone">${scan.url ? `<img src="${scan.url}" alt="${tr('displayPhoto')}">` : `<span class="about-icon">${icon('photo')}</span><p>${tr('imagePrompt')}</p>`}</div>
      <div class="actions upper-space">
        <label class="btn secondary file-label">${icon('photo')}${tr('upload')}<input type="file" id="image-upload" accept="image/*" aria-label="${tr('upload')}"></label>
        <label class="btn secondary file-label">${icon('camera')}${tr('camera')}<input type="file" id="image-camera" accept="image/*" capture="environment" aria-label="${tr('camera')}"></label>
        ${scan.url ? button('clear-scan', 'clearScan', 'quiet') : ''}
      </div>
      <div class="actions upper-space">${button('ocr', 'recognize', 'primary', 'scan', scan.file && !scan.busy ? '' : 'disabled')}</div>
      <div id="scan-status" role="status">${scanStatus()}</div><p class="fine">${tr('fileLocal')}</p>
    </section><form id="scan-form" class="card content-card">
      <h2>${tr('manualEntry')}</h2><p class="fine">${tr('manualEntryHelp')}</p>
      <div class="field-grid">${flowField('modelNumber', scan.model, 'scan-model')}${flowField('errorCode', scan.code, 'scan-code')}</div>
      ${scan.text || scan.busy || scan.status ? area('extracted', scan.text, 'extracted', 4) : ''}
      ${flowHelp()}<div class="form-end">${submit('confirmScan', 'arrow')}</div>
    </form></div>`;
}

function scanStatus() {
  if (!scan.status) return '';
  return `<p>${tr(scan.status)}${scan.status === 'recognizing' ? ` · ${scan.progress}%` : ''}</p>${scan.busy ? `<progress max="100" ${scan.status === 'recognizing' ? `value="${scan.progress}"` : ''}></progress>` : ''}`;
}

function reportSections(item) {
  const used = [...new Set([...item.checks.map(check => check.id), next(item).id].filter(Boolean))];
  const references = supported(item) ? [manual] : [];
  for (const id of used) references.push(...[checks[id].source, checks[id].extraSource].filter(Boolean));
  if (supported(item)) {
    for (const code of item.codes) {
      if (Object.hasOwn(codeMeanings, code)) references.push(codeMeanings[code].source);
    }
  }
  const sections = [
    ['device', [item.type ? tr(item.type) : tr('unknown'), item.brand, item.model].filter(Boolean)],
    ['original', item.original ? [item.original] : []],
    ['observed', observations(item)],
    ['reportHistory', item.messages.filter(entry => entry.role === 'user').slice(1).map(entry => entry.text)],
    ['codeObserved', reportedCodes(item)],
    ['attempted', item.checks.map(check => tr(checks[check.id].title) + ' · ' + tr(check.result))],
    ['safety', [...(item.safety === 'clear' ? [] : [tr(item.safety === 'active' ? 'danger' : 'hazardQuestion')]), ...item.warnings.map(entry => entry.text)]],
    ['unresolved', unresolved(item).map(tr)],
    ['purchase', item.purchase ? [item.purchase] : []],
    ['warranty', item.warranty ? [item.warranty] : []],
    ['notes', item.notes ? [item.notes] : []],
    ['followup', [tr('professional'), ...(supported(item) && item.codes.includes('OC') ? [tr('overflowService')] : [])]],
    ['references', [...new Set(references)]]
  ];
  return sections;
}

function reportText(item) {
  const header = ['FixMate · ' + tr('report'), ...(item.synthetic ? [tr('synthetic')] : [])];
  return [...header, ...reportSections(item).map(([label, list]) =>
    tr(label) + '\n' + (list.length ? list.map(entry => typeof entry === 'string' ? entry : [entry.title, entry.section, entry.url].filter(Boolean).join(' · ')).join('\n') : tr('none'))
  )].join('\n\n');
}

function report() {
  if (!session) return `${pageHead('report', 'reportIntro')}<div class="card content-card"><p>${tr('noSession')}</p>${link('home', 'start', 'btn primary')}</div>`;
  return `${pageHead('report', 'reportIntro', button('save', 'save') + button('copy', 'copy') + button('share', 'share') + button('print', 'print', 'primary'))}
    ${warning()}
    <article class="report-paper card" id="print-report">
      <header>${logo}<div><span>FixMate · Team NightShift</span><h2>${tr('report')}</h2><p>${formatDate(session.updated)}</p></div></header>
      ${session.synthetic ? `<p class="demo-label">${tr('synthetic')}</p>` : ''}
      <div class="report-sections">${reportSections(session).map(([label, list]) => `<section class="${label === 'safety' && list.length ? 'report-safety' : ''} ${['device', 'original', 'followup', 'references'].includes(label) ? 'report-wide' : ''}"><h3>${tr(label)}</h3>
        ${list.length ? list.map(entry => `<p>${typeof entry === 'string' ? safe(entry) : sourceLink(entry)}</p>`).join('') : `<p class="muted">${tr('none')}</p>`}</section>`).join('')}</div>
    </article>
    <div class="report-controls">${voiceActions(true)}</div>
    <form id="report-form" class="card content-card"><h2>${tr('notes')}</h2>
      ${area('notes', session.notes, 'report-notes')}${flowButton('report-notes')}
      <div class="field-grid">${field('purchase', session.purchase, 'maxlength="200"')}${field('warranty', session.warranty, 'maxlength="200"')}</div>
      ${flowHelp()}<div class="form-end">${submit('saveCorrections')}</div>
    </form>`;
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString(locales[lang], { day: 'numeric', month: 'short', year: 'numeric' });
}

function historyRow(item, compact = false) {
  return `<div class="history-row"><span class="appliance-icon ${safe(item.type)}">${icon(appliances.includes(item.type) ? item.type : 'history')}</span>
    <div class="history-text"><strong>${item.type ? tr(item.type) : tr('diagnosis')}${item.model ? ' · ' + safe(item.model) : ''}</strong>
    <p>${formatDate(item.updated)}${item.synthetic ? ' · ' + tr('synthetic') : ''}${item.safety !== 'clear' ? ' · ' + tr('dangerTitle') : ''}</p>
    ${!compact && item.original ? `<p>${safe(item.original)}</p>` : ''}</div><div class="actions">
    ${button('resume', 'resume', 'secondary', '', `data-id="${safe(item.id)}"`)}
    ${compact ? '' : button('history-report', 'viewReport', 'secondary', '', `data-id="${safe(item.id)}"`) + button('delete', 'delete', 'quiet', '', `data-id="${safe(item.id)}"`)}
    </div></div>`;
}

function historyPage() {
  return `${pageHead('history', '', history.length ? button('clear-history', 'clearHistory') : '')}
    <div class="card content-card">${history.length ? history.map(item => historyRow(item)).join('') : `<p class="empty-inline">${icon('history')} ${tr('emptyHistory')}</p>${link('home', 'start', 'btn primary')}`}</div>`;
}

function models() {
  return `${pageHead('models', 'modelsIntro')}
    <section class="card content-card supported-model">
      <span class="appliance-icon washer">${icon('washer')}</span><h2>${model.title}</h2><p class="model-code">${model.id}</p>
      <p>${sourceLink(manual)}</p>
      <p>${sourceLink({ title: 'Samsung India · ' + model.id, section: 'Manuals & Downloads', url: model.url })}</p>
      <p>${sourceLink({ ...codes, section: '4E or 4C Error · 5E or 5C Error' })}</p>
      <div class="actions upper-space">${button('example', 'example', 'primary', 'play')}${link('details', 'details', 'btn secondary')}</div>
    </section>`;
}

function settings() {
  return `${pageHead('settings', '')}<section class="card content-card settings-card">
    <label class="field">${tr('language')}<select data-pref="lang">${languageOptions()}</select></label>
    <label class="field">${tr('theme')}<select data-pref="theme"><option value="light" ${theme === 'light' ? 'selected' : ''}>${tr('light')}</option><option value="dark" ${theme === 'dark' ? 'selected' : ''}>${tr('dark')}</option></select></label>
    <label class="check-label"><input type="checkbox" data-pref="autoSpeech" ${autoSpeech ? 'checked' : ''}> ${tr('auto')}</label>
    <p class="fine">${tr('privacy')}</p><p class="fine">${tr('safetyLimit')}</p>
  </section>`;
}

const money = value => new Intl.NumberFormat(locales[lang], { style: 'currency', currency: 'INR' }).format(value);

function estimate() {
  const item = s();
  const edit = item.quote.find(row => row.id === quoteId);
  return `${pageHead('estimate', 'estimateIntro', button('save', 'save'))}
    <div class="two-col estimate-grid"><section class="card content-card"><div class="total"><span>${tr('total')}</span><strong>${money(estimateTotal(item.quote))}</strong></div>
    ${item.quote.length ? `<div class="table-wrap"><table><thead><tr>${['part', 'quantity', 'amount', 'labor', 'lineTotal', 'edit'].map(key => `<th scope="col">${tr(key)}</th>`).join('')}</tr></thead><tbody>
    ${item.quote.map(row => `<tr><td><strong>${safe(row.name)}</strong>${row.notes ? `<small>${safe(row.notes)}</small>` : ''}</td>
    <td>${row.quantity}</td><td>${money(row.amount)}</td><td>${money(row.labor)}</td><td>${money(estimateTotal([row]))}</td>
    <td><div class="actions">${button('edit-quote', 'edit', 'quiet', '', `data-id="${safe(row.id)}"`)}${button('delete-quote', 'delete', 'quiet', '', `data-id="${safe(row.id)}"`)}</div></td></tr>`).join('')}
    </tbody></table></div>` : `<p class="empty-inline">${icon('estimate')} ${tr('noItems')}</p>`}
    <p class="fine">${tr('estimateSaved')}</p></section>
    <form id="estimate-form" class="card content-card"><h2>${tr(edit ? 'edit' : 'add')}</h2>
    ${field('part', edit?.name, 'required maxlength="120"')}
    <div class="field-grid">${field('quantity', edit?.quantity || 1, 'type="number" min="1" max="9999" step="1" required')}
    ${field('amount', edit?.amount ?? '', 'type="number" min="0" max="99999999" step=".01" required')}</div>
    ${field('labor', edit?.labor ?? 0, 'type="number" min="0" max="99999999" step=".01" required')}
    ${area('quoteNotes', edit?.notes || '')}<div class="form-end">${edit ? button('cancel-quote', 'cancel') : ''}${submit(edit ? 'update' : 'add')}</div></form></div>
    <section class="card content-card upper-space"><h2>${tr('quoteQuestions')}</h2><ul>${['quotePart', 'quoteLabor', 'quoteWarranty'].map(key => `<li>${tr(key)}</li>`).join('')}</ul></section>`;
}

const screens = { home, diagnosis, details: detailPage, scan: scanPage, report, estimate, history: historyPage, models, settings };

function render(focus = false) {
  renderShell();
  main.innerHTML = screens[route()]();
  refreshDraftWarning();
  if (focus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function preferences() {
  put(settingsKey, { lang, theme, autoSpeech });
}

function applyPreference(name, value) {
  const oldForm = main.querySelector('form');
  const formData = oldForm ? new FormData(oldForm) : null;
  if (name === 'lang' && Object.hasOwn(languages, value)) {
    lang = value;
    stopSpeech();
  }
  if (name === 'theme') theme = value === 'dark' ? 'dark' : 'light';
  if (name === 'autoSpeech') autoSpeech = Boolean(value);
  preferences();
  render();
  const newForm = oldForm && $(oldForm.id);
  if (!newForm || !formData) return;
  for (const field of newForm.elements) {
    if (!field.name || field.type === 'file') continue;
    if (field.type === 'checkbox') field.checked = formData.has(field.name);
    else if (formData.has(field.name)) field.value = formData.get(field.name);
  }
}

function stopSpeech() {
  globalThis.speechSynthesis?.cancel();
  speakingText = '';
}

function speakText(text) {
  const synthesis = globalThis.speechSynthesis;
  const voice = synthesis?.getVoices().find(item => item.lang.toLowerCase() === locales[lang].toLowerCase())
    || synthesis?.getVoices().find(item => item.lang.toLowerCase().split('-')[0] === lang);
  if (!voice || !globalThis.SpeechSynthesisUtterance) {
    toast('voiceUnavailable');
    return;
  }
  synthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice.lang;
  utterance.voice = voice;
  utterance.onerror = event => {
    if (!['interrupted', 'canceled'].includes(event.error)) toast('voiceUnavailable');
  };
  speakingText = text;
  synthesis.speak(utterance);
}

function currentSpeech() {
  return tr(next(s()).key);
}

function refreshDraftWarning() {
  const banner = $('draft-warning');
  if (!banner) return;
  const status = detectSafety(replyText).status;
  const visible = status !== 'clear' && session?.safety !== 'active';
  if (banner.dataset.safety !== status) {
    banner.dataset.safety = status;
    banner.innerHTML = visible ? warningContent(status) : '';
    banner.hidden = !visible;
  }
  for (const check of main.querySelectorAll('[data-action="check"]')) check.disabled = visible;
}

function submitDraftHazard() {
  if (!replyText.trim() || detectSafety(replyText).status === 'clear') return false;
  submitReply(replyText);
  return true;
}

function afterResponse() {
  stopSpeech();
  persistSafety();
  render();
  if (autoSpeech) speakText(currentSpeech());
}

function submitReply(value, quick = false) {
  if (!value.trim()) return;
  const item = s();
  const step = next(item);
  if (item.original) item.messages.push({ role: 'assistant', text: step.key });
  receive(item, value);
  if (quick) item.messages.at(-1).text = tr(value);
  else replyText = '';
  afterResponse();
  $('reply')?.focus({ preventScroll: true });
}

function persistSafety() {
  const index = history.findIndex(entry => entry.id === session?.id);
  if (index < 0 || !session.warnings.length || (history[index].warnings.length === session.warnings.length && history[index].safety === session.safety)) return;
  const item = history[index];
  history[index] = { ...item, safety: session.safety, warnings: structuredClone(session.warnings) };
  put(storageKey, history);
}

function saveSession() {
  const item = s();
  submitDraftHazard();
  item.updated = Date.now();
  history = [structuredClone(item), ...history.filter(entry => entry.id !== item.id)];
  if (put(storageKey, history)) toast('saved');
  if (route() === 'history' || route() === 'home') render();
}

function replaceSession(type, synthetic, initial) {
  const dirty = session && (session.original || session.model || session.warnings.length || session.quote.length);
  const saved = dirty && history.find(item => item.id === session.id);
  if (dirty && JSON.stringify(saved) !== JSON.stringify(session) && !confirm(tr('confirmNew'))) return;
  stopSpeech();
  session = newSession(type, synthetic);
  selected = type;
  replyText = '';
  quoteId = null;
  if (initial) receive(session, initial);
  if (route() === 'diagnosis' && autoSpeech) speakText(currentSpeech());
  go('diagnosis');
}

function resumeSession(id, page) {
  const item = history.find(entry => entry.id === id);
  if (!item) return;
  if (session?.id === id) return go(page);
  if (session && session.id !== id && (session.original || session.model || session.quote.length || session.warnings.length)) {
    const saved = history.find(entry => entry.id === session.id);
    if (JSON.stringify(saved) !== JSON.stringify(session) && !confirm(tr('confirmNew'))) return;
  }
  stopSpeech();
  session = structuredClone(item);
  selected = item.type;
  replyText = '';
  quoteId = null;
  go(page);
}

function mic(target) {
  const Api = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!Api) return toast('micUnavailable');
  if (!target || recognition) return;
  try {
    const listener = new Api();
    recognition = listener;
    listener.lang = locales[lang];
    listener.onstart = () => toast('listening');
    listener.onerror = event => toast(['not-allowed', 'service-not-allowed'].includes(event.error) ? 'micDenied' : 'micFailed');
    listener.onend = () => { if (recognition === listener) recognition = null; };
    listener.onresult = event => {
      if (!target.isConnected) return;
      const transcript = event.results[0][0].transcript.trim();
      target.value += (target.value ? ' ' : '') + transcript;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.focus();
      toast('reviewText');
    };
    listener.start();
  } catch {
    recognition = null;
    toast('micFailed');
  }
}

function setScanFile(file) {
  if (file && (file.size > 20 * 1024 * 1024 || (file.type && !file.type.startsWith('image/')))) return toast('badImage');
  ++scanSequence;
  if (scan.url) URL.revokeObjectURL(scan.url);
  Object.assign(scan, { file, url: file ? URL.createObjectURL(file) : '', text: '', model: '', code: '', status: '', progress: 0, busy: false });
  render();
  if (file) {
    const url = scan.url;
    const preview = new Image();
    preview.src = url;
    preview.decode().catch(() => {
      if (scan.url !== url) return;
      setScanFile(null);
      toast('badImage');
    });
  }
}

function tesseract() {
  if (globalThis.Tesseract?.createWorker) return Promise.resolve(globalThis.Tesseract);
  if (!scanScript) {
    scanScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        reject(new Error('OCR library unavailable'));
      };
      const timer = setTimeout(fail, 15000);
      script.onload = () => {
        if (!globalThis.Tesseract?.createWorker) return fail();
        clearTimeout(timer);
        resolve(globalThis.Tesseract);
      };
      script.onerror = fail;
      document.head.append(script);
    }).catch(error => {
      scanScript = null;
      throw error;
    });
  }
  return scanScript;
}

function timed(task, duration) {
  let timer;
  return Promise.race([task, new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('OCR timeout')), duration);
  })]).finally(() => clearTimeout(timer));
}

async function runOcr() {
  if (!scan.file || scan.busy) return;
  const key = ++scanSequence;
  const file = scan.file;
  scan.busy = true;
  scan.status = 'loading';
  scan.progress = 0;
  render();
  let worker;
  let abandoned = false;
  try {
    const api = await tesseract();
    if (key !== scanSequence) return;
    const workerTask = api.createWorker('eng', 1, { logger: message => {
      if (key !== scanSequence || abandoned || message.status !== 'recognizing text') return;
      scan.status = 'recognizing';
      scan.progress = Math.round(message.progress * 100);
      if ($('scan-status')) $('scan-status').innerHTML = scanStatus();
    } });
    worker = await timed(workerTask.then(async created => {
      if (key !== scanSequence || abandoned) await created.terminate();
      return created;
    }), 40000);
    if (key !== scanSequence) return;
    const { data } = await timed(worker.recognize(file), 35000);
    if (key !== scanSequence) return;
    scan.text = data.text.trim();
    scan.status = scan.text ? 'scanDone' : 'scanFailed';
    if (!scan.model) scan.model = scan.text.match(/\bWW70FG4S02AXTL\b/i)?.[0] || scan.text.match(/\bmodel(?:\s+(?:no|number))?[ .:#-]*([A-Z0-9][A-Z0-9-]{3,24})\b/i)?.[1] || '';
    if (!scan.code) scan.code = scan.text.match(/\b(?:[45][CE])\b/i)?.[0] || scan.text.match(/(?:error|code)[ :#]+([A-Z0-9-]{2,12})\b/i)?.[1] || '';
  } catch {
    abandoned = true;
    if (key === scanSequence) scan.status = 'scanFailed';
  } finally {
    if (worker) worker.terminate().catch(() => {});
    if (key === scanSequence) {
      scan.busy = false;
      if (route() === 'scan') render();
    }
  }
}

function updateDetails(values) {
  const hazard = details(s(), values);
  stopSpeech();
  persistSafety();
  render();
  toast('applied');
  if (hazard && route() !== 'report') go('diagnosis');
  if (autoSpeech && route() === 'diagnosis') speakText(currentSpeech());
}

document.addEventListener('input', event => {
  const { id, value } = event.target;
  if (id === 'symptoms') homeText = value;
  if (id === 'reply') {
    replyText = value;
    if (speakingText && detectSafety(value).status !== 'clear') stopSpeech();
    refreshDraftWarning();
  }
  if (id === 'extracted') scan.text = value;
  if (id === 'scan-model') scan.model = value;
  if (id === 'scan-code') scan.code = value;
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.pref) applyPreference(input.dataset.pref, input.type === 'checkbox' ? input.checked : input.value);
  if (['image-upload', 'image-camera'].includes(input.id) && input.files[0]) setScanFile(input.files[0]);
});

document.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const data = new FormData(form);
  const get = key => data.get(key)?.trim() || '';
  if (form.id === 'home-form') {
    if (homeText.trim()) replaceSession(selected, false, homeText);
    else toast('emptySymptoms');
  }
  if (form.id === 'reply-form') submitReply(replyText);
  if (form.id === 'details-form' || form.id === 'scan-form') {
    const modelNumber = get('modelNumber');
    const code = get('errorCode');
    if (code && !cleanCode(code) && detectSafety(code).status === 'clear') return toast('badCode');
    if (form.id === 'scan-form') {
      if (!modelNumber && !code) return toast('noScanValues');
      const values = {};
      if (modelNumber) values.model = modelNumber;
      if (code) values.code = code;
      updateDetails(values);
    } else {
      const values = { type: get('type'), brand: get('brand'), model: modelNumber, purchase: get('purchase'), warranty: get('warranty') };
      if (code || data.has('replaceCodes')) Object.assign(values, { code, replaceCodes: data.has('replaceCodes') });
      updateDetails(values);
    }
    go('diagnosis');
  }
  if (form.id === 'report-form') updateDetails({ notes: get('notes'), purchase: get('purchase'), warranty: get('warranty') });
  if (form.id === 'estimate-form') {
    if (!get('part')) { form.elements.part.focus(); return; }
    const row = { id: quoteId || newSession().id, name: get('part'), quantity: Number(get('quantity')), amount: Number(get('amount')), labor: Number(get('labor')), notes: get('quoteNotes') };
    const item = s();
    const index = item.quote.findIndex(entry => entry.id === quoteId);
    if (index < 0) item.quote.push(row);
    else item.quote[index] = row;
    item.updated = Date.now();
    quoteId = null;
    render();
  }
});

document.addEventListener('click', async event => {
  const control = event.target.closest('button[data-action]');
  if (!control) return;
  const { action, id, target, type, answer, check, result } = control.dataset;
  switch (action) {
    case 'more':
      moreOpen = !moreOpen;
      renderShell();
      $('bottom').querySelector('[data-action="more"]').focus();
      break;
    case 'theme': applyPreference('theme', theme === 'dark' ? 'light' : 'dark'); break;
    case 'flow':
      $(target)?.focus();
      control.closest('form')?.querySelector('.flow-help')?.setAttribute('open', '');
      break;
    case 'mic': mic($(target)); break;
    case 'appliance':
      selected = selected === type ? '' : type;
      render();
      $('symptoms').focus();
      break;
    case 'example': replaceSession('washer', true, example); break;
    case 'new': replaceSession('', false, ''); break;
    case 'answer':
      if (!submitDraftHazard()) submitReply(answer, true);
      break;
    case 'check': {
      if ($('reply')) replyText = $('reply').value;
      const hazard = replyText.trim() && detectSafety(replyText).status !== 'clear';
      if (recordCheck(s(), check, result, replyText)) {
        toast('recorded');
        afterResponse();
      } else if (hazard) {
        replyText = '';
        afterResponse();
      }
      break;
    }
    case 'save': saveSession(); break;
    case 'resume': resumeSession(id, 'diagnosis'); break;
    case 'history-report': resumeSession(id, 'report'); break;
    case 'delete':
      if (confirm(tr('confirmDelete'))) {
        history = history.filter(entry => entry.id !== id);
        put(storageKey, history);
        render();
      }
      break;
    case 'clear-history':
      if (confirm(tr('confirmClear'))) {
        history = [];
        put(storageKey, history);
        render();
      }
      break;
    case 'speak': if (!submitDraftHazard()) speakText(currentSpeech()); break;
    case 'replay': if (!submitDraftHazard()) speakText(speakingText || currentSpeech()); break;
    case 'speak-report': speakText(reportText(s())); break;
    case 'replay-report': speakText(speakingText || reportText(s())); break;
    case 'stop': stopSpeech(); break;
    case 'ocr': await runOcr(); break;
    case 'clear-scan': setScanFile(null); break;
    case 'copy':
      try { await navigator.clipboard.writeText(reportText(s())); toast('copied'); }
      catch { toast('missingCopy'); }
      break;
    case 'share':
      try {
        if (navigator.share) await navigator.share({ title: 'FixMate · ' + tr('report'), text: reportText(s()) });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(reportText(s())); toast('copied'); }
        else toast('shareUnavailable');
      } catch (error) {
        if (error.name !== 'AbortError') toast('shareUnavailable');
      }
      break;
    case 'print': window.print(); break;
    case 'edit-quote': quoteId = id; render(); $('estimate-form').elements.part.focus(); break;
    case 'cancel-quote': quoteId = null; render(); break;
    case 'delete-quote':
      s().quote = s().quote.filter(row => row.id !== id);
      if (quoteId === id) quoteId = null;
      s().updated = Date.now();
      render();
      break;
  }
});

window.addEventListener('hashchange', event => {
  moreOpen = false;
  stopSpeech();
  if (new URL(event.oldURL).hash === '#diagnosis' && session && detectSafety(replyText).status !== 'clear') {
    receive(session, replyText);
    replyText = '';
    persistSafety();
  }
  render(location.hash !== '#main');
  if (autoSpeech && route() === 'diagnosis') speakText(currentSpeech());
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !moreOpen) return;
  moreOpen = false;
  renderShell();
  $('bottom').querySelector('[data-action="more"]').focus();
});

$('skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

render();
