'use strict';
/* ماتشات الشلة — Part 2: الدومنة (pairs, 2 vs 2)
   Uses the shared helpers/state from app.js (S, store, esc, avatar, openModal, write, …). */

// ===================== Domino tile (decoration) =====================
const PIP = {
  0: [], 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]],
  5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]],
};
function tileSVG(a, b, size = 40, horiz = false) {
  const pips = (n, oy) => PIP[n].map(([i, j]) => `<circle cx="${i * 12.5}" cy="${oy + j * 12.5}" r="5.4"/>`).join('');
  const inner = `<rect x="1.5" y="1.5" width="47" height="97" rx="9" fill="#fbfaf5" stroke="#1b1b1b" stroke-width="3"/>
    <line x1="8" y1="50" x2="42" y2="50" stroke="#1b1b1b" stroke-width="2.5"/><g fill="#111">${pips(a, 0)}${pips(b, 50)}</g>`;
  if (!horiz) return `<svg class="dtile" width="${size / 2}" height="${size}" viewBox="0 0 50 100" aria-hidden="true">${inner}</svg>`;
  return `<svg class="dtile" width="${size}" height="${size / 2}" viewBox="0 0 100 50" aria-hidden="true"><g transform="translate(100 0) rotate(90)">${inner}</g></svg>`;
}
const DOMINO_DECO = `<div class="ddeco" aria-hidden="true">
  <span style="top:14px;right:6%;transform:rotate(-18deg)">${tileSVG(6, 6, 46)}</span>
  <span style="top:58px;right:15%;transform:rotate(12deg)">${tileSVG(3, 5, 34, true)}</span>
  <span style="top:18px;left:7%;transform:rotate(22deg)">${tileSVG(1, 4, 42)}</span>
  <span style="bottom:22px;left:13%;transform:rotate(-8deg)">${tileSVG(2, 0, 34, true)}</span>
  <span style="bottom:30px;right:4%;transform:rotate(30deg)">${tileSVG(5, 2, 36)}</span></div>`;

// ===================== Helpers =====================
// Domino players are their own list (separate from football players)
const dPlayerById = id => S.dplayers.find(p => p.id === id);
const dpName = id => { const p = dPlayerById(id); return p ? esc(p.name) : '<span class="deleted">لاعب محذوف</span>'; };
function normDPlayer(p) {
  const quotes = Array.isArray(p.quotes) ? p.quotes.filter(q => typeof q === 'string' && q.trim()).map(q => q.slice(0, 120)).slice(0, 10) : [];
  return { ...p, name: String(p.name || ''), quotes, photo: safePhoto(p.photo), c1: col(p.c1, '#14653a'), c2: col(p.c2, '#fbfaf5') };
}
const pairKey = ids => [...ids].sort().join('|');
const pairNames = ids => ids.map(dpName).join(' و ');
const hasScore = g => g.scoreA !== null && g.scoreA !== undefined && g.scoreA !== '' && g.scoreB !== null && g.scoreB !== undefined && g.scoreB !== '';
const pct = (w, n) => (n ? Math.round((w / n) * 100) : 0);
const NO_DATA = 'لسه مفيش داتا كفاية';
function miniAv(id, size = 30) {
  const p = dPlayerById(id);
  if (!p) return `<div class="avatar sm" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .45)}px;background:#4a4a4a">؟</div>`;
  return avatar(p, size).replace('class="avatar"', 'class="avatar sm"');
}
const streakChip = c => (c > 0 ? `<span class="streak w">كسبان ${c}</span>` : c < 0 ? `<span class="streak l">خسران ${-c}</span>` : '<span class="streak">—</span>');
function maxBy(list, fn, tie) {
  let best = null;
  for (const x of list) {
    if (!best) { best = x; continue; }
    const d = fn(x) - fn(best);
    if (d > 0 || (d === 0 && tie && tie(x) > tie(best))) best = x;
  }
  return best;
}
const dPeople = () => S.dplayers;
const pickerPeople = () => S.dplayers;
const cmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''));
const dGamesAsc = () => [...S.dgames].sort((a, b) => cmp(a.date, b.date) || cmp(a.time, b.time) || cmp(a.createdAt, b.createdAt));
const nowHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// ===================== Stats (all derived from games) =====================
let D = { P: {}, pairs: {}, monthKings: [], golden: null };
function blankD() { return { games: 0, W: 0, L: 0, cur: 0, best: 0, run: 0, monthW: 0, partners: {}, opps: {}, winPct: 0 }; }
const dStatsOf = id => D.P[id] || blankD();
function validGame(g) {
  return Array.isArray(g.pairA) && Array.isArray(g.pairB) && g.pairA.length === 2 && g.pairB.length === 2 && (g.winner === 'A' || g.winner === 'B');
}
function computeDomino() {
  const P = {}, pairs = {};
  const month = todayISO().slice(0, 7);
  const get = id => (P[id] ||= blankD());
  for (const g of dGamesAsc()) {
    if (!validGame(g)) continue;
    for (const side of ['A', 'B']) {
      const won = g.winner === side;
      const mine = side === 'A' ? g.pairA : g.pairB, other = side === 'A' ? g.pairB : g.pairA;
      const k = pairKey(mine);
      const pr = (pairs[k] ||= { key: k, ids: [...mine].sort(), games: 0, W: 0, L: 0 });
      pr.games++; won ? pr.W++ : pr.L++;
      for (const id of mine) {
        const s = get(id);
        s.games++;
        if (won) { s.W++; s.cur = s.cur > 0 ? s.cur + 1 : 1; s.best = Math.max(s.best, s.cur); if (String(g.date).startsWith(month)) s.monthW++; }
        else { s.L++; s.cur = s.cur < 0 ? s.cur - 1 : -1; }
        const partner = mine.find(x => x !== id);
        if (partner) { const pp = (s.partners[partner] ||= { games: 0, W: 0, L: 0 }); pp.games++; won ? pp.W++ : pp.L++; }
        for (const o of other) { const op = (s.opps[o] ||= { games: 0, iBeat: 0, beatMe: 0 }); op.games++; won ? op.iBeat++ : op.beatMe++; }
      }
    }
  }
  Object.values(P).forEach(s => { s.winPct = pct(s.W, s.games); });
  Object.values(pairs).forEach(p => { p.winPct = pct(p.W, p.games); });
  const live = Object.entries(P).filter(([id]) => dPlayerById(id));
  const topMonth = Math.max(0, ...live.map(([, s]) => s.monthW));
  const golden = maxBy(Object.values(pairs).filter(p => p.games >= 5), p => p.winPct, p => p.games);
  D = { P, pairs, monthKings: topMonth > 0 ? live.filter(([, s]) => s.monthW === topMonth).map(([id]) => id) : [], golden };
}
function titlesOf(id) {
  const s = dStatsOf(id), t = [];
  if (s.cur >= 5) t.push('🔥 مالوش حل');
  if (s.cur <= -5) t.push('🐈‍⬛ المنحوس');
  if (D.monthKings.includes(id)) t.push('👑 ملك الشهر');
  if (D.golden && D.golden.ids.includes(id)) t.push('✨ الثنائي الذهبي');
  return t;
}
const titleChips = id => { const t = titlesOf(id); return t.length ? `<div class="tchips">${t.map(x => `<span class="tchip">${x}</span>`).join('')}</div>` : ''; };

// ===================== Header pieces =====================
const DTABS = [['standings', 'الترتيب'], ['games', 'الجيمات'], ['players', 'اللاعيبة'], ['pairs', 'الثنائيات']];
function dominoTiles() {
  const players = Object.keys(D.P).filter(id => dPlayerById(id)).length;
  return `<div class="tiles">
    <div class="tile"><b>${S.dgames.length}</b><span>جيم</span></div>
    <div class="tile"><b>${S.dsessions.length}</b><span>قعدة</span></div>
    <div class="tile"><b>${players}</b><span>لاعيب</span></div>
    <div class="tile"><b>${Object.keys(D.pairs).length}</b><span>ثنائي</span></div></div>`;
}
function dominoTabs() {
  return `<nav class="tabs" role="tablist">${DTABS.map(([k, l]) => `<button class="tab ${S.dtab === k ? 'on' : ''}" role="tab" aria-selected="${S.dtab === k}" data-dtab="${k}">${l}</button>`).join('')}</nav>`;
}
function dominoView() { return (DV[S.dtab] || DV.standings)(); }

