// Il mio programma — logica pura (nessun accesso al DOM): date, somme, riporto dei minuti, obiettivi,
// programma settimanale, controllo dei backup e importazione da Ministry Helper.
// Le date sono sempre stringhe locali "AAAA-MM-GG"; i mesi sono 0-based (0 = gennaio).
// Attività e abbuoni sono in MINUTI (multipli di 5); la pianificazione resta in ORE (multipli di 0,5).

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
  'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const MESI_BREVI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
// Indice 0 = lunedì (settimana all'italiana)
export const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
export const GIORNI_ABBR = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
export const GIORNI_INIZIALI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

export const MAX_ORE_GIORNO = 24;
export const MAX_MIN = 24 * 60;
export const PASSO_MIN = 5;
export const MAX_STUDI = 50;
export const MAX_NOTA = 500;

export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const monthKey = (y, m) => `${y}-${pad(m + 1)}`;
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
/** Giorno della settimana con lunedì = 0 … domenica = 6 */
export const dowMon = (y, m, d) => (new Date(y, m, d).getDay() + 6) % 7;
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function parseYmd(s) {
  const [y, mo, d] = s.split('-').map(Number);
  return { y, m: mo - 1, d };
}

export function isYmd(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const { y, m, d } = parseYmd(s);
  return y >= 1900 && y <= 2200 && m >= 0 && m < 12 && d >= 1 && d <= daysInMonth(y, m);
}

const isMonthKey = (k) => typeof k === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(k);
const parseMonthKey = (k) => ({ y: Number(k.slice(0, 4)), m: Number(k.slice(5, 7)) - 1 });

export function todayYmd(now = new Date()) {
  return ymd(now.getFullYear(), now.getMonth(), now.getDate());
}

export function addDays(s, delta) {
  const { y, m, d } = parseYmd(s);
  const dt = new Date(y, m, d + delta);
  return ymd(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function addMonths(y, m, delta) {
  const t = y * 12 + m + delta;
  return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
}

export function daysBetween(a, b) {
  const pa = parseYmd(a), pb = parseYmd(b);
  return Math.round((Date.UTC(pb.y, pb.m, pb.d) - Date.UTC(pa.y, pa.m, pa.d)) / 86400000);
}

/** Arrotonda alla mezz'ora (0, 0.5, 1, …) e limita a 0–24. Per la pianificazione. */
export function roundHalf(x) {
  const n = Number(x);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_ORE_GIORNO, Math.round(n * 2) / 2);
}

/** Arrotonda a multipli di 5 minuti e limita a 0–1440 (24 h). Per attività e abbuoni. */
export function roundMin(x) {
  const n = Number(x);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_MIN, Math.round(n / PASSO_MIN) * PASSO_MIN);
}

const r5 = (x) => Math.round(x / PASSO_MIN) * PASSO_MIN + 0; // + 0 evita "-0"

export function clampStudies(x) {
  const n = Math.round(Number(x));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_STUDI, n);
}

/** Ripulisce una nota: niente caratteri di controllo, al massimo 500 caratteri. */
export function cleanNote(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, MAX_NOTA);
}

/** 2.5 -> "2,5"   3 -> "3"   (ore della pianificazione, sempre multipli di 0,5) */
export function fmtNum(h) {
  const r = Math.round(Number(h || 0) * 2) / 2;
  return Number.isInteger(r) ? String(r) : String(r).replace('.', ',');
}

/** Minuti in testo: 155 -> "2 h 35 min", 120 -> "2 h", 35 -> "35 min", 0 -> "0 h". Ignora il segno. */
export function fmtDur(min, zero = '0 h') {
  const v = Math.round(Math.abs(Number(min) || 0));
  const h = Math.floor(v / 60), mm = v % 60;
  if (!h && !mm) return zero;
  if (!mm) return `${h} h`;
  if (!h) return `${mm} min`;
  return `${h} h ${mm} min`;
}

