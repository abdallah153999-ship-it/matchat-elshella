'use strict';
/* ماتشات الشلة — friends' football stats app */

// ===================== Constants =====================
const POS = [
  ['GK', 'حارس مرمى', 'حارس'],
  ['DEF', 'دفاع (آخر راجل)', 'دفاع'],
  ['MID', 'وسط / صانع لعب', 'وسط'],
  ['RW', 'جناح يمين', 'جناح يمين'],
  ['LW', 'جناح شمال', 'جناح شمال'],
  ['ST', 'مهاجم', 'مهاجم'],
];
const FEET = ['يمين', 'شمال', 'الاتنين'];
const PITCH_TYPES = ['خماسي', 'سباعي', 'حادي عشر'];
const PATTERNS = [
  ['sleeves', 'أكمام بلون تاني'], ['solid', 'سادة'], ['stripes', 'خطوط طولية'], ['hoops', 'خطوط عرضية'],
  ['halves', 'نصين'], ['sash', 'وشاح مايل'], ['band', 'شريط في النص'], ['chestbands', 'شريطين على الصدر'],
];
// name, c1, c2, pattern, code
const CLUBS = [
  ['الأهلي', '#d71920', '#ffffff', 'solid', 'AHL'],
  ['الزمالك', '#ffffff', '#d71920', 'chestbands', 'ZAM'],
  ['الإسماعيلي', '#ffd200', '#1f4fa3', 'sleeves', 'ISM'],
  ['المصري', '#0f8a3c', '#ffffff', 'solid', 'MSR'],
  ['بيراميدز', '#0b1f4b', '#7fb2e5', 'solid', 'PYR'],
  ['الاتحاد السكندري', '#008a3e', '#ffffff', 'solid', 'ITT'],
  ['منتخب مصر', '#c8102e', '#ffffff', 'solid', 'EGY'],
  ['ريال مدريد', '#ffffff', '#2b2f88', 'solid', 'RMA'],
  ['برشلونة', '#a50044', '#004d98', 'stripes', 'BAR'],
  ['أتلتيكو مدريد', '#ffffff', '#cb3524', 'stripes', 'ATM'],
  ['ليفربول', '#c8102e', '#ffffff', 'solid', 'LIV'],
  ['مانشستر سيتي', '#6cabdd', '#ffffff', 'solid', 'MCI'],
  ['مانشستر يونايتد', '#da291c', '#111111', 'solid', 'MUN'],
  ['آرسنال', '#ef0107', '#ffffff', 'sleeves', 'ARS'],
  ['تشيلسي', '#034694', '#ffffff', 'solid', 'CHE'],
  ['توتنهام', '#ffffff', '#132257', 'solid', 'TOT'],
  ['يوفنتوس', '#ffffff', '#111111', 'stripes', 'JUV'],
  ['ميلان', '#fb090b', '#111111', 'stripes', 'MIL'],
  ['إنتر', '#0068a8', '#111111', 'stripes', 'INT'],
  ['نابولي', '#12a0d7', '#ffffff', 'solid', 'NAP'],
  ['روما', '#8e1f2f', '#f0bc42', 'solid', 'ROM'],
  ['بايرن ميونخ', '#dc052d', '#ffffff', 'solid', 'BAY'],
  ['دورتموند', '#fde100', '#111111', 'solid', 'DOR'],
  ['باريس سان جيرمان', '#004170', '#da291c', 'band', 'PAR'],
  ['النصر', '#fcd116', '#1b3e8f', 'solid', 'NSR'],
  ['الهلال', '#0057b8', '#ffffff', 'solid', 'HIL'],
  ['الأرجنتين', '#ffffff', '#75aadb', 'stripes', 'ARG'],
  ['البرازيل', '#ffdc02', '#009739', 'solid', 'BRA'],
];
const CLUB = Object.fromEntries(CLUBS.map(c => [c[0], c]));
const SWATCHES = ['#d71920', '#ffffff', '#111111', '#1e88e5', '#0b1f4b', '#0f8a3c', '#ffd200', '#f57c00', '#8e24aa', '#6cabdd', '#8e1f2f', '#9e9e9e'];
const MAX_PHOTO = 150000;
const LIMITS = { name: 60, nick: 40, team: 40, area: 60, refName: 40 };

// ===================== Helpers =====================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const col = (c, d) => (isHex(c) ? c : d);
const safePhoto = p => (typeof p === 'string' && p.length <= MAX_PHOTO && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(p) ? p : '');
const clampInt = (v, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const posLabel = (k, short) => { const p = POS.find(x => x[0] === k); return p ? (short ? p[2] : p[1]) : ''; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function uid() {
  if (window.crypto?.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (crypto.getRandomValues(new Uint8Array(1))[0] & 15);
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}
function ageOf(birth) {
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return null;
  const [y, m, d] = birth.split('-').map(Number);
  const t = new Date();
  let a = t.getFullYear() - y;
  if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--;
  return a >= 0 && a < 120 ? a : null;
}
function fmtDate(iso, short) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return esc(iso);
  return d.toLocaleDateString('ar-EG', short ? { day: 'numeric', month: 'short', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function lum(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
}
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// ===================== Toast & dialogs =====================
function toast(msg, kind = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  const root = $('#toast-root');
  while (root.children.length >= 2) root.firstChild.remove(); // keep it calm when tapping fast
  root.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
function confirmBox(text, okLabel = 'امسح') {
  return new Promise(res => {
    const ov = document.createElement('div');
    ov.className = 'overlay confirm';
    ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true">
      <div class="modal-b"><div style="font-size:40px">⚠️</div><p style="font-weight:700;font-size:17px;margin:6px 0 0">${esc(text)}</p></div>
      <div class="modal-f" style="justify-content:center"><button class="btn danger" data-ok>${esc(okLabel)}</button><button class="btn" data-no>لأ، رجّعني</button></div></div>`;
    const done = v => { ov.remove(); res(v); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-ok]')) done(true); });
    document.body.appendChild(ov);
    $('[data-no]', ov).focus();
  });
}
let modalCtx = null; // {kind:'match'|'player', id} for live refresh of read-only views
function openModal(title, body, footer = '', ctx = null) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="overlay" id="ov"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-h"><h3>${esc(title)}</h3><button class="x" data-close aria-label="قفل">✕</button></div>
    <div class="modal-b">${body}</div>${footer ? `<div class="modal-f">${footer}</div>` : ''}</div></div>`;
  const ov = $('#ov');
  ov.scrollTop = 0;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) closeModal(); });
  document.body.style.overflow = 'hidden';
  modalCtx = ctx;
  return ov;
}
function closeModal() { $('#modal-root').innerHTML = ''; document.body.style.overflow = ''; modalCtx = null; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('.overlay.confirm')) closeModal(); });

// ===================== Data stores =====================
const DENIED = 'التعديل للأدمن بس';
function errMsg(e) {
  if (!navigator.onLine) return 'مفيش نت — التعديل محتاج إنترنت';
  const code = e?.code || '';
  const m = String(e?.message || '');
  if (code === '42501' || /row-level security|permission/i.test(m)) return DENIED;
  if (code === '23514') return 'في بيانات مش مظبوطة — راجع الفورم';
  return 'حصلت مشكلة، جرّب تاني';
}

function makeLocalStore() {
  const KEY = 'matchat-elshella-demo-v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
  let db = read();
  if (!db) db = seedDemo();
  if (!db.domino_players) { // upgrade older demo data: dominoes now have their own players
    db.players = (db.players || []).filter(p => p.football !== false).map(({ quotes, domino, football, ...p }) => p);
    Object.assign(db, seedDomino());
  }
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { }
  let role = 'admin';
  try { role = localStorage.getItem('matchat-demo-role') === 'viewer' ? 'viewer' : 'admin'; } catch { }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { throw { message: 'storage full' }; } };
  const guard = () => { if (role !== 'admin') throw { code: '42501' }; };
  return {
    mode: 'demo', role, email: '',
    async load() { db = read() || db; return JSON.parse(JSON.stringify(db)); },
    async save(table, row) { guard(); const list = (db[table] ||= []); const i = list.findIndex(r => r.id === row.id); if (i >= 0) list[i] = row; else list.push(row); persist(); },
    async remove(table, id) { guard(); db[table] = (db[table] || []).filter(r => r.id !== id); persist(); },
    onChange(cb) { window.addEventListener('storage', e => { if (e.key === KEY) cb(); }); },
    setRole(r) { try { localStorage.setItem('matchat-demo-role', r); } catch { } location.reload(); },
    async reset() { try { localStorage.removeItem(KEY); } catch { } location.reload(); },
  };
}

function seedDemo() {
  const now = new Date().toISOString();
  const P = (name, nick, num, birthDate, pos1, pos2, foot, club, fans, cap = false) => {
    const c = CLUB[club];
    return { id: uid(), name, nick, num, birthDate, pos1, pos2, foot, photo: '', c1: c[1], c2: c[2], pt: c[3], club, fans, cap, createdAt: now };
  };
  const pl = [
    P('أحمد سمير', 'الكابتن', '10', '1999-03-14', 'MID', 'ST', 'يمين', 'الأهلي', ['الأهلي', 'ريال مدريد', 'منتخب مصر'], true),
    P('محمود علي', 'الحيطة', '1', '1998-07-02', 'GK', 'DEF', 'يمين', 'الزمالك', ['الزمالك']),
    P('كريم حسن', 'الصاروخ', '9', '2000-11-20', 'ST', 'RW', 'شمال', 'برشلونة', ['برشلونة', 'الأهلي']),
    P('يوسف عادل', 'المايسترو', '8', '1997-01-30', 'MID', 'LW', 'الاتنين', 'ليفربول', ['ليفربول']),
    P('عمر خالد', 'السدّ', '4', '1999-09-09', 'DEF', 'MID', 'يمين', 'يوفنتوس', ['يوفنتوس', 'الزمالك']),
    P('مصطفى نبيل', 'البرق', '7', '2001-05-05', 'RW', 'ST', 'يمين', 'الإسماعيلي', ['الإسماعيلي']),
  ];
  const pitch = { id: uid(), name: 'ملعب النادي', area: 'مدينة نصر', type: 'خماسي', createdAt: now };
  const pitch2 = { id: uid(), name: 'ملعب الجامعة', area: 'الجيزة', type: 'خماسي', createdAt: now };
  const L = (arr) => Object.fromEntries(arr.map(([i, t, g = 0, a = 0, bn = 0, y = 0, r = 0, sv = 0]) => [pl[i].id, { t, g, a, bn, sv, y, r }]));
  const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const matches = [
    { id: uid(), date: d(14), pitchId: pitch.id, teamA: 'فريق أ', teamB: 'فريق ب', scoreA: 5, scoreB: 3, ref: { type: 'ext', name: 'عم رجب' },
      lineup: L([[0, 'A', 2, 1, 1], [1, 'A', 0, 0, 0], [2, 'A', 3, 0, 0, 1], [3, 'B', 1, 1, 0], [4, 'B', 0, 0, 1], [5, 'B', 2, 0, 0]]), motm: pl[2].id, createdAt: now },
    { id: uid(), date: d(7), pitchId: pitch.id, teamA: 'الصقور', teamB: 'النسور', scoreA: 2, scoreB: 2, ref: { type: 'none' },
      lineup: L([[0, 'B', 1, 1, 0], [1, 'A'], [2, 'B', 1, 0, 1], [3, 'A', 0, 2, 0], [4, 'A', 0, 0, 0, 0, 1], [5, 'A', 2, 0, 0]]), motm: pl[3].id, createdAt: now },
    { id: uid(), date: d(1), pitchId: pitch2.id, teamA: 'فريق أ', teamB: 'فريق ب', scoreA: 4, scoreB: 0, ref: { type: 'player', id: pl[5].id },
      lineup: L([[0, 'A', 1, 2, 0], [2, 'A', 2, 0, 1], [4, 'A', 1, 0, 0], [1, 'B'], [3, 'B', 0, 0, 0, 1]]), motm: pl[0].id, createdAt: now },
  ];
  return { players: pl, pitches: [pitch, pitch2], matches, ...seedDomino() };
}

const OFFLINE_KEY = 'matchat-offline-v1';
function readOffline(email) {
  try { const c = JSON.parse(localStorage.getItem(OFFLINE_KEY)); return c && c.email === email ? c : null; } catch { return null; }
}

// ===================== Install (PWA) =====================
let deferredPrompt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (store) render(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('الأبلكيشن اتنزّل على موبايلك ✔'); if (store) render(); });
const installBtn = () => (!isStandalone() && (deferredPrompt || isIOS()) ? '<button class="btn small gold" data-act="install">📲 نزّل الأبلكيشن</button>' : '');
async function installApp() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch { }
    deferredPrompt = null; render();
    return;
  }
  openModal('نزّل الأبلكيشن على الآيفون', `<ol class="steps">
    <li>افتح الموقع من <b>Safari</b></li>
    <li>دوس على زرار المشاركة <b>⬆️</b> اللي تحت</li>
    <li>اختار <b>"إضافة إلى الشاشة الرئيسية"</b> (Add to Home Screen)</li>
    <li>دوس <b>"إضافة"</b> — هتلاقي أيقونة ماتشات الشلة جنب باقي الأبلكيشنز ⚽</li></ol>`,
    '<button class="btn gold" data-close>تمام</button>');
}