function pairHTML(ids, win, size = 30) {
  return `<div class="dpair ${win ? 'win' : ''}"><div class="avs">${ids.map(id => miniAv(id, size)).join('')}</div>
    <div class="pn">${pairNames(ids)}</div>${win ? '<span class="crown">🏆</span>' : ''}</div>`;
}
const scoreText = g => (hasScore(g) ? `${+g.scoreB} - ${+g.scoreA}` : 'ضد'); // ltr: B on the left, A on the right (RTL layout)

// ===================== Views =====================
const DSORTS = [['W', 'الفوز'], ['winPct', 'نسبة الفوز'], ['games', 'الجيمات'], ['cur', 'السلسلة'], ['L', 'الخسارة']];
const PSORTS = [['games', 'الجيمات'], ['W', 'الفوز'], ['L', 'الخسارة'], ['winPct', 'نسبة الفوز']];
const DV = {
  standings() {
    const rows = Object.entries(D.P).filter(([id]) => dPlayerById(id)).map(([id, s]) => ({ p: dPlayerById(id), s }));
    if (!rows.length) return `<div class="bar"><h2>الترتيب</h2></div>` + empty('🁫', isAdmin() ? 'لسه مفيش جيمات — دوس "+ قعدة جديدة" وابدأ' : 'لسه مفيش جيمات… أول قعدة هتحرّك الجدول');
    const leader = (label, icon, x, val, sub) => `<div class="card leader" ${x ? `data-dplayer="${esc(x.p.id)}"` : ''}><div class="ic">${icon}</div><div class="lbl">${label}</div>
      <div class="val">${x ? val : '—'}</div><div class="nm">${x ? esc(x.p.name) : `<small class="meta">${sub || NO_DATA}</small>`}</div></div>`;
    const king = maxBy(rows.filter(r => r.s.W > 0), r => r.s.W, r => r.s.winPct);
    const best = maxBy(rows.filter(r => r.s.games >= 5), r => r.s.winPct, r => r.s.games);
    const streak = maxBy(rows.filter(r => r.s.best > 0), r => r.s.best, r => r.s.W);
    const month = maxBy(rows.filter(r => r.s.monthW > 0), r => r.s.monthW, r => r.s.winPct);
    const k = S.dsort;
    rows.sort((x, y) => y.s[k] - x.s[k] || y.s.W - x.s.W || y.s.winPct - x.s.winPct || x.p.name.localeCompare(y.p.name, 'ar'));
    const th = (key, l) => `<th class="${k === key ? 'sorted' : ''}">${l}</th>`;
    return `<div class="leaders" style="margin-top:16px">
        ${leader('ملك الدومنة', '👑', king, king?.s.W)}
        ${leader('أعلى نسبة فوز', '🎯', best, best ? best.s.winPct + '%' : '', 'لسه مفيش داتا كفاية (٥ جيمات)')}
        ${leader('أطول سلسلة انتصارات', '🔥', streak, streak?.s.best)}
        ${leader('ملك الشهر', '📅', month, month?.s.monthW, 'لسه محدش كسب الشهر ده')}</div>
      <div class="bar"><h2>${tileSVG(5, 5, 30, true)} الترتيب</h2><div class="chips">${DSORTS.map(([s, l]) => `<button class="chip ${k === s ? 'on' : ''}" data-dsort="${s}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl dtbl"><thead><tr><th>#</th><th class="pl">اللاعب</th>${th('games', 'جيمات')}${th('W', 'ف')}${th('L', 'خ')}${th('winPct', 'فوز %')}${th('cur', 'السلسلة')}</tr></thead><tbody>
      ${rows.map(({ p, s }, i) => `<tr data-dplayer="${esc(p.id)}"><td class="rank">${i + 1}</td><td class="pl"><b>${esc(p.name)}</b></td><td>${s.games}</td><td class="num">${s.W}</td><td>${s.L}</td><td>${s.winPct}%</td><td>${streakChip(s.cur)}</td></tr>`).join('')}
      </tbody></table></div>`;
  },

  games() {
    const sessById = Object.fromEntries(S.dsessions.map(x => [x.id, x]));
    const groups = {};
    for (const g of S.dgames) {
      const ses = g.sessionId && sessById[g.sessionId];
      const key = ses ? 's:' + ses.id : 'd:' + g.date;
      (groups[key] ||= { key, date: ses ? ses.date : g.date, ses, games: [] }).games.push(g);
    }
    S.dsessions.forEach(x => { groups['s:' + x.id] ||= { key: 's:' + x.id, date: x.date, ses: x, games: [] }; });
    const list = Object.values(groups).sort((a, b) => cmp(b.date, a.date) || cmp(b.ses?.createdAt, a.ses?.createdAt));
    const head = `<div class="bar"><h2>${tileSVG(4, 2, 30, true)} الجيمات</h2>${isAdmin() ? '<button class="btn" data-act="new-dgame">+ جيم واحد</button>' : ''}</div>`;
    if (!list.length) return head + empty('🁫', isAdmin() ? 'لسه مفيش جيمات — ابدأ قعدة جديدة' : 'لسه مفيش جيمات');
    return head + list.map(gr => {
      const gs = [...gr.games].sort((a, b) => cmp(b.date, a.date) || cmp(b.time, a.time) || cmp(b.createdAt, a.createdAt));
      const ses = gr.ses;
      const meta = [fmtDate(gr.date), ses?.place ? '📍 ' + esc(ses.place) : '', `${gs.length} جيم`].filter(Boolean).join(' · ');
      const open = ses && !ses.closed ? '<span class="pill live-pill">🟢 القعدة شغالة</span>' : '';
      const rBtn = gs.length ? `<button class="btn small gold" data-receipts-day="${esc(gr.date)}">🧾 ريسيت اليوم</button>` : '';
      const btns = ses ? `<div class="row" style="gap:6px">${rBtn}
          <button class="btn small" data-summary="${esc(ses.id)}">📋 الملخص</button>
          ${isAdmin() && !ses.closed ? `<button class="btn small gold" data-resume="${esc(ses.id)}">▶️ كمّل القعدة</button>` : ''}
          ${isAdmin() ? `<button class="btn small danger" data-del-session="${esc(ses.id)}">مسح القعدة</button>` : ''}</div>` : `<div class="row" style="gap:6px">${rBtn}</div>`;
      return `<section class="card dgroup felt-soft">
        <div class="dgroup-h">${tileSVG(gs.length % 7, Math.min(6, Math.floor(gs.length / 7)), 34)}<div><b>${ses ? 'قعدة' : 'جيمات اليوم'}</b><div class="meta">${meta}</div></div></div>
        ${open ? `<div class="row" style="gap:6px;margin-top:8px">${open}</div>` : ''}
        <div class="dgames">${gs.length ? gs.map(gameRow).join('') : '<div class="meta" style="padding:8px 0">لسه مفيش جيمات في القعدة دي</div>'}</div>
        ${btns}</section>`;
    }).join('');
  },

  players() {
    const people = dPeople();
    const head = `<div class="bar"><h2>اللاعيبة</h2>${isAdmin() ? '<button class="btn" data-act="new-dperson">+ شخص جديد</button>' : ''}</div>`;
    if (!people.length) return head + empty('🁫', isAdmin() ? 'ضيف اللي بيلعبوا دومنة — دوس "+ شخص جديد"' : 'لسه مفيش لاعيبة دومنة');
    return head + `<div class="grid">${people.map(p => {
      const s = dStatsOf(p.id);
      return `<div class="card pcard" data-dplayer="${esc(p.id)}" role="button" tabindex="0">
        ${avatar(p, 64)}<div class="nm">${esc(p.name)}</div>${p.nick ? `<div class="nick">"${esc(p.nick)}"</div>` : ''}
        <div class="statline">ف <b>${s.W}</b> · خ <b>${s.L}</b> · <b>${s.winPct}%</b></div>
        <div style="margin-top:4px">${streakChip(s.cur)}</div>${titleChips(p.id)}</div>`;
    }).join('')}</div>`;
  },

  pairs() {
    const prs = Object.values(D.pairs);
    const head = `<div class="bar"><h2>${tileSVG(6, 6, 30, true)} الثنائيات</h2></div>`;
    if (!prs.length) return head + empty('🤝', 'لسه مفيش ثنائيات لعبت');
    const hl = (label, icon, pr, val, sub) => `<div class="card leader"><div class="ic">${icon}</div><div class="lbl">${label}</div>
      <div class="val">${pr ? val : '—'}</div><div class="nm small">${pr ? pairNames(pr.ids) : `<small class="meta">${sub || NO_DATA}</small>`}</div></div>`;
    const strong = maxBy(prs.filter(p => p.games >= 5), p => p.winPct, p => p.games);
    const mostW = maxBy(prs.filter(p => p.W > 0), p => p.W, p => p.winPct);
    const mostL = maxBy(prs.filter(p => p.L > 0), p => p.L, p => -p.winPct);
    const mostG = maxBy(prs, p => p.games, p => p.W);
    const k = S.psort;
    const rows = [...prs].sort((a, b) => b[k] - a[k] || b.W - a.W || b.games - a.games);
    const th = (key, l) => `<th class="${k === key ? 'sorted' : ''}">${l}</th>`;
    const opts = [...prs].sort((a, b) => b.games - a.games).map(p => `<option value="${esc(p.key)}">${esc(p.ids.map(id => dPlayerById(id)?.name || 'لاعب محذوف').join(' و '))}</option>`).join('');
    return head + `<div class="leaders">
        ${hl('أقوى ثنائية', '💪', strong, strong ? strong.winPct + '%' : '', 'لسه مفيش داتا كفاية (٥ جيمات)')}
        ${hl('أكتر ثنائية بتكسب', '🏆', mostW, mostW?.W)}
        ${hl('أكتر ثنائية بتخسر', '😬', mostL, mostL?.L)}
        ${hl('أكتر ثنائية لعبت مع بعض', '🤝', mostG, mostG?.games)}</div>
      <div class="bar"><h3 class="h3">كل الثنائيات</h3><div class="chips">${PSORTS.map(([s, l]) => `<button class="chip ${k === s ? 'on' : ''}" data-psort="${s}">${l}</button>`).join('')}</div></div>
      <div class="card tbl-wrap"><table class="tbl dtbl"><thead><tr><th>#</th><th class="pl">الثنائي</th>${th('games', 'جيمات')}${th('W', 'فوز')}${th('L', 'خسارة')}${th('winPct', 'فوز %')}</tr></thead><tbody>
      ${rows.map((p, i) => `<tr><td class="rank">${i + 1}</td><td class="pl"><span class="avs inline">${p.ids.map(id => miniAv(id, 24)).join('')}</span> <b>${pairNames(p.ids)}</b></td><td>${p.games}</td><td class="num">${p.W}</td><td>${p.L}</td><td>${p.winPct}%</td></tr>`).join('')}
      </tbody></table></div>
      <div class="bar"><h3 class="h3">⚔️ وش لوش</h3></div>
      <div class="card h2h felt-soft">
        <div class="fgrid"><label class="f">الثنائي الأول<select class="in" id="h2h-1"><option value="">اختار…</option>${opts}</select></label>
        <label class="f">الثنائي التاني<select class="in" id="h2h-2"><option value="">اختار…</option>${opts}</select></label></div>
        <div id="h2h-res">${h2hHTML()}</div></div>`;
  },
};

function h2hHTML() {
  const [k1, k2] = S.h2h;
  if (!k1 || !k2) return '<p class="meta" style="text-align:center;margin:12px 0 0">اختار ثنائيين وشوف مين بيكسب مين</p>';
  if (k1 === k2) return '<p class="meta" style="text-align:center;margin:12px 0 0">اختار ثنائيين مختلفين</p>';
  const gs = dGamesAsc().filter(g => { if (!validGame(g)) return false; const a = pairKey(g.pairA), b = pairKey(g.pairB); return (a === k1 && b === k2) || (a === k2 && b === k1); });
  const ids1 = k1.split('|'), ids2 = k2.split('|');
  if (!gs.length) return `<p class="meta" style="text-align:center;margin:12px 0 0">${pairNames(ids1)} و${pairNames(ids2)} لسه ملعبوش قصاد بعض</p>`;
  const winKey = g => pairKey(g.winner === 'A' ? g.pairA : g.pairB);
  const w1 = gs.filter(g => winKey(g) === k1).length, w2 = gs.length - w1;
  const last = gs.slice(-5).reverse();
  return `<div class="live-score">${tileSVG(w1 % 7, w2 % 7, 40)}
      <div class="lv"><div class="lp">${pairNames(ids1)}</div><div class="score">${w2} - ${w1}</div><div class="lp">${pairNames(ids2)}</div></div>${tileSVG(w2 % 7, w1 % 7, 40)}</div>
    <p class="meta" style="text-align:center;margin:6px 0">${gs.length} جيم قصاد بعض · آخر ٥ (من ناحية ${pairNames(ids1)}):</p>
    <div class="form">${last.map(g => `<span class="fchip ${winKey(g) === k1 ? 'W' : 'L'}" title="${esc(g.date)}">${winKey(g) === k1 ? 'ف' : 'خ'}</span>`).join('')}</div>`;
}

function gameRow(g) {
  return `<div class="dgame" data-dgame="${esc(g.id)}" role="button" tabindex="0">
    ${pairHTML(g.pairA, g.winner === 'A')}<div class="dvs ${hasScore(g) ? 'sc' : ''}">${scoreText(g)}</div>${pairHTML(g.pairB, g.winner === 'B')}</div>`;
}

// ===================== Details =====================
function showDGame(id, keep) {
  const g = S.dgames.find(x => x.id === id); if (!g) return;
  const prev = keep ? $('#ov')?.scrollTop : 0;
  const ses = g.sessionId ? S.dsessions.find(x => x.id === g.sessionId) : null;
  const body = `<div class="info-row"><span class="pill">📅 ${fmtDate(g.date)}</span>${g.time ? `<span class="pill">🕘 ${esc(g.time)}</span>` : ''}${ses?.place ? `<span class="pill">📍 ${esc(ses.place)}</span>` : ''}</div>
    <div class="dgame big">${pairHTML(g.pairA, g.winner === 'A', 44)}<div class="dvs ${hasScore(g) ? 'sc' : ''}">${scoreText(g)}</div>${pairHTML(g.pairB, g.winner === 'B', 44)}</div>
    <p style="text-align:center;margin:14px 0 0">🏆 الكسبانين: <b style="color:var(--gold)">${pairNames(g.winner === 'A' ? g.pairA : g.pairB)}</b></p>
    ${g.note ? `<p class="note">📝 ${esc(g.note)}</p>` : ''}`;
  const foot = isAdmin() ? `<button class="btn gold" data-edit-dgame="${esc(g.id)}">تعديل</button><button class="btn danger" data-del-dgame="${esc(g.id)}">مسح الجيم</button>` : '';
  const ov = openModal('تفاصيل الجيم', body, foot, { kind: 'dgame', id });
  if (prev) ov.scrollTop = prev;
}

function showDominoPlayer(id, keep) {
  const p = dPlayerById(id); if (!p) return;
  const prev = keep ? $('#ov')?.scrollTop : 0;
  const s = dStatsOf(id);
  const quotes = p.quotes || [];
  let qi = keep && modalCtx?.id === id && modalCtx.qi < quotes.length ? modalCtx.qi : Math.floor(Math.random() * quotes.length);
  const tiles = [['جيمات', s.games], ['فوز', s.W], ['خسارة', s.L], ['نسبة الفوز', s.winPct + '%'], ['أطول سلسلة فوز', s.best], ['السلسلة دلوقتي', s.cur > 0 ? `كسبان ${s.cur}` : s.cur < 0 ? `خسران ${-s.cur}` : '—']];
  const partners = Object.entries(s.partners).map(([pid, x]) => ({ pid, ...x, winPct: pct(x.W, x.games) }));
  const opps = Object.entries(s.opps).map(([pid, x]) => ({ pid, ...x }));
  const fav = maxBy(partners, x => x.games, x => x.W);
  const strong = maxBy(partners.filter(x => x.games >= 3), x => x.winPct, x => x.games);
  const unlucky = maxBy(partners.filter(x => x.L > 0), x => x.L, x => -x.winPct);
  const nemesis = maxBy(opps.filter(x => x.beatMe > 0), x => x.beatMe, x => x.games);
  const victim = maxBy(opps.filter(x => x.iBeat > 0), x => x.iBeat, x => x.games);
  const rel = (label, icon, x, line, sub) => `<div class="card rel" ${x && dPlayerById(x.pid) ? `data-dplayer="${esc(x.pid)}"` : ''}>
    <div class="lbl">${icon} ${label}</div>
    ${x ? `<div class="who">${miniAv(x.pid, 40)}<b>${dpName(x.pid)}</b></div><div class="meta">${line(x)}</div>` : `<div class="meta">${sub || NO_DATA}</div>`}</div>`;
  const body = `<div class="card banner felt">${DOMINO_DECO}
      <div style="display:flex;justify-content:center">${avatar(p, 110)}</div>
      <h2>${esc(p.name)}</h2>${p.nick ? `<div class="nick" style="color:var(--gold);font-weight:800">"${esc(p.nick)}"</div>` : ''}
      ${titleChips(id)}</div>
    ${quotes.length ? `<figure class="dquote"><blockquote id="dq">“${esc(quotes[qi])}”</blockquote>
      ${quotes.length > 1 ? '<button class="btn small" id="dq-next" type="button">🔄 جملة تانية</button>' : ''}</figure>` : ''}
    <div class="stiles three" style="margin-top:14px">${tiles.map(([l, v]) => `<div class="stile"><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>
    <div class="sec"><h4>العلاقات</h4><div class="rels">
      ${rel('الثنائي المفضل', '🤝', fav, x => `لعبوا مع بعض ${x.games} جيم · كسبوا ${x.W}`)}
      ${rel('أقوى ثنائي', '💪', strong, x => `${x.winPct}% فوز في ${x.games} جيم`, 'لسه مفيش داتا كفاية (٣ جيمات مع بعض)')}
      ${rel('الشريك المنحوس', '🐈‍⬛', unlucky, x => `خسروا مع بعض ${x.L} مرة من ${x.games}`)}
      ${rel('عقدته', '😤', nemesis, x => `كسبه ${x.beatMe} مرة من ${x.games}`)}
      ${rel('ضحيته', '😈', victim, x => `كسبه ${x.iBeat} مرة من ${x.games}`)}</div></div>
    <div class="sec"><h4>جمله المشهورة</h4>${quotes.length ? `<ul class="qall">${quotes.map(q => `<li>“${esc(q)}”</li>`).join('')}</ul>` : '<div class="meta">لسه مفيش جمل متسجلة</div>'}</div>`;
  const foot = isAdmin() ? `<button class="btn gold" data-edit-dperson="${esc(id)}">تعديل البيانات والجمل</button><button class="btn danger" data-del-dperson="${esc(id)}">مسح</button>` : '';
  const ov = openModal('بروفايل الدومنة', body, foot, { kind: 'dplayer', id, qi });
  if (prev) ov.scrollTop = prev;
  const next = $('#dq-next', ov);
  if (next) next.onclick = () => {
    let n = qi; while (n === qi) n = Math.floor(Math.random() * quotes.length);
    qi = n; modalCtx.qi = n; $('#dq', ov).textContent = `“${quotes[n]}”`;
  };
}

// ===================== Domino person form =====================
function dPersonForm(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const p = id ? dPlayerById(id) : null;
  const f = { photo: p?.photo || '', quotes: [...(p?.quotes || [])] };
  const body = `<div class="fgrid">
    <div class="full photo-pick"><span id="dp-av"></span>
      <div class="row" style="gap:6px"><label class="btn small" style="cursor:pointer">📷 اختار صورة<input type="file" id="dp-photo" accept="image/*" hidden></label>
      <button class="btn small danger" id="dp-photo-rm" type="button">شيل الصورة</button></div></div>
    <label class="f">الاسم *<input class="in" id="dp-name" maxlength="60" value="${esc(p?.name)}"></label>
    <label class="f">اللقب<input class="in" id="dp-nick" maxlength="40" value="${esc(p?.nick)}"></label></div>
  <div class="sec"><h4>جمله المشهورة <small class="meta" id="dp-q-lim"></small></h4>
    <div id="dp-quotes"></div><button type="button" class="btn small" id="dp-q-add" style="margin-top:8px">+ جملة</button></div>`;
  const ov = openModal(p ? 'تعديل لاعب دومنة' : 'لاعب دومنة جديد', body, '<button class="btn gold" data-save>حفظ</button><button class="btn" data-close>إلغاء</button>');
  const drawAv = () => {
    $('#dp-av').innerHTML = avatar({ name: $('#dp-name').value || '؟', photo: f.photo, c1: '#14653a', c2: '#fbfaf5' }, 72);
    $('#dp-photo-rm').style.display = f.photo ? '' : 'none';
  };
  const sync = () => { f.quotes = $$('#dp-quotes input').map(i => i.value); };
  const drawQ = () => {
    $('#dp-q-lim').textContent = `(${f.quotes.length}/10)`;
    $('#dp-quotes').innerHTML = f.quotes.length ? f.quotes.map((q, i) => `<div class="qrow"><input class="in" maxlength="120" placeholder="اكتب الجملة…" value="${esc(q)}"><button type="button" class="x" data-qrm="${i}" aria-label="شيل">✕</button></div>`).join('')
      : '<div class="meta">لسه مفيش جمل — ضيف أشهر حاجة بيقولها 😄</div>';
    $('#dp-q-add').style.display = f.quotes.length >= 10 ? 'none' : '';
  };
  drawAv(); drawQ();
  $('#dp-name').oninput = drawAv;
  $('#dp-photo').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    try { f.photo = await cropPhoto(file); drawAv(); } catch { toast('الصورة دي مش نافعة، جرّب واحدة تانية', 'err'); }
  };
  $('#dp-photo-rm').onclick = () => { f.photo = ''; drawAv(); };
  $('#dp-q-add').onclick = () => { sync(); if (f.quotes.length >= 10) return toast('أقصى حاجة ١٠ جمل', 'err'); f.quotes.push(''); drawQ(); $$('#dp-quotes input').pop()?.focus(); };
  $('#dp-quotes').onclick = e => { const b = e.target.closest('[data-qrm]'); if (!b) return; sync(); f.quotes.splice(+b.dataset.qrm, 1); drawQ(); };
  $('[data-save]', ov).onclick = async () => {
    const name = clip($('#dp-name').value, 60);
    if (!name) return toast('اكتب الاسم', 'err');
    sync();
    const row = {
      id: p?.id || uid(), name, nick: clip($('#dp-nick').value, 40) || null, photo: safePhoto(f.photo) || null,
      quotes: f.quotes.map(q => clip(q, 120)).filter(Boolean).slice(0, 10), createdAt: p?.createdAt || new Date().toISOString(),
    };
    if (await write(() => store.save('domino_players', row), 'اتحفظ ✔')) { closeModal(); showDominoPlayer(row.id); }
  };
}

// ===================== Single game form =====================
function personOptions(sel, extraIds = []) {
  const people = pickerPeople();
  const extra = extraIds.filter(id => id && !dPlayerById(id)).map(id => `<option value="${esc(id)}" ${sel === id ? 'selected' : ''}>لاعب محذوف</option>`).join('');
  return `<option value="">اختار…</option>${people.map(p => `<option value="${esc(p.id)}" ${sel === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}${extra}`;
}
function checkPairs(A, B) {
  const all = [...A, ...B];
  if (all.some(x => !x)) return 'اختار ٤ أشخاص — كل ثنائي اتنين';
  if (new Set(all).size !== 4) return 'الشخص مينفعش يبقى في الثنائيين أو مرتين في نفس الثنائي';
  return '';
}
function readPoints(a, b) {
  const ea = String(a).trim() === '', eb = String(b).trim() === '';
  if (ea && eb) return { scoreA: null, scoreB: null };
  if (ea || eb) return { err: 'اكتب النقط للثنائيين أو سيبهم فاضيين' };
  return { scoreA: clampInt(a, 0, 999), scoreB: clampInt(b, 0, 999) };
}
function dGameForm(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const g = id ? S.dgames.find(x => x.id === id) : null;
  if (pickerPeople().length < 4 && !g) return toast('محتاج ٤ أشخاص على الأقل — ضيفهم من تاب اللاعيبة', 'err');
  const ex = g ? [...g.pairA, ...g.pairB] : [];
  let winner = g?.winner || 'A';
  const sel = (n, v) => `<select class="in" id="gf-${n}">${personOptions(v, ex)}</select>`;
  const body = `<div class="fgrid">
      <label class="f">التاريخ *<input class="in" type="date" id="gf-date" value="${esc(g?.date || todayISO())}"></label>
      <label class="f">الساعة (اختياري)<input class="in" type="time" id="gf-time" value="${esc(g?.time || '')}"></label>
      <div class="f"><b>الثنائي الأول</b>${sel('a1', g?.pairA[0])}${sel('a2', g?.pairA[1])}</div>
      <div class="f"><b>الثنائي التاني</b>${sel('b1', g?.pairB[0])}${sel('b2', g?.pairB[1])}</div>
      <div class="f full"><b>مين كسب؟</b><div class="seg wide" id="gf-win"><button type="button" data-w="A">الثنائي الأول</button><button type="button" data-w="B">الثنائي التاني</button></div></div>
      <label class="f">نقط الأول (اختياري)<input class="in" type="number" min="0" max="999" inputmode="numeric" id="gf-sa" value="${hasScore(g || {}) ? +g.scoreA : ''}"></label>
      <label class="f">نقط التاني (اختياري)<input class="in" type="number" min="0" max="999" inputmode="numeric" id="gf-sb" value="${hasScore(g || {}) ? +g.scoreB : ''}"></label>
      <label class="f full">ملاحظة (اختياري)<input class="in" id="gf-note" maxlength="140" value="${esc(g?.note || '')}"></label></div>`;
  const ov = openModal(g ? 'تعديل جيم' : 'جيم جديد', body, '<button class="btn gold" data-save>حفظ</button><button class="btn" data-close>إلغاء</button>');
  const drawWin = () => $$('#gf-win button', ov).forEach(b => b.classList.toggle('on', b.dataset.w === winner));
  drawWin();
  $('#gf-win', ov).onclick = e => { const b = e.target.closest('[data-w]'); if (b) { winner = b.dataset.w; drawWin(); } };
  $('[data-save]', ov).onclick = async () => {
    const date = $('#gf-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('اختار التاريخ', 'err');
    const A = [$('#gf-a1').value, $('#gf-a2').value], B = [$('#gf-b1').value, $('#gf-b2').value];
    const err = checkPairs(A, B); if (err) return toast(err, 'err');
    const pts = readPoints($('#gf-sa').value, $('#gf-sb').value); if (pts.err) return toast(pts.err, 'err');
    const time = /^\d{2}:\d{2}$/.test($('#gf-time').value) ? $('#gf-time').value : null;
    const row = {
      id: g?.id || uid(), date, time, sessionId: g?.sessionId || null, pairA: A, pairB: B, winner: winner === 'B' ? 'B' : 'A',
      scoreA: pts.scoreA, scoreB: pts.scoreB, note: clip($('#gf-note').value, 140) || null, createdAt: g?.createdAt || new Date().toISOString(),
    };
    if (await write(() => store.save('domino_games', row), 'اتحفظ ✔')) { closeModal(); showDGame(row.id); }
  };
}

// ===================== Session mode (main flow) =====================
let SESS = null; // { id, A:[id,id], B:[id,id], just:bool }
const sessionGames = id => dGamesAsc().filter(g => g.sessionId === id && validGame(g));

function newSession() {
  if (!isAdmin()) return toast(DENIED, 'err');
  const people = pickerPeople();
  if (people.length < 4) return toast('محتاج ٤ أشخاص على الأقل — ضيفهم من تاب اللاعيبة', 'err');
  const chosen = new Set();
  const body = `<div class="fgrid">
      <label class="f">التاريخ *<input class="in" type="date" id="sf-date" value="${todayISO()}"></label>
      <label class="f">المكان (اختياري)<input class="in" id="sf-place" maxlength="60" placeholder="قهوة / بيت حد…"></label></div>
    <div class="sec"><h4>مين قاعد؟ <small class="meta" id="sf-cnt"></small></h4><div class="club-chips people" id="sf-people"></div></div>`;
  const ov = openModal('قعدة جديدة', body, '<button class="btn gold" data-save>يلا نبدأ 🁫</button><button class="btn" data-close>إلغاء</button>');
  const draw = () => {
    $('#sf-cnt').textContent = `(${chosen.size}) — على الأقل ٤`;
    $('#sf-people').innerHTML = people.map(p => `<button type="button" class="cchip ${chosen.has(p.id) ? 'on' : ''}" data-pp="${esc(p.id)}">${miniAv(p.id, 26)}${esc(p.name)}</button>`).join('');
  };
  draw();
  $('#sf-people').onclick = e => { const b = e.target.closest('[data-pp]'); if (!b) return; const id = b.dataset.pp; chosen.has(id) ? chosen.delete(id) : chosen.add(id); draw(); };
  $('[data-save]', ov).onclick = async () => {
    const date = $('#sf-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('اختار التاريخ', 'err');
    if (chosen.size < 4) return toast('اختار ٤ أشخاص على الأقل', 'err');
    const row = { id: uid(), date, place: clip($('#sf-place').value, 60) || null, players: [...chosen], closed: false, createdAt: new Date().toISOString() };
    if (await write(() => store.save('domino_sessions', row), 'القعدة بدأت 🁫')) openSession(row.id);
  };
}

function openSession(id) {
  const ses = S.dsessions.find(x => x.id === id); if (!ses) return;
  if (!isAdmin()) return showSummary(id);
  const gs = sessionGames(id), last = gs[gs.length - 1];
  const pl = ses.players || [];
  SESS = { id, A: last ? [...last.pairA] : [pl[0] || '', pl[1] || ''], B: last ? [...last.pairB] : [pl[2] || '', pl[3] || ''], just: false };
  renderSession();
}

function renderSession(keep) {
  const ses = SESS && S.dsessions.find(x => x.id === SESS.id);
  if (!ses) { SESS = null; closeModal(); return; }
  const prev = keep ? $('#ov')?.scrollTop : 0;
  const gs = sessionGames(ses.id);
  const present = [...new Set([...(ses.players || []), ...SESS.A, ...SESS.B].filter(Boolean))];
  const opt = v => `<option value="">اختار…</option>${present.map(id => `<option value="${esc(id)}" ${v === id ? 'selected' : ''}>${esc(dPlayerById(id)?.name || 'لاعب محذوف')}</option>`).join('')}`;
  const err = checkPairs(SESS.A, SESS.B);
  const kA = pairKey(SESS.A), kB = pairKey(SESS.B);
  let wA = 0, wB = 0;
  gs.forEach(g => {
    const a = pairKey(g.pairA), b = pairKey(g.pairB);
    if (a === kA && b === kB) g.winner === 'A' ? wA++ : wB++;
    else if (a === kB && b === kA) g.winner === 'A' ? wB++ : wA++;
  });
  const body = `
    <div class="card felt live">
      ${err ? '<p class="meta" style="margin:0">اختار الثنائيين تحت</p>' : `<div class="live-score">${tileSVG(wA % 7, Math.min(6, Math.floor(wA / 7)), 40)}
        <div class="lv"><div class="lp">${pairNames(SESS.A)}</div><div class="score">${wB} - ${wA}</div><div class="lp">${pairNames(SESS.B)}</div></div>
        ${tileSVG(wB % 7, Math.min(6, Math.floor(wB / 7)), 40)}</div>`}
      <div class="meta" style="text-align:center;margin-top:6px">${fmtDate(ses.date)}${ses.place ? ' · 📍 ' + esc(ses.place) : ''} · ${gs.length} جيم في القعدة</div>
    </div>
    ${SESS.just ? `<div class="justbar"><span>اتسجل ✔ تكمّلوا إزاي؟</span><div class="row" style="gap:6px"><button class="btn small gold" data-same>نفس الثنائيات</button><button class="btn small" data-swap>🔄 بدّل الشركا</button></div></div>` : ''}
    <div class="pairpick">
      <div class="pp"><h5>الثنائي الأول</h5><select class="in" data-slot="A0">${opt(SESS.A[0])}</select><select class="in" data-slot="A1">${opt(SESS.A[1])}</select></div>
      <div class="pp"><h5>الثنائي التاني</h5><select class="in" data-slot="B0">${opt(SESS.B[0])}</select><select class="in" data-slot="B1">${opt(SESS.B[1])}</select></div>
    </div>
    ${SESS.just ? '' : '<div style="text-align:center;margin-top:8px"><button class="btn small" data-swap>🔄 بدّل الشركا</button></div>'}
    <details class="pts"><summary>سجّل النقط (اختياري)</summary><div class="fgrid" style="margin-top:8px">
      <label class="f">نقط الأول<input class="in" type="number" min="0" max="999" inputmode="numeric" id="ss-pa"></label>
      <label class="f">نقط التاني<input class="in" type="number" min="0" max="999" inputmode="numeric" id="ss-pb"></label></div></details>
    <div class="winbtns">
      <button class="winbtn" data-win="A" ${err ? 'disabled' : ''}><span class="t">🏆</span><b>${err ? 'الثنائي الأول' : pairNames(SESS.A)}</b><span>كسبوا</span></button>
      <button class="winbtn" data-win="B" ${err ? 'disabled' : ''}><span class="t">🏆</span><b>${err ? 'الثنائي التاني' : pairNames(SESS.B)}</b><span>كسبوا</span></button>
    </div>
    ${gs.length ? `<div class="sec"><h4>جيمات القعدة</h4><div class="dgames">${[...gs].reverse().map((g, i) => `<div class="dgame mini"><span class="gnum">${gs.length - i}</span>
      ${pairHTML(g.pairA, g.winner === 'A', 24)}<div class="dvs ${hasScore(g) ? 'sc' : ''}">${scoreText(g)}</div>${pairHTML(g.pairB, g.winner === 'B', 24)}</div>`).join('')}</div></div>` : ''}`;
  const foot = `<button class="btn" data-undo ${gs.length ? '' : 'disabled'}>↩️ تراجع عن آخر جيم</button>
    <button class="btn gold" data-finish>🏁 خلّص القعدة</button><button class="btn ghost" data-close>قفل (هكمّل بعدين)</button>`;
  const ov = openModal('القعدة', body, foot, { kind: 'session', id: ses.id });
  if (prev) ov.scrollTop = prev;

  $$('[data-slot]', ov).forEach(sel => sel.onchange = () => {
    const [side, i] = [sel.dataset.slot[0], +sel.dataset.slot[1]];
    SESS[side][i] = sel.value; SESS.just = false; renderSession(true);
  });
  $$('[data-swap]', ov).forEach(b => b.onclick = () => {
    if (checkPairs(SESS.A, SESS.B)) return toast('اختار الأربعة الأول', 'err');
    const [x, y] = SESS.A, [z, w] = SESS.B;
    SESS.A = [x, z]; SESS.B = [w, y]; SESS.just = false; renderSession(true);
  });
  const same = $('[data-same]', ov); if (same) same.onclick = () => { SESS.just = false; renderSession(true); };
  $$('[data-win]', ov).forEach(b => b.onclick = async () => {
    const e = checkPairs(SESS.A, SESS.B); if (e) return toast(e, 'err');
    const pts = readPoints($('#ss-pa').value, $('#ss-pb').value); if (pts.err) return toast(pts.err, 'err');
    b.disabled = true;
    const row = {
      id: uid(), date: ses.date, time: nowHM(), sessionId: ses.id, pairA: [...SESS.A], pairB: [...SESS.B], winner: b.dataset.win === 'B' ? 'B' : 'A',
      scoreA: pts.scoreA, scoreB: pts.scoreB, note: null, createdAt: new Date().toISOString(),
    };
    SESS.just = true;
    if (!(await write(() => store.save('domino_games', row), `اتسجل ✔ ${dPlayerById(row.winner === 'A' ? row.pairA[0] : row.pairB[0])?.name || ''} وشريكه كسبوا`))) { SESS.just = false; renderSession(true); }
  });
  $('[data-undo]', ov).onclick = async () => {
    const last = [...sessionGames(ses.id)].sort((a, b) => cmp(a.createdAt, b.createdAt)).pop();
    if (!last) return;
    SESS.just = false;
    await write(() => store.remove('domino_games', last.id), 'اترجع عن آخر جيم ↩️');
  };
  $('[data-finish]', ov).onclick = () => showSummary(ses.id);
}

function showSummary(id) {
  const ses = S.dsessions.find(x => x.id === id); if (!ses) return;
  const gs = sessionGames(id);
  const pairs = {}, per = {};
  gs.forEach(g => {
    ['A', 'B'].forEach(side => {
      const ids = side === 'A' ? g.pairA : g.pairB, won = g.winner === side, k = pairKey(ids);
      const pr = (pairs[k] ||= { ids: [...ids].sort(), W: 0, L: 0 }); won ? pr.W++ : pr.L++;
      ids.forEach(pid => { const x = (per[pid] ||= { W: 0, L: 0 }); won ? x.W++ : x.L++; });
    });
  });
  const prs = Object.values(pairs).sort((a, b) => b.W - a.W || a.L - b.L);
  const topW = Math.max(0, ...Object.values(per).map(x => x.W));
  const mos = topW > 0 ? Object.keys(per).filter(pid => per[pid].W === topW) : [];
  const people = Object.entries(per).sort((a, b) => b[1].W - a[1].W || a[1].L - b[1].L);
  const body = `<div class="card felt live"><div class="live-score">${tileSVG(gs.length % 7, 6, 40)}<div class="lv"><div class="lp">عدد الجيمات</div><div class="score">${gs.length}</div><div class="lp">${fmtDate(ses.date, true)}${ses.place ? ' · ' + esc(ses.place) : ''}</div></div>${tileSVG(6, gs.length % 7, 40)}</div></div>
    ${gs.length ? `<div class="sec"><h4>نتايج الثنائيات</h4><div class="card tbl-wrap"><table class="tbl dtbl" style="min-width:0"><thead><tr><th class="pl">الثنائي</th><th>فوز</th><th>خسارة</th></tr></thead><tbody>
      ${prs.map(p => `<tr><td class="pl"><b>${pairNames(p.ids)}</b></td><td class="num">${p.W}</td><td>${p.L}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="sec"><h4>⭐ نجم القعدة</h4>${mos.length ? mos.map(pid => `<div class="who">${miniAv(pid, 40)}<b>${dpName(pid)}</b> <span class="meta">— ${topW} فوز</span></div>`).join('') : '<div class="meta">محدش كسب</div>'}</div>
    <div class="sec"><h4>🧾 ريسيت اليوم</h4><div class="rlist">
      ${people.map(([pid, x]) => `<div class="rlist-row">${miniAv(pid, 34)}<b>${dpName(pid)}</b><span class="meta mono">${x.W} ف · ${x.L} خ</span>
        <button class="btn small" data-receipt="${esc(pid)}" data-rdate="${esc(ses.date)}">🧾 الريسيت</button></div>`).join('')}</div>
      <button class="btn gold" style="width:100%;margin-top:10px" data-receipts-all="${esc(ses.date)}">🧾 ريسيتات الكل</button></div>`
    : '<p class="meta" style="text-align:center">مفيش جيمات اتسجلت في القعدة دي</p>'}`;
  const foot = isAdmin() && !ses.closed
    ? '<button class="btn gold" data-confirm>✔ خلّص القعدة</button><button class="btn" data-back>رجوع للقعدة</button><button class="btn ghost" data-close>قفل</button>'
    : '<button class="btn" data-close>قفل</button>';
  const ov = openModal(ses.closed ? 'ملخص القعدة' : 'خلّص القعدة؟', body, foot, { kind: 'summary', id });
  const back = $('[data-back]', ov); if (back) back.onclick = () => openSession(id);
  const conf = $('[data-confirm]', ov);
  if (conf) conf.onclick = async () => {
    if (await write(() => store.save('domino_sessions', { ...ses, closed: true }), 'القعدة خلصت 🏁 — ابعتولهم الريسيتات')) {
      SESS = null; S.dtab = 'games'; render(); showSummary(id);
    }
  };
}

// ===================== Daily receipt — ريسيت اليوم =====================
function dayData(date) {
  const gs = dGamesAsc().filter(g => g.date === date && validGame(g));
  const places = [...new Set(S.dsessions.filter(x => x.date === date && x.place).map(x => x.place))];
  const per = {};
  gs.forEach(g => ['A', 'B'].forEach(side => {
    const won = g.winner === side;
    (side === 'A' ? g.pairA : g.pairB).forEach(pid => { const x = (per[pid] ||= { W: 0, L: 0 }); won ? x.W++ : x.L++; });
  }));
  const topW = Math.max(0, ...Object.values(per).map(x => x.W));
  return { date, gs, places, per, topW };
}
function barcodeSVG(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  let x = 0, bars = '';
  while (x < 216) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const w = 1 + (h % 3);
    bars += `<rect x="${x}" y="0" width="${w}" height="44"/>`;
    x += w + 1 + ((h >>> 7) % 3);
  }
  return `<svg class="r-bar" viewBox="0 0 220 44" preserveAspectRatio="none" aria-hidden="true"><g fill="#111">${bars}</g></svg>`;
}
function receiptHTML(pid, day) {
  const p = dPlayerById(pid);
  const mine = day.gs.filter(g => g.pairA.includes(pid) || g.pairB.includes(pid));
  if (!mine.length) return '';
  let W = 0, L = 0;
  const partners = {}, beatBy = {};
  const items = mine.map((g, i) => {
    const side = g.pairA.includes(pid) ? 'A' : 'B';
    const myPair = side === 'A' ? g.pairA : g.pairB, opp = side === 'A' ? g.pairB : g.pairA;
    const won = g.winner === side; won ? W++ : L++;
    const partner = myPair.find(x => x !== pid);
    const pp = (partners[partner] ||= { n: 0, W: 0 }); pp.n++; if (won) pp.W++;
    if (!won) { const k = pairKey(opp); (beatBy[k] ||= { ids: opp, n: 0 }).n++; }
    const pts = hasScore(g) ? `<div class="r-sub">نقط: <span class="mono">${side === 'A' ? +g.scoreA : +g.scoreB} / ${side === 'A' ? +g.scoreB : +g.scoreA}</span></div>` : '';
    return `<div class="r-item"><span class="r-n mono">${i + 1}</span><div class="r-l"><div>مع ${dpName(partner)}</div><div class="r-sub">ضد ${pairNames(opp)}</div>${pts}</div>
      <div class="r-res ${won ? 'w' : 'l'}">${won ? 'مكسب ✓' : 'خسارة ✗'}</div></div>`;
  }).join('');
  const n = mine.length;
  const bestP = maxBy(Object.entries(partners).map(([id, x]) => ({ id, ...x, pct: pct(x.W, x.n) })), x => x.pct, x => x.n);
  const nem = maxBy(Object.values(beatBy), x => x.n);
  const verdict = W > 0 && W === day.topW ? 'ملك القعدة 👑' : W > L ? 'يومك حلو 😎' : W === L ? 'تعادل… قابل للتحسين 🤝' : 'النهارده مش يومك 😅';
  const times = mine.map(g => g.time).filter(Boolean).sort();
  const quotes = p?.quotes || [];
  const quote = quotes.length ? quotes[Math.floor(Math.random() * quotes.length)] : '';
  const no = `${day.date.replace(/-/g, '')}-${pid.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}`;
  const av = p ? avatar(p, 40).replace('class="avatar"', 'class="avatar r-av"') : '';
  return `<div class="r-wrap" id="rw-${esc(no)}"><div class="receipt">
    <div class="r-center">
      <div class="r-title">دومنة الشلة — ريسيت اليوم</div>
      <div class="r-meta">${fmtDate(day.date)}${times.length ? ` · الساعة <span class="mono">${esc(times[times.length - 1])}</span>` : ''}</div>
      ${day.places.length ? `<div class="r-meta">📍 ${day.places.map(esc).join(' / ')}</div>` : ''}
      <div class="r-meta">رقم الريسيت: <span class="mono">#${esc(no)}</span></div>
    </div>
    <div class="r-dash"></div>
    <div class="r-cust">${av}<div><div class="r-name">${dpName(pid)}</div>${p?.nick ? `<div class="r-sub">"${esc(p.nick)}"</div>` : ''}</div><span class="r-tag">العميل</span></div>
    <div class="r-dash"></div>
    ${items}
    <div class="r-dash"></div>
    <div class="r-row"><span>جيمات</span><span class="mono">${n}</span></div>
    <div class="r-row"><span>مكسب</span><span class="mono">${W}</span></div>
    <div class="r-row"><span>خسارة</span><span class="mono">${L}</span></div>
    <div class="r-row"><span>نسبة الفوز اليوم</span><span class="mono">${pct(W, n)}%</span></div>
    <div class="r-row"><span>أحسن شريك النهارده</span><span>${bestP ? `${dpName(bestP.id)} <span class="mono">(${bestP.W}/${bestP.n})</span>` : '—'}</span></div>
    <div class="r-row"><span>عقدة النهارده</span><span>${nem ? `${pairNames(nem.ids)} <span class="mono">(${nem.n})</span>` : 'محدش 💪'}</span></div>
    <div class="r-dash double"></div>
    <div class="r-total"><span>الإجمالي</span><b>${verdict}</b></div>
    <div class="r-dash"></div>
    ${quote ? `<div class="r-quote">“${esc(quote)}”<div class="r-sub">— ${dpName(pid)}</div></div>` : ''}
    <div class="r-barcode">${barcodeSVG(no)}<div class="mono r-sub">${esc(no)}</div></div>
    <div class="r-thanks">شكراً لزيارتكم — نستناكم القعدة الجاية</div>
  </div></div>
  <div class="r-actions"><button class="btn small gold" data-rsave="rw-${esc(no)}" data-rname="ريسيت-${esc(no)}">📷 حفظ كصورة</button></div>
  <div class="r-preview" data-prev-for="rw-${esc(no)}"></div>`;
}
let receiptBack = null;
function showReceipt(pid, date) {
  const day = dayData(date);
  const html = receiptHTML(pid, day);
  if (!html) return toast('اللاعب ده ملعبش اليوم ده', 'err');
  const back = receiptBack;
  const ov = openModal('ريسيت اليوم', html, `${back ? '<button class="btn" data-rback>رجوع</button>' : ''}<button class="btn ghost" data-close>قفل</button>`, { kind: 'receipt' });
  const b = $('[data-rback]', ov); if (b) b.onclick = back;
}
function showDayReceipts(date) {
  const day = dayData(date);
  const people = Object.entries(day.per).sort((a, b) => b[1].W - a[1].W || a[1].L - b[1].L);
  if (!people.length) return toast('مفيش جيمات في اليوم ده', 'err');
  const body = `<p class="meta" style="margin:0 0 10px">${fmtDate(date)} · ${day.gs.length} جيم — اختار اللاعب</p><div class="rlist">
    ${people.map(([pid, x]) => `<div class="rlist-row">${miniAv(pid, 34)}<b>${dpName(pid)}</b><span class="meta mono">${x.W} ف · ${x.L} خ</span>
      <button class="btn small" data-receipt="${esc(pid)}" data-rdate="${esc(date)}">🧾 الريسيت</button></div>`).join('')}</div>`;
  openModal('ريسيت اليوم', body, `<button class="btn gold" data-receipts-all="${esc(date)}">🧾 ريسيتات الكل</button><button class="btn ghost" data-close>قفل</button>`, { kind: 'receipt' });
  receiptBack = () => showDayReceipts(date);
}
function showAllReceipts(date) {
  const day = dayData(date);
  const people = Object.entries(day.per).sort((a, b) => b[1].W - a[1].W || a[1].L - b[1].L);
  const ov = openModal('ريسيتات الكل', `<p class="meta" style="margin:0 0 6px;text-align:center">${fmtDate(date)} · ${people.length} لاعيبة</p>${people.map(([pid]) => receiptHTML(pid, day)).join('<div class="r-gap"></div>')}`,
    '<button class="btn" data-rback>رجوع</button><button class="btn ghost" data-close>قفل</button>', { kind: 'receipt' });
  $('[data-rback]', ov).onclick = () => showDayReceipts(date);
}

// Save as image: render the receipt to PNG (html-to-image), then share / download; always show the image
// so people can long-press it, and fall back to "خد سكرين شوت" where the platform blocks it.
const SHOT_HINT = 'لو الصورة ما نزلتش: اضغط مطوّل على الصورة تحت واحفظها، أو خد سكرين شوت 📸';
// The library ships with the app (vendor/), so saving works even if the CDN is blocked or the phone is offline.
// The CDN copy is only a backup (e.g. the one-file demo page, which has no vendor folder).
const SHOT_LIB_SOURCES = ['vendor/html-to-image.js', 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js'];
function loadScript(src) {
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = src;
    sc.onload = () => (window.htmlToImage ? res() : rej(new Error('lib missing')));
    sc.onerror = () => { sc.remove(); rej(new Error('load failed: ' + src)); };
    document.head.appendChild(sc);
  });
}
async function loadShotLib() {
  if (window.htmlToImage) return;
  for (const src of SHOT_LIB_SOURCES) {
    try { await loadScript(src); return; } catch (e) { console.warn(e.message); }
  }
  throw new Error('html-to-image unavailable');
}
function dataUrlToBlob(url) {
  const [head, b64] = url.split(',');
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: head.slice(5, head.indexOf(';')) });
}
async function saveReceipt(btn) {
  const el = document.getElementById(btn.dataset.rsave);
  const prev = $(`[data-prev-for="${btn.dataset.rsave}"]`);
  if (!el || !prev) return;
  const name = (btn.dataset.rname || 'receipt') + '.png';
  btn.disabled = true; btn.textContent = '⏳ بنطبع…';
  try {
    await loadShotLib();
    const opts = { pixelRatio: 2, backgroundColor: '#0b3f1f', cacheBust: false };
    let url;
    try { url = await htmlToImage.toPng(el, opts); } catch { url = await htmlToImage.toPng(el, { ...opts, fontEmbedCSS: '' }); }
    prev.innerHTML = `<img src="${url}" alt="ريسيت اليوم"><p class="meta">${SHOT_HINT}</p>`;
    const file = new File([dataUrlToBlob(url)], name, { type: 'image/png' });
    let done = false;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'ريسيت اليوم' }); done = true; } catch (e) { if (e && e.name === 'AbortError') done = true; }
    }
    if (!done) {
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      toast('الصورة جاهزة 🧾 — لو ما نزلتش خد سكرين شوت');
    }
  } catch (e) {
    console.error(e);
    prev.innerHTML = `<p class="meta">${SHOT_HINT.replace('اضغط مطوّل على الصورة تحت واحفظها، أو ', '')}</p>`;
    toast('مش قادر أعمل صورة هنا — خد سكرين شوت 📸', 'err');
  } finally { btn.disabled = false; btn.textContent = '📷 حفظ كصورة'; }
}