/** Minuti in "h:mm": 155 -> "2:35". */
export function fmtClock(min) {
  const v = Math.round(Math.abs(Number(min) || 0));
  return `${Math.floor(v / 60)}:${pad(v % 60)}`;
}

export function fmtDateLong(s) {
  const { y, m, d } = parseYmd(s);
  return `${GIORNI[dowMon(y, m, d)]} ${d} ${MESI[m]} ${y}`;
}

export function fmtDateMedium(s) {
  const { y, m, d } = parseYmd(s);
  return `${d} ${MESI_BREVI[m]} ${y}`;
}

export function monthBounds(y, m) {
  return { start: ymd(y, m, 1), end: ymd(y, m, daysInMonth(y, m)) };
}

// ---------- Abbuoni ----------
export const ABBUONI = {
  ldc: { nome: 'LDC', lungo: 'LDC · progettazione e costruzione' },
  assemblee: { nome: 'Sala delle Assemblee', lungo: 'Sala delle Assemblee' },
  sanitaria: { nome: 'Assistenza sanitaria', lungo: 'Comitato di assistenza sanitaria' },
  pazienti: { nome: 'Visita ai pazienti', lungo: 'Gruppo di visita ai pazienti' },
  altro: { nome: 'Altro abbuono', lungo: 'Altro abbuono' },
};

/**
 * Somma le attività con data compresa tra start ed end (inclusi). Valori grezzi, senza riporto.
 * minutes = predicazione, credit = abbuono (tenuto separato), studies = studi biblici.
 */
export function sumActivities(list, start, end) {
  let minutes = 0, studies = 0, credit = 0, count = 0;
  const creditByType = {};
  for (const a of list) {
    if (a.date >= start && a.date <= end) {
      minutes += a.minutes;
      studies += a.studies;
      if (a.credit) {
        credit += a.credit;
        creditByType[a.creditType] = (creditByType[a.creditType] || 0) + a.credit;
      }
      count++;
    }
  }
  return { minutes, studies, credit, count, creditByType };
}

/** Somma le ore programmate (e i giorni con ore > 0) tra start ed end. */
export function sumPlan(plan, start, end) {
  let hours = 0, days = 0;
  for (const k in plan) {
    const v = plan[k];
    if (k >= start && k <= end && v > 0) { hours += v; days++; }
  }
  return { hours, days };
}

// ---------- Riporto dei minuti ----------
/**
 * Registro mese per mese, dal primo mese con attività fino al mese corrente (o all'ultimo con attività).
 * Con il riporto attivo, quando un mese è finito le ore si arrotondano per difetto e i minuti in più
 * passano al 1° giorno del mese dopo (carryOut -> carryIn del mese seguente).
 * Per ogni mese: raw (predicazione registrata), carryIn, total = raw + carryIn, carryOut,
 * minutes = minuti che contano per quel mese (a mese finito: total − carryOut; altrimenti total),
 * credit (abbuono), studies, count, closed.
 */
export function buildLedger(activities, today, carry = true) {
  const t = parseYmd(today);
  const curKey = monthKey(t.y, t.m);
  const byMonth = new Map();
  for (const a of activities) {
    const k = a.date.slice(0, 7);
    let b = byMonth.get(k);
    if (!b) { b = { raw: 0, credit: 0, studies: 0, count: 0, creditByType: {} }; byMonth.set(k, b); }
    b.raw += a.minutes;
    b.studies += a.studies;
    b.count++;
    if (a.credit) {
      b.credit += a.credit;
      b.creditByType[a.creditType] = (b.creditByType[a.creditType] || 0) + a.credit;
    }
  }
  const months = {};
  const keys = [...byMonth.keys()].sort();
  if (keys.length) {
    const last = keys[keys.length - 1] > curKey ? keys[keys.length - 1] : curKey;
    let { y, m } = parseMonthKey(keys[0]);
    let carryIn = 0;
    for (let k = keys[0]; k <= last; ) {
      const b = byMonth.get(k) || { raw: 0, credit: 0, studies: 0, count: 0, creditByType: {} };
      const closed = k < curKey;
      const total = b.raw + carryIn;
      const carryOut = carry && closed ? total % 60 : 0;
      months[k] = { ...b, carryIn, total, carryOut, minutes: total - carryOut, closed };
      carryIn = carryOut;
      ({ y, m } = addMonths(y, m, 1));
      k = monthKey(y, m);
    }
  }
  return { months, curKey, carry };
}

