// Il mio programma — logica pura (nessun accesso al DOM): date, somme, programma settimanale.
// Le date sono sempre stringhe locali "AAAA-MM-GG"; i mesi sono 0-based (0 = gennaio).

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
  'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const MESI_BREVI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
// Indice 0 = lunedì (settimana all'italiana)
export const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
export const GIORNI_ABBR = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
export const GIORNI_INIZIALI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

export const MAX_ORE_GIORNO = 24;
export const MAX_STUDI = 50;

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

/** Arrotonda alla mezz'ora (0, 0.5, 1, …) e limita a 0–24. */
export function roundHalf(x) {
  const n = Number(x);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_ORE_GIORNO, Math.round(n * 2) / 2);
}

export function clampStudies(x) {
  const n = Math.round(Number(x));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_STUDI, n);
}

/** 2.5 -> "2,5"   3 -> "3"   (anche per i totali, che sono sempre multipli di 0,5) */
export function fmtNum(h) {
  const r = Math.round(Number(h || 0) * 2) / 2;
  return Number.isInteger(r) ? String(r) : String(r).replace('.', ',');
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

/** Somma ore e studi delle attività con data compresa tra start ed end (inclusi). */
export function sumActivities(list, start, end) {
  let hours = 0, studies = 0, count = 0;
  for (const a of list) {
    if (a.date >= start && a.date <= end) {
      hours += a.hours;
      studies += a.studies;
      count++;
    }
  }
  return { hours, studies, count };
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

export function sortActivities(list) {
  return [...list].sort((a, b) =>
    b.date.localeCompare(a.date) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function emptyState(today = todayYmd()) {
  return {
    version: 1,
    activities: [],
    plan: {},
    weekly: [0, 0, 0, 0, 0, 0, 0],
    settings: { yearMode: 'calendar', lastBackup: null, firstUse: today, installHintDismissed: false, backupSnooze: null },
    updatedAt: null,
  };
}

/**
 * Controlla e ripulisce uno stato (salvato o da backup). Accetta anche il formato
 * del file di backup { app, format, exportedAt, data: {...} }. Lancia un errore se non è valido.
 */
export function normalizeState(raw, today = todayYmd()) {
  if (!raw || typeof raw !== 'object') throw new Error('Formato non valido');
  const src = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  const hasSomething = Array.isArray(src.activities) || (src.plan && typeof src.plan === 'object') || Array.isArray(src.weekly);
  if (!hasSomething) throw new Error('Il file non contiene dati di Il mio programma');

  const st = emptyState(today);
  const seen = new Set();
  for (const a of Array.isArray(src.activities) ? src.activities : []) {
    if (!a || !isYmd(a.date)) continue;
    let id = typeof a.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(a.id) ? a.id : uid();
    while (seen.has(id)) id = uid();
    seen.add(id);
    st.activities.push({
      id,
      date: a.date,
      hours: roundHalf(a.hours),
      studies: clampStudies(a.studies),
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

  const s = src.settings && typeof src.settings === 'object' ? src.settings : {};
  st.settings.yearMode = s.yearMode === 'service' ? 'service' : 'calendar';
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
    format: 1,
    exportedAt: now.toISOString(),
    data: {
      activities: state.activities,
      plan: state.plan,
      weekly: state.weekly,
      settings: { yearMode: state.settings.yearMode, firstUse: state.settings.firstUse },
    },
  };
}