async function deleteSession(id) {
  if (!isAdmin()) return toast(DENIED, 'err');
  const gs = S.dgames.filter(g => g.sessionId === id);
  if (!(await confirmBox(`تمسح القعدة دي${gs.length ? ` وجيماتها (${gs.length})` : ''}؟`))) return;
  if (await write(async () => { for (const g of gs) await store.remove('domino_games', g.id); await store.remove('domino_sessions', id); }, 'اتمسح 🗑️')) closeModal();
}

// ===================== Events (called from app.js) =====================
function dominoClick(t) {
  let el;
  if ((el = t.closest('[data-dtab]'))) { S.dtab = el.dataset.dtab; render(); return true; }
  if ((el = t.closest('[data-dsort]'))) { S.dsort = el.dataset.dsort; render(); return true; }
  if ((el = t.closest('[data-psort]'))) { S.psort = el.dataset.psort; render(); return true; }
  const act = t.closest('[data-act]')?.dataset.act;
  if (act === 'new-session') { newSession(); return true; }
  if (act === 'new-dgame') { dGameForm(); return true; }
  if (act === 'new-dperson') { dPersonForm(); return true; }
  if ((el = t.closest('[data-edit-dgame]'))) { dGameForm(el.dataset.editDgame); return true; }
  if ((el = t.closest('[data-del-dgame]'))) { del('domino_games', el.dataset.delDgame, 'تمسح الجيم ده؟'); return true; }
  if ((el = t.closest('[data-edit-dperson]'))) { dPersonForm(el.dataset.editDperson); return true; }
  if ((el = t.closest('[data-del-dperson]'))) { del('domino_players', el.dataset.delDperson, 'تمسح الشخص ده؟ جيماته القديمة هتفضل باسم "لاعب محذوف"'); return true; }
  if ((el = t.closest('[data-resume]'))) { openSession(el.dataset.resume); return true; }
  if ((el = t.closest('[data-summary]'))) { showSummary(el.dataset.summary); return true; }
  if ((el = t.closest('[data-rsave]'))) { saveReceipt(el); return true; }
  if ((el = t.closest('[data-receipts-all]'))) { showAllReceipts(el.dataset.receiptsAll); return true; }
  if ((el = t.closest('[data-receipts-day]'))) { showDayReceipts(el.dataset.receiptsDay); return true; }
  if ((el = t.closest('[data-receipt]'))) {
    const fromSummary = modalCtx?.kind === 'summary' ? modalCtx.id : null;
    if (fromSummary) receiptBack = () => showSummary(fromSummary);
    showReceipt(el.dataset.receipt, el.dataset.rdate); return true;
  }
  if ((el = t.closest('[data-del-session]'))) { deleteSession(el.dataset.delSession); return true; }
  if ((el = t.closest('[data-dgame]'))) { showDGame(el.dataset.dgame); return true; }
  if ((el = t.closest('[data-dplayer]'))) { showDominoPlayer(el.dataset.dplayer); return true; }
  return false;
}
function dominoRefresh(ctx) {
  if (ctx.kind === 'dgame') { S.dgames.some(g => g.id === ctx.id) ? showDGame(ctx.id, true) : closeModal(); return true; }
  if (ctx.kind === 'dplayer') { dPlayerById(ctx.id) ? showDominoPlayer(ctx.id, true) : closeModal(); return true; }
  if (ctx.kind === 'session') { renderSession(true); return true; }
  if (ctx.kind === 'summary') { S.dsessions.some(x => x.id === ctx.id) ? showSummary(ctx.id) : closeModal(); return true; }
  if (ctx.kind === 'receipt') return true; // receipts are a snapshot; don't redraw while someone is saving one
  return false;
}
document.addEventListener('change', e => {
  if (e.target.id === 'h2h-1' || e.target.id === 'h2h-2') {
    S.h2h = [$('#h2h-1').value, $('#h2h-2').value];
    $('#h2h-res').innerHTML = h2hHTML();
  }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-dgame],[role=button][data-dplayer]')) { e.preventDefault(); e.target.click(); }
});