function makeSupaStore(sb, role, email) {
  const chk = ({ error }) => { if (error) throw error; };
  return {
    mode: 'supabase', role, email,
    async load() {
      try {
        const tables = ['players', 'pitches', 'matches', 'domino_players', 'domino_games', 'domino_sessions'];
        const res = await Promise.all(tables.map(x => sb.from(x).select('*')));
        res.forEach(chk);
        const data = Object.fromEntries(tables.map((t, i) => [t, res[i].data]));
        const ex = await sb.from('player_extras').select('*'); // optional table (added by update SQL)
        data.player_extras = ex.error ? [] : ex.data;
        if (role === 'admin') {
          const [m, r] = await Promise.all([sb.from('members').select('*'), sb.from('join_requests').select('*')]);
          data.members = m.error ? [] : m.data; data.join_requests = r.error ? [] : r.data;
        }
        try { localStorage.setItem(OFFLINE_KEY, JSON.stringify({ email, role, data })); } catch { }
        return data;
      } catch (e) {
        const cached = readOffline(email);
        if (cached?.data) { toast('مفيش نت — بتتفرج على آخر نسخة اتحفظت', 'err'); return cached.data; }
        throw e;
      }
    },
    async save(table, row) { if (role !== 'admin') throw { code: '42501' }; chk(await sb.from(table).upsert(row)); },
    async remove(table, id) { if (role !== 'admin') throw { code: '42501' }; chk(await sb.from(table).delete().eq('id', id)); },
    onChange(cb) {
      const ch = sb.channel('matchat-live');
      ['players', 'pitches', 'matches', 'player_extras', 'domino_players', 'domino_games', 'domino_sessions', ...(role === 'admin' ? ['members', 'join_requests'] : [])].forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, cb));
      ch.subscribe();
    },
    async signOut() { await sb.auth.signOut(); location.reload(); },
    async acceptRequest(mail, newRole) {
      if (role !== 'admin') throw { code: '42501' };
      chk(await sb.from('members').upsert({ email: mail, role: newRole }));
      chk(await sb.from('join_requests').delete().eq('email', mail));
    },
    async rejectRequest(mail) { if (role !== 'admin') throw { code: '42501' }; chk(await sb.from('join_requests').delete().eq('email', mail)); },
    async setMemberRole(mail, newRole) { if (role !== 'admin') throw { code: '42501' }; chk(await sb.from('members').update({ role: newRole }).eq('email', mail)); },
    async removeMember(mail) { if (role !== 'admin') throw { code: '42501' }; chk(await sb.from('members').delete().eq('email', mail)); },
  };
}

// ===================== State =====================
let store = null;
const S = {
  players: [], pitches: [], matches: [], tab: 'standings', sort: 'rating', stats: {},
  section: 'football', dplayers: [], dgames: [], dsessions: [], dtab: 'standings', dsort: 'W', psort: 'games', h2h: ['', ''],
  members: [], requests: [], extras: [], mr: {},
};
try { if (localStorage.getItem('matchat-section') === 'domino') S.section = 'domino'; } catch { }
const isAdmin = () => store?.role === 'admin';
const playerById = id => S.players.find(p => p.id === id);
const footballers = () => S.players.filter(p => p.football !== false);
const pitchById = id => S.pitches.find(p => p.id === id);
const pName = id => { const p = playerById(id); return p ? esc(p.name) : '<span class="deleted">لاعب محذوف</span>'; };

async function reload() {
  try {
    const d = await store.load();
    S.players = (d.players || []).map(normPlayer).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    S.pitches = (d.pitches || []).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
    S.matches = (d.matches || []).map(m => ({ ...m, lineup: m.lineup || {}, ref: m.ref || { type: 'none' } }));
    S.dplayers = (d.domino_players || []).map(normDPlayer).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    S.dgames = (d.domino_games || []).filter(g => Array.isArray(g.pairA) && Array.isArray(g.pairB));
    S.dsessions = d.domino_sessions || [];
    S.extras = (d.player_extras || []).filter(x => x && x.playerId);
    const before = S.requests.length, first = !S._loaded;
    S.members = (d.members || []).slice().sort((a, b) => (a.role === b.role ? a.email.localeCompare(b.email) : a.role === 'admin' ? -1 : 1));
    S.requests = (d.join_requests || []).slice().sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    S._loaded = true;
    if (!first && S.requests.length > before) toast('🔔 فيه طلب انضمام جديد');
    computeStats();
    computeDomino();
    render();
    refreshModal();
  } catch (e) { console.error(e); toast(errMsg(e), 'err'); }
}
function normPlayer(p) {
  return { ...p, fans: Array.isArray(p.fans) ? p.fans.filter(f => CLUB[f]) : [], c1: col(p.c1, '#1e88e5'), c2: col(p.c2, '#ffffff'), photo: safePhoto(p.photo) };
}
let reloadTimer;
const scheduleReload = () => { clearTimeout(reloadTimer); reloadTimer = setTimeout(reload, 250); };

// ===================== Player rating (0–10, like football apps) =====================
// Every player starts a match at 6.0, then gains or loses points for what happened in it.
// Result-related points are scaled by the share of the match the player was on the pitch.
const RATING = {
  base: 6.0,
  win: 1.0, draw: 0.3, loss: -0.5,   // match result
  gdStep: 0.1, gdCap: 0.5,           // + / − per goal of difference, capped
  goal: 0.6, assist: 0.45, bonus: 0.35, save: 0.2, interception: 0.15,
  penGoal: 0.45, penSave: 0.6,       // penalty scored (counts as a goal too) / penalty saved
  penMiss: -0.4,                     // penalty missed or saved by the keeper
  csGK: 1.0, cs: 0.4,                // clean sheet: goalkeeper / everyone else
  motm: 0.5, yellow: -0.3, red: -1.0,
  min: 1, max: 10,
  prior: 1,                          // overall rating is pulled toward 6.0 as if 1 extra full match at 6.0
};
// The 8 performance dimensions. "stat" ones are computed from real numbers; all can also get an
// admin estimate (players.skills). Estimates and real numbers are kept apart and blended 50/50.
const DIMS = [
  ['drib', 'المهارات والمراوغة', '🪄'],
  ['work', 'الحركة والمجهود البدني', '🏃'],
  ['play', 'صناعة اللعب والرؤية والتمرير', '🧠'],
  ['finish', 'الفاعلية الهجومية', '⚽'],
  ['waste', 'إهدار الفرص (أعلى = بيضيّع أقل)', '🎯'],
  ['gk', 'التصديات وحماية المرمى', '🧤'],
  ['def', 'الاعتراضات والتمركز الدفاعي', '🛡️'],
  ['impact', 'التأثير العام في الماتش', '⭐'],
];
const DIM_KEYS = DIMS.map(d => d[0]);
const r1 = x => Math.round(x * 10) / 10;
const clamp10 = x => Math.max(RATING.min, Math.min(RATING.max, x));
const COUNT_KEYS = ['g', 'a', 'bn', 'sv', 'ic', 'pg', 'pv', 'pm', 'y', 'r'];

// Minutes: a match may have a duration; each lineup entry may have its own minutes (subs).
const matchDur = m => (+m?.duration > 0 ? +m.duration : null);
const entryMin = (m, e) => (e && e.min != null && e.min !== '' ? +e.min : matchDur(m));
const entryShare = (m, e) => { const d = matchDur(m), mn = entryMin(m, e); return d && mn != null ? Math.max(0, Math.min(1, mn / d)) : 1; };

function matchRating(e, my, opp, isMotm, isGK, share = 1) {
  const R = RATING;
  let res = (my > opp ? R.win : my < opp ? R.loss : R.draw) + Math.max(-R.gdCap, Math.min(R.gdCap, (my - opp) * R.gdStep));
  if (opp === 0) res += isGK ? R.csGK : R.cs;
  let r = R.base + res * share;
  r += (+e.g || 0) * R.goal + (+e.a || 0) * R.assist + (+e.bn || 0) * R.bonus + (+e.sv || 0) * R.save + (+e.ic || 0) * R.interception;
  r += (+e.pg || 0) * R.penGoal + (+e.pv || 0) * R.penSave + (+e.pm || 0) * R.penMiss;
  if (isMotm) r += R.motm;
  r += (+e.y || 0) * R.yellow + (+e.r || 0) * R.red;
  return r1(clamp10(r));
}
// Aggregate stats (player_extras) cover several matches without a per-match split. For the
// per-match rating only, they are spread over those matches by minutes played; totals stay exact.
function extrasShare(pid, m) {
  const out = {};
  for (const x of S.extras) {
    if (x.playerId !== pid || !Array.isArray(x.matchIds) || !x.matchIds.includes(m.id)) continue;
    const linked = x.matchIds.map(id => S.matches.find(mm => mm.id === id)).filter(mm => mm?.lineup?.[pid]);
    const tot = linked.reduce((n, mm) => n + (entryMin(mm, mm.lineup[pid]) ?? 1), 0);
    const w = tot ? (entryMin(m, m.lineup[pid]) ?? 1) / tot : 0;
    COUNT_KEYS.forEach(k => { if (+x[k]) out[k] = (out[k] || 0) + (+x[k]) * w; });
  }
  return out;
}
function ratingOf(m, pid) {
  const e = m.lineup?.[pid]; if (!e || (e.t !== 'A' && e.t !== 'B')) return null;
  if (S.mr?.[m.id]?.[pid] != null) return S.mr[m.id][pid];
  const sa = +m.scoreA || 0, sbb = +m.scoreB || 0, ex = extrasShare(pid, m);
  const merged = { ...e }; COUNT_KEYS.forEach(k => { merged[k] = (+e[k] || 0) + (ex[k] || 0); });
  return matchRating(merged, e.t === 'A' ? sa : sbb, e.t === 'A' ? sbb : sa, m.motm === pid, playerById(pid)?.pos1 === 'GK', entryShare(m, e));
}
// MVP of a match: the one the admin picked, otherwise the highest-rated player (captain wins ties).
function mvpOf(m) {
  if (m.motm && m.lineup?.[m.motm]) return m.motm;
  let best = null, bv = -1;
  for (const pid of Object.keys(m.lineup || {})) {
    const v = ratingOf(m, pid); if (v == null || !playerById(pid)) continue;
    if (v > bv || (v === bv && playerById(pid)?.cap)) { best = pid; bv = v; }
  }
  return best;
}
const rtClass = v => (v >= 8 ? 'r-elite' : v >= 7 ? 'r-good' : v >= 6 ? 'r-ok' : 'r-bad');
const rtChip = (v, big) => (v == null ? '<span class="rt r-none">—</span>' : `<span class="rt ${rtClass(v)}${big ? ' big' : ''}">${v.toFixed(1)}</span>`);
function showRatingInfo() {
  const R = RATING, row = (l, v) => `<tr><td>${l}</td><td class="num" dir="ltr">${v > 0 ? '+' : ''}${v}</td></tr>`;
  openModal('إزاي الريت بيتحسب؟', `<h4 class="msec">١) ريت كل ماتش</h4>
    <p>كل لاعب بيبدأ الماتش بـ <b>${R.base.toFixed(1)}</b> وبيزيد أو يقل حسب اللي عمله، والريت بيفضل بين ${R.min} و ${R.max}. نقط النتيجة والشباك النظيفة بتتحسب على قد الدقايق اللي لعبها (البديل اللي لعب 5 دقايق من 40 بياخد ثُمنها بس).</p>
    <table class="tbl rtinfo"><tbody>
      ${row('فوز', R.win)}${row('تعادل', R.draw)}${row('خسارة', R.loss)}
      <tr><td>فرق الأجوان (لكل جون، لحد ±${R.gdCap})</td><td class="num" dir="ltr">±${R.gdStep}</td></tr>
      ${row('جون', R.goal)}${row('جون من ضربة جزاء', R.penGoal)}${row('ضربة جزاء ضايعة', R.penMiss)}${row('مساهمة', R.assist)}${row('بونص', R.bonus)}${row('تصدّي', R.save)}${row('صد ضربة جزاء', R.penSave)}${row('اعتراض', R.interception)}
      ${row('شباك نظيفة — حارس', R.csGK)}${row('شباك نظيفة — باقي الفريق', R.cs)}
      ${row('رجل الماتش', R.motm)}${row('كارت أصفر', R.yellow)}${row('كارت أحمر', R.red)}
    </tbody></table>
    <h4 class="msec">٢) تقييم الأداء العام (الريت في جدول الترتيب)</h4>
    <p>متوسط ٨ مهارات، كل واحدة من 10:</p>
    <ul class="dimlist">${DIMS.map(([, l, i]) => `<li>${i} ${l}</li>`).join('')}</ul>
    <p class="muted" style="font-size:13px">الفاعلية الهجومية والمساهمات والتصديات والاعتراضات والجزاء الضايع بتتحسب من الأرقام الفعلية لكل ماتش كامل لعبه اللاعب (يعني على قد دقايقه)، والتأثير العام = متوسط ريت ماتشاته. المهارات والمجهود وأي تقييم تقديري بيحطه الأدمن في بروفايل اللاعب، ولو فيه رقم فعلي وتقدير لنفس المهارة بيتاخد متوسطهم. المهارة اللي مالهاش أي بيانات مش بتدخل في الحساب. وفي الآخر الريت بيتسحب شوية ناحية ${R.base.toFixed(1)} للي لعب دقايق قليلة، عشان محدش يتظلم أو يتصدر بدقايق قليلة.</p>`);
}

