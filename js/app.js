// Il mio programma — interfaccia
import * as L from './logic.js';
import { loadState, saveState, requestPersistence, LS_KEY, LS_RECOVERY } from './storage.js';

const APP_VERSION = '2.0.0';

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
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8.6v6.8M8.6 12h6.8"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h4L19 9l-4-4L5 15v4zM13.5 6.5l4 4"/></svg>',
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

const fmt = L.fmtNum;   // ore della pianificazione (mezz'ore)
const dur = L.fmtDur;   // minuti delle attività: "2 h 35 min"
const daysText = (n) => `${n} ${n === 1 ? 'giorno pianificato' : 'giorni pianificati'}`;
const studiesText = (n) => (n === 0 ? 'nessuno studio' : `${n} ${n === 1 ? 'studio biblico' : 'studi biblici'}`);
const isCurrentMonth = (y, m) => { const d = new Date(); return d.getFullYear() === y && d.getMonth() === m; };
const pctOf = (a, b) => (b > 0 ? Math.min(100, (a / b) * 100) : 0);
const missing = (min) => `${min === 60 ? 'manca' : 'mancano'} <strong>${dur(min)}</strong>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ledger = () => L.buildLedger(S.activities, L.todayYmd(), S.settings.carryMinutes);
const goals = () => S.settings.customGoals;
const nextMonthName = (y, m) => L.MESI[L.addMonths(y, m, 1).m];
const prevMonthName = (y, m) => L.MESI[L.addMonths(y, m, -1).m];

/** Numero grande di una card: 26 h 35 min (i minuti solo se ci sono). */
function durHTML(min) {
  const v = Math.max(0, Math.round(min || 0));
  const h = Math.floor(v / 60), mm = v % 60;
  if (!h && mm) return `${mm}<small>min</small>`;
  return `${h}<small>h</small>${mm ? ` ${mm}<small>min</small>` : ''}`;
}
const durCls = (min) => (min % 60 && min >= 60 ? ' has-min' : '');
/** Per le tabelle: 26 oppure 26:35 */
const hm = (min) => (min % 60 ? `${Math.floor(min / 60)}<small>:${L.pad(min % 60)}</small>` : String(min / 60));

/** Tipi di abbuono in breve: "LDC", oppure "2 tipi". */
function creditKinds(byType) {
  const k = Object.keys(byType).filter((t) => byType[t] > 0);
  if (!k.length) return '';
  return k.length === 1 ? (L.ABBUONI[k[0]] || L.ABBUONI.altro).nome : `${k.length} tipi`;
}

/** Scritta "in ritardo / in anticipo" (rosso / verde) a partire dallo stato dell'obiettivo. */
function badgeHTML(st) {
  if (!st || st.state === 'future') return '';
  const d = st.diff, a = dur(d);
  if (st.state === 'past') {
    if (d < 0) return `<span class="badge late">Obiettivo mancato di ${a}</span>`;
    return `<span class="badge early">${d > 0 ? `Obiettivo superato di ${a}` : 'Obiettivo raggiunto'}</span>`;
  }
  if (d < 0) return `<span class="badge late">Sei in ritardo di ${a}</span>`;
  if (d > 0) return `<span class="badge early">Sei in anticipo di ${a}</span>`;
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
  const { step = 0.5, max = L.MAX_ORE_GIORNO, unit = 'ore', unitOne = 'ora', label = '', compact = false, half = false, link = '' } = opts;
  let options = '';
  for (let i = 0; i <= Math.round(max / step); i++) {
    const v = i * step;
    options += `<option value="${v}"${v === value ? ' selected' : ''}>${fmt(v)}</option>`;
  }
  return `
    <div class="stepper${compact ? ' compact' : ''}${half ? ' half' : ''}${value === 0 ? ' is-zero' : ''}" data-name="${name}" data-value="${value}"
         data-step="${step}" data-max="${max}" data-unit="${unit}" data-unit-one="${unitOne}"${link ? ` data-link="${link}"` : ''}>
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

/** Campo durata: due stepper affiancati, ore (0–24) e minuti (0–55, di 5 in 5) collegati. */
function durField(name, min, label) {
  const v = L.roundMin(min);
  return `<div class="dur-row">
      ${stepperHTML(`${name}H`, Math.floor(v / 60), { step: 1, max: 24, unit: 'ore', unitOne: 'ora', label: `ore di ${label}`, half: true })}
      ${stepperHTML(`${name}M`, v % 60, { step: 5, max: 55, unit: 'min', unitOne: 'min', label: `minuti di ${label}`, half: true, link: `${name}H` })}
    </div>`;
}
const getDur = (name) => getStep(`${name}H`) * 60 + getStep(`${name}M`);