/** Riga del registro per il mese (y, m); zeri se il mese non ha nulla. */
export function ledgerMonth(ledger, y, m) {
  const k = monthKey(y, m);
  return ledger.months[k] || {
    raw: 0, credit: 0, studies: 0, count: 0, creditByType: {},
    carryIn: 0, total: 0, carryOut: 0, minutes: 0, closed: k < ledger.curKey,
  };
}

/** Somma più mesi del registro (es. un anno). */
export function ledgerSum(ledger, months) {
  const out = { minutes: 0, credit: 0, studies: 0, count: 0, creditByType: {} };
  for (const { y, m } of months) {
    const r = ledgerMonth(ledger, y, m);
    out.minutes += r.minutes;
    out.credit += r.credit;
    out.studies += r.studies;
    out.count += r.count;
    for (const t in r.creditByType) out.creditByType[t] = (out.creditByType[t] || 0) + r.creditByType[t];
  }
  return out;
}

/**
 * Anno a cui appartiene il mese (y, m).
 * mode 'calendar' = gennaio–dicembre; 'service' = anno di servizio settembre–agosto.
 */
export function yearInfo(y, m, mode) {
  if (mode === 'service') {
    const sy = m >= 8 ? y : y - 1;
    const yy = String(sy + 1).slice(2);
    return {
      start: ymd(sy, 8, 1),
      end: ymd(sy + 1, 7, 31),
      label: `Anno di servizio ${sy}/${yy}`,
      short: `${sy}/${yy}`,
      months: Array.from({ length: 12 }, (_, i) => addMonths(sy, 8, i)),
      anchor: { y: sy, m: 8 },
    };
  }
  return {
    start: ymd(y, 0, 1),
    end: ymd(y, 11, 31),
    label: `Anno ${y}`,
    short: String(y),
    months: Array.from({ length: 12 }, (_, i) => ({ y, m: i })),
    anchor: { y, m: 0 },
  };
}

/**
 * Applica il programma settimanale al mese (y, m) e restituisce un NUOVO piano.
 * mode 'overwrite': il mese diventa uguale al programma (i giorni a 0 vengono svuotati).
 * mode 'fill': compila solo i giorni che non hanno già ore programmate.
 * Non tocca mai le attività registrate.
 */
export function applyWeekly(plan, weekly, y, m, mode = 'overwrite') {
  const out = { ...plan };
  let changed = 0;
  const n = daysInMonth(y, m);
  for (let d = 1; d <= n; d++) {
    const k = ymd(y, m, d);
    const h = roundHalf(weekly[dowMon(y, m, d)] || 0);
    const prev = out[k] || 0;
    if (mode === 'fill' && prev > 0) continue;
    if (h > 0) {
      if (prev !== h) { out[k] = h; changed++; }
    } else if (prev > 0) {
      delete out[k];
      changed++;
    }
  }
  return { plan: out, changed };
}