// ===================== Demo data =====================
function seedDomino() {
  const now = new Date().toISOString();
  const P = (name, nick, quotes) => ({ id: uid(), name, nick, photo: null, quotes, createdAt: now });
  const ppl = [
    P('عم سيد', 'شيخ القهوة', ['الدومنة دي علم يا ابني', 'أنا لعبت مع جدك', 'قفلتها عليكم ومشيت']),
    P('الحاج محمود', 'المعلم', ['اقفل يا معلم، اللعبة خلصت', 'الدش ده بتاعي من أول الدور', 'أنا مش بلعب، أنا بعلّم']),
    P('شادي', 'الصاروخ', ['هات الشاي الأول وبعدين نتكلم', 'مين اللي قفل؟ أنا؟ طب كويس']),
    P('طارق', 'أبو الشيش', ['الشيش بيش ده نصيبي', 'اصبر عليا… الجيم الجاي بتاعنا']),
    P('عمرو', 'الهادي', ['سيبني أفكر… خلاص فكرت، باص']),
    P('وليد', 'الحسّيب', ['محدش يكلمني وأنا بعدّ']),
  ];
  const [e, a, b, c, d, f] = ppl.map(p => p.id);
  const day = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const s1 = { id: uid(), date: day(9), place: 'قهوة الحاج', players: [a, b, c, d], closed: true, createdAt: new Date(Date.now() - 9 * 864e5).toISOString() };
  const s2 = { id: uid(), date: day(2), place: 'بيت شادي', players: [a, b, c, e, f], closed: true, createdAt: new Date(Date.now() - 2 * 864e5).toISOString() };
  const games = [];
  let n = 0;
  const G = (ses, A, B, winners, scores = []) => winners.split('').forEach((w, i) => {
    n++;
    const sc = scores[i];
    games.push({
      id: uid(), date: ses.date, time: `${20 + Math.floor(n / 6)}:${String((n * 9) % 60).padStart(2, '0')}`, sessionId: ses.id, pairA: A, pairB: B, winner: w,
      scoreA: sc ? sc[0] : null, scoreB: sc ? sc[1] : null, note: null, createdAt: new Date(Date.parse(ses.createdAt) + n * 6e5).toISOString(),
    });
  });
  G(s1, [a, b], [c, d], 'AABABA', [[101, 64], [101, 88]]);
  G(s1, [a, c], [b, d], 'BAA');
  G(s2, [a, e], [c, f], 'AAAAA');
  G(s2, [b, c], [e, f], 'AB');
  G(s2, [a, e], [b, c], 'A');
  games[games.length - 1].note = 'عم سيد قفلها بدش ستة 🔥';
  return { domino_players: ppl, domino_games: games, domino_sessions: [s1, s2] };
}