/** I minuti passano alle ore (55 + 5 → 1 h 0 min) e a 24 h i minuti restano a 0. */
function refreshLinked() {
  $$('.stepper[data-link]', sheetBody).forEach((mn) => {
    const hr = $(`.stepper[data-name="${mn.dataset.link}"]`, sheetBody);
    if (!hr) return;
    const hv = Number(hr.dataset.value), hmax = Number(hr.dataset.max), v = Number(mn.dataset.value);
    if (hv >= hmax && v > 0) { setStepper(mn, 0); return; }
    const [minus, plus] = mn.querySelectorAll('.step-btn');
    minus.disabled = v <= 0 && hv <= 0;
    plus.disabled = hv >= hmax;
  });
}

function stepBy(st, dir) {
  const stepv = Number(st.dataset.step), max = Number(st.dataset.max);
  let v = Number(st.dataset.value) + dir * stepv;
  const hr = st.dataset.link && $(`.stepper[data-name="${st.dataset.link}"]`, sheetBody);
  if (hr) {
    const hv = Number(hr.dataset.value), hmax = Number(hr.dataset.max);
    if (v > max && hv < hmax) { v = 0; setStepper(hr, hv + 1); }
    else if (v < 0 && hv > 0) { v = max; setStepper(hr, hv - 1); }
  }
  setStepper(st, v);
}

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

/** Numero grande della prima card: "26 ore a dicembre" oppure "26 h 35 min a dicembre". */
function heroValue(min, m) {
  const v = Math.max(0, min), h = Math.floor(v / 60), mm = v % 60;
  if (!mm) return `<span class="big" id="home-hours">${h}</span><span class="unit">${h === 1 ? 'ora' : 'ore'} a ${L.MESI[m]}</span>`;
  if (!h) return `<span class="big" id="home-hours">${mm}</span><span class="unit">min a ${L.MESI[m]}</span>`;
  return `<span class="big" id="home-hours">${h}</span><span class="unit">h</span><span class="big big-min">${mm}</span><span class="unit">min a ${L.MESI[m]}</span>`;
}

/** Card «Abbuono» (stessa forma delle altre card piccole). */
function creditCard(credit, byType, when, countsForGoal, id) {
  const kinds = creditKinds(byType);
  const sub = credit ? `${kinds}${countsForGoal ? ' · vale per l\'obiettivo' : ''}` : `nessuno ${when}`;
  return `<article class="card stat"><span class="label label-taupe">${ICON.plus} Abbuono</span>
    <span class="stat-value c-taupe${durCls(credit)}" id="${id}">${durHTML(credit)}</span><span class="stat-sub">${sub}</span></article>`;
}

/** Card «Per il rapporto»: ore intere del mese e minuti che passano al mese dopo. */
function reportCard(r, y, m) {
  const next = nextMonthName(y, m);
  let value, sub;
  if (!S.settings.carryMinutes) {
    value = durHTML(r.minutes);
    sub = 'riporto dei minuti spento';
  } else if (r.closed) {
    value = durHTML(r.minutes);
    sub = r.carryOut ? `${r.carryOut} min passati a ${next}` : 'ore intere';
  } else {
    value = durHTML(Math.floor(r.minutes / 60) * 60);
    const rest = r.minutes % 60;
    sub = rest ? `${rest} min andranno a ${next}` : 'ore intere';
  }
  return `<article class="card stat"><span class="label">${ICON.doc} Rapporto</span>
    <span class="stat-value" id="home-report">${value}</span><span class="stat-sub">${sub}</span></article>`;
}