// ---------- Tipo di servizio e obiettivi di ore ----------
// mese = ore al mese (null = da impostare); personalizzato = l'obiettivo si può cambiare;
// annuale = mostra l'obiettivo dell'anno (somma dei mesi).
export const SERVIZI = {
  proclamatore: { nome: 'Proclamatore', dettaglio: 'Nessun obiettivo di ore', mese: 0 },
  aux15: { nome: 'Pioniere ausiliario', dettaglio: '15 ore al mese', mese: 15 },
  aux30: { nome: 'Pioniere ausiliario', dettaglio: '30 ore al mese', mese: 30 },
  regolare: { nome: 'Pioniere regolare', dettaglio: "600 ore l'anno · in media 50 al mese", mese: 50, annuale: true },
  speciale: { nome: 'Pioniere speciale', mese: 100, personalizzato: true, annuale: true },
  specialeRidotto: { nome: 'Pioniere speciale ridotto', mese: null, personalizzato: true, annuale: true },
  missionario: { nome: 'Missionario', mese: 100, personalizzato: true, annuale: true },
  missionarioRidotto: { nome: 'Missionario ridotto', mese: null, personalizzato: true, annuale: true },
};
export const MAX_OBIETTIVO = 300;

/** Ore al mese del servizio, tenendo conto degli obiettivi personalizzati (0 = nessun obiettivo). */
export function goalHours(type, goals) {
  const s = SERVIZI[type];
  if (!s) return 0;
  if (s.personalizzato && goals && Number.isInteger(goals[type]) && goals[type] > 0) return goals[type];
  return s.mese || 0;
}

/** Testi del servizio: nome, breve ("30 h al mese") e dettaglio. */
export function serviceText(type, goals) {
  const s = SERVIZI[type] || SERVIZI.proclamatore;
  const h = goalHours(type, goals);
  let breve;
  if (type === 'proclamatore') breve = 'nessun obiettivo';
  else breve = h ? `${h} h al mese` : 'obiettivo da impostare';
  const dettaglio = s.dettaglio || (h ? `${h} ore al mese · obiettivo modificabile` : 'Obiettivo mensile da impostare');
  return { nome: s.nome, breve, dettaglio, hours: h };
}

/** Servizio valido nel mese (y, m): l'ultima scelta fatta in quel mese o in uno precedente. */
export function serviceFor(service, y, m) {
  const key = monthKey(y, m);
  let best = null;
  for (const k in service) if (k <= key && (best === null || k > best)) best = k;
  return best && SERVIZI[service[best]] ? service[best] : 'proclamatore';
}

export const monthGoal = (service, goals, y, m) => goalHours(serviceFor(service, y, m), goals);

/** Imposta il servizio dal mese (y, m) in poi. Restituisce un NUOVO oggetto. */
export function setServiceFrom(service, y, m, type) {
  const out = { ...service };
  delete out[monthKey(y, m)];
  if (serviceFor(out, y, m) !== type) out[monthKey(y, m)] = type;
  return out;
}

/** Parte del mese già trascorsa, contando i giorni completi (fino a ieri): 0–1; null se il mese è futuro. */
export function monthElapsed(y, m, today) {
  const t = parseYmd(today);
  const cur = t.y * 12 + t.m, x = y * 12 + m;
  if (x < cur) return 1;
  if (x > cur) return null;
  return (t.d - 1) / daysInMonth(y, m);
}

/**
 * Obiettivo del mese (in minuti): null se non c'è.
 * done = predicazione (con il riporto) + abbuono. diff > 0 = in anticipo, diff < 0 = in ritardo
 * rispetto alla media giornaliera; a mese finito, rispetto all'obiettivo. Arrotondato a 5 minuti.
 */
export function monthGoalStatus(ledger, service, goals, y, m, today) {
  const goal = monthGoal(service, goals, y, m) * 60;
  if (!goal) return null;
  const r = ledgerMonth(ledger, y, m);
  const done = r.minutes + r.credit;
  const f = monthElapsed(y, m, today);
  const remaining = Math.max(0, goal - done);
  if (f === null) return { goal, done, remaining, state: 'future', expected: 0, diff: 0 };
  const state = f === 1 ? 'past' : 'current';
  const expected = goal * f;
  return { goal, done, remaining, state, expected, diff: r5(done - (state === 'past' ? goal : expected)) };
}

