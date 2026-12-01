// Il mio programma — interfaccia
import * as L from './logic.js';
import { loadState, saveState, requestPersistence, LS_KEY, LS_RECOVERY } from './storage.js';

const APP_VERSION = '1.1.0';

const ICON = {
  chevL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>',
  caret: '<svg class="caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h9M17.4 7.5H20M4 16.5h2.6M11 16.5h9"/><circle cx="15.2" cy="7.5" r="2.2"/><circle cx="8.8" cy="16.5" r="2.2"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.6C10 5.1 7.5 4.6 4.5 5v13c3-.4 5.5.1 7.5 1.6 2-1.5 4.5-2 7.5-1.6V5c-3-.4-5.5.1-7.5 1.6zM12 6.6v13"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.6V12l3 2"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  share: '<svg class="share-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3.8M8.2 7.4 12 3.6l3.8 3.8"/><path d="M8.5 10.5H7a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-1.5"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3.8M8.2 7.4 12 3.6l3.8 3.8"/><path d="M8.5 10.5H7a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-1.5"/></svg>',
  restore: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10.5M8 10.8l4 4 4-4"/><path d="M5 19.5h14"/></svg>',
  target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="0.9"/></svg>',
  house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.2 12 4.6l8 6.6M6.5 9.4V19.5h11V9.4M10 19.5v-5h4v5"/></svg>',
};

// ---------- Stato ----------
let S = L.emptyState();
const now0 = new Date();
const ui = {
  tab: 'home',
  y: now0.getFullYear(),
  m: now0.getMonth(),
  statsAnchor: { y: now0.getFullYear(), m: now0.getMonth() },
  sheet: null,
  editingId: null,
  animatePlan: false,
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const views = { home: $('#view-home'), calendar: $('#view-calendar'), stats: $('#view-stats') };
const sheet = $('#sheet');
const sheetBody = $('#sheet-body');
const backdrop = $('#backdrop');
const dialogEl = $('#dialog');
const toastEl = $('#toast');
const fileInput = $('#file-import');

const fmt = L.fmtNum;
const hoursText = (h) => `${fmt(h)} ${h === 1 ? 'ora' : 'ore'}`;
const daysText = (n) => `${n} ${n === 1 ? 'giorno pianificato' : 'giorni pianificati'}`;
const studiesText = (n) => (n === 0 ? 'nessuno studio' : `${n} ${n === 1 ? 'studio biblico' : 'studi biblici'}`);
const isCurrentMonth = (y, m) => { const d = new Date(); return d.getFullYear() === y && d.getMonth() === m; };
const pctOf = (a, b) => (b > 0 ? Math.min(100, (a / b) * 100) : 0);
const missing = (h) => `${h <= 1 ? 'manca' : 'mancano'} <strong>${fmt(h)} h</strong>`;
const ldcLine = (h, countsForGoal = false) => (h
  ? `<p class="hero-ldc">${ICON.house}<span>+ <strong>${fmt(h)} h</strong> di abbuono LDC${countsForGoal ? ' · vale per l\'obiettivo' : ''}</span></p>` : '');

/** Scritta "in ritardo / in anticipo" (rosso / verde) a partire dallo stato dell'obiettivo. */
function badgeHTML(st) {
  if (!st || st.state === 'future') return '';
  const d = st.diff, a = fmt(Math.abs(d));
  if (st.state === 'past') {
    if (d < 0) return `<span class="badge late">Obiettivo mancato di ${a} h</span>`;
    return `<span class="badge early">${d > 0 ? `Obiettivo superato di ${a} h` : 'Obiettivo raggiunto'}</span>`;
  }
  if (d < 0) return `<span class="badge late">Sei in ritardo di ${a} h</span>`;
  if (d > 0) return `<span class="badge early">Sei in anticipo di ${a} h</span>`;
  return '<span class="badge even">Sei in pari</span>';
}

/** Tacca sulla barra: dove dovresti essere oggi per restare in media. */
const paceMark = (st) => (st && st.state === 'current' && st.expected > 0
  ? `<i class="pace-mark" style="left:${pctOf(st.expected, st.goal)}%" title="Dove dovresti essere oggi"></i>` : '');

function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}
function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function persist() {
  return saveState(S).then((r) => {
    if (!r.ok) toast('Salvataggio non riuscito: salva subito un backup.');
    return r;
  });
}

// ---------- Componenti ----------
function monthNav() {
  const { y, m } = ui;
  return `
    <div class="period-nav">
      <button class="nav-btn" type="button" data-action="month-prev" aria-label="Mese precedente">${ICON.chevL}</button>
      <label class="period-title"><span>${L.cap(L.MESI[m])} ${y}</span>${ICON.caret}
        <input type="month" data-input="month" value="${L.monthKey(y, m)}" aria-label="Scegli mese e anno"></label>
      <button class="nav-btn" type="button" data-action="month-next" aria-label="Mese successivo">${ICON.chevR}</button>
    </div>
    ${isCurrentMonth(y, m) ? '' : '<button class="back-today" type="button" data-action="month-today">Torna al mese corrente</button>'}`;
}

function stepperHTML(name, value, opts = {}) {
  const { step = 0.5, max = L.MAX_ORE_GIORNO, unit = 'ore', unitOne = 'ora', label = '', compact = false } = opts;
  let options = '';
  for (let i = 0; i <= Math.round(max / step); i++) {
    const v = i * step;
    options += `<option value="${v}"${v === value ? ' selected' : ''}>${fmt(v)}</option>`;
  }
  return `
    <div class="stepper${compact ? ' compact' : ''}${value === 0 ? ' is-zero' : ''}" data-name="${name}" data-value="${value}"
         data-step="${step}" data-max="${max}" data-unit="${unit}" data-unit-one="${unitOne}">
      <button type="button" class="step-btn" data-action="step" data-dir="-1" aria-label="Diminuisci ${label}"${value <= 0 ? ' disabled' : ''}>−</button>
      <label class="step-value"><span class="step-num">${fmt(value)}</span><span class="step-unit">${value === 1 ? unitOne : unit}</span>
        <select class="step-select" aria-label="${label}">${options}</select></label>
      <button type="button" class="step-btn" data-action="step" data-dir="1" aria-label="Aumenta ${label}"${value >= max ? ' disabled' : ''}>+</button>
    </div>`;
}