function renderHome() {
  const { y, m } = ui;
  const mb = L.monthBounds(y, m);
  const today = L.todayYmd();
  const lg = ledger();
  const r = L.ledgerMonth(lg, y, m);
  const plan = L.sumPlan(S.plan, mb.start, mb.end);
  const yi = L.yearInfo(y, m, S.settings.yearMode);
  const yDone = L.ledgerSum(lg, yi.months);
  const yPlan = L.sumPlan(S.plan, yi.start, yi.end);
  const svcType = L.serviceFor(S.service, y, m);
  const svc = L.serviceText(svcType, goals());
  const gs = L.monthGoalStatus(lg, S.service, goals(), y, m, today);
  const ygs = L.yearGoalStatus(lg, S.service, goals(), yi, today);
  const planMin = plan.hours * 60;

  // Barra e note: con un obiettivo si confronta con l'obiettivo, altrimenti con le ore programmate.
  let pct, note, planLine = '';
  const planLink = '<button class="link" type="button" data-action="go-calendar">Pianifica il mese</button>';
  if (gs) {
    pct = pctOf(gs.done, gs.goal);
    const goalTxt = `<span>Obiettivo <strong>${dur(gs.goal)}</strong></span>`;
    if (gs.remaining <= 0) note = `<span class="ok">${ICON.check} Obiettivo di ${dur(gs.goal)} raggiunto</span>`;
    else if (gs.state === 'past') note = `${goalTxt}<span>· fatte <strong>${dur(gs.done)}</strong></span>`;
    else note = `${goalTxt}<span>· ${missing(gs.remaining)}</span>`;
    planLine = `<p class="hero-sub">${plan.hours
      ? `<span class="c-sage">${ICON.cal}</span> Programmate nel calendario: <strong>${fmt(plan.hours)} h</strong>`
      : `Nessuna ora programmata · ${planLink}`}</p>`;
  } else {
    pct = pctOf(r.minutes, planMin);
    if (plan.hours === 0) {
      note = `<span>Nessuna ora programmata.</span>${planLink}`;
    } else if (r.minutes >= planMin) {
      const extra = r.minutes - planMin;
      note = `<span>su <strong>${fmt(plan.hours)} h</strong> programmate</span>
        <span class="ok">${ICON.check} Programma raggiunto${extra > 0 ? ` (+${dur(extra)})` : ''}</span>`;
    } else {
      note = `<span>su <strong>${fmt(plan.hours)} h</strong> programmate</span><span>· ${missing(planMin - r.minutes)}</span>`;
    }
  }

  // Sezione dell'anno: con un servizio annuale mostra obiettivo annuale e ore al mese necessarie.
  let yearHTML;
  if (ygs) {
    const yNote = ygs.remaining > 0
      ? `<span>Obiettivo <strong>${dur(ygs.goal)}</strong>${ygs.fullYear ? '' : ` da ${L.MESI[ygs.first.m]}`}</span><span>· ${missing(ygs.remaining)}</span>
         ${ygs.state !== 'past' && ygs.remainingMonths ? `<span class="per-month">Per arrivarci: ${ygs.remainingMonths === 1
           ? `<strong>${dur(ygs.remaining)}</strong> entro fine ${L.MESI[yi.months[11].m]}`
           : `<strong>${dur(ygs.perMonth)} al mese</strong> nei ${ygs.remainingMonths} mesi rimanenti`}</span>` : ''}`
      : `<span class="ok">${ICON.check} Obiettivo annuale di ${dur(ygs.goal)} raggiunto</span>`;
    yearHTML = `
      <article class="card hero year-goal">
        <div class="hero-top"><span class="label label-terra">${ICON.clock} Ore svolte</span>${badgeHTML(ygs)}</div>
        <div class="hero-value"><span class="stat-value c-terra${durCls(yDone.minutes)}" id="home-year-hours">${durHTML(yDone.minutes)}</span><span class="unit">nell'anno</span></div>
        <div class="progress">${paceMark(ygs)}<div class="progress-fill" style="width:${pctOf(ygs.done, ygs.goal)}%"></div></div>
        <p class="hero-note">${yNote}</p>
      </article>
      <div class="grid-2">
        <article class="card stat"><span class="label">${ICON.book} Studi biblici</span>
          <span class="stat-value" id="home-year-studies">${yDone.studies}</span><span class="stat-sub">nell'anno</span></article>
        ${creditCard(yDone.credit, yDone.creditByType, "nell'anno", true, 'home-year-credit')}
      </div>`;
  } else {
    yearHTML = `
      <div class="grid-2 tight">
        <article class="card stat"><span class="label label-terra">${ICON.clock} Ore svolte</span>
          <span class="stat-value c-terra${durCls(yDone.minutes)}" id="home-year-hours">${durHTML(yDone.minutes)}</span>
          <span class="stat-sub">nell'anno</span></article>
        <article class="card stat"><span class="label">${ICON.book} Studi biblici</span>
          <span class="stat-value" id="home-year-studies">${yDone.studies}</span><span class="stat-sub">nell'anno</span></article>
        ${creditCard(yDone.credit, yDone.creditByType, "nell'anno", false, 'home-year-credit')}
        <article class="card stat"><span class="label label-sage">${ICON.cal} Programmate</span>
          <span class="stat-value c-sage" id="home-year-planned">${fmt(yPlan.hours)}<small>h</small></span><span class="stat-sub">nell'anno</span></article>
      </div>`;
  }

  const list = L.sortActivities(S.activities.filter((a) => a.date >= mb.start && a.date <= mb.end));
  const items = list.map((a) => {
    const p = L.parseYmd(a.date);
    const ab = L.ABBUONI[a.creditType] || L.ABBUONI.altro;
    let title, sub;
    if (a.minutes) {
      title = dur(a.minutes);
      sub = `${studiesText(a.studies)}${a.credit ? ` · +${dur(a.credit)} ${ab.nome}` : ''}`;
    } else if (a.credit) {
      title = `${dur(a.credit)} di abbuono`;
      sub = `${ab.lungo}${a.studies ? ` · ${studiesText(a.studies)}` : ''}`;
    } else {
      title = studiesText(a.studies);
      sub = 'senza ore';
    }
    return `<li><button class="activity" type="button" data-action="edit-activity" data-id="${a.id}" aria-label="Modifica attività di ${L.fmtDateLong(a.date)}">
        <span class="act-date"><span class="d">${p.d}</span><span class="w">${L.GIORNI_ABBR[L.dowMon(p.y, p.m, p.d)]}</span></span>
        <span class="act-main"><span class="act-hours">${title}</span><span class="act-studies">${sub}</span>${a.note ? `<span class="act-note">${esc(a.note)}</span>` : ''}</span>
        ${ICON.chev}
      </button></li>`;
  }).join('');
  // Riporto dei minuti: riga sul 1° giorno del mese (non modificabile)
  const carryRow = r.carryIn ? `<li><div class="activity carry" id="carry-row">
      <span class="act-date"><span class="d">1</span><span class="w">${L.GIORNI_ABBR[L.dowMon(y, m, 1)]}</span></span>
      <span class="act-main"><span class="act-hours">${dur(r.carryIn)}</span><span class="act-studies">Riporto da ${prevMonthName(y, m)}</span></span>
    </div></li>` : '';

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
      <div class="hero-value">${heroValue(r.minutes, m)}</div>
      <div class="progress" role="progressbar" aria-label="${gs ? "Ore svolte rispetto all'obiettivo" : 'Ore svolte rispetto al programma'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
        ${paceMark(gs)}<div class="progress-fill" style="width:${pct}%"></div></div>
      <p class="hero-note">${note}</p>
      ${planLine}
      <button class="svc-chip" type="button" data-action="open-service" aria-label="Il mio servizio: ${svc.nome}, ${svc.breve}. Cambia">
        ${ICON.target}<span><strong>${svc.nome}</strong> · ${svc.breve}</span>${ICON.caret}</button>
    </article>
    <div class="grid-2">
      <article class="card stat"><span class="label">${ICON.book} Studi biblici</span>
        <span class="stat-value" id="home-studies">${r.studies}</span><span class="stat-sub">nel mese</span></article>
      <article class="card stat"><span class="label label-sage">${ICON.cal} Programmate</span>
        <span class="stat-value c-sage" id="home-planned">${fmt(plan.hours)}<small>h</small></span>
        <span class="stat-sub">${plan.days ? `${plan.days} ${plan.days === 1 ? 'giorno' : 'giorni'} nel mese` : 'nel mese'}</span></article>
      ${creditCard(r.credit, r.creditByType, 'nel mese', Boolean(gs), 'home-credit')}
      ${reportCard(r, y, m)}
    </div>
    <h2 class="section-title">${yi.label}<span class="aside">${yearSpan}</span></h2>
    ${yearHTML}
    <h2 class="section-title">Attività di ${L.MESI[m]}<span class="aside">${list.length ? `${list.length} ${list.length === 1 ? 'registrazione' : 'registrazioni'}` : ''}</span></h2>
    ${list.length || carryRow
      ? `<ul class="activity-list">${items}${carryRow}</ul>`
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
  const goal = L.monthGoal(S.service, goals(), y, m);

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
  const lg = ledger();
  const done = L.ledgerSum(lg, yi.months);
  const plan = L.sumPlan(S.plan, yi.start, yi.end);
  // Percentuale sul programma: solo nei mesi che hanno ore pianificate.
  let doneInPlanned = 0;
  for (const { y, m } of yi.months) {
    const mb = L.monthBounds(y, m);
    if (L.sumPlan(S.plan, mb.start, mb.end).hours > 0) doneInPlanned += L.ledgerMonth(lg, y, m).minutes;
  }
  const pct = plan.hours ? (doneInPlanned / (plan.hours * 60)) * 100 : 0;
  const ygs = L.yearGoalStatus(lg, S.service, goals(), yi, L.todayYmd());
  const nowD = new Date();
  const curKey = L.monthKey(nowD.getFullYear(), nowD.getMonth());
  const dash = '<span class="zero">–</span>';
  const creditSmall = (c) => (c ? `<small class="n-ldc">+${hm(c)} ab.</small>` : '');

  const rows = yi.months.map(({ y, m }) => {
    const mb = L.monthBounds(y, m);
    const d = L.ledgerMonth(lg, y, m);
    const p = L.sumPlan(S.plan, mb.start, mb.end);
    const showYear = mode === 'service' && (m === 0 || m === 8);
    const w = p.hours ? Math.min(100, (d.minutes / (p.hours * 60)) * 100) : 0;
    return `<button type="button" class="mrow${L.monthKey(y, m) === curKey ? ' current' : ''}" data-action="open-month" data-y="${y}" data-m="${m}"
        aria-label="${L.cap(L.MESI[m])} ${y}: ${dur(d.minutes)} svolte, ${fmt(p.hours)} ore programmate, ${studiesText(d.studies)}">
      <span class="mname">${L.cap(L.MESI[m])}${showYear ? `<small>${y}</small>` : ''}</span>
      ${d.minutes || d.credit ? `<span class="n-done">${hm(d.minutes)}${creditSmall(d.credit)}</span>` : dash}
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
        <div><span class="label label-terra">Ore svolte</span><div class="stat-value c-terra${durCls(done.minutes)}" id="stats-done">${durHTML(done.minutes)}</div></div>
        <div><span class="label label-sage">Programm.</span><div class="stat-value c-sage" id="stats-plan">${fmt(plan.hours)}<small>h</small></div></div>
        <div><span class="label">Studi</span><div class="stat-value" id="stats-studies">${done.studies}</div></div>
      </div>
      ${ygs
        ? `<div class="progress">${paceMark(ygs)}<div class="progress-fill" style="width:${pctOf(ygs.done, ygs.goal)}%"></div></div>
           <div class="goal-line" id="stats-goal"><span>${ICON.target} Obiettivo <strong>${dur(ygs.goal)}</strong>${ygs.fullYear ? '' : ` da ${L.MESI[ygs.first.m]}`}
           · ${dur(ygs.done)} fatte${done.credit ? ' (abbuono incluso)' : ''}</span>${badgeHTML(ygs)}</div>`
        : plan.hours ? `<div class="progress"><div class="progress-fill" style="width:${Math.min(100, pct)}%"></div></div>` : ''}
      ${plan.hours ? `<p class="hero-note" id="stats-plan-pct">Nei mesi pianificati hai svolto il <strong>${Math.round(pct)}%</strong> delle ore programmate.</p>` : ''}
      ${done.credit ? `<p class="hero-ldc">${ICON.plus}<span>+ <strong>${dur(done.credit)}</strong> di abbuono · ${creditKinds(done.creditByType)}</span></p>` : ''}
    </article>
    <div class="card mtable">
      <div class="mrow head"><span>Mese</span><span>Svolte</span><span>Progr.</span><span>Studi</span></div>
      ${rows}
      <div class="mrow total"><span class="mname">Totale</span><span class="n-done">${hm(done.minutes)}${creditSmall(done.credit)}</span><span class="n-plan">${fmt(plan.hours)}</span><span class="n-st">${done.studies}</span></div>
    </div>
    <p class="stats-note"><strong class="c-terra">Svolte</strong> = attività registrate (ore:minuti) · <strong class="c-sage">Programmate</strong> = calendario.${done.credit ? '<br>+ab. = abbuono, separato dalle ore di predicazione.' : ''}${S.settings.carryMinutes ? '<br>I mesi finiti contano le ore intere: i minuti in più passano al mese dopo.' : ''}<br>Tocca un mese per vedere le sue attività.</p>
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

function openActivitySheet(id, opts = {}) {
  const a = id ? S.activities.find((x) => x.id === id) : null;
  ui.editingId = a ? a.id : null;
  const date = a ? a.date : L.todayYmd();
  const showCredit = Boolean((a && a.credit) || opts.credit);
  const showNote = Boolean(a && a.note);
  const cType = a && a.creditType && L.ABBUONI[a.creditType] ? a.creditType : 'ldc';
  const typeChips = Object.entries(L.ABBUONI).map(([k, t]) =>
    `<button type="button" class="chip${k === cType ? ' on' : ''}" role="radio" aria-checked="${k === cType}" data-action="credit-type" data-type="${k}">${t.nome}</button>`).join('');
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
      ${durField('min', a ? a.minutes : 0, 'predicazione')}
      <p class="hint">Minuti di 5 in 5 · tocca un numero per sceglierlo.</p>
    </div>
    <div class="field">
      <span class="field-label">Studi biblici</span>
      ${stepperHTML('studies', a ? a.studies : 0, { step: 1, max: L.MAX_STUDI, unit: 'studi', unitOne: 'studio', label: 'studi biblici' })}
    </div>
    <div class="field" id="credit-field"${showCredit ? '' : ' hidden'}>
      <span class="field-label">Abbuono</span>
      <div class="chips wrap credit-types" id="credit-types" role="radiogroup" aria-label="Tipo di abbuono">${typeChips}</div>
      ${durField('cr', a ? a.credit : 0, 'abbuono')}
      <p class="hint">Resta separato dalla predicazione, ma conta per l'obiettivo di ore.</p>
    </div>
    <div class="field" id="note-field"${showNote ? '' : ' hidden'}>
      <label class="field-label" for="act-note">Nota</label>
      <textarea id="act-note" class="note-input" rows="2" maxlength="${L.MAX_NOTA}" placeholder="Per esempio: con chi, dove…">${a ? esc(a.note) : ''}</textarea>
    </div>
    ${showCredit && showNote ? '' : `<div class="chips add-row">
      ${showCredit ? '' : `<button type="button" class="chip chip-add" id="credit-add" data-action="show-credit">${ICON.plus} Aggiungi abbuono</button>`}
      ${showNote ? '' : `<button type="button" class="chip chip-add" id="note-add" data-action="show-note">${ICON.note} Aggiungi nota</button>`}
    </div>`}
    <p class="form-error" id="form-error" hidden></p>
    <button class="btn btn-primary btn-block" type="button" data-action="save-activity">Salva</button>
    ${a ? '<button class="btn btn-quiet btn-block" type="button" data-action="delete-activity">Elimina attività</button>' : ''}
  `);
  updateDateField(date);
  refreshLinked();
}

function activitySummary(a) {
  const parts = [];
  if (a.minutes || (!a.credit && !a.studies)) parts.push(dur(a.minutes));
  if (a.studies) parts.push(studiesText(a.studies));
  if (a.credit) parts.push(`${dur(a.credit)} di abbuono (${(L.ABBUONI[a.creditType] || L.ABBUONI.altro).nome})`);
  return parts.join(' · ');
}

function saveActivity() {
  const date = $('#act-date', sheetBody).value;
  const minutes = L.roundMin(getDur('min'));
  const studies = L.clampStudies(getStep('studies'));
  const credit = $('#credit-field', sheetBody).hidden ? 0 : L.roundMin(getDur('cr'));
  const typeEl = $('#credit-types .chip.on', sheetBody);
  const creditType = credit ? (typeEl && L.ABBUONI[typeEl.dataset.type] ? typeEl.dataset.type : 'altro') : null;
  const note = L.cleanNote($('#act-note', sheetBody).value);
  if (!L.isYmd(date)) return formError('Scegli una data valida.');
  if (minutes === 0 && studies === 0 && credit === 0) return formError('Inserisci le ore svolte, uno studio biblico o un abbuono.');
  const wasEdit = Boolean(ui.editingId);
  const data = { date, minutes, studies, credit, creditType, note };
  if (wasEdit) {
    const a = S.activities.find((x) => x.id === ui.editingId);
    if (a) Object.assign(a, data);
  } else {
    S.activities.push({ id: L.uid(), ...data, createdAt: new Date().toISOString() });
  }
  persist();
  const p = L.parseYmd(date);
  ui.y = p.y;
  ui.m = p.m;
  closeSheet();
  render();
  toast(wasEdit ? 'Attività aggiornata' : `Salvato: ${activitySummary(data)}`);
}

async function deleteActivity() {
  const id = ui.editingId;
  const a = S.activities.find((x) => x.id === id);
  if (!a) return;
  const ok = await ask({
    title: "Eliminare l'attività?",
    message: `${L.cap(L.fmtDateLong(a.date))}: ${activitySummary(a)}.`,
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
    ${dayDone.count ? `<div class="note-done">${ICON.check}<span>Svolte in questo giorno: <strong>${dur(dayDone.minutes)}</strong>${dayDone.studies ? ` · ${studiesText(dayDone.studies)}` : ''}${dayDone.credit ? ` · ${dur(dayDone.credit)} di abbuono` : ''}</span></div>` : ''}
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

/** Foglio «Il mio servizio». pending = tipo con obiettivo personalizzabile appena toccato (da confermare). */
function openServiceSheet(pending) {
  const { y, m } = ui;
  const cur = pending || L.serviceFor(S.service, y, m);
  const opts = Object.keys(L.SERVIZI).map((k) => {
    const t = L.serviceText(k, goals());
    return `
    <button type="button" class="svc-option${k === cur ? ' on' : ''}" role="radio" aria-checked="${k === cur}" data-action="set-service" data-type="${k}">
      <span class="svc-radio" aria-hidden="true"></span>
      <span class="svc-text"><strong>${t.nome}</strong><small>${t.dettaglio}</small></span>
    </button>`;
  }).join('');
  const custom = L.SERVIZI[cur].personalizzato;
  const goalValue = L.goalHours(cur, goals());
  openSheet('service', `
    <div class="sheet-head">
      <button class="btn-text" type="button" data-action="close-sheet">Annulla</button>
      <h2 id="sheet-title">Il mio servizio</h2><span></span>
    </div>
    <p class="sheet-intro">Vale da <strong>${L.MESI[m]} ${y}</strong> in poi, finché non lo cambi.<br>L'obiettivo di ore si imposta da solo.</p>
    <div class="svc-list" role="radiogroup" aria-label="Tipo di servizio">${opts}</div>
    ${custom ? `
    <div class="field svc-goal" id="svc-goal">
      <span class="field-label">Obiettivo mensile · ${L.SERVIZI[cur].nome}</span>
      ${stepperHTML('goal', goalValue, { step: 1, max: L.MAX_OBIETTIVO, unit: 'ore al mese', unitOne: 'ora al mese', label: 'obiettivo mensile' })}
      <p class="hint">Metti le ore al mese che ti sono state indicate. L'obiettivo dell'anno è la somma dei mesi.</p>
    </div>
    <p class="form-error" id="form-error" hidden></p>
    <button class="btn btn-primary btn-block" type="button" data-action="confirm-service" data-type="${cur}">Conferma</button>` : `
    <p class="hint">Se fai il pioniere ausiliario solo per un mese, scegli il mese nella Home, imposta «ausiliario» e nel mese dopo rimetti il servizio abituale.</p>`}
  `);
  if (pending) { const g = $('#svc-goal', sheetBody); if (g) g.scrollIntoView({ block: 'nearest' }); }
}

function setService(type, goal) {
  const before = { ...S.service };
  const beforeGoals = { ...S.settings.customGoals };
  const beforeMode = S.settings.yearMode;
  if (goal) S.settings.customGoals = { ...S.settings.customGoals, [type]: goal };
  S.service = L.setServiceFrom(S.service, ui.y, ui.m, type);
  const t = L.serviceText(type, goals());
  let msg = `${t.nome}${type !== 'proclamatore' && t.hours ? ` · ${t.hours} h al mese` : ''} da ${L.MESI[ui.m]}`;
  if (L.SERVIZI[type].annuale && S.settings.yearMode !== 'service') {
    S.settings.yearMode = 'service'; // l'obiettivo annuale si conta sull'anno di servizio
    msg += ' · anno di servizio attivo';
  }
  persist();
  closeSheet();
  render();
  toast(msg, {
    label: 'Annulla',
    fn: () => { S.service = before; S.settings.customGoals = beforeGoals; S.settings.yearMode = beforeMode; persist(); render(); },
  });
}

function segmented(group, items, current) {
  return `<div class="segmented" role="radiogroup" data-group="${group}">${items.map((it) => `
    <button type="button" role="radio" aria-checked="${it.value === current}" class="${it.value === current ? 'on' : ''}"
      data-action="${group}" data-value="${it.value}">${it.label}<small>${it.small}</small></button>`).join('')}</div>`;
}

function syncSegmented(group, current) {
  $$(`.segmented[data-group="${group}"] button`, sheetBody).forEach((b) => {
    const on = b.dataset.value === current;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
}

function openSettingsSheet() {
  const last = L.isYmd(S.settings.lastBackup) ? L.fmtDateMedium(S.settings.lastBackup) : 'mai';
  openSheet('settings', `
    <div class="sheet-head"><span></span><h2 id="sheet-title">Impostazioni</h2>
      <button class="btn-text" type="button" data-action="close-sheet">Fine</button></div>
    <section class="set-group">
      <h3>Totale annuale</h3>
      ${segmented('year-mode', [
        { value: 'calendar', label: 'Anno solare', small: 'gennaio – dicembre' },
        { value: 'service', label: 'Anno di servizio', small: 'settembre – agosto' },
      ], S.settings.yearMode)}
    </section>
    <section class="set-group">
      <h3>Riporto dei minuti</h3>
      ${segmented('carry', [
        { value: 'on', label: 'Attivo', small: 'minuti al mese dopo' },
        { value: 'off', label: 'Spento', small: 'minuti nel mese' },
      ], S.settings.carryMinutes ? 'on' : 'off')}
      <p class="hint">Attivo: quando un mese finisce, le ore si arrotondano per difetto e i minuti in più passano al 1° giorno del mese dopo.</p>
    </section>
    <section class="set-group">
      <h3>Backup</h3>
      <p>I dati restano su questo iPhone anche chiudendo l'app o riavviando. Per sicurezza salva ogni tanto una copia in <strong>File</strong> o su <strong>iCloud Drive</strong>.</p>
      <p class="meta">Ultimo backup: <strong id="last-backup">${last}</strong></p>
      <button class="btn btn-primary btn-block" type="button" data-action="export">${ICON.save} Salva backup</button>
      <button class="btn btn-secondary btn-block" type="button" data-action="import">${ICON.restore} Ripristina da un backup</button>
      <p class="hint">Accetta i backup di questa app e quelli di <strong>Ministry Helper</strong> (file .mhbackup).</p>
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
  let raw, next, info = null;
  try {
    if (file.size > 30 * 1024 * 1024) throw new Error('File troppo grande');
    raw = JSON.parse(await file.text());
    if (L.isMinistryHelper(raw)) {
      ({ state: next, info } = L.fromMinistryHelper(raw));
    } else {
      next = L.normalizeState(raw);
    }
  } catch (e) {
    toast('Il file scelto non è un backup valido');
    return;
  }
  const when = !info && typeof raw.exportedAt === 'string' && L.isYmd(raw.exportedAt.slice(0, 10)) ? ` del ${L.fmtDateMedium(raw.exportedAt.slice(0, 10))}` : '';
  let title, message;
  if (info) {
    const svc = info.service !== 'proclamatore' ? L.serviceText(info.service, next.settings.customGoals) : null;
    title = 'Importare da Ministry Helper?';
    message = `${info.activities} ${info.activities === 1 ? 'registrazione' : 'registrazioni'}${info.from ? ` dal ${L.fmtDateMedium(info.from)} al ${L.fmtDateMedium(info.to)}` : ''}`
      + `, ${daysText(info.planDays)}${svc ? `, ${svc.nome} (${svc.breve}) da ${L.MESI[new Date().getMonth()]}` : ''}`
      + `, riporto dei minuti ${info.carry ? 'attivo' : 'spento'}. Le registrazioni dello stesso giorno vengono unite; i totali dei mesi restano uguali.`
      + ' I dati attuali su questo dispositivo verranno sostituiti.';
  } else {
    title = 'Ripristinare il backup?';
    message = `Il backup${when} contiene ${next.activities.length} attività e ${daysText(Object.keys(next.plan).length)}. I dati attuali su questo dispositivo verranno sostituiti.`;
  }
  const ok = await ask({
    title,
    message,
    buttons: [
      { label: info ? 'Importa' : 'Ripristina', value: true, style: 'primary' },
      { label: 'Annulla', value: false, style: 'secondary' },
    ],
  });
  if (!ok) return;
  try { localStorage.setItem(LS_RECOVERY, JSON.stringify(S)); } catch (e) { /* spazio pieno: si prosegue */ }
  next.settings.installHintDismissed = S.settings.installHintDismissed;
  // Dopo un'importazione da Ministry Helper conviene salvare subito un backup di questa app.
  next.settings.lastBackup = info ? null : when ? raw.exportedAt.slice(0, 10) : L.todayYmd();
  S = next;
  await persist();
  closeSheet();
  render();
  toast(info ? 'Dati di Ministry Helper importati' : 'Backup ripristinato');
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
  step: (el) => stepBy(el.closest('.stepper'), Number(el.dataset.dir)),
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
  'set-service': (el) => {
    const type = el.dataset.type;
    if (L.SERVIZI[type] && L.SERVIZI[type].personalizzato) openServiceSheet(type); // prima si sceglie l'obiettivo
    else setService(type);
  },
  'confirm-service': (el) => {
    const g = Math.round(getStep('goal'));
    if (!(g > 0)) return formError('Imposta le ore al mese.');
    setService(el.dataset.type, g);
  },
  'show-credit': (el) => {
    $('#credit-field', sheetBody).hidden = false;
    el.remove();
    refreshLinked();
  },
  'show-note': (el) => {
    $('#note-field', sheetBody).hidden = false;
    el.remove();
    $('#act-note', sheetBody).focus();
  },
  'credit-type': (el) => {
    $$('#credit-types .chip', sheetBody).forEach((c) => {
      const on = c === el;
      c.classList.toggle('on', on);
      c.setAttribute('aria-checked', String(on));
    });
  },
  'close-sheet': () => closeSheet(),
  'year-mode': (el) => {
    S.settings.yearMode = el.dataset.value === 'service' ? 'service' : 'calendar';
    persist();
    render();
    syncSegmented('year-mode', S.settings.yearMode);
  },
  carry: (el) => {
    S.settings.carryMinutes = el.dataset.value !== 'off';
    persist();
    render();
    syncSegmented('carry', S.settings.carryMinutes ? 'on' : 'off');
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
  refreshLinked();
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