/**
 * Obiettivo annuale (in minuti), solo se nell'anno c'è almeno un mese con un servizio «annuale»
 * (pioniere regolare, speciale, missionario): somma degli obiettivi mensili; contano
 * predicazione + abbuono dei mesi che hanno un obiettivo. perMonth = ore intere al mese che servono.
 */
export function yearGoalStatus(ledger, service, goals, yi, today) {
  let goal = 0, expected = 0, done = 0, hasAnnual = false, started = false, remainingMonths = 0, first = null;
  for (const { y, m } of yi.months) {
    const type = serviceFor(service, y, m);
    if (SERVIZI[type].annuale) hasAnnual = true;
    const g = goalHours(type, goals) * 60;
    if (!g) continue;
    if (!first) first = { y, m };
    goal += g;
    const r = ledgerMonth(ledger, y, m);
    done += r.minutes + r.credit;
    const f = monthElapsed(y, m, today);
    if (f !== null) { expected += g * f; started = true; }
    if (f === null || f < 1) remainingMonths++;
  }
  if (!hasAnnual || !goal) return null;
  const remaining = Math.max(0, goal - done);
  const state = !started ? 'future' : remainingMonths === 0 ? 'past' : 'current';
  const diff = state === 'future' ? 0 : r5(done - (state === 'past' ? goal : expected));
  const perMonth = remainingMonths ? Math.ceil(remaining / remainingMonths / 60) * 60 : 0;
  const fullYear = first.y === yi.months[0].y && first.m === yi.months[0].m;
  return { goal, done, remaining, expected, diff, state, remainingMonths, perMonth, first, fullYear };
}

export function sortActivities(list) {
  return [...list].sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function emptyState(today = todayYmd()) {
  return {
    version: 2,
    activities: [],
    plan: {},
    weekly: [0, 0, 0, 0, 0, 0, 0],
    service: {},
    settings: {
      yearMode: 'calendar', carryMinutes: true, customGoals: {},
      lastBackup: null, firstUse: today, installHintDismissed: false, backupSnooze: null,
    },
    updatedAt: null,
  };
}

function cleanGoals(g) {
  const out = {};
  if (!g || typeof g !== 'object') return out;
  for (const k of Object.keys(g)) {
    const v = Math.round(Number(g[k]));
    if (SERVIZI[k] && SERVIZI[k].personalizzato && Number.isFinite(v) && v > 0) out[k] = Math.min(MAX_OBIETTIVO, v);
  }
  return out;
}

/**
 * Controlla e ripulisce uno stato (salvato o da backup). Accetta anche il formato
 * del file di backup { app, format, exportedAt, data: {...} } e i dati della versione 1
 * (ore in mezz'ore e abbuono LDC), che converte in minuti. Lancia un errore se non è valido.
 */
export function normalizeState(raw, today = todayYmd()) {
  if (!raw || typeof raw !== 'object') throw new Error('Formato non valido');
  const src = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  const hasSomething = Array.isArray(src.activities) || (src.plan && typeof src.plan === 'object') || Array.isArray(src.weekly)
    || (src.service && typeof src.service === 'object');
  if (!hasSomething) throw new Error('Il file non contiene dati di Il mio programma');

  const st = emptyState(today);
  const seen = new Set();
  for (const a of Array.isArray(src.activities) ? src.activities : []) {
    if (!a || !isYmd(a.date)) continue;
    let id = typeof a.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(a.id) ? a.id : uid();
    while (seen.has(id)) id = uid();
    seen.add(id);
    // Versione 2: minuti; versione 1: ore (mezz'ore) e "ldc" in ore.
    const minutes = typeof a.minutes === 'number' ? roundMin(a.minutes) : roundMin(Number(a.hours) * 60);
    let credit, creditType;
    if (typeof a.credit === 'number') {
      credit = roundMin(a.credit);
      creditType = ABBUONI[a.creditType] ? a.creditType : 'altro';
    } else {
      credit = roundMin(Number(a.ldc || 0) * 60);
      creditType = 'ldc';
    }
    st.activities.push({
      id,
      date: a.date,
      minutes,
      studies: clampStudies(a.studies),
      credit,
      creditType: credit ? creditType : null,
      note: cleanNote(a.note),
      createdAt: typeof a.createdAt === 'string' ? a.createdAt.slice(0, 40) : null,
    });
  }
  if (src.plan && typeof src.plan === 'object') {
    for (const k of Object.keys(src.plan)) {
      const h = roundHalf(src.plan[k]);
      if (isYmd(k) && h > 0) st.plan[k] = h;
    }
  }
  if (Array.isArray(src.weekly) && src.weekly.length === 7) st.weekly = src.weekly.map(roundHalf);
  if (src.service && typeof src.service === 'object') {
    for (const k of Object.keys(src.service)) {
      if (isMonthKey(k) && SERVIZI[src.service[k]]) st.service[k] = src.service[k];
    }
  }

  const s = src.settings && typeof src.settings === 'object' ? src.settings : {};
  st.settings.yearMode = s.yearMode === 'service' ? 'service' : 'calendar';
  st.settings.carryMinutes = s.carryMinutes !== false;
  st.settings.customGoals = cleanGoals(s.customGoals);
  st.settings.lastBackup = typeof s.lastBackup === 'string' ? s.lastBackup.slice(0, 40) : null;
  st.settings.firstUse = isYmd(s.firstUse) ? s.firstUse : today;
  st.settings.installHintDismissed = s.installHintDismissed === true;
  st.settings.backupSnooze = isYmd(s.backupSnooze) ? s.backupSnooze : null;
  st.updatedAt = typeof src.updatedAt === 'string' ? src.updatedAt.slice(0, 40) : null;
  return st;
}

/** Contenuto del file di backup. */
export function backupPayload(state, now = new Date()) {
  return {
    app: 'il-mio-programma',
    format: 2,
    exportedAt: now.toISOString(),
    data: {
      activities: state.activities,
      plan: state.plan,
      weekly: state.weekly,
      service: state.service,
      settings: {
        yearMode: state.settings.yearMode,
        carryMinutes: state.settings.carryMinutes,
        customGoals: state.settings.customGoals,
        firstUse: state.settings.firstUse,
      },
    },
  };
}

// ---------- Importazione da Ministry Helper (.mhbackup) ----------
export function isMinistryHelper(raw) {
  return Boolean(raw && typeof raw === 'object' && raw.format === 'ministryhelper-sqlite' && Array.isArray(raw.records));
}

const int = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);