// ===================== Stats (all derived from matches + aggregate extras) =====================
const matchesAsc = () => [...S.matches].sort((a, b) => (a.date === b.date ? String(a.createdAt).localeCompare(String(b.createdAt)) : String(a.date).localeCompare(String(b.date))));
function blankStats() {
  return { played: 0, W: 0, D: 0, L: 0, g: 0, a: 0, bn: 0, sv: 0, ic: 0, pg: 0, pv: 0, pm: 0, y: 0, r: 0, motm: 0, mvp: 0, cs: 0, refd: 0,
    share: 0, minutes: 0, minutesKnown: false, rating: 0, avgR: 0, ratings: [], dims: {}, winPct: 0, results: [], pitches: {} };
}
function computeStats() {
  const st = {};
  S.players.forEach(p => { st[p.id] = blankStats(); });
  S.mr = {};
  const wsum = {};
  const ms = matchesAsc();
  for (const m of ms) {
    const sa = +m.scoreA || 0, sbb = +m.scoreB || 0;
    S.mr[m.id] = {};
    for (const [pid, e] of Object.entries(m.lineup || {})) {
      const s = st[pid]; if (!s || (e.t !== 'A' && e.t !== 'B')) continue;
      const my = e.t === 'A' ? sa : sbb, opp = e.t === 'A' ? sbb : sa;
      const res = my > opp ? 'W' : my < opp ? 'L' : 'D', sh = entryShare(m, e), mn = entryMin(m, e);
      s.played++; s[res]++; s.results.push(res); s.share += sh;
      if (mn != null) { s.minutes += mn; s.minutesKnown = true; }
      s.g += (+e.g || 0) + (+e.pg || 0);
      ['a', 'bn', 'sv', 'ic', 'pg', 'pv', 'pm', 'y', 'r'].forEach(k => { s[k] += +e[k] || 0; });
      if (opp === 0) s.cs++;
      if (m.motm === pid) s.motm++;
      if (m.pitchId) s.pitches[m.pitchId] = (s.pitches[m.pitchId] || 0) + 1;
    }
    if (m.ref?.type === 'player' && st[m.ref.id]) st[m.ref.id].refd++;
  }
  // aggregate stats recorded for several matches at once (exact totals, no per-match split)
  for (const x of S.extras) {
    const s = st[x.playerId]; if (!s) continue;
    s.g += (+x.g || 0) + (+x.pg || 0);
    ['a', 'bn', 'sv', 'ic', 'pg', 'pv', 'pm', 'y', 'r'].forEach(k => { s[k] += +x[k] || 0; });
  }
  // per-match ratings + MVPs (after extras are known)
  for (const m of ms) {
    for (const [pid, e] of Object.entries(m.lineup || {})) {
      const s = st[pid]; if (!s || (e.t !== 'A' && e.t !== 'B')) continue;
      const v = ratingOf(m, pid); S.mr[m.id][pid] = v;
      const sh = entryShare(m, e);
      s.ratings.push(v); wsum[pid] = (wsum[pid] || 0) + v * sh;
    }
    const mv = mvpOf(m); if (mv && st[mv]) st[mv].mvp++;
  }
  for (const p of S.players) {
    const s = st[p.id];
    s.winPct = s.played ? Math.round((s.W / s.played) * 100) : 0;
    s.form = s.results.slice(-5).reverse(); // newest first
    s.gpm = s.share ? (s.g / s.share) : 0;
    s.avgR = s.share ? r1(wsum[p.id] / s.share) : 0;
    s.lastR = s.ratings.slice(-5).reverse();
    const fav = Object.entries(s.pitches).sort((a, b) => b[1] - a[1])[0];
    s.favPitch = fav ? { id: fav[0], n: fav[1] } : null;
    // 8 performance dimensions: real-number part + admin estimate part, kept apart
    const per = k => (s.share ? s[k] / s.share : 0);
    const statDim = {
      finish: s.share ? clamp10(5 + 2.5 * per('g')) : null,
      play: s.share ? clamp10(5 + 3 * per('a')) : null,
      gk: s.share && (s.sv + s.pv) ? clamp10(5 + per('sv') + 1.5 * per('pv')) : null,
      def: s.share && s.ic ? clamp10(5 + 0.8 * per('ic')) : null,
      waste: s.share && s.pm ? clamp10(7 - 1.5 * per('pm')) : null,
      impact: s.share ? s.avgR : null,
    };
    const sk = p.skills && typeof p.skills === 'object' ? p.skills : {};
    const vals = [];
    for (const k of DIM_KEYS) {
      const a = statDim[k] ?? null, b = Number.isFinite(+sk[k]) && +sk[k] >= 1 ? clamp10(+sk[k]) : null;
      const v = a != null && b != null ? (a + b) / 2 : (a ?? b);
      s.dims[k] = { v: v == null ? null : r1(v), stat: a == null ? null : r1(a), est: b };
      if (v != null && s.played) vals.push(v);
    }
    const raw = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : 0;
    s.rating = s.played ? r1((raw * s.share + RATING.base * RATING.prior) / (s.share + RATING.prior)) : 0;
  }
  S.stats = st;
}
const statsOf = id => S.stats[id] || blankStats();
const fmtMin = s => (s.minutesKnown ? `${s.minutes} د` : '—');
// ===================== Visual pieces =====================
let svgN = 0;
function shirtSVG(c1, c2, pt, num, size = 48) {
  c1 = col(c1, '#1e88e5'); c2 = col(c2, '#ffffff');
  const id = 'sh' + (++svgN);
  const body = 'M33 8 L42 5 Q50 13 58 5 L67 8 L94 24 L84 42 L74 36 L74 94 L26 94 L26 36 L16 42 L6 24 Z';
  let f = `<rect width="100" height="100" fill="${c1}"/>`;
  switch (pt) {
    case 'sleeves': f += `<path d="M33 8 L6 24 L16 42 L26 36 L29 20 Z M67 8 L94 24 L84 42 L74 36 L71 20 Z" fill="${c2}"/>`; break;
    case 'stripes': for (let x = 30; x < 74; x += 12) f += `<rect x="${x}" y="0" width="6" height="100" fill="${c2}"/>`; break;
    case 'hoops': for (let y = 18; y < 100; y += 16) f += `<rect x="0" y="${y}" width="100" height="8" fill="${c2}"/>`; break;
    case 'halves': f += `<rect x="50" y="0" width="50" height="100" fill="${c2}"/>`; break;
    case 'sash': f += `<line x1="24" y1="4" x2="86" y2="100" stroke="${c2}" stroke-width="15"/>`; break;
    case 'band': f += `<rect x="42" y="0" width="16" height="100" fill="${c2}"/>`; break;
    case 'chestbands': f += `<rect x="0" y="28" width="100" height="6" fill="${c2}"/><rect x="0" y="38" width="100" height="6" fill="${c2}"/>`; break;
    default: break; // solid
  }
  const plainBg = ['solid', 'sleeves', 'chestbands'].includes(pt) || !pt;
  const txt = plainBg && contrast(c1, c2) >= 2 ? c2 : (lum(c1) > .45 ? '#111111' : '#ffffff');
  const stroke = lum(txt) > .45 ? '#000000' : '#ffffff';
  const n = esc(String(num ?? '').slice(0, 3));
  const fs = n.length >= 3 ? 20 : 26;
  return `<svg class="shirt" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
    <g clip-path="url(#${id})">${f}</g>
    <path d="M42 5 Q50 13 58 5" fill="none" stroke="${c2}" stroke-width="3"/>
    <path d="${body}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2" stroke-linejoin="round"/>
    ${n ? `<text x="50" y="${pt === 'chestbands' ? 76 : 70}" text-anchor="middle" font-family="Lalezar, Cairo, sans-serif" font-size="${fs}" fill="${txt}" stroke="${stroke}" stroke-width="1" paint-order="stroke" style="direction:ltr">${n}</text>` : ''}
  </svg>`;
}
function badge(name) {
  const c = CLUB[name]; if (!c) return '';
  return `<span class="badge" title="${esc(name)}" style="background:linear-gradient(135deg,${c[1]} 50%,${c[2]} 50%)">${c[4]}</span>`;
}
function badges(p) {
  if (!p) return '';
  const h = (p.fans || []).map(badge).join('') + (p.cap ? '<span class="badge cap" title="كابتن الشلة">C</span>' : '');
  return h ? `<span class="badges">${h}</span>` : '';
}
function avatar(p, size = 72) {
  const ph = safePhoto(p.photo);
  if (ph) return `<img class="avatar" src="${ph}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
  const ch = esc((p.name || '؟').trim().charAt(0));
  return `<div class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .45)}px;background:linear-gradient(135deg,${col(p.c1, '#1e88e5')} 50%,${col(p.c2, '#ffffff')} 50%)">${ch}</div>`;
}
const formChips = f => (f.length ? `<div class="form">${f.map(r => `<span class="fchip ${r}">${{ W: 'ف', D: 'ت', L: 'خ' }[r]}</span>`).join('')}</div>` : '<div class="meta" style="margin-top:6px">لسه ملعبش</div>');
const posText = (p, short = true) => [posLabel(p.pos1, short), posLabel(p.pos2, short)].filter(Boolean).join(' / ');
const empty = (icon, text) => `<div class="card empty"><span class="big">${icon}</span>${text}</div>`;

const CHALK = `<svg class="chalk" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="#fff" stroke-width="2">
    <rect x="8" y="8" width="384" height="184" rx="2"/>
    <line x1="200" y1="8" x2="200" y2="192"/>
    <circle cx="200" cy="100" r="36"/><circle cx="200" cy="100" r="2.5" fill="#fff"/>
    <rect x="8" y="50" width="54" height="100"/><rect x="8" y="78" width="20" height="44"/>
    <rect x="338" y="50" width="54" height="100"/><rect x="372" y="78" width="20" height="44"/>
    <path d="M62 82 A22 22 0 0 1 62 118"/><path d="M338 82 A22 22 0 0 0 338 118"/>
  </g></svg>`;

