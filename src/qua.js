// "Thiệp quà" on xgaigu (owner, 2026-12-18): the helm wheel / cards / safe of hocvienquyong.com, with its own spins,
// Telegram groups and admin section. The prizes are courses of Học viện Quý Ông: when a discount prize is drawn, this
// server asks hocvienquyong.com (server to server, signed with HVQ_KEY) to make the code in its own `codes` table,
// so the code works on hocvienquyong.com/mua/ as it is. Cash prizes only get a claim code (TM...) kept here.
// Without HVQ_KEY the box stays off. Several Node processes share the database: the draw runs in BEGIN IMMEDIATE,
// and the call to hocvienquyong happens after COMMIT (a failed call takes the spin back).
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

const HVQ_URL = process.env.HVQ_URL || 'https://hocvienquyong.com/qua/tao-ma.php';
const HVQ_SITE = (process.env.HVQ_SITE || 'https://hocvienquyong.com').replace(/\/$/, '');
const HVQ_KEY = process.env.HVQ_KEY || '';

/* id => [odds % (down to 0.0000001), text, code kind, value, for course, days valid, most per round] — same table as hocvienquyong */
const QUA = {
  g10:  [62, 'Giảm 10% một khóa bất kỳ', 'phan-tram', 10, '', 7, 0],
  g20:  [15, 'Giảm 20% một khóa bất kỳ', 'phan-tram', 20, '', 7, 0],
  tb30: [5, 'Giảm 30% Trọn bộ 7 khóa: 4.490.000đ còn 3.143.000đ', 'phan-tram', 30, 'tron-bo', 5, 50],
  g80:  [1, 'Giảm 80% một khóa bất kỳ', 'phan-tram', 80, '', 3, 10],
  g90:  [1, 'Giảm 90% một khóa bất kỳ', 'phan-tram', 90, '', 3, 5],
  mp:   [1, 'Mở miễn phí 1 khóa bất kỳ', 'phan-tram', 100, '', 3, 3],
  c500: [0.00005, 'Tiền mặt 500.000đ', 'tienmat', 500000, '', 30, 1],
  c1m:  [0.00002, 'Tiền mặt 1.000.000đ', 'tienmat', 1000000, '', 30, 1],
  c5m:  [0.00001, 'Tiền mặt 5.000.000đ', 'tienmat', 5000000, '', 30, 1],
  them: [7, 'Thêm 1 lượt rút quà', '', 0, '', 0, 0],
  mm:   [5, 'Chúc bạn may mắn lần sau', '', 0, '', 0, 0],
  tang: [3, 'Tặng khóa "Bắt chuyện tự nhiên" (990.000đ) khi mua một khóa từ 1.990.000đ', 'tang', 0, '', 14, 30],
};
const FACE = { g10: ['−10%', 'mọi khóa'], g20: ['−20%', 'mọi khóa'], tb30: ['−30%', 'Trọn bộ 7 khóa'], g80: ['−80%', 'mọi khóa'], g90: ['−90%', 'mọi khóa'], mp: ['0đ', 'miễn phí 1 khóa'], c500: ['500k', 'tiền mặt'], c1m: ['1 triệu', 'tiền mặt'], c5m: ['5 triệu', 'tiền mặt'], them: ['+1', 'lượt rút quà'], mm: ['Hẹn', 'lần sau'], tang: ['Tặng', '1 khóa 990k'] };
const QUA_MORE = 3; // most extra spins won on the wheel per round
/* holiday looks: id => [name, from, to] as 'mm-dd', or for a lunar holiday [name, days before, days after, solar dates] */
const LE = {
  tet: ['Tết Nguyên Đán', 14, 6, ['2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23', '2032-02-11']],
  valentine: ['Valentine 14/2', '02-07', '02-15'],
  '8-3': ['Quốc tế Phụ nữ 8/3', '03-01', '03-09'],
  '30-4': ['Lễ 30/4 – 1/5', '04-24', '05-02'],
  '2-9': ['Quốc khánh 2/9', '08-27', '09-03'],
  'trung-thu': ['Trung thu', 10, 1, ['2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12', '2031-10-01', '2032-09-19']],
  '20-10': ['Phụ nữ Việt Nam 20/10', '10-13', '10-21'],
  '20-11': ['Nhà giáo 20/11 và Nam giới 19/11', '11-13', '11-21'],
  noel: ['Giáng sinh', '12-15', '12-26'],
  'nam-moi': ['Năm mới (Tết Dương lịch)', '12-27', '01-02'],
};
const VN = 7 * 3600_000;
const vnDay = (t = Date.now()) => new Date(t + VN).toISOString().slice(0, 10);
function leOn(t = Date.now()) {
  const day = vnDay(t), md = day.slice(5), d0 = Date.parse(day + 'T00:00:00Z');
  for (const [id, l] of Object.entries(LE)) {
    if (Array.isArray(l[3])) { for (const x of l[3]) { const k = Math.round((d0 - Date.parse(x + 'T00:00:00Z')) / 86400_000); if (k >= -l[1] && k <= l[2]) return id; } }
    else if (l[1] <= l[2] ? md >= l[1] && md <= l[2] : md >= l[1] || md <= l[2]) return id;
  }
  return '';
}
/* the end of the day `days` from now, Vietnam time, in ms */
const until = (days) => { const d = Date.parse(vnDay(Date.now() + days * 86400_000) + 'T23:59:59Z') - VN; return d; };
const dmy = (t) => vnDay(t).split('-').reverse().join('/');
const pct = (o) => String(Number(o.toFixed(7))).replace('.', ',');
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const rand = (n, pre = '') => { let s = pre; for (let i = 0; i < n; i++) s += ABC[crypto.randomInt(ABC.length)]; return s; };
const emailOf = (s) => { const e = String(s || '').trim().toLowerCase().slice(0, 120); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : ''; };
const TG_OK = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /^(www\.)?(t\.me|telegram\.me)$/.test(x.hostname) && x.pathname.length > 1; } catch { return false; } };