/** Notazione di Ministry Helper "ore.minuti": 3.3 = 3 h 30, 0.45 = 45 min. Restituisce ore decimali. */
export function mhHours(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const h = Math.floor(n);
  const mm = Math.min(59, Math.round((n - h) * 100));
  return h + mm / 60;
}

/** Distribuisce `target` (totale del mese) sui valori del giorno: niente negativi, il totale torna esatto. */
function fitTotal(vals, target) {
  const out = vals.map((v) => Math.max(0, v));
  let diff = target - out.reduce((s, v) => s + v, 0);
  const order = out.map((v, i) => i).sort((a, b) => out[b] - out[a]);
  if (diff < 0) {
    for (const i of order) {
      if (diff >= 0) break;
      const take = Math.min(out[i], -diff);
      out[i] -= take;
      diff += take;
    }
  } else if (diff > 0 && out.length) {
    out[order[0]] += diff;
    diff = 0;
  }
  return { vals: out, rest: diff };
}

/**
 * Converte un backup di Ministry Helper nello stato di Il mio programma.
 * - Attività: una registrazione per giorno (più registrazioni dello stesso giorno vengono unite,
 *   le correzioni negative e le rettifiche mensili vengono assorbite), minuti arrotondati a 5
 *   mantenendo esatto il totale di ogni mese. Oltre 24 h nello stesso giorno: più registrazioni.
 * - Pianificazione: programma settimanale + eccezioni giorno per giorno, dal primo mese al mese corrente.
 * - Servizio (dal mese corrente), obiettivo personale e «minuti al mese successivo».
 */