// ===================== Render =====================
function render() {
  const dom = S.section === 'domino';
  const goals = S.matches.reduce((n, m) => n + (+m.scoreA || 0) + (+m.scoreB || 0), 0);
  const tabs = [['standings', 'الترتيب'], ['matches', 'الماتشات'], ['players', 'اللاعيبة'], ['pitches', 'الملاعب']];
  const secSwitch = `<div class="secswitch" role="tablist" aria-label="القسم">
      <button class="${dom ? '' : 'on'}" data-section="football" role="tab" aria-selected="${!dom}">⚽ الكورة</button>
      <button class="${dom ? 'on' : ''}" data-section="domino" role="tab" aria-selected="${dom}">${tileSVG(6, 4, 22, true)} الدومنة</button></div>`;
  const top = store.mode === 'demo'
    ? `<div class="topbar"><span>وضع تجريبي (البيانات على الجهاز ده بس)</span>
        <span class="row" style="gap:6px">${installBtn()}<button class="btn small" data-act="demo-role">${isAdmin() ? 'جرّب كمشاهد' : 'رجوع كأدمن'}</button></span></div>`
    : `<div class="topbar"><span class="who">${esc(store.email)}</span><span class="row" style="gap:6px">${installBtn()}${isAdmin() ? `<button class="btn small" data-act="members">👥 الشلة${S.requests.length ? `<span class="reqdot">${S.requests.length}</span>` : ''}</button>` : ''}<button class="btn small ghost" data-act="signout">خروج</button></span></div>`;
  $('#app').innerHTML = `<div class="wrap">
    ${top}
    <header class="hdr ${dom ? 'felt' : ''}">${dom ? DOMINO_DECO : CHALK}
      <h1>ماتشات الشلة</h1>
      <div class="role ${isAdmin() ? 'admin' : ''}">${isAdmin() ? '🎖️ الكابتن — الصافرة في إيدك' : '👀 في المدرّج — اتفرج وشجّع'}</div>
      <p class="sub">${dom ? 'الدومنة مش حظ… الأرقام بتقول مين بيقفل ومين بيتقفل عليه' : 'الكورة مش بالكلام… الأرقام هنا هي اللي بتتكلم'}</p>
      ${secSwitch}
      ${dom ? dominoTiles() : `<div class="tiles">
        <div class="tile"><b>${S.matches.length}</b><span>ماتش</span></div>
        <div class="tile"><b>${goals}</b><span>جون</span></div>
        <div class="tile"><b>${footballers().length}</b><span>لاعيب</span></div>
        <div class="tile"><b>${S.pitches.length}</b><span>ملعب</span></div>
      </div>`}
    </header>
    ${dom ? dominoTabs() : `<nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab ${S.tab === k ? 'on' : ''}" role="tab" aria-selected="${S.tab === k}" data-tab="${k}">${l}</button>`).join('')}</nav>`}
    <main id="view">${dom ? dominoView() : views[S.tab]()}</main>
    ${isAdmin() ? (dom ? '<button class="btn gold fab big" data-act="new-session">+ قعدة جديدة</button>' : '<button class="btn gold fab" data-act="new-match">+ ماتش جديد</button>') : ''}
  </div>`;
}

// Tie-break: when two players are equal on the compared stat, the captain goes first.
const capFirst = (x, y) => (y.p.cap ? 1 : 0) - (x.p.cap ? 1 : 0);
const SORTS = [['rating', 'الريت'], ['g', 'الأهداف'], ['a', 'المساهمات'], ['sv', 'التصديات'], ['ic', 'الاعتراضات'], ['minutes', 'الدقايق'], ['mvp', 'MVP'], ['winPct', 'نسبة الفوز'], ['bn', 'البونص']];
const views = {
  standings() {
    const rows = S.players.map(p => ({ p, s: statsOf(p.id) })).filter(x => x.s.played > 0);
    if (!rows.length) return empty('🏆', 'لسه مفيش ماتشات متسجلة… أول ماتش هيحرّك الجدول');
    const leader = (key, label, icon) => {
      const best = [...rows].sort((x, y) => y.s[key] - x.s[key] || capFirst(x, y) || y.s.rating - x.s.rating)[0];
      const ok = best && best.s[key] > 0;
      const val = ok ? (key === 'rating' ? best.s.rating.toFixed(1) : best.s[key]) : '—';
      return `<div class="card leader" ${ok ? `data-player="${esc(best.p.id)}"` : ''}><div class="ic">${icon}</div><div class="lbl">${label}</div>
        <div class="val">${val}</div><div class="nm">${ok ? esc(best.p.name) : 'لسه'}</div></div>`;
    };
    const k = S.sort;
    rows.sort((x, y) => y.s[k] - x.s[k] || capFirst(x, y) || y.s.rating - x.s.rating || y.s.g - x.s.g || x.p.name.localeCompare(y.p.name, 'ar'));
    const th = (key, label) => `<th class="${k === key ? 'sorted' : ''}">${label}</th>`;
    return `<div class="leaders" style="margin-top:16px">
        ${leader('rating', 'أفضل لاعب', '👑')}${leader('g', 'الهدّاف', '⚽')}${leader('a', 'ملك المساهمات', '🎯')}${leader('sv', 'ملك التصديات', '🧤')}${leader('ic', 'ملك الاعتراضات', '🛡️')}${leader('mvp', 'أكتر MVP', '⭐')}${leader('bn', 'ملك البونص', '💎')}${leader('cs', 'أنضف شباك', '🧱')}</div>
      <div class="bar"><h2>جدول الترتيب <button class="btn small ghost" data-act="rating-info">ℹ️ إزاي الريت بيتحسب؟</button></h2><div class="chips">${SORTS.map(([s, l]) => `<button class="chip ${k === s ? 'on' : ''}" data-sort="${s}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl"><thead><tr>
        <th>#</th><th class="pl">اللاعب</th>${th('rating', 'الريت')}<th>لعب</th>${th('minutes', 'دقايق')}<th>ف</th><th>ت</th><th>خ</th>${th('winPct', 'فوز %')}${th('g', 'أهداف')}${th('a', 'مساهمات')}${th('sv', 'تصديات')}${th('ic', 'اعتراضات')}${th('bn', 'بونص')}<th>جزاء</th><th>جزاء ضايع</th><th>صد جزاء</th>${th('mvp', 'MVP')}<th>شباك نظيفة</th>
      </tr></thead><tbody>
      ${rows.map(({ p, s }, i) => `<tr data-player="${esc(p.id)}"><td class="rank">${i + 1}</td><td class="pl"><b>${esc(p.name)}</b>${badges(p)}</td><td>${rtChip(s.rating)}</td>
        <td>${s.played}</td><td>${fmtMin(s)}</td><td>${s.W}</td><td>${s.D}</td><td>${s.L}</td><td>${s.winPct}%</td>
        <td class="num">${s.g}</td><td>${s.a}</td><td>${s.sv}</td><td>${s.ic}</td><td>${s.bn}</td><td>${s.pg}</td><td>${s.pm}</td><td>${s.pv}</td><td>${s.mvp}</td><td>${s.cs}</td></tr>`).join('')}
      </tbody></table></div>`;
  },
  matches() {
    const list = matchesAsc().reverse();
    const head = `<div class="bar"><h2>الماتشات</h2>${isAdmin() && !kaminDone() ? '<button class="btn" data-act="kamin-import">📥 ماتشين كامين الصفني</button>' : ''}</div>`;
    if (!list.length) return head + empty('📋', isAdmin() ? 'مفيش ماتشات لسه — دوس "+ ماتش جديد" وسجّل أول ماتش' : 'مفيش ماتشات لسه — استنى الكابتن يسجّل');
    return head + `<div class="grid">${list.map(matchCard).join('')}</div>`;
  },
  players() {
    const head = `<div class="bar"><h2>اللاعيبة</h2>${isAdmin() ? '<button class="btn" data-act="new-player">+ لاعب جديد</button>' : ''}</div>`;
    if (!footballers().length) return head + empty('👟', isAdmin() ? 'الشلة لسه فاضية — ضيف أول لاعب' : 'لسه مفيش لاعيبة');
    return head + `<div class="grid">${footballers().map(playerCard).join('')}</div>`;
  },
  pitches() {
    const head = `<div class="bar"><h2>الملاعب</h2>${isAdmin() ? '<button class="btn" data-act="new-pitch">+ ملعب جديد</button>' : ''}</div>`;
    if (!S.pitches.length) return head + empty('🏟️', isAdmin() ? 'ضيف الملاعب اللي بتلعبوا فيها' : 'لسه مفيش ملاعب');
    const cnt = id => S.matches.filter(m => m.pitchId === id).length;
    return head + `<div class="grid one">${S.pitches.map(t => `<div class="card pitch">
      <div><div class="nm">🏟️ ${esc(t.name)}</div><div class="meta">${[t.area, t.type].filter(Boolean).map(esc).join(' · ')}</div>
        ${isAdmin() ? `<div class="row" style="margin-top:8px;gap:6px"><button class="btn small" data-edit-pitch="${esc(t.id)}">تعديل</button><button class="btn small danger" data-del-pitch="${esc(t.id)}">مسح</button></div>` : ''}</div>
      <div class="cnt"><b>${cnt(t.id)}</b><span>ماتش</span></div></div>`).join('')}</div>`;
  },
};

function matchCard(m) {
  const pt = pitchById(m.pitchId);
  return `<div class="card mcard" data-match="${esc(m.id)}" role="button" tabindex="0">
    <div class="top"><span>📅 ${fmtDate(m.date)}</span><span>${pt ? '🏟️ ' + esc(pt.name) : (m.pitchId ? '🏟️ ملعب محذوف' : '')}</span></div>
    <div class="board"><div class="team">${esc(m.teamA || 'فريق أ')}</div><div class="score">${+m.scoreB || 0} - ${+m.scoreA || 0}</div><div class="team">${esc(m.teamB || 'فريق ب')}</div></div>
    ${(() => { const mv = mvpOf(m), d = matchDur(m); return mv || d ? `<div class="top" style="margin-top:8px">${mv ? `<span>⭐ ${pName(mv)}</span>` : '<span></span>'}${d ? `<span>⏱️ ${d}د</span>` : ''}</div>` : ''; })()}
  </div>`;
}
function playerCard(p) {
  const s = statsOf(p.id), age = ageOf(p.birthDate);
  return `<div class="card pcard" data-player="${esc(p.id)}" role="button" tabindex="0">
    <span class="shirt-mini">${shirtSVG(p.c1, p.c2, p.pt, p.num, 36)}</span>
    ${avatar(p, 72)}
    <div class="nm">${esc(p.name)}${badges(p)}</div>
    ${p.nick ? `<div class="nick">"${esc(p.nick)}"</div>` : ''}
    <div class="meta">${[age != null ? age + ' سنة' : '', posText(p)].filter(Boolean).map(esc).join(' · ')}</div>
    <div class="statline">${s.played ? rtChip(s.rating) + ' · ' : ''}ماتشات <b>${s.played}</b> · أهداف <b>${s.g}</b> · مساهمات <b>${s.a}</b></div>
    ${formChips(s.form)}
  </div>`;
}

// ===================== Detail views =====================
function refreshModal() {
  if (!modalCtx) return;
  if (dominoRefresh(modalCtx)) return;
  if (modalCtx.kind === 'members') return showMembers(true);
  if (modalCtx.kind === 'match') { if (S.matches.some(m => m.id === modalCtx.id)) showMatch(modalCtx.id, true); else closeModal(); }
  if (modalCtx.kind === 'player') { if (playerById(modalCtx.id)) showPlayer(modalCtx.id, true); else closeModal(); }
}

function showMatch(id, keepScroll) {
  const m = S.matches.find(x => x.id === id); if (!m) return;
  const prevScroll = keepScroll ? $('#ov')?.scrollTop : 0;
  const pt = pitchById(m.pitchId);
  let ref = 'من غير حكم';
  if (m.ref?.type === 'player') ref = pName(m.ref.id);
  else if (m.ref?.type === 'ext') ref = esc(m.ref.name || 'حكم من برّه') + ' (من برّه)';
  const side = t => {
    const ents = Object.entries(m.lineup || {}).filter(([, e]) => e.t === t);
    if (!ents.length) return '<div class="meta" style="text-align:center">مفيش تشكيلة</div>';
    return ents.map(([pid, e]) => {
      const ev = [];
      if (+e.g) ev.push(`<span>⚽ ${+e.g}</span>`);
      if (+e.pg) ev.push(`<span title="جون جزاء">⚽ج ${+e.pg}</span>`);
      if (+e.pm) ev.push(`<span title="جزاء ضايع">❌ج ${+e.pm}</span>`);
      if (+e.pv) ev.push(`<span title="صد جزاء">🧤ج ${+e.pv}</span>`);
      if (+e.a) ev.push(`<span title="مساهمات">🎯 ${+e.a}</span>`);
      if (+e.bn) ev.push(`<span>💎 ${+e.bn}</span>`);
      if (+e.sv) ev.push(`<span title="تصديات">🧤 ${+e.sv}</span>`);
      if (+e.ic) ev.push(`<span title="اعتراضات">🛡️ ${+e.ic}</span>`);
      { const d = matchDur(m), mn = entryMin(m, e); if (d && mn != null && mn < d) ev.push(`<span class="subm" title="دقايق اللعب">⏱️ ${mn}د</span>`); }
      if (+e.y) ev.push(`<span>🟨 ${+e.y}</span>`);
      if (+e.r) ev.push(`<span>🟥 ${+e.r}</span>`);
      if (mvpOf(m) === pid) ev.push('<span class="motm-b">⭐ MVP</span>');
      const p = playerById(pid);
      return `<div class="lp"><span class="nm">${rtChip(ratingOf(m, pid))} ${pName(pid)}${p ? badges(p) : ''}</span><span class="ev">${ev.join('')}</span></div>`;
    }).join('');
  };
  const body = `<div class="det-board">
      <div class="info-row"><span class="pill">📅 ${fmtDate(m.date)}</span><span class="pill">🏟️ ${pt ? esc(pt.name) : (m.pitchId ? 'ملعب محذوف' : 'من غير ملعب')}</span><span class="pill">🧑‍⚖️ ${ref}</span>${matchDur(m) ? `<span class="pill">⏱️ ${matchDur(m)} دقيقة</span>` : ''}</div>
      <div class="board"><div class="team">${esc(m.teamA || 'فريق أ')}</div><div class="score">${+m.scoreB || 0} - ${+m.scoreA || 0}</div><div class="team">${esc(m.teamB || 'فريق ب')}</div></div>
    </div>
    <div class="lineups"><div class="card lineup"><h5>${esc(m.teamA || 'فريق أ')}</h5>${side('A')}</div><div class="card lineup"><h5>${esc(m.teamB || 'فريق ب')}</h5>${side('B')}</div></div>
    ${mvpOf(m) ? `<p style="text-align:center;margin:14px 0 0">⭐ MVP: <b style="color:var(--gold)">${pName(mvpOf(m))}</b>${m.motm ? '' : ' <span class="meta">(أعلى ريت في الماتش)</span>'}</p>` : ''}
    ${S.extras.some(x => (x.matchIds || []).includes(m.id)) ? `<p class="meta" style="text-align:center;margin:8px 0 0">📊 أرقام الماتش ده متسجلة مجمّعة مع ماتشات تانية في نفس اليوم (بتظهر في بروفايل كل لاعب)</p>` : ''}`;
  const foot = isAdmin() ? `<button class="btn gold" data-edit-match="${esc(m.id)}">تعديل</button><button class="btn danger" data-del-match="${esc(m.id)}">مسح الماتش</button>` : '';
  const ov = openModal('تفاصيل الماتش', body, foot, { kind: 'match', id });
  if (prevScroll) ov.scrollTop = prevScroll;
}

function dimBars(s) {
  if (!s.played) return '<div class="meta">لسه ملعبش</div>';
  return `<div class="dims">${DIMS.map(([k, l, i]) => {
    const d = s.dims[k] || {}; const v = d.v;
    const src = [d.stat != null ? `📊 ${d.stat.toFixed(1)}` : '', d.est != null ? `✍️ ${(+d.est).toFixed(1)}` : ''].filter(Boolean).join(' · ');
    return `<div class="dim"><div class="dim-h"><span>${i} ${l}</span>${rtChip(v)}</div>
      <div class="dim-bar"><i class="${v == null ? '' : rtClass(v)}" style="width:${v == null ? 0 : v * 10}%"></i></div>
      <div class="meta dim-src">${src || 'مفيش بيانات — مش داخلة في الحساب'}</div></div>`;
  }).join('')}</div>`;
}
function extrasList(pid) {
  const xs = S.extras.filter(x => x.playerId === pid);
  if (!xs.length) return '';
  return `<div class="sec"><h4>أرقام مجمّعة لأكتر من ماتش</h4>${xs.map(x => {
    const bits = [['g', '⚽ أهداف'], ['a', '🎯 مساهمات'], ['sv', '🧤 تصديات'], ['ic', '🛡️ اعتراضات'], ['bn', '💎 بونص'], ['pg', '⚽ج جزاء'], ['pv', '🧤ج صد جزاء'], ['pm', '❌ج جزاء ضايع']]
      .filter(([k]) => +x[k]).map(([k, l]) => `<span class="pill">${l} ${+x[k]}</span>`).join('') || '<span class="meta">كله صفر</span>';
    return `<div class="xrow"><div class="meta">📅 ${fmtDate(x.date)}${x.label ? ' · ' + esc(x.label) : ''} · ${(x.matchIds || []).length} ماتش</div><div class="pinfo" style="justify-content:flex-start">${bits}</div></div>`;
  }).join('')}<p class="meta" style="font-size:12px">الأرقام دي متضافة على إحصائياته، ومش متقسمة على كل ماتش لوحده.</p></div>`;
}
function showPlayer(id, keepScroll) {
  const p = playerById(id); if (!p) return;
  const prevScroll = keepScroll ? $('#ov')?.scrollTop : 0;
  const s = statsOf(id), age = ageOf(p.birthDate);
  const tiles = [
    ['ماتشات', s.played], ['دقايق', fmtMin(s)], ['فوز', s.W], ['تعادل', s.D], ['خسارة', s.L], ['نسبة الفوز', s.winPct + '%'], ['أهداف', s.g], ['مساهمات', s.a], ['تصديات', s.sv], ['اعتراضات', s.ic], ['بونص', s.bn], ['أجوان جزاء', s.pg], ['جزاء ضايع', s.pm], ['صد جزاء', s.pv],
    ['أهداف/ماتش', s.gpm.toFixed(2)], ['G+C', s.g + s.a], ['MVP', s.mvp], ['رجل الماتش', s.motm], ['شباك نظيفة', s.cs], ['كروت صفرا', s.y], ['كروت حمرا', s.r], ['ماتشات حكّمها', s.refd], ['متوسط الماتشات', s.played ? s.avgR.toFixed(1) : '—'],
  ];
  const fav = s.favPitch ? pitchById(s.favPitch.id) : null;
  const info = [
    p.nick ? `<span class="pill">"${esc(p.nick)}"</span>` : '',
    age != null ? `<span class="pill">🎂 ${age} سنة</span>` : '',
    p.pos1 ? `<span class="pill">📍 الأساسي: ${esc(posLabel(p.pos1))}</span>` : '',
    p.pos2 ? `<span class="pill">↔️ التاني: ${esc(posLabel(p.pos2))}</span>` : '',
    p.foot ? `<span class="pill">🦶 ${esc(p.foot)}</span>` : '',
    p.club ? `<span class="pill">👕 تيشيرت ${esc(p.club)}</span>` : '',
  ].join('');
  const body = `<div class="card banner" style="background:linear-gradient(135deg,${p.c1},${p.c2})">
      <span class="shirt-big">${shirtSVG(p.c1, p.c2, p.pt, p.num, 64)}</span>
      <div style="display:flex;justify-content:center">${avatar(p, 120)}</div>
      <h2>${esc(p.name)}${badges(p)}</h2>
      <div class="pinfo">${info}</div>
    </div>
    <div class="rtbanner">${rtChip(s.played ? s.rating : null, true)}<div><b>الريت</b><span class="meta">${s.played ? `من ${s.played} ماتش · <button class="linkbtn" data-act="rating-info">إزاي بيتحسب؟</button>` : 'لسه ملعبش'}</span></div></div>
    <div class="stiles" style="margin-top:14px">${tiles.map(([l, v]) => `<div class="stile"><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>
    <div class="sec"><h4>تقييم الأداء <span class="meta" style="font-weight:400">— 📊 من الأرقام · ✍️ تقديري</span></h4>${dimBars(s)}</div>
    ${extrasList(p.id)}
    <div class="sec"><h4>الملعب المفضّل</h4><div>${fav ? `🏟️ ${esc(fav.name)} <span class="meta">(${s.favPitch.n} ماتش)</span>` : (s.favPitch ? 'ملعب محذوف' : '<span class="meta">لسه</span>')}</div></div>
    <div class="sec"><h4>آخر ٥ ماتشات</h4>${formChips(s.form)}${s.lastR.length ? `<div class="form" style="margin-top:6px">${s.lastR.map(v => rtChip(v)).join('')}</div>` : ''}</div>`;
  const foot = isAdmin() ? `<button class="btn gold" data-edit-player="${esc(p.id)}">تعديل</button><button class="btn danger" data-del-player="${esc(p.id)}">مسح اللاعب</button>` : '';
  const ov = openModal('بروفايل اللاعب', body, foot, { kind: 'player', id });
  if (prevScroll) ov.scrollTop = prevScroll;
}

// ===================== Write helpers =====================
async function write(fn, okMsg) {
  if (!isAdmin()) { toast(DENIED, 'err'); return false; }
  try { await fn(); toast(okMsg, 'ok'); await reload(); return true; }
  catch (e) { console.error(e); toast(errMsg(e), 'err'); return false; }
}
async function del(table, id, text) {
  if (!isAdmin()) { toast(DENIED, 'err'); return; }
  if (!(await confirmBox(text))) return;
  if (await write(() => store.remove(table, id), 'اتمسح 🗑️')) closeModal();
}

// ===================== Pitch form =====================
function pitchForm(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const t = id ? S.pitches.find(x => x.id === id) : null;
  const body = `<div class="fgrid">
    <label class="f full">اسم الملعب *<input class="in" id="pf-name" maxlength="${LIMITS.name}" value="${esc(t?.name)}" required></label>
    <label class="f">المنطقة<input class="in" id="pf-area" maxlength="${LIMITS.area}" value="${esc(t?.area)}"></label>
    <label class="f">النوع<select class="in" id="pf-type">${PITCH_TYPES.map(x => `<option ${(t?.type || 'خماسي') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>`;
  const ov = openModal(t ? 'تعديل ملعب' : 'ملعب جديد', body, '<button class="btn gold" data-save>حفظ</button><button class="btn" data-close>إلغاء</button>');
  $('[data-save]', ov).onclick = async () => {
    const name = clip($('#pf-name').value, LIMITS.name);
    if (!name) return toast('اكتب اسم الملعب', 'err');
    const type = PITCH_TYPES.includes($('#pf-type').value) ? $('#pf-type').value : 'خماسي';
    const row = { id: t?.id || uid(), name, area: clip($('#pf-area').value, LIMITS.area) || null, type, createdAt: t?.createdAt || new Date().toISOString() };
    if (await write(() => store.save('pitches', row), 'اتحفظ ✔')) closeModal();
  };
}

// ===================== Player form =====================
function cropPhoto(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error('not image'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const S2 = 320, c = document.createElement('canvas'); c.width = c.height = S2;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, S2, S2);
      URL.revokeObjectURL(url);
      let q = .82, out = c.toDataURL('image/jpeg', q);
      while (out.length > MAX_PHOTO && q > .3) { q -= .12; out = c.toDataURL('image/jpeg', q); }
      out.length <= MAX_PHOTO ? res(out) : rej(new Error('too big'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
    img.src = url;
  });
}

function playerForm(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const p = id ? playerById(id) : null;
  const f = {
    photo: p?.photo || '', c1: p?.c1 || '#1e88e5', c2: p?.c2 || '#ffffff', pt: p?.pt || 'sleeves', club: p?.club || '',
    fans: [...(p?.fans || [])], cap: !!p?.cap,
  };
  const posOpts = (sel, exclude, placeholder) => `<option value="">${placeholder}</option>` + POS.filter(x => x[0] !== exclude || !exclude).map(([k, l]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${l}</option>`).join('');
  const body = `<div class="fgrid">
    <div class="full photo-pick"><span id="pf-av"></span>
      <div class="row" style="gap:6px"><label class="btn small" style="cursor:pointer">📷 اختار صورة<input type="file" id="pf-photo" accept="image/*" hidden></label>
      <button class="btn small danger" id="pf-photo-rm" type="button">شيل الصورة</button></div></div>
    <label class="f">الاسم *<input class="in" id="pf-name" maxlength="${LIMITS.name}" value="${esc(p?.name)}"></label>
    <label class="f">اللقب<input class="in" id="pf-nick" maxlength="${LIMITS.nick}" value="${esc(p?.nick)}"></label>
    <label class="f">تاريخ الميلاد <small>السن: <span class="age-pill" id="pf-age">—</span></small><input class="in" type="date" id="pf-birth" max="${todayISO()}" value="${esc(p?.birthDate)}"></label>
  </div>
  <div class="sec"><h4>الكورة</h4><div class="fgrid">
    <label class="f">رقم التيشيرت<input class="in" id="pf-num" inputmode="numeric" maxlength="3" value="${esc(p?.num)}"></label>
    <label class="f">المركز الأساسي *<select class="in" id="pf-pos1">${posOpts(p?.pos1, null, 'اختار…')}</select></label>
    <label class="f">المركز التاني<select class="in" id="pf-pos2"></select></label>
    <label class="f">الرجل المفضّلة<select class="in" id="pf-foot"><option value="">—</option>${FEET.map(x => `<option ${p?.foot === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" id="pf-cap" ${f.cap ? 'checked' : ''}> كابتن الشلة 🎖️</label>
  </div></div>
  <div class="sec"><h4>التقييم التقديري ✍️ <span class="meta" style="font-weight:400">(اختياري — من 1 لـ 10، سيبه فاضي لو مش متأكد)</span></h4>
    <p class="meta" style="margin:-4px 0 10px">ده رأيك في مستوى اللاعب، ومنفصل عن الأرقام الفعلية. لو فيه رقم فعلي لنفس المهارة، الريت بياخد متوسطهم.</p>
    <div class="fgrid skills-grid">${DIMS.map(([k, l, i]) => `<label class="f">${i} ${l}<input class="in" type="number" min="1" max="10" step="0.5" inputmode="decimal" data-skill="${k}" value="${p?.skills && Number.isFinite(+p.skills[k]) && p.skills[k] !== null ? +p.skills[k] : ''}"></label>`).join('')}</div></div>
  <div class="sec"><h4>التيشيرت</h4>
    <div class="fgrid">
      <div style="display:flex;flex-direction:column;gap:12px">
        <label class="f">تيشيرت نادي (اختياري)<select class="in" id="pf-club"><option value="">— من غير نادي —</option>${CLUBS.map(c => `<option ${f.club === c[0] ? 'selected' : ''}>${c[0]}</option>`).join('')}</select></label>
        <label class="f">الشكل<select class="in" id="pf-pt">${PATTERNS.map(([k, l]) => `<option value="${k}" ${f.pt === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div class="shirt-prev" id="pf-shirt"></div>
      <label class="f">اللون الأساسي<input type="color" class="in" id="pf-c1" value="${f.c1}"><div class="swatches" data-for="c1">${SWATCHES.map(s => `<button type="button" class="sw" style="background:${s}" data-c="${s}" aria-label="${s}"></button>`).join('')}</div></label>
      <label class="f">اللون التاني<input type="color" class="in" id="pf-c2" value="${f.c2}"><div class="swatches" data-for="c2">${SWATCHES.map(s => `<button type="button" class="sw" style="background:${s}" data-c="${s}" aria-label="${s}"></button>`).join('')}</div></label>
    </div></div>
  <div class="sec"><h4>بيشجّع مين؟ <small class="meta" id="pf-fans-lim"></small></h4><div class="club-chips" id="pf-fans"></div></div>`;
  const ov = openModal(p ? 'تعديل لاعب' : 'لاعب جديد', body, '<button class="btn gold" data-save>حفظ</button><button class="btn" data-close>إلغاء</button>');

  const maxFans = () => (f.cap ? 3 : 2);
  const drawAv = () => {
    $('#pf-av').innerHTML = avatar({ name: $('#pf-name').value || '؟', photo: f.photo, c1: f.c1, c2: f.c2 }, 72);
    $('#pf-photo-rm').style.display = f.photo ? '' : 'none';
  };
  const drawShirt = () => { $('#pf-shirt').innerHTML = shirtSVG(f.c1, f.c2, f.pt, $('#pf-num').value, 130); };
  const drawAge = () => { const a = ageOf($('#pf-birth').value); $('#pf-age').textContent = a != null ? a + ' سنة' : '—'; };
  const drawPos2 = () => {
    const p1 = $('#pf-pos1').value, cur = $('#pf-pos2').value || p?.pos2 || '';
    $('#pf-pos2').innerHTML = posOpts(cur !== p1 ? cur : '', p1, '— مفيش —');
  };
  const drawFans = () => {
    $('#pf-fans-lim').textContent = `(${f.fans.length}/${maxFans()})`;
    $('#pf-fans').innerHTML = CLUBS.map(c => `<button type="button" class="cchip ${f.fans.includes(c[0]) ? 'on' : ''}" data-fan="${esc(c[0])}">${badge(c[0])}${esc(c[0])}</button>`).join('');
  };
  drawAv(); drawShirt(); drawAge(); drawPos2(); drawFans();

  $('#pf-name').oninput = drawAv;
  $('#pf-num').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3); drawShirt(); };
  $('#pf-birth').oninput = drawAge;
  $('#pf-pos1').onchange = drawPos2;
  $('#pf-photo').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    try { f.photo = await cropPhoto(file); drawAv(); } catch { toast('الصورة دي مش نافعة، جرّب واحدة تانية', 'err'); }
  };
  $('#pf-photo-rm').onclick = () => { f.photo = ''; drawAv(); };
  $('#pf-club').onchange = e => {
    const c = CLUB[e.target.value]; f.club = c ? c[0] : '';
    if (c) { f.c1 = c[1]; f.c2 = c[2]; f.pt = c[3]; $('#pf-c1').value = c[1]; $('#pf-c2').value = c[2]; $('#pf-pt').value = c[3]; }
    drawShirt(); drawAv();
  };
  $('#pf-pt').onchange = e => { f.pt = PATTERNS.some(x => x[0] === e.target.value) ? e.target.value : 'solid'; drawShirt(); };
  $('#pf-c1').oninput = e => { f.c1 = col(e.target.value, f.c1); drawShirt(); drawAv(); };
  $('#pf-c2').oninput = e => { f.c2 = col(e.target.value, f.c2); drawShirt(); drawAv(); };
  $$('.swatches', ov).forEach(w => w.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; e.preventDefault();
    const k = w.dataset.for; f[k] = b.dataset.c; $('#pf-' + k).value = b.dataset.c; drawShirt(); drawAv();
  }));
  $('#pf-cap').onchange = e => {
    f.cap = e.target.checked;
    if (f.fans.length > maxFans()) { f.fans = f.fans.slice(0, maxFans()); toast('شلنا آخر نادي — الحد ٢ لغير الكابتن', 'err'); }
    drawFans();
  };
  $('#pf-fans').onclick = e => {
    const b = e.target.closest('[data-fan]'); if (!b) return;
    const n = b.dataset.fan;
    if (f.fans.includes(n)) f.fans = f.fans.filter(x => x !== n);
    else if (f.fans.length >= maxFans()) return toast(f.cap ? 'الكابتن ليه ٣ أندية بس 😅' : 'أقصى حاجة ناديين — كابتن الشلة بس ليه ٣', 'err');
    else f.fans.push(n);
    drawFans();
  };

  $('[data-save]', ov).onclick = async () => {
    const name = clip($('#pf-name').value, LIMITS.name);
    const pos1 = $('#pf-pos1').value, pos2 = $('#pf-pos2').value;
    if (!name) return toast('اكتب اسم اللاعب', 'err');
    if (!POS.some(x => x[0] === pos1)) return toast('اختار المركز الأساسي', 'err');
    if (pos2 && pos2 === pos1) return toast('المركز التاني لازم يبقى غير الأساسي', 'err');
    const birth = $('#pf-birth').value;
    const row = {
      id: p?.id || uid(), name, nick: clip($('#pf-nick').value, LIMITS.nick) || null,
      num: $('#pf-num').value.replace(/\D/g, '').slice(0, 3) || null,
      birthDate: /^\d{4}-\d{2}-\d{2}$/.test(birth) && ageOf(birth) != null ? birth : null,
      pos1, pos2: POS.some(x => x[0] === pos2) ? pos2 : null,
      foot: FEET.includes($('#pf-foot').value) ? $('#pf-foot').value : null,
      photo: safePhoto(f.photo) || null, c1: col(f.c1, '#1e88e5'), c2: col(f.c2, '#ffffff'),
      pt: PATTERNS.some(x => x[0] === f.pt) ? f.pt : 'solid', club: CLUB[f.club] ? f.club : null,
      fans: f.fans.filter(x => CLUB[x]).slice(0, maxFans()), cap: f.cap, createdAt: p?.createdAt || new Date().toISOString(),
    };
    const skills = {};
    for (const inp of $$('[data-skill]', ov)) { const v = parseFloat(inp.value); if (Number.isFinite(v)) skills[inp.dataset.skill] = Math.max(1, Math.min(10, Math.round(v * 2) / 2)); }
    if (Object.keys(skills).length || (p?.skills && Object.keys(p.skills).length)) row.skills = skills;
    if (await write(() => store.save('players', row), 'اتحفظ ✔')) { closeModal(); if (p) showPlayer(p.id); }
  };
}

// ===================== Match form =====================
function matchForm(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const m = id ? S.matches.find(x => x.id === id) : null;
  const lu = {};
  const orphans = {};
  Object.entries(m?.lineup || {}).forEach(([pid, e]) => { if (playerById(pid)) lu[pid] = { ...e }; else orphans[pid] = e; });
  let motm = m?.motm && lu[m.motm] ? m.motm : '';
  const sumGoals = t => Object.values(lu).filter(e => e.t === t).reduce((n, e) => n + (+e.g || 0) + (+e.pg || 0), 0);
  let scoreTouched = !!m && (+m.scoreA !== sumGoals('A') || +m.scoreB !== sumGoals('B'));
  const ref = m?.ref || { type: 'none' };

  const body = `<div class="fgrid">
      <label class="f">التاريخ *<input class="in" type="date" id="mf-date" value="${esc(m?.date || todayISO())}"></label>
      <label class="f">الملعب<select class="in" id="mf-pitch"><option value="">— من غير ملعب —</option>${S.pitches.map(t => `<option value="${esc(t.id)}" ${m?.pitchId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
      <label class="f">مدة الماتش (دقيقة)<input class="in" type="number" min="1" max="300" inputmode="numeric" id="mf-dur" placeholder="مثلاً 40" value="${matchDur(m) || ''}"></label>
      <label class="f">اسم الفريق ١<input class="in" id="mf-ta" maxlength="${LIMITS.team}" value="${esc(m?.teamA || 'فريق أ')}"></label>
      <label class="f">اسم الفريق ٢<input class="in" id="mf-tb" maxlength="${LIMITS.team}" value="${esc(m?.teamB || 'فريق ب')}"></label>
      <div class="full"><div class="scorebox">
        <label class="f">النتيجة ١<input class="in" type="number" min="0" max="99" inputmode="numeric" id="mf-sa" value="${+m?.scoreA || 0}"></label>
        <span class="dash">-</span>
        <label class="f">النتيجة ٢<input class="in" type="number" min="0" max="99" inputmode="numeric" id="mf-sb" value="${+m?.scoreB || 0}"></label>
      </div><small class="meta" id="mf-auto"></small></div>
      <label class="f">الحكم<select class="in" id="mf-reft">
        <option value="none" ${ref.type === 'none' ? 'selected' : ''}>من غير حكم</option>
        <option value="player" ${ref.type === 'player' ? 'selected' : ''}>واحد من الشلة</option>
        <option value="ext" ${ref.type === 'ext' ? 'selected' : ''}>حكم من برّه</option></select></label>
      <label class="f" id="mf-refp-w">مين؟<select class="in" id="mf-refp"><option value="">اختار…</option>${footballers().map(p => `<option value="${esc(p.id)}" ${ref.type === 'player' && ref.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label class="f" id="mf-refn-w">اسم الحكم<input class="in" id="mf-refn" maxlength="${LIMITS.refName}" value="${esc(ref.type === 'ext' ? ref.name : '')}"></label>
    </div>
    <div class="sec"><h4>مين لعب؟</h4>
 ${footballers().length ? '<p class="meta" style="margin:-4px 0 10px">— مالعبش · ١ الفريق الأول · ٢ الفريق التاني<br>جون الجزاء اكتبه في خانة "جون جزاء" بس — بيتحسب في الأهداف لوحده · "دقايق لعب" سيبها فاضية لو لعب الماتش كله</p><div class="lu" id="mf-lu"></div>' : '<div class="meta">ضيف لاعيبة الأول من تاب اللاعيبة</div>'}
      ${Object.keys(orphans).length ? `<p class="meta">+ ${Object.keys(orphans).length} لاعب محذوف هيفضل متسجل في الماتش ده</p>` : ''}
    </div>`;
  const ov = openModal(m ? 'تعديل الماتش' : 'ماتش جديد', body, '<button class="btn gold" data-save>حفظ</button><button class="btn" data-close>إلغاء</button>');

  const drawRef = () => {
    const t = $('#mf-reft').value;
    $('#mf-refp-w').style.display = t === 'player' ? '' : 'none';
    $('#mf-refn-w').style.display = t === 'ext' ? '' : 'none';
  };
  drawRef();
  $('#mf-reft').onchange = drawRef;

  const autoScore = () => {
    $('#mf-auto').textContent = scoreTouched ? 'النتيجة متعدّلة يدوي' : 'النتيجة بتتحسب لوحدها من الأهداف';
    if (scoreTouched) return;
    $('#mf-sa').value = sumGoals('A'); $('#mf-sb').value = sumGoals('B');
  };
  ['#mf-sa', '#mf-sb'].forEach(s => { $(s).oninput = () => { scoreTouched = true; autoScore(); }; });

  const statFields = [['g', 'أهداف'], ['pg', 'جون جزاء'], ['pm', 'جزاء ضايع'], ['a', 'مساهمات'], ['sv', 'تصديات'], ['pv', 'صد جزاء'], ['ic', 'اعتراضات'], ['bn', 'بونص'], ['y', 'صفرا'], ['r', 'حمرا'], ['min', 'دقايق لعب']];
  const drawLu = () => {
    const box = $('#mf-lu'); if (!box) return;
    box.innerHTML = footballers().map(p => {
      const e = lu[p.id], t = e?.t || '';
      return `<div class="lu-row ${t ? 't' + t : ''}" data-pid="${esc(p.id)}">
        <div class="lu-head"><span class="nm">${esc(p.name)}${p.nick ? ` <span class="meta">"${esc(p.nick)}"</span>` : ''}</span>
          <span class="seg"><button type="button" data-t="" class="${!t ? 'on' : ''}">—</button><button type="button" data-t="A" class="${t === 'A' ? 'on' : ''}">١</button><button type="button" data-t="B" class="${t === 'B' ? 'on b' : ''}">٢</button></span></div>
        ${t ? `<div class="lu-stats">${statFields.map(([k, l]) => (k === 'min' ? `<label>${l}<input type="number" min="0" max="300" inputmode="numeric" data-k="min" placeholder="كامل" value="${e.min != null && e.min !== '' ? +e.min : ''}"></label>` : `<label>${l}<input type="number" min="0" max="${k === 'r' ? 1 : k === 'y' ? 2 : (k === 'pg' || k === 'pv' || k === 'pm') ? 20 : 50}" inputmode="numeric" data-k="${k}" value="${+e[k] || 0}"></label>`)).join('')}
          <label class="motm">⭐ رجل الماتش<input type="radio" name="mf-motm" value="${esc(p.id)}" ${motm === p.id ? 'checked' : ''}></label></div>` : ''}
      </div>`;
    }).join('');
  };
  drawLu(); autoScore();
  const luBox = $('#mf-lu');
  if (luBox) {
    luBox.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      const pid = b.closest('[data-pid]').dataset.pid, t = b.dataset.t;
      if (!t) { delete lu[pid]; if (motm === pid) motm = ''; } else lu[pid] = { g: 0, pg: 0, pm: 0, a: 0, bn: 0, sv: 0, pv: 0, ic: 0, y: 0, r: 0, ...(lu[pid] || {}), t };
      drawLu(); autoScore();
    });
    luBox.addEventListener('input', e => {
      const inp = e.target; const pid = inp.closest('[data-pid]')?.dataset.pid; if (!pid || !lu[pid]) return;
      if (inp.type === 'radio') { motm = inp.value; return; }
      const k = inp.dataset.k;
      if (k === 'min') { lu[pid].min = inp.value === '' ? null : clampInt(inp.value, 0, 300); return; }
      lu[pid][k] = clampInt(inp.value, 0, k === 'r' ? 1 : k === 'y' ? 2 : (k === 'pg' || k === 'pv' || k === 'pm') ? 20 : 50);
      if (k === 'g' || k === 'pg') autoScore();
    });
    luBox.addEventListener('change', e => { if (e.target.type === 'radio') motm = e.target.value; });
  }

  $('[data-save]', ov).onclick = async () => {
    const date = $('#mf-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('اختار تاريخ الماتش', 'err');
    const rt = $('#mf-reft').value;
    let refObj = { type: 'none' };
    if (rt === 'player') { const rid = $('#mf-refp').value; if (!playerById(rid)) return toast('اختار الحكم من الشلة', 'err'); refObj = { type: 'player', id: rid }; }
    if (rt === 'ext') { const n = clip($('#mf-refn').value, LIMITS.refName); if (!n) return toast('اكتب اسم الحكم', 'err'); refObj = { type: 'ext', name: n }; }
    if (refObj.type === 'player' && lu[refObj.id]) return toast('الحكم مينفعش يبقى لاعب في نفس الماتش', 'err');
    const lineup = { ...orphans };
    for (const [pid, e] of Object.entries(lu)) {
      lineup[pid] = { t: e.t === 'B' ? 'B' : 'A', g: clampInt(e.g, 0, 50), a: clampInt(e.a, 0, 50), bn: clampInt(e.bn, 0, 50), sv: clampInt(e.sv, 0, 50), ic: clampInt(e.ic, 0, 99), pg: clampInt(e.pg, 0, 20), pv: clampInt(e.pv, 0, 20), pm: clampInt(e.pm, 0, 20), y: clampInt(e.y, 0, 2), r: clampInt(e.r, 0, 1) };
      if (e.min != null && e.min !== '') lineup[pid].min = clampInt(e.min, 0, 300);
    }
    const durV = $('#mf-dur').value.trim(), dur = durV === '' ? null : clampInt(durV, 1, 300);
    if (dur && Object.values(lineup).some(e => e.min != null && e.min > dur)) return toast('دقايق اللاعب مينفعش تبقى أكتر من مدة الماتش', 'err');
    const pitchId = $('#mf-pitch').value;
    const row = {
      id: m?.id || uid(), date, pitchId: pitchById(pitchId) ? pitchId : null,
      teamA: clip($('#mf-ta').value, LIMITS.team) || 'فريق أ', teamB: clip($('#mf-tb').value, LIMITS.team) || 'فريق ب',
      scoreA: clampInt($('#mf-sa').value, 0, 99), scoreB: clampInt($('#mf-sb').value, 0, 99),
      ref: refObj, lineup, motm: motm && lu[motm] ? motm : (m?.motm && orphans[m.motm] ? m.motm : null),
      createdAt: m?.createdAt || new Date().toISOString(),
    };
    if (dur || m?.duration) row.duration = dur;
    if (await write(() => store.save('matches', row), 'اتحفظ ✔')) { closeModal(); S.tab = 'matches'; render(); showMatch(row.id); }
  };
}

// ===================== One-time import: 2 matches at Kamin El-Safny =====================
// Fixed ids make it safe to run twice (upserts, no duplicates). Names are mapped to existing
// players by the admin before anything is written.
const KAMIN = {
  pitchId: '6b1f0c3e-2d7a-4c1e-9a51-0c4b7e2a9d01',
  m1: '6b1f0c3e-2d7a-4c1e-9a51-0c4b7e2a9d11', m2: '6b1f0c3e-2d7a-4c1e-9a51-0c4b7e2a9d12',
  pitchName: 'كامين الصفني',
  label: 'ماتشين ملعب كامين الصفني',
  // key, display name, aggregate stats for both matches (a = contributions), estimate skills from notes
  people: [
    ['anwar', 'أنور', { g: 1, a: 2, sv: 0, ic: 11 }, {}],
    ['mhassan', 'محمد حسن', { g: 2, a: 2, sv: 7, ic: 5 }, { play: 9.5 }],
    ['abdallah', 'عبدالله', { g: 0, a: 2, sv: 8, ic: 3 }, { gk: 9 }],
    ['mostafa', 'مصطفى', { g: 5, a: 0, sv: 0, ic: 8 }, { work: 8.5 }],
    ['atef', 'عاطف', { g: 2, a: 2, sv: 0, ic: 0 }, { waste: 3, finish: 4.5 }],
    ['somali', 'صومالي', { g: 3, a: 3, sv: 0, ic: 2 }, { drib: 9.5, work: 9 }],
    ['amin', 'آمين (محمد أمين)', { g: 0, a: 0, sv: 0, ic: 4 }, { work: 3, play: 4, impact: 4 }],
    ['ahamdy', 'أحمد حمدي', { g: 0, a: 0, sv: 0, ic: 2 }, {}],
    ['hany', 'هاني', { g: 0, a: 1, sv: 5, ic: 5 }, { work: 3, impact: 4 }],
    ['hgamal', 'حسن جمال', { g: 1, a: 1, sv: 0, ic: 4 }, { impact: 4 }],
    ['madani', 'مدني', null, { work: 5 }],
  ],
  // [team, key, minutes or null = whole match]
  m1Lineup: [['A', 'anwar'], ['A', 'mhassan'], ['A', 'somali'], ['A', 'atef'], ['A', 'abdallah'],
    ['B', 'mostafa'], ['B', 'amin'], ['B', 'hany', 35], ['B', 'ahamdy', 5], ['B', 'hgamal'], ['B', 'madani']],
  m2Lineup: [['A', 'mostafa'], ['A', 'abdallah'], ['A', 'somali'], ['A', 'hgamal'], ['A', 'madani'],
    ['B', 'anwar'], ['B', 'mhassan'], ['B', 'atef'], ['B', 'amin'], ['B', 'hany']],
};
const kaminDone = () => S.matches.some(m => m.id === KAMIN.m1) && S.matches.some(m => m.id === KAMIN.m2);
const normAr = t => String(t || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();
function guessPlayer(key, label) {
  const keys = { amin: ['امين', 'محمد امين'], somali: ['صومالي', 'الصومالي'], madani: ['مدني'] }[key] || [normAr(label)];
  const fb = footballers();
  const eq = fb.filter(p => keys.some(k => normAr(p.name) === k || normAr(p.nick) === k));
  if (eq.length === 1) return eq[0].id;
  const part = fb.filter(p => keys.some(k => normAr(p.name).split(' ').includes(k) || normAr(p.nick).split(' ').includes(k) || (k.includes(' ') && normAr(p.name).includes(k))));
  return part.length === 1 ? part[0].id : '';
}
function kaminImport() {
  if (!isAdmin()) return toast(DENIED, 'err');
  const fb = footballers();
  const opts = sel => `<option value="">— اختار —</option><option value="new" ${sel === 'new' ? 'selected' : ''}>➕ لاعب جديد بالاسم ده</option>` + fb.map(p => `<option value="${esc(p.id)}" ${sel === p.id ? 'selected' : ''}>${esc(p.name)}${p.nick ? ` "${esc(p.nick)}"` : ''}</option>`).join('');
  const rows = KAMIN.people.map(([k, label]) => { const g = guessPlayer(k, label); return `<label class="f">${esc(label)}${k === 'abdallah' ? ' <small>(إنت)</small>' : ''}<select class="in" data-imp="${k}">${opts(g || '')}</select></label>`; }).join('');
  const pitch = S.pitches.find(t => normAr(t.name).includes(normAr(KAMIN.pitchName)));
  const body = `<p>ده هيضيف الماتشين اللي اتلعبوا في <b>ملعب كامين الصفني</b> وأرقام اللاعيبة (مجمّعة للماتشين) والتقييم التقديري من ملاحظات الأداء. <b>مش هيمسح أو يغيّر أي ماتش قديم</b>، ولو دوست مرتين مش هيتكرر.</p>
    <div class="fgrid"><label class="f">تاريخ الماتشين *<input class="in" type="date" id="imp-date" max="${todayISO()}" value="${todayISO()}"></label>
    <div class="f"><span>الملعب</span><div class="meta" style="padding:10px 0">${pitch ? '🏟️ ' + esc(pitch.name) + ' (موجود)' : '🏟️ هيتضاف ملعب جديد: كامين الصفني'}</div></div></div>
    <h4 class="msec">مين مين في الأبلكيشن؟</h4><p class="meta" style="margin-top:-2px">اتأكد إن كل اسم متوصّل باللاعب الصح. اللي مش موجود اختار له "لاعب جديد".</p>
    <div class="fgrid">${rows}</div>
    <div class="card" style="padding:12px;margin-top:12px;font-size:14px;line-height:1.9">
      <b>الماتش الأول</b> — 40 دقيقة — <b>7-2</b><br>الكسبان: أنور، محمد حسن، صومالي، عاطف، عبدالله<br>الخسران: مصطفى، آمين، هاني (35 د)، أحمد حمدي (بديل 5 د مكان هاني)، حسن جمال، مدني<br>
      <b>الماتش التاني</b> — 20 دقيقة — <b>4-1</b><br>الكسبان: مصطفى، عبدالله، صومالي، حسن جمال، مدني<br>الخسران: أنور، محمد حسن، عاطف، آمين، هاني</div>`;
  const ov = openModal('📥 ماتشين كامين الصفني', body, '<button class="btn gold" data-save>ضيف الماتشين</button><button class="btn ghost" data-close>إلغاء</button>');
  $('[data-save]', ov).onclick = async () => {
    const date = $('#imp-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('اختار تاريخ الماتشين', 'err');
    const map = {};
    for (const sel of $$('[data-imp]', ov)) map[sel.dataset.imp] = sel.value;
    const missing = KAMIN.people.filter(([k]) => !map[k]).map(x => x[1]);
    if (missing.length) return toast('اختار لاعب لـ: ' + missing.join('، '), 'err');
    const chosen = Object.values(map).filter(v => v !== 'new');
    if (new Set(chosen).size !== chosen.length) return toast('فيه لاعب متوصّل باسمين — راجع الاختيارات', 'err');
    const btn = $('[data-save]', ov); btn.disabled = true;
    const now = Date.now(), iso = n => new Date(now + n).toISOString();
    const idFor = {};
    try {
      // 1) players that don't exist yet (deterministic ids so a re-run never duplicates)
      let n = 0;
      for (const [k, label] of KAMIN.people) {
        if (map[k] !== 'new') { idFor[k] = map[k]; continue; }
        const id = `6b1f0c3e-2d7a-4c1e-9a51-0c4b7e2a9e${String(++n).padStart(2, '0')}`;
        idFor[k] = id;
        if (!playerById(id)) await store.save('players', { id, name: label.replace(/\s*\(.*\)$/, ''), nick: null, num: null, birthDate: null, pos1: 'MID', pos2: null, foot: null, photo: null, c1: '#1e88e5', c2: '#ffffff', pt: 'solid', club: null, fans: [], cap: false, createdAt: iso(n) });
      }
      // 2) pitch
      const pitchId = pitch ? pitch.id : KAMIN.pitchId;
      if (!pitch) await store.save('pitches', { id: KAMIN.pitchId, name: KAMIN.pitchName, area: null, type: 'خماسي', createdAt: iso(20) });
      // 3) the two matches (no per-match numbers: the totals go to player_extras below)
      const lineupOf = list => Object.fromEntries(list.map(([t, k, min]) => [idFor[k], { t, g: 0, a: 0, bn: 0, sv: 0, ic: 0, pg: 0, pv: 0, pm: 0, y: 0, r: 0, ...(min != null ? { min } : {}) }]));
      await store.save('matches', { id: KAMIN.m1, date, pitchId, teamA: 'فريق أ', teamB: 'فريق ب', scoreA: 7, scoreB: 2, ref: { type: 'none' }, lineup: lineupOf(KAMIN.m1Lineup), motm: null, duration: 40, createdAt: iso(30) });
      await store.save('matches', { id: KAMIN.m2, date, pitchId, teamA: 'فريق أ', teamB: 'فريق ب', scoreA: 4, scoreB: 1, ref: { type: 'none' }, lineup: lineupOf(KAMIN.m2Lineup), motm: null, duration: 20, createdAt: iso(31) });
      // 4) aggregate numbers for both matches (added on top of everything else)
      let xi = 0;
      for (const [k, , st] of KAMIN.people) {
        xi++;
        if (!st) continue;
        await store.save('player_extras', { id: `6b1f0c3e-2d7a-4c1e-9a51-0c4b7e2a9f${String(xi).padStart(2, '0')}`, playerId: idFor[k], date, label: KAMIN.label, matchIds: [KAMIN.m1, KAMIN.m2],
          g: st.g, a: st.a, bn: 0, sv: st.sv, ic: st.ic, pg: 0, pv: 0, pm: 0, y: 0, r: 0, createdAt: iso(40 + xi) });
      }
      // 5) estimate skills from the performance notes — only fills skills the admin hasn't set
      for (const [k, , , est] of KAMIN.people) {
        if (!Object.keys(est).length) continue;
        const cur = playerById(idFor[k]) || (await store.load()).players.find(p => p.id === idFor[k]);
        if (!cur) continue;
        const skills = { ...est, ...(cur.skills && typeof cur.skills === 'object' ? cur.skills : {}) };
        await store.save('players', { ...cur, skills });
      }
      toast('اتضاف الماتشين ✅');
      closeModal(); await reload(); S.tab = 'matches'; render();
    } catch (e) {
      console.error(e); btn.disabled = false;
      const m = String(e?.message || '');
      toast(/player_extras|duration|skills|schema cache|column/i.test(m) ? 'لازم تشغّل ملف update-2026-12.sql في Supabase الأول' : errMsg(e), 'err');
    }
  };
}

// ===================== Global events =====================
document.addEventListener('click', e => {
  const t = e.target;
  const sec = t.closest('[data-section]');
  if (sec) { S.section = sec.dataset.section === 'domino' ? 'domino' : 'football'; try { localStorage.setItem('matchat-section', S.section); } catch { } render(); return; }
  const tab = t.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; render(); return; }
  if (dominoClick(t)) return;
  const srt = t.closest('[data-sort]'); if (srt) { S.sort = srt.dataset.sort; render(); return; }
  const act = t.closest('[data-act]')?.dataset.act;
  if (act === 'new-match') return matchForm();
  if (act === 'new-player') return playerForm();
  if (act === 'new-pitch') return pitchForm();
  if (act === 'signout') return store.signOut();
  if (act === 'members') return showMembers();
  if (act === 'rating-info') return showRatingInfo();
  if (act === 'kamin-import') return kaminImport();
  if (act === 'install') return installApp();
  if (act === 'demo-role') return store.setRole(isAdmin() ? 'viewer' : 'admin');
  let el;
  if ((el = t.closest('[data-edit-match]'))) return matchForm(el.dataset.editMatch);
  if ((el = t.closest('[data-del-match]'))) return del('matches', el.dataset.delMatch, 'متأكد إنك عايز تمسح الماتش ده؟');
  if ((el = t.closest('[data-edit-player]'))) return playerForm(el.dataset.editPlayer);
  if ((el = t.closest('[data-del-player]'))) return del('players', el.dataset.delPlayer, 'تمسح اللاعب ده؟ ماتشاته القديمة هتفضل باسم "لاعب محذوف"');
  if ((el = t.closest('[data-edit-pitch]'))) return pitchForm(el.dataset.editPitch);
  if ((el = t.closest('[data-del-pitch]'))) return del('pitches', el.dataset.delPitch, 'تمسح الملعب ده؟ الماتشات اللي اتلعبت عليه هتفضل');
  if (t.closest('#modal-root')) return;
  if ((el = t.closest('[data-match]'))) return showMatch(el.dataset.match);
  if ((el = t.closest('[data-player]'))) return showPlayer(el.dataset.player);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-match],[role=button][data-player]')) { e.preventDefault(); e.target.click(); }
});

// ===================== Boot / auth =====================
// ===================== Group members & join requests (admin) =====================
function showMembers(keep) {
  if (!isAdmin() || store.mode !== 'supabase') return;
  const sc = keep ? $('.modal-b')?.scrollTop : 0;
  const me = store.email.toLowerCase();
  const reqs = S.requests.length
    ? S.requests.map(r => `<div class="mrow req"><div class="minfo"><b>${esc(r.name || 'من غير اسم')}</b><span dir="ltr">${esc(r.email)}</span></div>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn small gold" data-accept="${esc(r.email)}" data-role="viewer">قبول</button>
        <button class="btn small" data-accept="${esc(r.email)}" data-role="admin">قبول أدمن</button>
        <button class="btn small danger" data-reject="${esc(r.email)}">رفض</button></div></div>`).join('')
    : '<p class="muted" style="margin:6px 0">مفيش طلبات دلوقتي</p>';
  const mems = S.members.map(m => {
    const self = m.email.toLowerCase() === me;
    return `<div class="mrow"><div class="minfo"><b>${m.role === 'admin' ? '🎖️ أدمن' : '👀 مشاهد'}${self ? ' (إنت)' : ''}</b><span dir="ltr">${esc(m.email)}</span></div>
      ${self ? '' : `<div class="row" style="gap:6px"><button class="btn small" data-mrole="${esc(m.email)}" data-role="${m.role === 'admin' ? 'viewer' : 'admin'}">${m.role === 'admin' ? 'خليه مشاهد' : 'خليه أدمن'}</button>
      <button class="btn small danger" data-mremove="${esc(m.email)}">شيل</button></div>`}</div>`;
  }).join('');
  openModal('👥 الشلة', `<h4 class="msec">طلبات الانضمام ${S.requests.length ? `<span class="reqdot">${S.requests.length}</span>` : ''}</h4>${reqs}
    <h4 class="msec">الأعضاء (${S.members.length})</h4>${mems}
    <p class="muted" style="font-size:12px;margin-top:12px">ابعت لينك الأبلكيشن لأي حد، ولما يدخل بإيميله هيوصلك طلب هنا.</p>`, '', { kind: 'members' });
  if (keep && $('.modal-b')) $('.modal-b').scrollTop = sc;
}
async function memberAction(fn, okMsg) {
  try { await fn(); toast(okMsg); await reload(); } catch (e) { console.error(e); toast(errMsg(e), 'err'); }
}
document.addEventListener('click', async e => {
  const t = e.target; let el;
  if ((el = t.closest('[data-accept]'))) { const r = el.dataset.role === 'admin' ? 'admin' : 'viewer'; el.disabled = true; return memberAction(() => store.acceptRequest(el.dataset.accept, r), r === 'admin' ? 'اتقبل كأدمن ✅' : 'اتقبل ✅ هيفتح عنده دلوقتي'); }
  if ((el = t.closest('[data-reject]'))) { if (await confirmBox('ترفض الطلب ده؟', 'رفض')) memberAction(() => store.rejectRequest(el.dataset.reject), 'الطلب اترفض'); return; }
  if ((el = t.closest('[data-mrole]'))) { const r = el.dataset.role === 'admin' ? 'admin' : 'viewer'; return memberAction(() => store.setMemberRole(el.dataset.mrole, r), 'اتغيّر ✅'); }
  if ((el = t.closest('[data-mremove]'))) { if (await confirmBox('تشيله من الشلة؟ مش هيقدر يفتح الأبلكيشن تاني غير لو قبلته من جديد', 'شيل')) memberAction(() => store.removeMember(el.dataset.mremove), 'اتشال من الشلة'); return; }
});

// Signed in, but not a member yet: send a join request and wait for an admin
async function pendingScreen(sb, email) {
  const shell = inner => { $('#app').innerHTML = `<div class="wrap"><header class="hdr">${CHALK}<h1>ماتشات الشلة</h1><p class="sub">الكورة مش بالكلام… الأرقام هنا هي اللي بتتكلم</p></header>
    <div class="card login">${inner}<p class="muted" dir="ltr" style="font-size:12px;margin-top:14px">${esc(email)}</p><button class="btn small ghost" id="so">خروج</button></div></div>`;
    $('#so').onclick = async () => { await sb.auth.signOut(); location.reload(); }; };
  const waiting = () => {
    shell(`<h2 style="font-family:var(--fs-title);font-weight:400;margin:0">طلبك اتبعت ✅</h2><p>أول ما الكابتن يقبلك، الأبلكيشن هيفتح لوحده… سيب الصفحة مفتوحة أو ارجعلها بعدين</p><div class="waitball">⚽</div>`);
    const check = async () => { const { data } = await sb.rpc('my_role'); if (data) location.reload(); };
    sb.channel('matchat-wait').on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, check).subscribe();
    setInterval(check, 8000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  };
  const { data: mine } = await sb.from('join_requests').select('email').maybeSingle();
  if (mine) return waiting();
  shell(`<h2 style="font-family:var(--fs-title);font-weight:400;margin:0">لسه مش في الشلة</h2>
    <p>اكتب اسمك وابعت طلب للكابتن، وأول ما يقبلك هتدخل على طول</p>
    <input class="in" id="rq-name" maxlength="40" placeholder="اسمك (اللي الشلة عارفينك بيه)" autocomplete="name">
    <button class="btn gold" id="rq-go" style="width:100%;margin-top:10px">ابعت طلب انضمام</button><p id="rq-msg"></p>`);
  $('#rq-go').onclick = async () => {
    const name = $('#rq-name').value.trim().slice(0, 40);
    if (!name) return toast('اكتب اسمك عشان الكابتن يعرفك', 'err');
    $('#rq-go').disabled = true;
    const { error } = await sb.from('join_requests').insert({ email, name });
    if (error && error.code !== '23505') { $('#rq-go').disabled = false; $('#rq-msg').textContent = 'حصلت مشكلة، جرّب تاني'; console.error(error); return; }
    waiting();
  };
}

function loginErr(e) {
  if (!navigator.onLine) return 'مفيش نت — اتأكد من الإنترنت وجرّب تاني';
  const m = String(e?.message || '');
  const wait = m.match(/after (\d+) seconds?/i);
  if (wait) return `استنى ${wait[1]} ثانية وجرّب تاني`;
  if (e?.status === 429 || /rate limit/i.test(m)) return 'اتبعت إيميلات كتير الساعة دي — استنى شوية وجرّب تاني';
  if (/signups? not allowed|signup.*disabled/i.test(m)) return 'التسجيل مقفول في Supabase — لازم الأدمن يفتحه';
  if (/invalid api key|no api key|unauthorized/i.test(m) || e?.status === 401) return 'مفتاح Supabase مش مظبوط';
  if (/fetch|network/i.test(m)) return 'مش قادر أوصل للسيرفر — جرّب تاني';
  return 'حصلت مشكلة، جرّب تاني' + (m ? ` (${m})` : '');
}
function loginScreen(sb, msg = '') {
  $('#app').innerHTML = `<div class="wrap"><header class="hdr">${CHALK}<h1>ماتشات الشلة</h1><p class="sub">الكورة مش بالكلام… الأرقام هنا هي اللي بتتكلم</p></header>
    <div class="card login"><h2 style="font-family:var(--fs-title);font-weight:400;margin:0">ادخل الملعب</h2>
      <p>اكتب إيميلك وهيوصلك لينك دخول</p>
      <input class="in" type="email" id="lg-email" placeholder="you@example.com" dir="ltr" autocomplete="email">
      <button class="btn gold" id="lg-go" style="width:100%;margin-top:10px">ابعتلي اللينك</button>
      <p id="lg-msg">${esc(msg)}</p></div></div>`;
  $('#lg-go').onclick = async () => {
    const email = $('#lg-email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('اكتب إيميل صحيح', 'err');
    $('#lg-go').disabled = true;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0], shouldCreateUser: true } });
    $('#lg-go').disabled = false;
    $('#lg-msg').textContent = error ? loginErr(error) : 'تمام! افتح الإيميل ودوس على اللينك 📩';
  };
}

async function boot() {
  const cfg = window.APP_CONFIG || {};
  if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
    if (!window.supabase?.createClient) { $('#app').innerHTML = '<div class="center-msg">مش قادر أوصل للسيرفر — اتأكد من النت</div>'; return; }
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    const { data: { session } } = await sb.auth.getSession();
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN' && !store) location.reload(); if (ev === 'SIGNED_OUT') location.reload(); });
    if (!session) return loginScreen(sb);
    const email = session.user.email || '';
    let { data: myRole, error } = await sb.rpc('my_role');
    let mem = myRole ? { role: myRole } : null;
    if (error && readOffline(email)?.role) { mem = { role: readOffline(email).role }; error = null; }
    if (!error && mem) { try { const c = JSON.parse(localStorage.getItem(OFFLINE_KEY)) || {}; if (c.email !== email) c.data = null; localStorage.setItem(OFFLINE_KEY, JSON.stringify({ ...c, email, role: mem.role })); } catch { } }
    if (error) { $('#app').innerHTML = '<div class="center-msg">مش قادر أوصل للسيرفر — اتأكد من النت واعمل ريفريش</div>'; return; }
    if (!mem) return pendingScreen(sb, email);
    store = makeSupaStore(sb, mem.role === 'admin' ? 'admin' : 'viewer', email);
  } else {
    store = makeLocalStore();
  }
  const qs = new URLSearchParams(location.search);
  if (qs.get('section') === 'domino' || qs.get('section') === 'football') S.section = qs.get('section');
  const t = qs.get('tab');
  if (t && S.section === 'domino') S.dtab = t; else if (t && views[t]) S.tab = t;
  store.onChange(scheduleReload);
  window.addEventListener('online', scheduleReload);
  await reload();
}
document.addEventListener('DOMContentLoaded', () => boot().catch(e => { console.error(e); $('#app').innerHTML = '<div class="center-msg">حصلت مشكلة في التحميل — اعمل ريفريش</div>'; }));