function setStepper(el, v) {
  const step = Number(el.dataset.step), max = Number(el.dataset.max);
  v = Math.min(max, Math.max(0, Math.round(v / step) * step));
  el.dataset.value = String(v);
  el.querySelector('.step-num').textContent = fmt(v);
  el.querySelector('.step-unit').textContent = v === 1 ? el.dataset.unitOne : el.dataset.unit;
  el.querySelector('.step-select').value = String(v);
  const [minus, plus] = el.querySelectorAll('.step-btn');
  minus.disabled = v <= 0;
  plus.disabled = v >= max;
  el.classList.toggle('is-zero', v === 0);
  el.dispatchEvent(new CustomEvent('stepchange', { bubbles: true }));
}

const getStep = (name) => Number($(`.stepper[data-name="${name}"]`, sheetBody).dataset.value);

// ---------- Home ----------
function bannersHTML() {
  const out = [];
  if (isIOS() && !isStandalone() && !S.settings.installHintDismissed) {
    out.push(`
      <div class="banner">
        <div class="grow">
          <p><strong>Installa l'app:</strong> tocca ${ICON.share} Condividi e poi «Aggiungi alla schermata Home».</p>
          <p>Poi usa sempre l'icona: i dati di Safari e quelli dell'app installata sono separati.</p>
        </div>
        <button class="banner-close" type="button" data-action="dismiss-install" aria-label="Chiudi">${ICON.close}</button>
      </div>`);
  }
  const hasData = S.activities.length > 0 || Object.keys(S.plan).length > 0;
  const today = L.todayYmd();
  const snoozed = L.isYmd(S.settings.backupSnooze) && L.daysBetween(S.settings.backupSnooze, today) < 7;
  if (hasData && !snoozed) {
    const last = L.isYmd(S.settings.lastBackup) ? S.settings.lastBackup : null;
    const days = last ? L.daysBetween(last, today) : null;
    const since = L.daysBetween(S.settings.firstUse, today);
    if ((days === null && since >= 14) || (days !== null && days >= 30)) {
      out.push(`
        <div class="banner warm">
          <div class="grow"><p>${days === null ? 'Non hai ancora salvato un backup.' : `Ultimo backup ${days} giorni fa.`}
            <button class="link" type="button" data-action="open-settings">Salva una copia</button></p></div>
          <button class="banner-close" type="button" data-action="snooze-backup" aria-label="Ricordamelo più tardi">${ICON.close}</button>
        </div>`);
    }
  }
  return out.join('');
}