function install(app, { db, needAdmin, fail }) {
  db.exec(`
CREATE TABLE IF NOT EXISTS qua_quay (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, giai TEXT NOT NULL, ma TEXT NOT NULL DEFAULT '',
  thu INTEGER NOT NULL DEFAULT 0, moi TEXT NOT NULL, boi TEXT NOT NULL DEFAULT '', may TEXT NOT NULL DEFAULT '', han INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS qua_quay_email ON qua_quay (email, created);
CREATE INDEX IF NOT EXISTS qua_quay_moi ON qua_quay (moi);
CREATE INDEX IF NOT EXISTS qua_quay_boi ON qua_quay (boi, created);
CREATE INDEX IF NOT EXISTS qua_quay_may ON qua_quay (may, created);
CREATE INDEX IF NOT EXISTS qua_quay_giai ON qua_quay (giai, created);
CREATE TABLE IF NOT EXISTS qua_tg (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, link TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS qua_tg_email ON qua_tg (email, created);
`);
  const getConf = (k) => { const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(k); return r ? r.value : ''; };
  const setConf = (k, v) => db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, String(v));
  const raw = () => { try { return JSON.parse(getConf('qua_conf') || '{}') || {}; } catch { return {}; } };
  const num = (v, d, lo, hi) => { const n = Math.round(Number(v ?? d)); return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : d)); };
  function cfg() {
    const c = raw(); let le = String(c.le || 'auto'); if (le !== 'thuong' && !LE[le]) le = 'auto';
    return {
      on: c.on !== false && !!HVQ_KEY, on_set: c.on !== false, dot: Number(c.dot) || 0, le, giay: num(c.giay, 30, 0, 600), ngay: num(c.ngay, 10, 1, 100),
      moi_luot: num(c.moi_luot, 2, 1, 10), moi_toida: num(c.moi_toida, 6, 1, 100), tg_luot: num(c.tg_luot, 2, 1, 10), roi: c.roi !== false,
      tgs: (Array.isArray(c.tgs) ? c.tgs : []).filter((u) => typeof u === 'string' && TG_OK(u)).slice(0, 5),
      lien_he: TG_OK(c.lien_he) ? c.lien_he : '', hom_nay: le === 'auto' ? leOn() : le === 'thuong' ? '' : le,
    };
  }
  /* the prizes as the admin set them, over the defaults: id => [odds, text, kind, value, course, days, cap, big, small] */
  function prizes() {
    const o = raw().giai || {}, P = {};
    for (const [id, p0] of Object.entries(QUA)) {
      const p = [...p0], x = o[id] && typeof o[id] === 'object' ? o[id] : {};
      p[0] = Math.round(Number(x.o ?? p[0]) * 1e7) / 1e7;
      if (p[2] === 'phan-tram') p[3] = num(x.v, p[3], 1, 100);
      if (p[2]) p[5] = num(x.d, p[5], 1, 30);
      if (p[6]) p[6] = num(x.c, p[6], 0, 100000);
      p[1] = String(x.t ?? p[1]).slice(0, 160);
      p[7] = String(x.n ?? FACE[id][0]).slice(0, 12); p[8] = String(x.s ?? FACE[id][1]).slice(0, 24);
      P[id] = p;
    }
    const sum = Object.values(P).reduce((a, p) => a + Math.round(p[0] * 1e7), 0);
    if (sum !== 1e9) { let big = 'g10'; for (const id in P) if (P[id][0] > P[big][0]) big = id; P[big][0] = Math.max(0, Math.round((P[big][0] * 1e7 + 1e9 - sum)) / 1e7); }
    return P;
  }
  function theLe() {
    const P = prizes();
    return Object.entries(P).map(([, p]) => p[2] === 'tienmat'
      ? `${p[1]} (tỷ lệ ${pct(p[0])}%, tối đa ${p[6]} giải mỗi đợt). Người trúng nhắn admin kèm mã nhận thưởng trong ${p[5]} ngày để nhận tiền. Hết giải thì giải này đổi thành "${P.g20[1]}".`
      : `${p[1]} (tỷ lệ ${pct(p[0])}%${p[6] ? ', tối đa ' + p[6] + ' mã mỗi đợt' : ''}).${p[5] ? ' Mã dùng trong ' + p[5] + ' ngày.' : ''}${p[6] ? ' Hết ' + p[6] + ' mã thì giải này đổi thành "' + P.g20[1] + '".' : ''}`);
  }
  const deviceOf = (req) => crypto.createHash('sha256').update('qua|' + (req.ip || '') + '|' + (process.env.SESSION_SECRET || '')).digest('hex').slice(0, 20);
  const n = (sql, ...a) => Number(db.prepare(sql).get(...a).n);
  const tgDone = (email, dot) => db.prepare('SELECT DISTINCT link FROM qua_tg WHERE email = ? AND created >= ?').all(email, dot).map((r) => r.link);
  function left(email, c) {
    const moi = (db.prepare('SELECT moi FROM qua_quay WHERE email = ? LIMIT 1').get(email) || {}).moi || '';
    const used = n('SELECT COUNT(*) AS n FROM qua_quay WHERE email = ? AND created >= ?', email, c.dot);
    const won = n("SELECT COUNT(*) AS n FROM qua_quay WHERE email = ? AND giai = 'them' AND created >= ?", email, c.dot);
    const inv = moi ? n('SELECT COUNT(*) AS n FROM qua_quay WHERE boi = ? AND created >= ?', moi, c.dot) : 0;
    const tg = tgDone(email, c.dot).filter((l) => c.tgs.includes(l)).length * c.tg_luot;
    return { used, allowed: 1 + Math.min(QUA_MORE, won) + Math.min(c.moi_toida, inv * c.moi_luot) + tg, moi, full: inv * c.moi_luot >= c.moi_toida };
  }
  function tgOffer(email, c) {
    const done = tgDone(email, c.dot), k = c.tgs.findIndex((u) => !done.includes(u));
    return k < 0 ? { tg: '', tg_luot: c.tg_luot } : { tg: c.tgs[k], tg_so: k + 1, tg_luot: c.tg_luot };
  }
  const base = (req) => (process.env.SITE_URL || (req.protocol + '://' + req.get('host'))).replace(/\/$/, '');

  /* ask hocvienquyong.com for one code: { ma, han (ms) } or throws.
     Sent so that both versions of the endpoint accept it: hocvienquyong commit 370dae6 (header X-Ky, fields t/n/nguon,
     answer han "dd/mm/yyyy") and the shared spec of side-session-notes tao-ma-hocvienquyong-spec.md (X-Qua-Site/X-Qua-Ky,
     fields site/giai/ts/nonce, answer ok + han unix). Same key, same signature over the same body. */
  async function makeCode(id, p) {
    const ts = Math.floor(Date.now() / 1000), nonce = crypto.randomBytes(8).toString('hex');
    const body = JSON.stringify({ site: 'xgaigu', nguon: 'xgaigu', giai: id, kind: p[2], value: p[2] === 'phan-tram' ? p[3] : 0, khoa: p[4], days: p[5], ts, t: ts, nonce, n: nonce });
    const sig = crypto.createHmac('sha256', HVQ_KEY).update(body).digest('hex');
    const r = await fetch(HVQ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Qua-Site': 'xgaigu', 'X-Qua-Ky': sig, 'X-Ky': sig }, body, signal: AbortSignal.timeout(8000) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false || !/^QUA[A-Z0-9]{6}$/.test(String(d.ma || ''))) throw new Error('tao-ma ' + r.status + ' ' + String(d.loi || '').slice(0, 120));
    let han = until(p[5]);
    if (Number(d.han) > 0) han = Number(d.han) * 1000;
    else { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(d.han || '')); if (m) han = Date.parse(m[3] + '-' + m[2] + '-' + m[1] + 'T23:59:59Z') - VN; }
    return { ma: d.ma, han };
  }

  app.get('/api/qua', (_req, res) => {
    const c = cfg(), P = prizes(), mat = {};
    for (const id in P) mat[id] = [P[id][7], P[id][8]];
    res.set('Cache-Control', 'public, max-age=120').json({ on: c.on, le: c.hom_nay, tu: [c.giay, c.roi], moi: [c.moi_luot, c.moi_toida], mat, the_le: theLe(), site: HVQ_SITE });
  });

  const spinLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { loi: 'Bạn thao tác nhanh quá. Chờ một phút rồi thử lại nhé.' } });
  const tgLimiter = rateLimit({ windowMs: 86400_000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { loi: 'Bạn thử lại vào ngày mai nhé.' } });
  const sameSite = (req) => { const o = req.get('origin'); if (!o) return true; try { return new URL(o).host === req.get('host'); } catch { return false; } };

  app.post('/api/qua', spinLimiter, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const out = (x) => res.json(x);
    if (!sameSite(req)) return res.status(403).json({ loi: 'Bạn mở lại trang rồi thử lại nhé.' });
    const c = cfg();
    if (!c.on) return out({ loi: 'Chương trình quà tặng đang tạm dừng. Bạn quay lại sau nhé.' });
    const b = req.body || {}, email = emailOf(b.email);
    if (!email) return out({ loi: 'Email chưa đúng. Bạn xem lại giúp nhé.' });
    if (!b.the_le) return out({ loi: 'Bạn tích ô "đã đọc thể lệ" nhé.' });

    if (b.do === 'tg') { // opened a Telegram group from the box: extra spins, once per e-mail per group per round
      return tgLimiter(req, res, () => {
        const link = String(b.link || '');
        if (!c.tgs.includes(link)) return out({ loi: 'Nhóm Telegram này không còn trong chương trình.' });
        const had = tgDone(email, c.dot).includes(link);
        if (!had) db.prepare('INSERT INTO qua_tg (email, link, created) VALUES (?, ?, ?)').run(email, link, Date.now());
        const l = left(email, c);
        out({ ok: true, moi_them: !had, con: Math.max(0, l.allowed - l.used) });
      });
    }

    const may = deviceOf(req), P = prizes();
    let r, rowId = 0, p;
    db.exec('BEGIN IMMEDIATE');
    try {
      let { used, allowed, moi, full } = left(email, c);
      const link = moi ? base(req) + '/?moi=' + moi : '';
      const het = (kind, loi) => ({ het: kind, loi, moi: full ? '' : link, moi_luot: c.moi_luot, moi_toida: c.moi_toida, ...tgOffer(email, c) });
      if (used >= allowed) r = het('email', full ? 'Bạn đã dùng hết lượt rút quà của đợt này, kể cả lượt thưởng mời bạn. Hẹn bạn ở đợt quà sau.'
        : 'Bạn đã dùng hết lượt rút quà. Nhận thêm lượt bằng cách ' + (tgOffer(email, c).tg ? 'tham gia nhóm Telegram hoặc ' : '') + 'mời bạn bè nhé.');
      else if (allowed === 1 && n('SELECT COUNT(*) AS n FROM qua_quay WHERE may = ? AND created > ?', may, Date.now() - 86400_000) >= c.ngay)
        r = het('may', 'Hôm nay máy này đã hết lượt rút quà. Bạn quay lại vào ngày mai, hoặc nhận thêm lượt ngay bên dưới.');
      else {
        const isNew = !moi;
        if (isNew) do { moi = rand(6); } while (db.prepare('SELECT id FROM qua_quay WHERE moi = ?').get(moi));
        let boi = String(b.moi || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20).toUpperCase();
        if (!isNew || !boi || !db.prepare('SELECT id FROM qua_quay WHERE moi = ? AND email <> ?').get(boi, email)) boi = '';
        const x = crypto.randomInt(1, 1e9 + 1); let sum = 0, id = 'g10';
        for (const k in P) { sum += Math.round(P[k][0] * 1e7); if (x <= sum) { id = k; break; } }
        if (id === 'mm' && boi) id = 'g10'; // an invited friend's first spin always wins something
        if (P[id][6] && n('SELECT COUNT(*) AS n FROM qua_quay WHERE giai = ? AND created >= ?', id, c.dot) >= P[id][6]) id = 'g20';
        p = P[id];
        let ma = '', han = 0;
        if (p[2] === 'tienmat') { do { ma = rand(6, 'TM'); } while (db.prepare('SELECT id FROM qua_quay WHERE ma = ?').get(ma)); han = until(p[5]); }
        rowId = Number(db.prepare('INSERT INTO qua_quay (email, giai, ma, thu, moi, boi, may, han, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(email, id, ma, b.nhan_thu ? 1 : 0, moi, boi, may, han, Date.now()).lastInsertRowid);
        if (b.nhan_thu) db.prepare('UPDATE qua_quay SET thu = 1 WHERE email = ?').run(email);
        r = { giai: id, nhan: p[7] + ' ' + p[8], dai: p[1], ma, tienmat: p[2] === 'tienmat', han: han ? dmy(han) : '', moi: base(req) + '/?moi=' + moi };
      }
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch {}
      console.error('qua spin:', e.message);
      return res.status(500).json({ loi: 'Máy chủ đang bận. Bạn thử lại sau ít phút nhé.' });
    }
    if (r.het) return out(r);
    if (p[2] === 'phan-tram' || p[2] === 'tang') { // the code is made by hocvienquyong.com
      try {
        const k = await makeCode(r.giai, p);
        db.prepare('UPDATE qua_quay SET ma = ?, han = ? WHERE id = ?').run(k.ma, k.han, rowId);
        r.ma = k.ma; r.han = dmy(k.han);
        r.link = p[4] === 'tron-bo' ? HVQ_SITE + '/mua/?k=tron-bo&ma=' + k.ma : HVQ_SITE + '/?ma=' + k.ma + '#khoa-hoc';
      } catch (e) {
        db.prepare('DELETE FROM qua_quay WHERE id = ?').run(rowId); // the spin is given back
        console.error('qua code:', e.message);
        return res.status(502).json({ loi: 'Chưa tạo được mã quà. Lượt của bạn vẫn còn, bạn thử lại sau ít phút nhé.' });
      }
    }
    const c2 = cfg(), l = left(email, c2);
    r.lien_he = r.tienmat ? (c2.lien_he || getConf('support_tg') || '') : '';
    out({ ...r, link: r.link || '', con: Math.max(0, l.allowed - l.used), moi_luot: c2.moi_luot, moi_toida: c2.moi_toida, ...tgOffer(email, c2) });
  });

  // ---------- admin ----------
  app.get('/api/admin/qua', needAdmin, (_req, res) => {
    const c = cfg(), P = prizes(), dayStart = Date.parse(vnDay() + 'T00:00:00Z') - VN;
    const won = Object.fromEntries(db.prepare('SELECT giai, COUNT(*) AS n FROM qua_quay WHERE created >= ? GROUP BY giai').all(c.dot).map((r) => [r.giai, Number(r.n)]));
    res.json({
      conf: { ...c, on: c.on_set }, key: !!HVQ_KEY, site: HVQ_SITE,
      prizes: Object.entries(P).map(([id, p]) => ({ id, o: p[0], t: p[1], kind: p[2], v: p[3], khoa: p[4], d: p[5], c: p[6], n: p[7], s: p[8], won: won[id] || 0 })),
      le: Object.entries(LE).map(([id, l]) => ({ id, name: l[0], when: Array.isArray(l[3]) ? l[1] + ' ngày trước – ' + l[2] + ' ngày sau (âm lịch, có tới 2032)' : l[1].split('-').reverse().join('/') + ' – ' + l[2].split('-').reverse().join('/') })),
      stats: {
        total: n('SELECT COUNT(*) AS n FROM qua_quay WHERE created >= ?', c.dot), today: n('SELECT COUNT(*) AS n FROM qua_quay WHERE created >= ?', dayStart),
        emails: n('SELECT COUNT(DISTINCT email) AS n FROM qua_quay WHERE created >= ?', c.dot), thu: n('SELECT COUNT(DISTINCT email) AS n FROM qua_quay WHERE thu = 1'),
        tg: n('SELECT COUNT(*) AS n FROM qua_tg WHERE created >= ?', c.dot),
      },
      cash: db.prepare("SELECT email, giai, ma, han, created FROM qua_quay WHERE giai IN ('c500','c1m','c5m') ORDER BY id DESC LIMIT 200").all()
        .map((r) => ({ ...r, dai: (P[r.giai] || [])[1] || r.giai, han: r.han ? dmy(r.han) : '' })),
    });
  });
  app.put('/api/admin/qua', needAdmin, (req, res) => {
    const b = req.body || {}, old = raw(), out = { ...old };
    if ('on' in b) out.on = !!b.on;
    if ('roi' in b) out.roi = !!b.roi;
    for (const [k, d, lo, hi] of [['giay', 30, 0, 600], ['ngay', 10, 1, 100], ['moi_luot', 2, 1, 10], ['moi_toida', 6, 1, 100], ['tg_luot', 2, 1, 10]]) if (k in b) out[k] = num(b[k], d, lo, hi);
    if ('le' in b) { const le = String(b.le); out.le = le === 'thuong' || LE[le] ? le : 'auto'; }
    if ('tgs' in b) {
      const list = (Array.isArray(b.tgs) ? b.tgs : []).map((u) => String(u || '').trim()).slice(0, 5);
      for (let i = 0; i < list.length; i++) if (list[i] && !TG_OK(list[i])) return fail(res, 400, 'Ô nhóm ' + (i + 1) + ': link phải có dạng https://t.me/ten_nhom');
      out.tgs = list.filter(Boolean);
    }
    if ('lien_he' in b) { const u = String(b.lien_he || '').trim(); if (u && !TG_OK(u)) return fail(res, 400, 'Link nhắn admin phải có dạng https://t.me/ten_admin'); out.lien_he = u; }
    if (b.giai && typeof b.giai === 'object') {
      const g = {}; let sum = 0;
      for (const id of Object.keys(QUA)) {
        const x = b.giai[id] || {}, kind = QUA[id][2], o = Number(x.o);
        if (!Number.isFinite(o) || o < 0 || o > 100) return fail(res, 400, 'Tỷ lệ của "' + FACE[id][0] + '" phải từ 0 đến 100.');
        sum += Math.round(o * 1e7);
        const e = { o: Math.round(o * 1e7) / 1e7, t: String(x.t || QUA[id][1]).trim().slice(0, 160), n: String(x.n || FACE[id][0]).trim().slice(0, 12), s: String(x.s ?? FACE[id][1]).trim().slice(0, 24) };
        if (kind === 'phan-tram') { e.v = Number(x.v); if (!Number.isInteger(e.v) || e.v < 1 || e.v > 100) return fail(res, 400, 'Mức giảm của "' + e.n + '" phải từ 1 đến 100%.'); }
        if (kind) { e.d = Number(x.d); if (!Number.isInteger(e.d) || e.d < 1 || e.d > 30) return fail(res, 400, 'Hạn dùng của "' + e.n + '" phải từ 1 đến 30 ngày.'); }
        if (QUA[id][6]) { e.c = Number(x.c); if (!Number.isInteger(e.c) || e.c < 0 || e.c > 100000) return fail(res, 400, 'Số giải tối đa của "' + e.n + '" chưa đúng.'); }
        g[id] = e;
      }
      if (sum !== 1e9) return fail(res, 400, 'Tổng tỷ lệ phải đúng 100%. Hiện là ' + pct(sum / 1e7) + '%.');
      if (!(g.g20.o > 0)) return fail(res, 400, 'Giải "−20%" là giải thay thế khi giải khác hết, nên tỷ lệ phải lớn hơn 0.');
      out.giai = g;
    }
    setConf('qua_conf', JSON.stringify(out));
    res.json({ ok: true });
  });
  app.post('/api/admin/qua/dot', needAdmin, (_req, res) => { const o = raw(); o.dot = Date.now(); setConf('qua_conf', JSON.stringify(o)); res.json({ ok: true, dot: o.dot }); });
  app.get('/api/admin/qua/emails', needAdmin, (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ list: db.prepare('SELECT email, MIN(created) AS first FROM qua_quay WHERE thu = 1 GROUP BY email ORDER BY first').all() });
  });
}

module.exports = { install, leOn, until, vnDay };