export function fromMinistryHelper(raw, today = todayYmd()) {
  if (!isMinistryHelper(raw)) throw new Error('Non è un backup di Ministry Helper');
  const recs = raw.records.filter((r) => r && typeof r === 'object' && !r.deleted && r.data && typeof r.data === 'object');
  const set = {};
  for (const r of recs) if (r.kind === 'settings' && typeof r.data.key === 'string') set[r.data.key] = r.data.value;

  // 1. Somme per giorno e rettifiche per mese
  const days = new Map();
  const adj = new Map();
  const studyIdsByMonth = new Map();
  let ignoredEvents = 0;
  for (const r of recs) {
    const d = r.data;
    if (r.kind === 'activity') {
      if (!isYmd(d.date)) continue;
      let e = days.get(d.date);
      if (!e) { e = { min: 0, credit: 0, studies: 0, notes: [], time: null }; days.set(d.date, e); }
      e.min += int(d.minutes);
      e.credit += int(d.creditMinutes) + int(d.aatMinutes) + int(d.schoolCreditMinutes);
      e.studies += int(d.manualStudies);
      if (Array.isArray(d.studyIds) && d.studyIds.length) {
        const mk = d.date.slice(0, 7);
        if (!studyIdsByMonth.has(mk)) studyIdsByMonth.set(mk, new Set());
        const seenIds = studyIdsByMonth.get(mk);
        for (const sid of d.studyIds) {
          const key = String(sid);
          if (!seenIds.has(key)) { seenIds.add(key); e.studies++; }
        }
      }
      const note = cleanNote(d.notes);
      if (note && !e.notes.includes(note)) e.notes.push(note);
      if (Array.isArray(d.localTime) && d.localTime.length >= 2) {
        const hh = int(d.localTime[0]), mi = int(d.localTime[1]);
        if (hh >= 0 && hh < 24 && mi >= 0 && mi < 60) {
          const tm = `${pad(hh)}:${pad(mi)}`;
          if (!e.time || tm < e.time) e.time = tm;
        }
      }
    } else if (r.kind === 'adjustment') {
      if (!isMonthKey(d.month)) continue;
      const a = adj.get(d.month) || { min: 0, credit: 0, studies: 0 };
      a.min += int(d.minutes);
      a.credit += int(d.creditMinutes) + int(d.aatMinutes);
      a.studies += int(d.studies);
      adj.set(d.month, a);
    } else if (r.kind === 'calendar') {
      ignoredEvents++;
    }
  }

  // 2. Mese per mese: totali esatti, valori del giorno in multipli di 5 minuti, niente negativi
  const monthKeys = [...new Set([...[...days.keys()].map((k) => k.slice(0, 7)), ...adj.keys()])].sort();
  const activities = [];
  let roundedMonths = 0;
  for (const mk of monthKeys) {
    const dates = [...days.keys()].filter((k) => k.startsWith(mk)).sort();
    const a = adj.get(mk) || { min: 0, credit: 0, studies: 0 };
    const es = dates.map((k) => days.get(k));
    const rawMin = es.reduce((s, e) => s + e.min, 0) + a.min;
    const totMin = Math.max(0, r5(rawMin));
    if (totMin !== Math.max(0, rawMin)) roundedMonths++;
    const totCredit = Math.max(0, r5(es.reduce((s, e) => s + e.credit, 0) + a.credit));
    const totStudies = Math.max(0, es.reduce((s, e) => s + e.studies, 0) + a.studies);
    if (!dates.length && (totMin || totCredit || totStudies)) {
      dates.push(`${mk}-01`);
      es.push({ min: 0, credit: 0, studies: 0, notes: ['Rettifica importata da Ministry Helper'], time: null });
    }
    const mins = fitTotal(es.map((e) => r5(e.min)), totMin).vals;
    const credits = fitTotal(es.map((e) => r5(e.credit)), totCredit).vals;
    const studies = fitTotal(es.map((e) => e.studies), totStudies).vals;
    dates.forEach((date, i) => {
      let min = mins[i], credit = credits[i], st = studies[i];
      const note = es[i].notes.join(' · ').slice(0, MAX_NOTA);
      if (!min && !credit && !st && !note) return;
      let part = 0;
      while (part === 0 || min > 0 || credit > 0 || st > 0) {
        const m1 = Math.min(MAX_MIN, min), c1 = Math.min(MAX_MIN, credit), s1 = Math.min(MAX_STUDI, st);
        activities.push({
          id: `mh-${date}-${part}`,
          date,
          minutes: m1,
          studies: s1,
          credit: c1,
          creditType: c1 ? 'altro' : null,
          note: part === 0 ? note : '',
          createdAt: es[i].time ? `${date}T${es[i].time}:00` : null,
        });
        min -= m1; credit -= c1; st -= s1; part++;
      }
    });
  }

  // 3. Pianificazione: programma settimanale + eccezioni
  const weekKeys = ['lunediCalendario', 'martediCalendario', 'mercolediCalendario', 'giovediCalendario',
    'venerdiCalendario', 'sabatoCalendario', 'domenicaCalendario'];
  const weekly = weekKeys.map((k) => roundHalf(mhHours(set[k])));
  const exc = {};
  const E = set.eccezioniProgrammazioneCalendario;
  if (E && Array.isArray(E.value)) {
    for (const x of E.value) if (x && isYmd(x.key)) exc[x.key] = roundHalf(mhHours(x.value));
  }
  const t = parseYmd(today);
  const curKey = monthKey(t.y, t.m);
  const firstDates = [...days.keys(), ...Object.keys(exc)].sort();
  const plan = {};
  if (firstDates.length && (weekly.some((v) => v > 0) || Object.keys(exc).length)) {
    const start = `${firstDates[0].slice(0, 7)}-01`;
    const end = monthBounds(t.y, t.m).end;
    for (let k = start; k <= end; k = addDays(k, 1)) {
      const p = parseYmd(k);
      const h = k in exc ? exc[k] : weekly[dowMon(p.y, p.m, p.d)];
      if (h > 0) plan[k] = h;
    }
  }

  // 4. Servizio, obiettivo, impostazioni
  const ob = int(set.obiettivo);
  let type = 'proclamatore';
  if (set.missionarioRidotto === true) type = 'missionarioRidotto';
  else if (set.missionario === true) type = 'missionario';
  else if (set.pioniereSpecialeRidotto === true) type = 'specialeRidotto';
  else if (set.pioniereSpeciale === true) type = 'speciale';
  else if (set.pioniereRegolare === true) type = 'regolare';
  else if (set.pioniereAusiliario15 === true) type = 'aux15';
  else if (set.pioniereAusiliario === true) type = ob === 15 ? 'aux15' : 'aux30';

  const st = emptyState(today);
  st.activities = activities;
  st.plan = plan;
  st.weekly = weekly;
  if (type !== 'proclamatore') st.service[curKey] = type;
  if (SERVIZI[type].personalizzato && ob > 0) st.settings.customGoals = { [type]: Math.min(MAX_OBIETTIVO, ob) };
  st.settings.carryMinutes = set.decimaliMeseSuccessivo !== false;
  st.settings.yearMode = SERVIZI[type].annuale ? 'service' : 'calendar';
  const allDates = activities.map((a) => a.date).sort();
  st.settings.firstUse = allDates[0] || today;

  return {
    state: st,
    info: {
      activities: activities.length,
      days: new Set(activities.map((a) => a.date)).size,
      months: monthKeys.length,
      from: allDates[0] || null,
      to: allDates[allDates.length - 1] || null,
      planDays: Object.keys(plan).length,
      service: type,
      carry: st.settings.carryMinutes,
      ignoredEvents,
      roundedMonths,
    },
  };
}