function renderHome() {
  const { y, m } = ui;
  const mb = L.monthBounds(y, m);
  const done = L.sumActivities(S.activities, mb.start, mb.end);
  const plan = L.sumPlan(S.plan, mb.start, mb.end);
  const yi = L.yearInfo(y, m, S.settings.yearMode);
  const yDone = L.sumActivities(S.activities, yi.start, yi.end);
  const today = L.todayYmd();
  const svc = L.SERVIZI[L.serviceFor(S.service, y, m)];
  const gs = L.monthGoalStatus(S.activities, S.service, y, m, today);
  const ygs = L.yearGoalStatus(S.activities, S.service, yi, today);

  // Barra e note: con un obiettivo si confronta con l'obiettivo, altrimenti con le ore programmate.
  let pct, note, planLine = '';
  const planLink = '<button class="link" type="button" data-action="go-calendar">Pianifica il mese</button>';
  if (gs) {
    pct = pctOf(gs.done, gs.goal);
    const goalTxt = `<span>Obiettivo <strong>${fmt(gs.goal)} h</strong></span>`;
    if (gs.remaining <= 0) note = `<span class="ok">${ICON.check} Obiettivo di ${fmt(gs.goal)} h raggiunto</span>`;
    else if (gs.state === 'past') note = `${goalTxt}<span>· fatte <strong>${fmt(gs.done)} h</strong></span>`;
    else note = `${goalTxt}<span>· ${missing(gs.remaining)}</span>`;
    planLine = `<p class="hero-sub">${plan.hours
      ? `<span class="c-sage">${ICON.cal}</span> Programmate nel calendario: <strong>${fmt(plan.hours)} h</strong>`
      : `Nessuna ora programmata · ${planLink}`}</p>`;
  } else {
    pct = pctOf(done.hours, plan.hours);
    if (plan.hours === 0) {
      note = `<span>Nessuna ora programmata.</span>${planLink}`;
    } else if (done.hours >= plan.hours) {
      const extra = done.hours - plan.hours;
      note = `<span>su <strong>${fmt(plan.hours)} h</strong> programmate</span>
        <span class="ok">${ICON.check} Programma raggiunto${extra > 0 ? ` (+${fmt(extra)} h)` : ''}</span>`;
    } else {
      note = `<span>su <strong>${fmt(plan.hours)} h</strong> programmate</span><span>· ${missing(plan.hours - done.hours)}</span>`;
    }
  }

  // Sezione dell'anno: con il pioniere regolare mostra obiettivo annuale e media mensile necessaria.
  let yearHTML;
  if (ygs) {
    const yNote = ygs.remaining > 0
      ? `<span>Obiettivo <strong>${fmt(ygs.goal)} h</strong>${ygs.fullYear ? '' : ` da ${L.MESI[ygs.first.m]}`}</span><span>· ${missing(ygs.remaining)}</span>
         ${ygs.state !== 'past' && ygs.remainingMonths ? `<span class="per-month">Per arrivarci: ${ygs.remainingMonths === 1
           ? `<strong>${fmt(ygs.remaining)} h</strong> entro fine ${L.MESI[yi.months[11].m]}`
           : `<strong>${fmt(ygs.perMonth)} h al mese</strong> nei ${ygs.remainingMonths} mesi rimanenti`}</span>` : ''}`
      : `<span class="ok">${ICON.check} Obiettivo annuale di ${fmt(ygs.goal)} h raggiunto</span>`;
    yearHTML = `
      <article class="card hero year-goal">
        <div class="hero-top"><span class="label label-terra">${ICON.clock} Ore svolte</span>${badgeHTML(ygs)}</div>
        <div class="hero-value"><span class="stat-value c-terra" id="home-year-hours">${fmt(yDone.hours)}<small>h</small></span><span class="unit">nell'anno</span></div>
        ${ldcLine(yDone.ldc, true)}
        <div class="progress">${paceMark(ygs)}<div class="progress-fill" style="width:${pctOf(ygs.done, ygs.goal)}%"></div></div>
        <p class="hero-note">${yNote}</p>
      </article>
      <article class="card stat-row"><span class="label">${ICON.book} Studi biblici nell'anno</span>
        <span class="stat-value" id="home-year-studies">${yDone.studies}</span></article>`;
  } else {
    yearHTML = `
      <div class="grid-2 tight">
        <article class="card stat"><span class="label label-terra">${ICON.clock} Ore svolte</span>
          <span class="stat-value c-terra" id="home-year-hours">${fmt(yDone.hours)}<small>h</small></span>
          <span class="stat-sub">nell'anno${yDone.ldc ? ` · +${fmt(yDone.ldc)} h LDC` : ''}</span></article>
        <article class="card stat"><span class="label">${ICON.book} Studi biblici</span>
          <span class="stat-value" id="home-year-studies">${yDone.studies}</span><span class="stat-sub">nell'anno</span></article>
      </div>`;
  }

  const list = L.sortActivities(S.activities.filter((a) => a.date >= mb.start && a.date <= mb.end));
  const items = list.map((a) => {
    const p = L.parseYmd(a.date);
    return `<li><button class="activity" type="button" data-action="edit-activity" data-id="${a.id}" aria-label="Modifica attività di ${L.fmtDateLong(a.date)}">
        <span class="act-date"><span class="d">${p.d}</span><span class="w">${L.GIORNI_ABBR[L.dowMon(p.y, p.m, p.d)]}</span></span>
        <span class="act-main">${a.hours === 0 && a.ldc
          ? `<span class="act-hours">${fmt(a.ldc)} h di abbuono LDC</span><span class="act-studies">${studiesText(a.studies)}</span>`
          : `<span class="act-hours">${hoursText(a.hours)}</span><span class="act-studies">${studiesText(a.studies)}${a.ldc ? ` · +${fmt(a.ldc)} h LDC` : ''}</span>`}</span>
        ${ICON.chev}
      </button></li>`;
  }).join('');

  const yearSpan = S.settings.yearMode === 'service' ? 'settembre – agosto' : 'gennaio – dicembre';
  views.home.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <img class="brand-mark" src="icons/icon.svg" alt="" width="42" height="42">
        <div><h1>Il mio programma</h1><p class="today-line">${L.cap(L.fmtDateLong(L.todayYmd()))}</p></div>
      </div>
      <button class="icon-btn" type="button" data-action="open-settings" aria-label="Impostazioni e backup">${ICON.sliders}</button>
    </header>
    ${bannersHTML()}
    ${monthNav()}
    <article class="card hero">
      <div class="hero-top"><span class="label label-terra">${ICON.clock} Ore svolte</span><span id="home-badge">${badgeHTML(gs)}</span></div>
      <div class="hero-value"><span class="big" id="home-hours">${fmt(done.hours)}</span><span class="unit">${done.hours === 1 ? 'ora' : 'ore'} a ${L.MESI[m]}</span></div>
      ${ldcLine(done.ldc, Boolean(gs))}
      <div class="progress" role="progressbar" aria-label="${gs ? "Ore svolte rispetto all'obiettivo" : 'Ore svolte rispetto al programma'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
        ${paceMark(gs)}<div class="progress-fill" style="width:${pct}%"></div></div>
      <p class="hero-note">${note}</p>
      ${planLine}
      <button class="svc-chip" type="button" data-action="open-service" aria-label="Il mio servizio: ${svc.nome}, ${svc.breve}. Cambia">
        ${ICON.target}<span><strong>${svc.nome}</strong> · ${svc.breve}</span>${ICON.caret}</button>
    </article>
    <div class="grid-2">
      <article class="card stat"><span class="label">${ICON.book} Studi biblici</span>
        <span class="stat-value" id="home-studies">${done.studies}</span><span class="stat-sub">nel mese</span></article>
      <article class="card stat"><span class="label label-sage">${ICON.cal} Programmate</span>
        <span class="stat-value c-sage" id="home-planned">${fmt(plan.hours)}<small>h</small></span>
        <span class="stat-sub">${plan.days ? `${plan.days} ${plan.days === 1 ? 'giorno' : 'giorni'} nel mese` : 'nel mese'}</span></article>
    </div>
    <h2 class="section-title">${yi.label}<span class="aside">${yearSpan}</span></h2>
    ${yearHTML}
    <h2 class="section-title">Attività di ${L.MESI[m]}<span class="aside">${list.length ? `${list.length} ${list.length === 1 ? 'registrazione' : 'registrazioni'}` : ''}</span></h2>
    ${list.length
      ? `<ul class="activity-list">${items}</ul>`
      : `<div class="empty"><strong>Nessuna attività</strong>Tocca «Registra attività» per aggiungere le ore svolte a ${L.MESI[m]}.</div>`}
  `;
}

// ---------- Calendario ----------
function renderCalendar() {
  const { y, m } = ui;
  const mb = L.monthBounds(y, m);
  const plan = L.sumPlan(S.plan, mb.start, mb.end);
  const first = L.dowMon(y, m, 1);
  const n = L.daysInMonth(y, m);
  const today = L.todayYmd();
  const doneDates = new Set();
  for (const a of S.activities) if (a.date >= mb.start && a.date <= mb.end) doneDates.add(a.date);

  let cells = '';
  for (let i = 0; i < first; i++) cells += '<span class="cal-cell blank" aria-hidden="true"></span>';
  let idx = 0;
  for (let d = 1; d <= n; d++) {
    const k = L.ymd(y, m, d);
    const h = S.plan[k] || 0;
    const done = doneDates.has(k);
    const cls = ['cal-cell'];
    if (h) cls.push('has-plan');
    if (k === today) cls.push('is-today');
    const aria = `${d} ${L.MESI[m]}${h ? `, ${fmt(h)} ore programmate` : ''}${done ? ', attività registrata' : ''}`;
    cells += `<button type="button" class="${cls.join(' ')}" data-action="open-day" data-date="${k}" aria-label="${aria}">
      <span class="cal-d">${d}</span>${h ? `<span class="cal-h${ui.animatePlan ? ' pop' : ''}" style="--i:${idx++}">${fmt(h)}<small>h</small></span>` : ''}${done ? '<span class="cal-dot"></span>' : ''}</button>`;
  }
  ui.animatePlan = false;
  const goal = L.monthGoal(S.service, y, m);

  const wTotal = S.weekly.reduce((s, v) => s + v, 0);
  const weeklyBody = wTotal > 0
    ? `<div class="week-chips">${S.weekly.map((h, i) => `<div class="wchip${h ? ' on' : ''}"><span>${L.GIORNI_ABBR[i]}</span><strong>${h ? fmt(h) : '–'}</strong></div>`).join('')}</div>
       <div class="btn-row">
         <button class="btn btn-secondary" type="button" data-action="edit-weekly">Modifica</button>
         <button class="btn btn-primary" type="button" data-action="apply-weekly">Applica al mese</button>
       </div>`
    : `<p class="muted">Imposta le ore di ogni giorno della settimana: con «Applica al mese» il calendario si compila da solo.</p>
       <button class="btn btn-primary btn-block" type="button" data-action="edit-weekly">Crea il programma</button>`;

  views.calendar.innerHTML = `
    <header class="topbar"><div><h1>Calendario</h1><p class="today-line">Pianificazione delle ore</p></div></header>
    ${monthNav()}
    <article class="card plan-summary">
      <div><span class="label label-sage">${ICON.cal} Ore programmate</span>
        <div class="stat-value c-sage" id="cal-total">${fmt(plan.hours)}<small>h</small></div>
        <span class="stat-sub">totale di ${L.MESI[m]}</span></div>
      <div class="side"><div class="stat-value" id="cal-days">${plan.days}</div><span class="stat-sub">${plan.days === 1 ? 'giorno' : 'giorni'}</span></div>
      ${goal ? `<p class="plan-goal" id="cal-goal">${ICON.target}<span>Obiettivo del mese <strong>${fmt(goal)} h</strong> · ${plan.hours >= goal
        ? 'il programma basta'
        : `da pianificare ancora <strong>${fmt(goal - plan.hours)} h</strong>`}</span></p>` : ''}
    </article>
    <article class="card cal">
      <div class="cal-week" aria-hidden="true">${L.GIORNI_INIZIALI.map((g) => `<span>${g}</span>`).join('')}</div>
      <div class="cal-grid" id="cal-grid">${cells}</div>
      <div class="legend"><span><i class="sw sw-plan"></i>Ore programmate</span><span><i class="sw sw-done"></i>Attività registrata</span></div>
    </article>
    <article class="card weekly">
      <div class="weekly-head"><h2>Programma settimanale</h2>${wTotal > 0 ? `<span>${fmt(wTotal)} h a settimana</span>` : ''}</div>
      ${weeklyBody}
    </article>
  `;
}

// ---------- Riepiloghi ----------
function renderStats() {
  const a = ui.statsAnchor;
  const mode = S.settings.yearMode;
  const yi = L.yearInfo(a.y, a.m, mode);
  const done = L.sumActivities(S.activities, yi.start, yi.end);
  const plan = L.sumPlan(S.plan, yi.start, yi.end);
  // Percentuale sul programma: solo nei mesi che hanno ore pianificate.
  let doneInPlanned = 0;
  for (const { y, m } of yi.months) {
    const mb = L.monthBounds(y, m);
    if (L.sumPlan(S.plan, mb.start, mb.end).hours > 0) doneInPlanned += L.sumActivities(S.activities, mb.start, mb.end).hours;
  }
  const pct = plan.hours ? (doneInPlanned / plan.hours) * 100 : 0;
  const ygs = L.yearGoalStatus(S.activities, S.service, yi, L.todayYmd());
  const nowD = new Date();
  const curKey = L.monthKey(nowD.getFullYear(), nowD.getMonth());
  const dash = '<span class="zero">–</span>';

  const rows = yi.months.map(({ y, m }) => {
    const mb = L.monthBounds(y, m);
    const d = L.sumActivities(S.activities, mb.start, mb.end);
    const p = L.sumPlan(S.plan, mb.start, mb.end);
    const showYear = mode === 'service' && (m === 0 || m === 8);
    const w = p.hours ? Math.min(100, (d.hours / p.hours) * 100) : 0;
    return `<button type="button" class="mrow${L.monthKey(y, m) === curKey ? ' current' : ''}" data-action="open-month" data-y="${y}" data-m="${m}"
        aria-label="${L.cap(L.MESI[m])} ${y}: ${fmt(d.hours)} ore svolte, ${fmt(p.hours)} programmate, ${studiesText(d.studies)}">
      <span class="mname">${L.cap(L.MESI[m])}${showYear ? `<small>${y}</small>` : ''}</span>
      ${d.hours || d.ldc ? `<span class="n-done">${fmt(d.hours)}${d.ldc ? `<small class="n-ldc">+${fmt(d.ldc)} LDC</small>` : ''}</span>` : dash}
      ${p.hours ? `<span class="n-plan">${fmt(p.hours)}</span>` : dash}
      ${d.studies ? `<span class="n-st">${d.studies}</span>` : dash}
      ${p.hours ? `<span class="mbar"><i style="width:${w}%"></i></span>` : ''}
    </button>`;
  }).join('');

  views.stats.innerHTML = `
    <header class="topbar"><div><h1>Riepiloghi</h1><p class="today-line">Svolto e programmato, mese per mese</p></div></header>
    <div class="period-nav">
      <button class="nav-btn" type="button" data-action="year-prev" aria-label="Anno precedente">${ICON.chevL}</button>
      <div class="period-title"><span>${yi.short}</span></div>
      <button class="nav-btn" type="button" data-action="year-next" aria-label="Anno successivo">${ICON.chevR}</button>
    </div>
    <article class="card year-card">
      <span class="label">${yi.label}</span>
      <div class="trio">
        <div><span class="label label-terra">Ore svolte</span><div class="stat-value c-terra" id="stats-done">${fmt(done.hours)}<small>h</small></div></div>
        <div><span class="label label-sage">Programm.</span><div class="stat-value c-sage" id="stats-plan">${fmt(plan.hours)}<small>h</small></div></div>
        <div><span class="label">Studi</span><div class="stat-value" id="stats-studies">${done.studies}</div></div>
      </div>
      ${ygs
        ? `<div class="progress">${paceMark(ygs)}<div class="progress-fill" style="width:${pctOf(ygs.done, ygs.goal)}%"></div></div>
           <div class="goal-line" id="stats-goal"><span>${ICON.target} Obiettivo <strong>${fmt(ygs.goal)} h</strong>${ygs.fullYear ? '' : ` da ${L.MESI[ygs.first.m]}`}
           · ${fmt(ygs.done)} h fatte${done.ldc ? ' (LDC incluso)' : ''}</span>${badgeHTML(ygs)}</div>`
        : plan.hours ? `<div class="progress"><div class="progress-fill" style="width:${Math.min(100, pct)}%"></div></div>` : ''}
      ${plan.hours ? `<p class="hero-note" id="stats-plan-pct">Nei mesi pianificati hai svolto il <strong>${Math.round(pct)}%</strong> delle ore programmate.</p>` : ''}
      ${done.ldc ? ldcLine(done.ldc) : ''}
    </article>
    <div class="card mtable">
      <div class="mrow head"><span>Mese</span><span>Svolte</span><span>Progr.</span><span>Studi</span></div>
      ${rows}
      <div class="mrow total"><span class="mname">Totale</span><span class="n-done">${fmt(done.hours)}${done.ldc ? `<small class="n-ldc">+${fmt(done.ldc)} LDC</small>` : ''}</span><span class="n-plan">${fmt(plan.hours)}</span><span class="n-st">${done.studies}</span></div>
    </div>
    <p class="stats-note"><strong class="c-terra">Svolte</strong> = attività registrate · <strong class="c-sage">Programmate</strong> = calendario.${done.ldc ? '<br>+LDC = abbuono ore LDC, separato dalle ore di predicazione.' : ''}<br>Tocca un mese per vedere le sue attività.</p>
  `;
}

function render() {
  renderHome();
  renderCalendar();
  renderStats();
}

function setTab(tab) {
  ui.tab = tab;
  if (tab === 'stats') ui.statsAnchor = { y: ui.y, m: ui.m };
  for (const [k, v] of Object.entries(views)) v.classList.toggle('active', k === tab);
  $$('.tab').forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.body.classList.remove('tab-home', 'tab-calendar', 'tab-stats');
  document.body.classList.add(`tab-${tab}`);
  if (tab === 'stats') renderStats();
  window.scrollTo(0, 0);
}

function shiftMonth(delta) {
  const r = L.addMonths(ui.y, ui.m, delta);
  ui.y = r.y;
  ui.m = r.m;
  renderHome();
  renderCalendar();
}

// ---------- Fogli ----------
function openSheet(name, html) {
  ui.sheet = name;
  sheetBody.innerHTML = html;
  sheet.scrollTop = 0;
  document.body.classList.add('sheet-open');
  sheet.classList.add('open');
  backdrop.classList.add('open');
}

function closeSheet() {
  ui.sheet = null;
  ui.editingId = null;
  setTimeout(() => { if (!ui.sheet) sheetBody.innerHTML = ''; }, 380);
  sheet.classList.remove('open');
  backdrop.classList.remove('open');
  document.body.classList.remove('sheet-open');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function formError(msg) {
  const el = $('#form-error', sheetBody);
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function dateText(s) {
  const t = L.todayYmd();
  const p = L.parseYmd(s);
  let base = `${L.GIORNI[L.dowMon(p.y, p.m, p.d)]} ${p.d} ${L.MESI[p.m]}`;
  if (p.y !== new Date().getFullYear()) base += ` ${p.y}`;
  if (s === t) return `<span class="when">Oggi</span> · ${base}`;
  if (s === L.addDays(t, -1)) return `<span class="when">Ieri</span> · ${base}`;
  return L.cap(base);
}

function updateDateField(value) {
  const input = $('#act-date', sheetBody);
  if (!input) return;
  if (!L.isYmd(value)) value = input.dataset.last || L.todayYmd();
  input.value = value;
  input.dataset.last = value;
  $('#act-date-text', sheetBody).innerHTML = dateText(value);
  const t = L.todayYmd();
  $$('.chip[data-offset]', sheetBody).forEach((c) => c.classList.toggle('on', L.addDays(t, Number(c.dataset.offset)) === value));
}

function openActivitySheet(id) {
  const a = id ? S.activities.find((x) => x.id === id) : null;
  ui.editingId = a ? a.id : null;
  const date = a ? a.date : L.todayYmd();
  openSheet('activity', `
    <div class="sheet-head">
      <button class="btn-text" type="button" data-action="close-sheet">Annulla</button>
      <h2 id="sheet-title">${a ? 'Modifica attività' : 'Registra attività'}</h2><span></span>
    </div>
    <p class="sheet-intro">Ore e studi biblici effettivamente svolti.<br>Non cambia la pianificazione del calendario.</p>
    <div class="field">
      <span class="field-label">Data</span>
      <label class="date-field"><span id="act-date-text"></span>${ICON.cal}
        <input type="date" id="act-date" value="${date}" aria-label="Data dell'attività"></label>
      <div class="chips">
        <button type="button" class="chip" data-action="act-date" data-offset="0">Oggi</button>
        <button type="button" class="chip" data-action="act-date" data-offset="-1">Ieri</button>
      </div>
    </div>
    <div class="field">
      <span class="field-label">Ore svolte</span>
      ${stepperHTML('hours', a ? a.hours : 0, { label: 'ore svolte' })}
      <p class="hint">Mezz'ora alla volta con − e +, oppure tocca il numero per scegliere.</p>
    </div>
    <div class="field">
      <span class="field-label">Studi biblici</span>
      ${stepperHTML('studies', a ? a.studies : 0, { step: 1, max: L.MAX_STUDI, unit: 'studi', unitOne: 'studio', label: 'studi biblici' })}
    </div>
    <div class="field" id="ldc-field"${a && a.ldc ? '' : ' hidden'}>
      <span class="field-label">Abbuono ore LDC</span>
      ${stepperHTML('ldc', a ? a.ldc || 0 : 0, { label: 'ore di abbuono LDC' })}
      <p class="hint">Restano separate dalla predicazione, ma contano per l'obiettivo di ore.</p>
    </div>
    ${a && a.ldc ? '' : `<button type="button" class="chip chip-add" id="ldc-add" data-action="show-ldc">${ICON.house} Aggiungi abbuono ore LDC</button>`}
    <p class="form-error" id="form-error" hidden></p>
    <button class="btn btn-primary btn-block" type="button" data-action="save-activity">Salva</button>
    ${a ? '<button class="btn btn-quiet btn-block" type="button" data-action="delete-activity">Elimina attività</button>' : ''}
  `);
  updateDateField(date);
}

function saveActivity() {
  const date = $('#act-date', sheetBody).value;
  const hours = L.roundHalf(getStep('hours'));
  const studies = L.clampStudies(getStep('studies'));
  const ldc = L.roundHalf(getStep('ldc'));
  if (!L.isYmd(date)) return formError('Scegli una data valida.');
  if (hours === 0 && studies === 0 && ldc === 0) return formError('Inserisci le ore svolte, uno studio biblico o un abbuono LDC.');
  const wasEdit = Boolean(ui.editingId);
  if (wasEdit) {
    const a = S.activities.find((x) => x.id === ui.editingId);
    if (a) Object.assign(a, { date, hours, studies, ldc });
  } else {
    S.activities.push({ id: L.uid(), date, hours, studies, ldc, createdAt: new Date().toISOString() });
  }
  persist();
  const p = L.parseYmd(date);
  ui.y = p.y;
  ui.m = p.m;
  closeSheet();
  render();
  const parts = [];
  if (hours || !ldc) parts.push(hoursText(hours));
  if (studies) parts.push(studiesText(studies));
  if (ldc) parts.push(`${fmt(ldc)} h LDC`);
  toast(wasEdit ? 'Attività aggiornata' : `Salvato: ${parts.join(' · ')}`);
}

async function deleteActivity() {
  const id = ui.editingId;
  const a = S.activities.find((x) => x.id === id);
  if (!a) return;
  const ok = await ask({
    title: "Eliminare l'attività?",
    message: `${L.cap(L.fmtDateLong(a.date))}: ${hoursText(a.hours)}, ${studiesText(a.studies)}${a.ldc ? `, ${fmt(a.ldc)} h LDC` : ''}.`,
    buttons: [
      { label: 'Elimina', value: true, style: 'danger' },
      { label: 'Annulla', value: false, style: 'secondary' },
    ],
  });
  if (!ok) return;
  S.activities = S.activities.filter((x) => x.id !== id);
  persist();
  closeSheet();
  render();
  toast('Attività eliminata', { label: 'Annulla', fn: () => { S.activities.push(a); persist(); render(); } });
}

function openDaySheet(date) {
  const p = L.parseYmd(date);
  const dow = L.dowMon(p.y, p.m, p.d);
  const h = S.plan[date] || 0;
  const dayDone = L.sumActivities(S.activities, date, date);
  openSheet('day', `
    <div class="sheet-head">
      <button class="btn-text" type="button" data-action="close-sheet">Annulla</button>
      <h2 id="sheet-title">${L.cap(L.GIORNI[dow])} ${p.d} ${L.MESI[p.m]}</h2><span></span>
    </div>
    <p class="sheet-intro">Ore programmate per questo giorno${S.weekly[dow] ? `<br>Programma settimanale: ${fmt(S.weekly[dow])} h` : ''}</p>
    <div class="field">${stepperHTML('plan', h, { label: 'ore programmate' })}</div>
    ${dayDone.count ? `<div class="note-done">${ICON.check}<span>Svolte in questo giorno: <strong>${hoursText(dayDone.hours)}</strong>${dayDone.studies ? ` · ${studiesText(dayDone.studies)}` : ''}${dayDone.ldc ? ` · ${fmt(dayDone.ldc)} h LDC` : ''}</span></div>` : ''}
    <button class="btn btn-primary btn-block" type="button" data-action="save-day" data-date="${date}">Salva</button>
    ${h ? `<button class="btn btn-quiet btn-block" type="button" data-action="clear-day" data-date="${date}">Cancella le ore di questo giorno</button>` : ''}
  `);
}

function setDayPlan(date, hours) {
  const prev = S.plan[date] || 0;
  if (hours > 0) S.plan[date] = hours;
  else delete S.plan[date];
  persist();
  closeSheet();
  render();
  const p = L.parseYmd(date);
  if (hours > 0) toast(`${p.d} ${L.MESI[p.m]}: ${fmt(hours)} h programmate`);
  else if (prev > 0) {
    toast('Ore del giorno cancellate', { label: 'Annulla', fn: () => { S.plan[date] = prev; persist(); render(); } });
  }
}

function weeklyFromSheet() {
  return L.GIORNI.map((_, i) => L.roundHalf(getStep(`w${i}`)));
}

function openWeeklySheet() {
  const rows = L.GIORNI.map((g, i) => `
    <div class="week-row"><span class="week-day">${L.cap(g)}</span>
      ${stepperHTML(`w${i}`, S.weekly[i], { compact: true, unit: 'h', unitOne: 'h', label: `ore di ${g}` })}</div>`).join('');
  const total = S.weekly.reduce((s, v) => s + v, 0);
  openSheet('weekly', `
    <div class="sheet-head">
      <button class="btn-text" type="button" data-action="close-sheet">Annulla</button>
      <h2 id="sheet-title">Programma<br>settimanale</h2><span></span>
    </div>
    <p class="sheet-intro">Ore previste per ogni giorno della settimana.<br>Lascia 0 nei giorni senza attività.</p>
    <div class="week-list">${rows}</div>
    <div class="week-total"><span>Totale a settimana</span><strong id="week-total">${fmt(total)} h</strong></div>
    <button class="btn btn-primary btn-block" type="button" data-action="weekly-save-apply">Salva e applica a ${L.MESI[ui.m]} ${ui.y}</button>
    <button class="btn btn-secondary btn-block" type="button" data-action="weekly-save">Salva soltanto</button>
  `);
}

async function applyWeeklyFlow() {
  const { y, m } = ui;
  if (!S.weekly.some((v) => v > 0)) {
    toast('Imposta prima le ore del programma settimanale');
    openWeeklySheet();
    return;
  }
  const mb = L.monthBounds(y, m);
  const existing = L.sumPlan(S.plan, mb.start, mb.end);
  let mode = 'overwrite';
  if (existing.days > 0) {
    mode = await ask({
      title: 'Il mese è già pianificato',
      message: `${L.cap(L.MESI[m])} ${y} ha già ${daysText(existing.days)} (${fmt(existing.hours)} h). Vuoi sovrascriverli?`,
      buttons: [
        { label: 'Sovrascrivi tutto il mese', value: 'overwrite', style: 'primary' },
        { label: 'Compila solo i giorni vuoti', value: 'fill', style: 'secondary' },
        { label: 'Annulla', value: null, style: 'text' },
      ],
    });
    if (!mode) return;
  }
  const before = { ...S.plan };
  S.plan = L.applyWeekly(S.plan, S.weekly, y, m, mode).plan;
  persist();
  ui.animatePlan = true;
  if (ui.tab !== 'calendar') setTab('calendar');
  render();
  const after = L.sumPlan(S.plan, mb.start, mb.end);
  toast(`${L.cap(L.MESI[m])}: ${fmt(after.hours)} h programmate`, {
    label: 'Annulla',
    fn: () => { S.plan = before; persist(); render(); toast('Modifica annullata'); },
  });
}

function openServiceSheet() {
  const { y, m } = ui;
  const cur = L.serviceFor(S.service, y, m);
  const opts = Object.entries(L.SERVIZI).map(([k, s]) => `
    <button type="button" class="svc-option${k === cur ? ' on' : ''}" role="radio" aria-checked="${k === cur}" data-action="set-service" data-type="${k}">
      <span class="svc-radio" aria-hidden="true"></span>
      <span class="svc-text"><strong>${s.nome}</strong><small>${s.dettaglio}</small></span>
    </button>`).join('');
  openSheet('service', `
    <div class="sheet-head">
      <button class="btn-text" type="button" data-action="close-sheet">Annulla</button>
      <h2 id="sheet-title">Il mio servizio</h2><span></span>
    </div>
    <p class="sheet-intro">Vale da <strong>${L.MESI[m]} ${y}</strong> in poi, finché non lo cambi.<br>L'obiettivo di ore si imposta da solo.</p>
    <div class="svc-list" role="radiogroup" aria-label="Tipo di servizio">${opts}</div>
    <p class="hint">Se fai il pioniere ausiliario solo per un mese, scegli il mese nella Home, imposta «ausiliario» e nel mese dopo rimetti il servizio abituale.</p>
  `);
}

function setService(type) {
  const before = { ...S.service };
  const beforeMode = S.settings.yearMode;
  S.service = L.setServiceFrom(S.service, ui.y, ui.m, type);
  const s = L.SERVIZI[type];
  let msg = `${s.nome}${type.startsWith('aux') ? ` ${s.mese} h` : ''} da ${L.MESI[ui.m]}`;
  if (type === 'regolare' && S.settings.yearMode !== 'service') {
    S.settings.yearMode = 'service'; // le 600 ore si contano sull'anno di servizio
    msg += ' · anno di servizio attivo';
  }
  persist();
  closeSheet();
  render();
  toast(msg, { label: 'Annulla', fn: () => { S.service = before; S.settings.yearMode = beforeMode; persist(); render(); } });
}

function openSettingsSheet() {
  const cal = S.settings.yearMode !== 'service';
  const last = L.isYmd(S.settings.lastBackup) ? L.fmtDateMedium(S.settings.lastBackup) : 'mai';
  openSheet('settings', `
    <div class="sheet-head"><span></span><h2 id="sheet-title">Impostazioni</h2>
      <button class="btn-text" type="button" data-action="close-sheet">Fine</button></div>
    <section class="set-group">
      <h3>Totale annuale</h3>
      <div class="segmented" role="radiogroup" aria-label="Conteggio dell'anno">
        <button type="button" role="radio" aria-checked="${cal}" class="${cal ? 'on' : ''}" data-action="year-mode" data-mode="calendar">Anno solare<small>gennaio – dicembre</small></button>
        <button type="button" role="radio" aria-checked="${!cal}" class="${cal ? '' : 'on'}" data-action="year-mode" data-mode="service">Anno di servizio<small>settembre – agosto</small></button>
      </div>
    </section>
    <section class="set-group">
      <h3>Backup</h3>
      <p>I dati restano su questo iPhone anche chiudendo l'app o riavviando. Per sicurezza salva ogni tanto una copia in <strong>File</strong> o su <strong>iCloud Drive</strong>.</p>
      <p class="meta">Ultimo backup: <strong id="last-backup">${last}</strong></p>
      <button class="btn btn-primary btn-block" type="button" data-action="export">${ICON.save} Salva backup</button>
      <button class="btn btn-secondary btn-block" type="button" data-action="import">${ICON.restore} Ripristina da un backup</button>
    </section>
    ${isStandalone() ? '' : `
    <section class="set-group">
      <h3>Installa su iPhone</h3>
      <ol>
        <li>Apri questo indirizzo con <strong>Safari</strong>.</li>
        <li>Tocca ${ICON.share} <strong>Condividi</strong>.</li>
        <li>Scegli <strong>Aggiungi alla schermata Home</strong> e poi <strong>Aggiungi</strong>.</li>
      </ol>
    </section>`}
    <section class="set-group">
      <h3>Dati</h3>
      <p class="meta">${S.activities.length} ${S.activities.length === 1 ? 'attività registrata' : 'attività registrate'} · ${daysText(Object.keys(S.plan).length)}<br>
      Salvati solo su questo dispositivo · versione ${APP_VERSION}</p>
    </section>
  `);
}

// ---------- Backup ----------
async function exportBackup() {
  const json = JSON.stringify(L.backupPayload(S), null, 2);
  const name = `il-mio-programma-backup-${L.todayYmd()}.json`;
  let file = null;
  try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      markBackup();
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  markBackup();
}

function markBackup() {
  S.settings.lastBackup = L.todayYmd();
  persist();
  renderHome();
  const el = $('#last-backup', sheetBody);
  if (el) el.textContent = L.fmtDateMedium(S.settings.lastBackup);
  toast('Backup salvato');
}

async function importBackup(file) {
  let raw, next;
  try {
    raw = JSON.parse(await file.text());
    next = L.normalizeState(raw);
  } catch (e) {
    toast('Il file scelto non è un backup valido');
    return;
  }
  const when = typeof raw.exportedAt === 'string' && L.isYmd(raw.exportedAt.slice(0, 10)) ? ` del ${L.fmtDateMedium(raw.exportedAt.slice(0, 10))}` : '';
  const ok = await ask({
    title: 'Ripristinare il backup?',
    message: `Il backup${when} contiene ${next.activities.length} attività e ${daysText(Object.keys(next.plan).length)}. I dati attuali su questo dispositivo verranno sostituiti.`,
    buttons: [
      { label: 'Ripristina', value: true, style: 'primary' },
      { label: 'Annulla', value: false, style: 'secondary' },
    ],
  });
  if (!ok) return;
  try { localStorage.setItem(LS_RECOVERY, JSON.stringify(S)); } catch (e) { /* spazio pieno: si prosegue */ }
  next.settings.installHintDismissed = S.settings.installHintDismissed;
  next.settings.lastBackup = when ? raw.exportedAt.slice(0, 10) : L.todayYmd();
  S = next;
  await persist();
  closeSheet();
  render();
  toast('Backup ripristinato');
}

// ---------- Dialogo e avvisi ----------
function ask({ title, message, buttons }) {
  return new Promise((resolve) => {
    const cls = { primary: 'btn-primary', danger: 'btn-danger', secondary: 'btn-secondary', text: 'btn-text' };
    dialogEl.innerHTML = `
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-m">
        <h3 id="dlg-t">${title}</h3><p id="dlg-m">${message}</p>
        <div class="dialog-btns">${buttons.map((b, i) => `<button type="button" class="btn ${cls[b.style] || 'btn-secondary'}" data-i="${i}">${b.label}</button>`).join('')}</div>
      </div>`;
    dialogEl.classList.add('open');
    const cancelValue = buttons[buttons.length - 1].value;
    const finish = (v) => {
      dialogEl.classList.remove('open');
      dialogEl.onclick = null;
      document.removeEventListener('keydown', onKey);
      setTimeout(() => { if (!dialogEl.classList.contains('open')) dialogEl.innerHTML = ''; }, 250);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(cancelValue); };
    dialogEl.onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (b) finish(buttons[Number(b.dataset.i)].value);
      else if (e.target === dialogEl) finish(cancelValue);
    };
    document.addEventListener('keydown', onKey);
  });
}

let toastTimer = null;
function toast(msg, action) {
  toastEl.innerHTML = `<span>${msg}</span>${action ? `<button type="button" class="toast-btn">${action.label}</button>` : ''}`;
  if (action) {
    toastEl.querySelector('.toast-btn').onclick = () => { hideToast(); action.fn(); };
  }
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 7000 : 2600);
}
function hideToast() { toastEl.classList.remove('show'); }

// ---------- Eventi ----------
const actions = {
  'month-prev': () => shiftMonth(-1),
  'month-next': () => shiftMonth(1),
  'month-today': () => { const d = new Date(); ui.y = d.getFullYear(); ui.m = d.getMonth(); renderHome(); renderCalendar(); },
  'year-prev': () => { ui.statsAnchor = L.addMonths(ui.statsAnchor.y, ui.statsAnchor.m, -12); renderStats(); },
  'year-next': () => { ui.statsAnchor = L.addMonths(ui.statsAnchor.y, ui.statsAnchor.m, 12); renderStats(); },
  'go-calendar': () => setTab('calendar'),
  'open-month': (el) => { ui.y = Number(el.dataset.y); ui.m = Number(el.dataset.m); renderHome(); renderCalendar(); setTab('home'); },
  'new-activity': () => openActivitySheet(null),
  'edit-activity': (el) => openActivitySheet(el.dataset.id),
  'act-date': (el) => updateDateField(L.addDays(L.todayYmd(), Number(el.dataset.offset))),
  step: (el) => {
    const st = el.closest('.stepper');
    setStepper(st, Number(st.dataset.value) + Number(el.dataset.dir) * Number(st.dataset.step));
  },
  'save-activity': () => saveActivity(),
  'delete-activity': () => deleteActivity(),
  'open-day': (el) => openDaySheet(el.dataset.date),
  'save-day': (el) => setDayPlan(el.dataset.date, L.roundHalf(getStep('plan'))),
  'clear-day': (el) => setDayPlan(el.dataset.date, 0),
  'edit-weekly': () => openWeeklySheet(),
  'apply-weekly': () => applyWeeklyFlow(),
  'weekly-save': () => { S.weekly = weeklyFromSheet(); persist(); closeSheet(); render(); toast('Programma settimanale salvato'); },
  'weekly-save-apply': () => { S.weekly = weeklyFromSheet(); persist(); closeSheet(); render(); applyWeeklyFlow(); },
  'open-settings': () => openSettingsSheet(),
  'open-service': () => openServiceSheet(),
  'set-service': (el) => setService(el.dataset.type),
  'show-ldc': (el) => {
    $('#ldc-field', sheetBody).hidden = false;
    el.remove();
  },
  'close-sheet': () => closeSheet(),
  'year-mode': (el) => {
    S.settings.yearMode = el.dataset.mode === 'service' ? 'service' : 'calendar';
    persist();
    render();
    $$('.segmented button', sheetBody).forEach((b) => {
      const on = b.dataset.mode === S.settings.yearMode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
  },
  export: () => exportBackup(),
  import: () => fileInput.click(),
  'dismiss-install': () => { S.settings.installHintDismissed = true; persist(); renderHome(); },
  'snooze-backup': () => { S.settings.backupSnooze = L.todayYmd(); persist(); renderHome(); },
};

document.addEventListener('click', (e) => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) { setTab(tabBtn.dataset.tab); return; }
  const el = e.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el, e);
});

// Su computer, un clic sul campo data/mese apre subito il selettore.
document.addEventListener('click', (e) => {
  const inp = e.target.closest('input[type="date"], input[type="month"]');
  if (inp && typeof inp.showPicker === 'function' && window.matchMedia('(pointer: fine)').matches) {
    try { inp.showPicker(); } catch (err) { /* non supportato */ }
  }
}, true);

function onInputChange(e) {
  const t = e.target;
  if (t.matches('[data-input="month"]')) {
    const [yy, mm] = (t.value || '').split('-').map(Number);
    if (yy && mm && (yy !== ui.y || mm - 1 !== ui.m)) { ui.y = yy; ui.m = mm - 1; renderHome(); renderCalendar(); }
  } else if (t.matches('.step-select')) {
    setStepper(t.closest('.stepper'), Number(t.value));
  } else if (t.id === 'act-date') {
    updateDateField(t.value);
  }
}
document.addEventListener('change', onInputChange);
document.addEventListener('input', (e) => { if (e.target.id === 'act-date') updateDateField(e.target.value); });

sheetBody.addEventListener('stepchange', () => {
  const tot = $('#week-total', sheetBody);
  if (tot) tot.textContent = `${fmt(weeklyFromSheet().reduce((s, v) => s + v, 0))} h`;
  const err = $('#form-error', sheetBody);
  if (err) err.hidden = true;
});

backdrop.addEventListener('click', closeSheet);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.sheet && !dialogEl.classList.contains('open')) closeSheet();
});

fileInput.addEventListener('change', () => {
  const f = fileInput.files && fileInput.files[0];
  fileInput.value = '';
  if (f) importBackup(f);
});

// Scorrimento a destra/sinistra sul calendario per cambiare mese
let swipe = null;
document.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1 || !e.target.closest('#cal-grid')) return;
  swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!swipe) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, dt = Date.now() - swipe.t;
  swipe = null;
  if (Math.abs(dx) > 60 && Math.abs(dy) < 45 && dt < 700) shiftMonth(dx < 0 ? 1 : -1);
}, { passive: true });

// Se l'app è aperta in due schede, restano allineate
window.addEventListener('storage', (e) => {
  if (e.key !== LS_KEY || !e.newValue) return;
  try { S = L.normalizeState(JSON.parse(e.newValue)); render(); } catch (err) { /* ignora */ }
});

// Al ritorno in primo piano aggiorna "oggi"
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !ui.sheet) render();
});

// ---------- Service worker (offline) ----------
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch((e) => console.warn('Service worker non registrato', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    toast('È disponibile una nuova versione', { label: 'Aggiorna', fn: () => location.reload() });
  });
}

// ---------- Avvio ----------
async function init() {
  try {
    const raw = await loadState();
    if (raw) {
      try {
        S = L.normalizeState(raw);
      } catch (e) {
        try { localStorage.setItem(LS_RECOVERY, JSON.stringify(raw)); } catch (err) { /* ignora */ }
        console.error('Dati salvati non leggibili', e);
      }
    }
  } catch (e) {
    console.error(e);
  }
  render();
  setTab('home');
  requestPersistence();
  registerServiceWorker();
}

init();

// Per i test automatici
window.__app = { get state() { return S; }, ui, L };
