/* xgaigu — the "Thiệp quà" of Học viện Quý Ông (copied from hocvienquyong.com qua/qua.js, owner 2026-12-18; same look).
 * Differences: the settings come from GET /api/qua (loaded at the end of this file), draws go to POST /api/qua
 * (src/qua.js, which gets the codes from hocvienquyong.com), the code buttons open hocvienquyong.com in a new tab,
 * the rules are shown inside the box, and it never opens over the 18+ gate or the admin pages.
 * Original notes: leave an e-mail, then turn the helm wheel, draw a card or open the safe.
 * Five colour looks (dots at the top), soft lounge music made in the browser (no files), sounds for each game.
 * Loaded by site.js only when /qua/api.php says it is on. The prize is drawn on the server (qua/giai.php); the page only shows it.
 * An invite link ?moi=<code> is kept for the first draw and opens the box; #qua opens it too. */
function quaStart(CFG) {
  var q = new URLSearchParams(location.search), SITE = CFG.site || "https://hocvienquyong.com";
  var FACE = CFG.mat || { g10: ["−10%", "mọi khóa"], g20: ["−20%", "mọi khóa"], tb30: ["−30%", "Trọn bộ 7 khóa"], g80: ["−80%", "mọi khóa"], g90: ["−90%", "mọi khóa"], mp: ["0đ", "miễn phí 1 khóa"], c500: ["500k", "tiền mặt"], c1m: ["1 triệu", "tiền mặt"], c5m: ["5 triệu", "tiền mặt"], them: ["+1", "lượt rút quà"], mm: ["Hẹn", "lần sau"], tang: ["Tặng", "1 khóa 990k"] };
  var BIG = { tb30: 1, tang: 1, g80: 1, g90: 1, mp: 1, c500: 1, c1m: 1, c5m: 1 };               // gold cells
  /* the helm wheel's eight cells, clockwise from the top: a new mix each time it is drawn (owner, 2026-12-18) */
  function mix() {
    var ids = Object.keys(FACE).filter(function (k) { return FACE[k] && FACE[k][0]; }), out = [];
    for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = ids[i]; ids[i] = ids[j]; ids[j] = x; }
    while (out.length < 8) out = out.concat(ids);
    return out.slice(0, 8);
  }
  var SEG = mix();
  var LOOKS = [["dem", "Đêm vàng", "#d6b97f", "#1f2c4d"], ["vang", "Rượu vang", "#e3b46f", "#6a1a2e"], ["ngoc", "Ngọc lục bảo", "#dcc57d", "#16664b"], ["bac", "Bạc ánh trăng", "#cdd5df", "#424955"], ["dong", "Đồng hoàng hôn", "#f2a96a", "#7a3519"]];
  var I = {
    card: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="3" y="5" width="11" height="16" rx="1.6" transform="rotate(-12 8.5 13)"/><rect x="11" y="4" width="11" height="16" rx="1.6" fill="#1b2541"/><path d="M16.5 9.5l2 2.5-2 2.5-2-2.5z" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M3 3l18 18"/></svg>'
  };

  /* ---------- holiday looks: chosen in /quan-ly/ or by the calendar (qua/giai.php QUA_LE); ?qua_le=<id> previews one ---------- */
  function star(cx, cy, R, r) { var d = ""; for (var k = 0; k < 10; k++) { var a = Math.PI / 5 * k - Math.PI / 2, m = k % 2 ? r : R; d += (k ? "L" : "M") + (cx + m * Math.cos(a)).toFixed(1) + " " + (cy + m * Math.sin(a)).toFixed(1); } return d + "Z"; }
  function bloom(x, y, r, c, mid) { var o = ""; for (var k = 0; k < 5; k++) { var a = k * 72 * Math.PI / 180; o += '<circle cx="' + (x + r * Math.sin(a)).toFixed(1) + '" cy="' + (y - r * Math.cos(a)).toFixed(1) + '" r="' + r + '" fill="' + c + '"/>'; } return o + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .7).toFixed(1) + '" fill="' + mid + '"/>'; }
  function burst(x, y, R, c) { var o = ""; for (var k = 0; k < 12; k++) { var a = k * 30 * Math.PI / 180; o += '<path d="M' + (x + R * .35 * Math.cos(a)).toFixed(1) + " " + (y + R * .35 * Math.sin(a)).toFixed(1) + "L" + (x + R * Math.cos(a)).toFixed(1) + " " + (y + R * Math.sin(a)).toFixed(1) + '" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/><circle cx="' + (x + R * 1.12 * Math.cos(a)).toFixed(1) + '" cy="' + (y + R * 1.12 * Math.sin(a)).toFixed(1) + '" r="1.8" fill="' + c + '"/>'; } return '<g class="spark">' + o + "</g>"; }
  var SV = function (x) { return '<svg viewBox="0 0 150 140" aria-hidden="true">' + x + "</svg>"; };
  var GLOWC = '<radialGradient id="qgl"><stop offset="0" style="stop-color:var(--a2);stop-opacity:.5"/><stop offset="1" style="stop-color:var(--a);stop-opacity:0"/></radialGradient>';
  var ART = {
    tet: SV("<defs>" + GLOWC + '</defs><circle cx="75" cy="84" r="64" fill="url(#qgl)"/><path d="M4 34C36 44 58 22 92 30S136 20 148 8" fill="none" stroke="#7a4524" stroke-width="3" stroke-linecap="round"/><path d="M60 26c4-10 10-14 18-16" fill="none" stroke="#7a4524" stroke-width="2"/>' +
      bloom(28, 38, 4.5, "#ffd23f", "#e8590c") + bloom(62, 26, 4, "#ffe066", "#e8590c") + bloom(100, 28, 4.5, "#ffd23f", "#e8590c") + bloom(134, 16, 4, "#ffe066", "#e8590c") + bloom(80, 12, 3.4, "#ffd23f", "#e8590c") +
      '<g class="lid" style="transform-origin:75px 80px"><rect x="46" y="48" width="58" height="84" rx="6" fill="#d0161f" stroke="#f4c542" stroke-width="2"/><path d="M46 54l29 24 29-24" fill="none" stroke="#f4c542" stroke-width="2"/><circle cx="75" cy="100" r="15" fill="#f4c542"/><text x="75" y="105" text-anchor="middle" font-family="Noto Serif Display,Georgia,serif" font-size="14" fill="#8b0f12">Lộc</text></g>'),
    valentine: SV("<defs>" + GLOWC + '<linearGradient id="qhv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b8b"/><stop offset="1" stop-color="#b3123f"/></linearGradient></defs><circle cx="75" cy="84" r="64" fill="url(#qgl)"/>' +
      '<g class="lid" style="transform-origin:75px 90px"><path d="M75 130C20 94 16 52 44 43c16-5 26 6 31 14 5-8 15-19 31-14 28 9 24 51-31 87z" fill="url(#qhv)" stroke="#ffd6e0" stroke-width="2"/><path d="M75 57v73" stroke="#ffd6e0" stroke-width="5"/><path d="M75 50c-6-18-30-22-30-8 0 9 16 9 30 8zm0 0c6-18 30-22 30-8 0 9-16 9-30 8z" fill="none" stroke="#ffd6e0" stroke-width="5" stroke-linejoin="round"/></g>' +
      '<path class="spark" d="M22 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd6e0"/><path class="spark" d="M128 26c-4-5-11-2-9 3l9 9 9-9c2-5-5-8-9-3z" fill="#ff8fab"/><path class="spark" d="M132 98l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd6e0"/>'),
    hoa: SV("<defs>" + GLOWC + '</defs><circle cx="75" cy="80" r="64" fill="url(#qgl)"/><g stroke="#3f8f5a" stroke-width="3"><path d="M75 128L58 66M75 128L75 52M75 128L92 66M75 128L66 82M75 128L86 84"/></g><ellipse cx="54" cy="96" rx="12" ry="5" fill="#3f8f5a" transform="rotate(-30 54 96)"/><ellipse cx="96" cy="96" rx="12" ry="5" fill="#3f8f5a" transform="rotate(30 96 96)"/>' +
      '<g class="lid" style="transform-origin:75px 70px">' + [[58, 62, "#e5487a"], [92, 62, "#f7b2c8"], [75, 48, "#ff6b9a"], [66, 80, "#f7b2c8"], [86, 80, "#e5487a"]].map(function (r) { return '<circle cx="' + r[0] + '" cy="' + r[1] + '" r="12" fill="' + r[2] + '"/><path d="M' + r[0] + " " + (r[1] - 5) + "a5 5 0 1 1-4 7a3 3 0 1 0 6-2" + '" fill="none" stroke="rgba(90,0,40,.45)" stroke-width="1.6"/>'; }).join("") + '</g>' +
      '<path d="M48 96L75 136L102 96Z" fill="#fde1ec" stroke="#c9729a" stroke-width="1.5"/><path d="M68 110l7 6 7-6" fill="none" stroke="#c9729a" stroke-width="2"/><path class="spark" d="M24 34l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fde1ec"/><path class="spark" d="M128 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffd166"/>'),
    co: SV("<defs>" + GLOWC + '</defs><circle cx="80" cy="70" r="64" fill="url(#qgl)"/><path d="M38 14V136" stroke="#fff1a6" stroke-width="3.5" stroke-linecap="round"/><circle cx="38" cy="13" r="4" fill="#ffd400"/>' +
      '<g class="lid" style="transform-origin:40px 50px"><path d="M40 20C66 8 92 34 130 20V82C92 96 66 70 40 82Z" fill="#da251d" stroke="#ff6a5f" stroke-width="1"/><path d="' + star(85, 50, 17, 7) + '" fill="#ffff00"/></g>' +
      '<path class="spark" d="' + star(124, 108, 6, 2.6) + '" fill="#ffd400"/><path class="spark" d="' + star(18, 104, 5, 2.2) + '" fill="#ffd400"/><path class="spark" d="' + star(104, 124, 4, 1.8) + '" fill="#fff1a6"/>'),
    trungthu: SV('<defs><radialGradient id="qmo"><stop offset=".6" stop-color="#fff1c4"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient></defs><circle cx="104" cy="40" r="40" fill="url(#qmo)"/><circle cx="104" cy="40" r="25" fill="#fff4d2"/><circle cx="96" cy="34" r="4" fill="#f3dfa9"/><circle cx="112" cy="48" r="3" fill="#f3dfa9"/>' +
      '<path d="M10 22L84 36" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M56 31V58" stroke="#ffe2b0" stroke-width="1.5"/><g class="lid" style="transform-origin:56px 58px"><path d="' + star(56, 92, 34, 15) + '" fill="#ff7b39" stroke="#ffd23f" stroke-width="2" stroke-linejoin="round"/><path d="' + star(56, 92, 16, 7) + '" fill="#ffd23f" opacity=".85"/><path d="M50 126l-4 12M56 126v13M62 126l4 12" stroke="#ffd23f" stroke-width="2"/></g>' +
      '<circle class="spark" cx="20" cy="70" r="2.5" fill="#ffc46b"/><circle class="spark" cx="132" cy="96" r="2.5" fill="#ffc46b"/><circle class="spark" cx="110" cy="124" r="2" fill="#ffe2b0"/>'),
    thay: SV("<defs>" + GLOWC + '</defs><circle cx="75" cy="80" r="64" fill="url(#qgl)"/><g class="lid" style="transform-origin:75px 100px"><path d="M75 62C60 52 36 50 16 58V122C36 114 60 116 75 126Z" fill="#fff6da" stroke="#b59d5f" stroke-width="1.5"/><path d="M75 62C90 52 114 50 134 58V122C114 114 90 116 75 126Z" fill="#fff6da" stroke="#b59d5f" stroke-width="1.5"/>' +
      '<g stroke="#c9b88a" stroke-width="1.4"><path d="M26 72c14-4 30-3 42 3M26 84c14-4 30-3 42 3M26 96c14-4 30-3 42 3M82 75c12-6 28-7 42-3M82 87c12-6 28-7 42-3M82 99c12-6 28-7 42-3"/></g></g>' +
      '<path d="M118 8C96 22 84 44 80 70l6-2C94 46 108 26 118 8Z" fill="#e9d8a6" stroke="#8a7440"/><path d="M80 70l-3 9" stroke="#8a7440" stroke-width="2"/><path class="spark" d="M30 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#e9d8a6"/><path class="spark" d="M136 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#94d2bd"/>'),
    noel: SV("<defs>" + GLOWC + '</defs><circle cx="75" cy="78" r="64" fill="url(#qgl)"/><rect x="68" y="118" width="14" height="16" fill="#6b3b1f"/><g stroke="#e8c36a" stroke-width="1.2"><path d="M75 20L108 62H42Z" fill="#1f7a4a"/><path d="M75 40L118 90H32Z" fill="#1a6b40"/><path d="M75 64L128 120H22Z" fill="#165c37"/></g>' +
      '<path d="M44 74c20 10 42 10 62 0M38 104c24 12 50 12 74 0" fill="none" stroke="#e8c36a" stroke-width="2" stroke-dasharray="2 4"/>' + [[60, 56, "#e23a43"], [92, 80, "#e8c36a"], [56, 92, "#e8c36a"], [96, 110, "#e23a43"], [70, 112, "#fff1c9"], [84, 50, "#fff1c9"]].map(function (b) { return '<circle class="spark" cx="' + b[0] + '" cy="' + b[1] + '" r="4" fill="' + b[2] + '"/>'; }).join("") +
      '<g class="lid" style="transform-origin:75px 18px"><path d="' + star(75, 18, 11, 4.5) + '" fill="#ffd23f" stroke="#fff1c9"/></g>'),
    namoi: SV(burst(46, 46, 26, "#e9c46a") + burst(108, 36, 22, "#c77dff") + burst(96, 92, 18, "#ffffff") + burst(30, 100, 14, "#ff8fab") +
      '<g class="lid" style="transform-origin:75px 128px"><text x="75" y="134" text-anchor="middle" font-family="Noto Serif Display,Georgia,serif" font-size="26" fill="#fff0bf">' + (new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)) + "</text></g>")
  };
  /* id => [look, button, rule, title, first line of the text, falling bits, rise?, music] */
  var LE = {
    "tet":       ["tet", "Lì xì", "Lì xì đầu năm", "Xuân an khang", "Học viện lì xì đầu năm cho quý ông.", "✿", 0, "tet", "Chúc mừng năm mới"],
    "valentine": ["valentine", "Quà 14/2", "Valentine 14/2", "Yêu là phải biết nói", "Quà Valentine: học cách nói lời ngọt cho đúng lúc.", "❤", 0, "yeu", "Happy Valentine"],
    "8-3":       ["hoa", "Quà 8/3", "Mừng 8/3", "Quý ông nhớ ngày của nàng", "Mừng 8/3: tặng nàng một quý ông chu đáo hơn.", "❀", 0, "yeu", "Mừng 8/3"],
    "20-10":     ["hoa", "Quà 20/10", "Mừng 20/10", "Tặng nàng một lời khen khéo", "Mừng ngày Phụ nữ Việt Nam 20/10.", "❀", 0, "yeu", "Mừng 20/10"],
    "30-4":      ["co", "Quà lễ", "Mừng 30/4 – 1/5", "Nghỉ lễ, học thêm một kỹ năng", "Quà mừng đại lễ 30/4 – 1/5.", "★", 0, "tet", "Mừng đại lễ"],
    "2-9":       ["co", "Quà 2/9", "Mừng Quốc khánh 2/9", "Quà mừng Quốc khánh", "Mừng Quốc khánh 2/9.", "★", 0, "tet", "Mừng Quốc khánh"],
    "trung-thu": ["trungthu", "Quà Trung thu", "Trung thu", "Trăng tròn, quà đầy", "Trung thu đoàn viên, Học viện gửi quà.", "●", 1, "", "Trung thu đoàn viên"],
    "20-11":     ["thay", "Quà 20/11", "Tri ân 20/11 · Nam giới 19/11", "Tri ân người thầy", "Mừng ngày Nhà giáo 20/11 và Quốc tế Nam giới 19/11.", "✦", 1, "", "Tri ân 20/11"],
    "noel":      ["noel", "Quà Noel", "Giáng sinh", "Giáng sinh an lành", "Quà Giáng sinh của Học viện.", "❄", 0, "noel", "Giáng sinh an lành"],
    "nam-moi":   ["namoi", "Quà năm mới", "Chào năm mới", "Năm mới, phiên bản tốt hơn", "Năm mới, Học viện gửi quý ông một món quà.", "✦", 1, "noel", "Chúc mừng năm mới"]
  };
  var LECOL = { tet: ["#f4c542", "#b3151c"], valentine: ["#ff9eb5", "#8c1840"], hoa: ["#f7b2c8", "#7a2f7f"], co: ["#ffd400", "#c41a22"], trungthu: ["#ffb347", "#22407a"], thay: ["#e9d8a6", "#2a5f4e"], noel: ["#e8c36a", "#a3161f"], namoi: ["#e9c46a", "#3a2370"] };
  var HOL = LE[q.get("qua_le") || (q.get("qua_le") === "thuong" ? "" : CFG.le) || ""] || null;
  function keep(k, v) { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  if (/^[A-Za-z0-9]{4,12}$/.test(q.get("moi") || "")) keep("qua-moi", q.get("moi"));
  var mute = keep("qua-am") === "0", look = HOL ? HOL[0] : keep("qua-mau") || "dem", ac = null, music = null, busy = false, root = null;
  var who = { email: keep("qua-email"), the_le: false, nhan_thu: false };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- sound and music (Web Audio, nothing downloaded) ---------- */
  function audio() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ac && ac.state === "suspended") ac.resume(); }
  function tone(f, t, len, vol, type, to) {
    if (mute || !ac) return;
    var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (t || 0);
    o.type = type || "sine"; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(vol || .05, s); g.gain.exponentialRampToValueAtTime(.0001, s + len);
    o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + len + .02);
  }
  function tick() { tone(1700, 0, .03, .035, "square"); }
  function swish() { tone(900, 0, .18, .03, "sawtooth", 180); }
  function click(n) { for (var i = 0; i < n; i++) tone(2400, i * .05, .02, .04, "square"); }
  function door() { tone(70, 0, .9, .18, "triangle", 45); tone(140, .05, .5, .05, "sine", 90); }
  function fanfare() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * .1, .45, .06, "triangle"); }); tone(1319, .42, 1.2, .04); tone(1568, .5, 1.3, .03); }
  /* a soft jazz-lounge loop: walking bass, soft chords, a few high notes (Dm7 G7 Cmaj7 A7, 84 bpm) */
  function startMusic() {
    if (mute || !ac || music) return;
    var mood = HOL ? HOL[7] : "", M = {
      tet:  [108, [[48, [60, 64, 67, 72]], [45, [57, 60, 64, 69]], [41, [60, 65, 69, 72]], [43, [59, 62, 67, 74]]]],
      yeu:  [72, [[41, [64, 65, 69, 72]], [40, [62, 64, 67, 71]], [38, [60, 62, 65, 69]], [48, [59, 60, 64, 67]]]],
      noel: [96, [[48, [60, 64, 67, 72]], [41, [60, 65, 69, 72]], [43, [59, 62, 67, 71]], [48, [60, 64, 67, 76]]]]
    }[mood] || [84, [[50, [62, 65, 69, 72]], [43, [59, 62, 65, 69]], [48, [60, 64, 67, 71]], [45, [61, 64, 67, 70]]]], bell = mood === "noel" || mood === "tet";
    var beat = 60 / M[0], bar = 0, next = ac.currentTime + .15, out = ac.createGain();
    out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.linearRampToValueAtTime(.55, ac.currentTime + 2.5); out.connect(ac.destination);
    var P = M[1];
    var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
    var note = function (f, t, len, vol, type) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .025); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
    };
    var timer = setInterval(function () {
      while (next < ac.currentTime + .8) {
        var c = P[bar % 4], walk = [c[0], c[0] + 7, c[0] + 12, c[0] + (bar % 2 ? 10 : 5)];
        for (var b = 0; b < 4; b++) note(hz(walk[b] - 12), next + b * beat, beat * .85, .14, "triangle");
        [1, 3].forEach(function (b) { c[1].forEach(function (m) { note(hz(m), next + b * beat, beat * 1.5, .022, "sine"); }); });
        for (var k = 0; k < 4; k++) if ((bar * 4 + k) % 3 !== 2) note(hz(c[1][(bar + k * 2) % 4] + (bell ? 24 : 12)), next + k * beat + beat * .5, beat * (bell ? .45 : .7), bell ? .03 : .018, bell ? "sine" : "triangle");
        next += 4 * beat; bar++;
      }
    }, 250);
    music = { stop: function () { clearInterval(timer); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(.0001, ac.currentTime, .25); setTimeout(function () { out.disconnect(); }, 1500); } };
  }
  function stopMusic() { if (music) { music.stop(); music = null; } }

  /* ---------- the box ---------- */
  function open() {
    if (root) return;
    audio();
    root = document.createElement("div");
    root.className = "qua-bg"; root.dataset.t = look;
    var dots = (HOL ? '<button type="button" data-l="' + HOL[0] + '" aria-label="Màu ' + HOL[2] + '" aria-pressed="true" style="background:linear-gradient(135deg,' + LECOL[HOL[0]][0] + ' 45%,' + LECOL[HOL[0]][1] + ' 55%)"></button>' : "") + LOOKS.map(function (l) { return '<button type="button" data-l="' + l[0] + '" aria-label="Màu ' + l[1] + '" aria-pressed="' + (l[0] === look) + '" style="background:linear-gradient(135deg,' + l[2] + ' 45%,' + l[3] + ' 55%)"></button>'; }).join("");
    var glow = "", fx = HOL && HOL[5]; for (var i = 0; i < (fx ? 22 : 16); i++) glow += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-duration:' + (7 + Math.random() * 7).toFixed(1) + 's;animation-delay:-' + (Math.random() * 12).toFixed(1) + 's' + (fx ? ';font-size:' + (10 + Math.random() * 12).toFixed(0) + 'px' : "") + '">' + (fx || "") + "</i>";
    root.innerHTML = '<div class="qua-glow' + (fx ? (HOL[6] ? " fx" : " fx fall") : "") + '" aria-hidden="true">' + glow + '</div><div class="qua" role="dialog" aria-modal="true" aria-labelledby="qua-h"><div class="qua-top"><button type="button" data-am aria-label="Tắt / bật nhạc">' + (mute ? I.off : I.on) +
      '</button><div class="qua-dots" role="group" aria-label="Chọn màu">' + dots + '</div><button type="button" data-x aria-label="Đóng">' + I.x + '</button></div><div class="qua-frame"></div></div>';
    document.body.appendChild(root);
    document.documentElement.style.overflow = "hidden";
    root.querySelector("[data-x]").onclick = close;
    root.querySelector("[data-am]").onclick = function () { mute = !mute; keep("qua-am", mute ? "0" : "1"); this.innerHTML = mute ? I.off : I.on; if (mute) stopMusic(); else { audio(); startMusic(); } };
    [].forEach.call(root.querySelectorAll("[data-l]"), function (d) {
      d.onclick = function () { look = d.dataset.l; if (LOOKS.some(function (l) { return l[0] === look; })) keep("qua-mau", look); root.dataset.t = look; [].forEach.call(root.querySelectorAll("[data-l]"), function (x) { x.setAttribute("aria-pressed", String(x === d)); }); tone(880, 0, .12, .03); };
    });
    document.addEventListener("keydown", onkey);
    root.addEventListener("pointerdown", audio);   // a box opened by a link starts silent; the first touch wakes the sound
    startMusic();
    home();
  }
  function onkey(e) { if (e.key === "Escape") close(); }
  function close() { if (busy || !root) return; stopMusic(); root.remove(); root = null; document.documentElement.style.overflow = ""; document.removeEventListener("keydown", onkey); }
  function frame(html) { var f = root.querySelector(".qua-frame"); f.innerHTML = html; f.style.animation = "none"; void f.offsetWidth; f.style.animation = ""; root.scrollTop = 0; return f; }

  /* step 1: the invitation (nothing is sent before a game is played) */
  var GIFT = '<svg viewBox="0 0 150 140" aria-hidden="true"><defs><linearGradient id="qgb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--s1)"/><stop offset="1" style="stop-color:var(--s2)"/></linearGradient>' +
    '<linearGradient id="qgr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--a2)"/><stop offset=".55" style="stop-color:var(--a)"/><stop offset="1" style="stop-color:var(--a3)"/></linearGradient>' +
    '<radialGradient id="qgl"><stop offset="0" style="stop-color:var(--a2);stop-opacity:.55"/><stop offset="1" style="stop-color:var(--a);stop-opacity:0"/></radialGradient></defs>' +
    '<circle cx="75" cy="80" r="70" fill="url(#qgl)"/><rect x="30" y="66" width="90" height="62" rx="4" fill="url(#qgb)" stroke="url(#qgr)" stroke-width="1.5"/><rect x="68" y="66" width="14" height="62" fill="url(#qgr)"/>' +
    '<g class="lid"><rect x="24" y="50" width="102" height="20" rx="4" fill="url(#qgb)" stroke="url(#qgr)" stroke-width="1.5"/><rect x="68" y="50" width="14" height="20" fill="url(#qgr)"/>' +
    '<path d="M75 50c-6-18-30-22-30-8 0 9 16 9 30 8zm0 0c6-18 30-22 30-8 0 9-16 9-30 8z" fill="none" stroke="url(#qgr)" stroke-width="6" stroke-linejoin="round"/><circle cx="75" cy="49" r="5" fill="url(#qgr)"/></g>' +
    [[18, 30], [128, 22], [136, 92], [10, 98]].map(function (p) { return '<path class="spark" d="M' + p[0] + ' ' + (p[1] - 8) + 'l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" style="fill:var(--a2)"/>'; }).join("") + '</svg>';
  var CHIPS = ["g10", "g20", "tb30", "tang", "them"].filter(function (k) { return FACE[k]; }).map(function (k) { return FACE[k][0] + " " + FACE[k][1]; }).concat(["Mã dùng ngay"]);
  /* step 2: which game */
  var TILE = {
    helm: '<svg viewBox="0 0 84 84">' + [0, 45, 90, 135].map(function (a) { return '<rect x="40" y="2" width="4" height="80" rx="2" style="fill:var(--a3)" transform="rotate(' + a + ' 42 42)"/>'; }).join("") +
      '<circle cx="42" cy="42" r="28" style="fill:var(--s2);stroke:var(--a)" stroke-width="5"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<path d="M42 42L' + (42 + 24 * Math.sin(k * Math.PI / 4)).toFixed(1) + ' ' + (42 - 24 * Math.cos(k * Math.PI / 4)).toFixed(1) + 'A24 24 0 0 1 ' + (42 + 24 * Math.sin((k + 1) * Math.PI / 4)).toFixed(1) + ' ' + (42 - 24 * Math.cos((k + 1) * Math.PI / 4)).toFixed(1) + 'Z" style="fill:' + (k % 2 ? "var(--s1)" : "var(--a)") + '" opacity="' + (k % 2 ? 1 : .8) + '"/>'; }).join("") +
      '<circle cx="42" cy="42" r="8" style="fill:var(--a2)"/></svg>',
    fan: '<svg viewBox="0 0 84 84"><g style="stroke:var(--a3)" stroke-width="1.2"><rect x="14" y="18" width="30" height="44" rx="3" style="fill:var(--s2)" transform="rotate(-16 29 62)"/><rect x="27" y="14" width="30" height="44" rx="3" style="fill:var(--s1)"/><rect x="40" y="18" width="30" height="44" rx="3" fill="#fbf8f2" transform="rotate(16 55 62)"/></g><path d="M55 33l5 6-5 6-5-6z" style="fill:var(--a3)" transform="rotate(16 55 62)"/></svg>',
    vault: '<svg viewBox="0 0 84 84"><rect x="12" y="10" width="60" height="62" rx="6" style="fill:var(--s1);stroke:var(--a3)" stroke-width="1.4"/><circle cx="42" cy="41" r="17" style="fill:var(--s2);stroke:var(--a)" stroke-width="1.4"/><circle cx="42" cy="41" r="5" style="fill:var(--a)"/><g style="stroke:var(--a)" stroke-width="1.4"><path d="M42 24v5M42 53v5M25 41h5M54 41h5"/></g><rect x="62" y="34" width="4" height="14" rx="2" style="fill:var(--a)"/><path d="M20 72v5M64 72v5" style="stroke:var(--a3)" stroke-width="3"/></svg>'
  };
  /* the one screen (owner, 2026-12-18): e-mail on top, the big helm wheel, then the cards and the safe. A tap on a game checks the e-mail and plays. */
  function home(msg) {
    var chips = (HOL ? [HOL[8]].concat(CHIPS, [HOL[8]], CHIPS) : CHIPS.concat(CHIPS)).map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("");
    var f = frame((HOL ? '<div class="qua-hero sm">' + ART[HOL[0]] + '</div>' : "") + '<p class="qua-rule">' + (HOL ? HOL[2] : "Thiệp quà") + '</p><h2 id="qua-h">' + (HOL ? HOL[3] : "Quà của Quý Ông") + '</h2>' +
      '<p class="qua-sub">' + (HOL ? HOL[4] + " " : "") + 'Nhập email rồi chọn trò để nhận phiếu quà dùng khi mua khóa học giao tiếp của <b>Học viện Quý Ông</b>.</p>' +
      '<div class="qua-strip" aria-hidden="true"><div>' + chips + '</div></div>' +
      '<form class="qua-form" novalidate><input class="qua-in" type="email" name="email" inputmode="email" autocomplete="email" placeholder="Nhập email của bạn để nhận quà" value="' + esc(who.email) + '" required>' +
      '<p class="qua-err" aria-live="polite">' + esc(msg || "") + '</p>' +
      '<div class="qua-pick"><button type="button" class="qua-big" data-g="helm">' + TILE.helm + '<b>Bánh lái may mắn</b><span>Xoay bánh lái, dừng ở đâu nhận quà ở đó</span><i>Quay ngay</i></button>' +
      '<button type="button" data-g="bai">' + TILE.fan + '<b>Lật lá bài</b><span>Chọn một trong sáu lá</span></button>' +
      '<button type="button" data-g="ket">' + TILE.vault + '<b>Mở két sắt</b><span>Xoay núm ba lần để mở</span></button></div>' +
      '<label class="qua-chk"><input type="checkbox" name="the_le" checked><span>Tôi đã đọc <a href="#" data-rules>thể lệ</a>: mỗi email một lượt, mã dùng một lần, không đổi ra tiền.</span></label>' +
      '<label class="qua-chk"><input type="checkbox" name="nhan_thu" checked><span>Gửi tôi bài học mới và ưu đãi (tối đa 1 thư mỗi tuần, hủy bằng một bấm ở cuối thư). Không bắt buộc.</span></label></form>' +
      '<p class="qua-small">Mã quà dùng ở trang mua của Học viện Quý Ông (hocvienquyong.com). Email dùng để giữ lượt của bạn. Không muốn nhận thư thì bỏ tích ô thứ hai.</p>');
    var form = f.querySelector("form"), err = form.querySelector(".qua-err");
    form.oninput = form.onchange = function () { err.textContent = ""; };   // the red line goes once the customer fixes it
    form.onsubmit = function (e) { e.preventDefault(); f.querySelector('[data-g="helm"]').click(); };   // Enter in the e-mail box = spin the wheel
    var ok = function () {
      var m = form.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) { err.textContent = "Bạn nhập email để nhận quà nhé."; form.email.focus(); form.email.scrollIntoView({ block: "center" }); return false; }
      if (!form.the_le.checked) { err.textContent = "Bạn tích ô \u201cđã đọc thể lệ\u201d nhé."; return false; }
      who = { email: m, the_le: true, nhan_thu: form.nhan_thu.checked }; keep("qua-email", m);
      tone(660, 0, .15, .04); tone(990, .08, .25, .03);
      return true;
    };
    f.querySelector('[data-g="helm"]').onclick = function () { if (ok()) helm(true); };
    f.querySelector('[data-g="bai"]').onclick = function () { if (ok()) cards(); };
    f.querySelector('[data-g="ket"]').onclick = function () { if (ok()) safe(); };
    f.querySelector("[data-rules]").onclick = function (e) { e.preventDefault(); who.email = form.email.value.trim(); rules(); };
  }
  /* the rules, inside the box (xgaigu has no rules page) */
  function rules() {
    var f = frame('<p class="qua-rule">Thể lệ</p><h2 id="qua-h">Thể lệ thiệp quà</h2><div class="qua-rules"><p>Chương trình của Học viện Quý Ông (hocvienquyong.com) trên xgaigu.com. Mỗi email một lượt mỗi đợt; thêm lượt khi trúng "+1 lượt", khi tham gia nhóm Telegram trong thiệp, hoặc khi bạn mới nhận quà qua link mời của bạn. Mỗi mã dùng một lần ở trang mua của Học viện, không đổi ra tiền, không cộng với mã khác. Giải được rút trên máy chủ.</p><ul>' +
      (CFG.the_le || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + '</ul></div><div class="qua-row" style="grid-template-columns:1fr"><button class="qua-go" type="button" data-back>Quay lại</button></div>');
    f.querySelector("[data-back]").onclick = function () { home(); };
  }
  var pick = home;

  function ask() {   // the prize, from the server
    return fetch("/api/qua", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: who.email, the_le: true, nhan_thu: who.nhan_thu, moi: keep("qua-moi") }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (r.het) { busy = false; out(r); throw new Error(""); } if (r.loi) throw new Error(r.loi); keep("qua-moi", ""); keep("qua-da", "1"); return r; })
      .catch(function (e) { busy = false; if (!e.message) throw e; pick(e.message && e.message.length < 140 ? e.message : "Mạng đang chậm. Bạn thử lại nhé."); throw e; });
  }

  /* game 1: the helm wheel — a ship's wheel with eight prizes between its spokes */
  function pt(r, a) { a = a * Math.PI / 180; return (r * Math.sin(a)).toFixed(2) + " " + (-r * Math.cos(a)).toFixed(2); }
  function helmSvg() {
    var s = '<svg viewBox="-180 -180 360 360" aria-hidden="true"><defs><linearGradient id="qhg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--a2)"/><stop offset=".5" style="stop-color:var(--a)"/><stop offset="1" style="stop-color:var(--a3)"/></linearGradient>' +
      '<radialGradient id="qhs" cx="0" cy="0" r="138" gradientUnits="userSpaceOnUse"><stop offset=".25" style="stop-color:var(--s1)"/><stop offset="1" style="stop-color:var(--s2)"/></radialGradient></defs><g class="qua-turn">';
    for (var k = 0; k < 8; k++) {
      var a = k * 45 + 22.5;
      s += '<g transform="rotate(' + a + ')"><rect x="-5" y="-150" width="10" height="34" style="fill:var(--a3)"/><rect x="-9" y="-178" width="18" height="34" rx="9" fill="url(#qhg)" stroke="rgba(0,0,0,.35)"/><rect x="-11" y="-150" width="22" height="6" rx="2" style="fill:var(--a3)"/></g>';
    }
    SEG = mix(); s += '<g class="qua-segs">' + segs() + '</g>';
    for (k = 0; k < 8; k++) s += '<path d="M0 0L' + pt(138, k * 45 + 22.5) + '" style="stroke:var(--a3)" stroke-width="3"/>';
    s += '<circle r="142" fill="none" stroke="url(#qhg)" stroke-width="12"/><circle r="135" fill="none" style="stroke:var(--b1)" stroke-width="2"/>';
    for (k = 0; k < 16; k++) s += '<circle class="bulb' + (k % 2 ? " on" : "") + '" cx="' + (142 * Math.sin(k * Math.PI / 8)).toFixed(1) + '" cy="' + (-142 * Math.cos(k * Math.PI / 8)).toFixed(1) + '" r="3" style="animation-delay:' + (k % 2 ? 0 : .45) + 's"/>';
    s += '<circle r="40" fill="url(#qhg)"/><circle r="31" style="fill:var(--s2)"/><path d="M0 -24L6 -6 24 0 6 6 0 24-6 6-24 0-6-6z" fill="url(#qhg)"/><circle r="6" style="fill:var(--s2)"/></g></svg>' +
      '<svg class="qua-flag" viewBox="0 0 36 48" aria-hidden="true"><path d="M18 46L5 14a13 13 0 1126 0z" fill="url(#qhg)" stroke="rgba(0,0,0,.4)"/><circle cx="18" cy="13" r="5" style="fill:var(--s2)"/></svg>';
    return s;
  }
  function segs() {
    var s = "";
    SEG.forEach(function (id, i) {
      var a0 = i * 45 - 22.5, a1 = a0 + 45, gold = !!BIG[id], t = FACE[id];
      s += '<path d="M0 0L' + pt(138, a0) + 'A138 138 0 0 1 ' + pt(138, a1) + 'Z" fill="' + (gold ? "url(#qhg)" : "url(#qhs)") + '" style="' + (gold || i % 2 ? "" : "opacity:.82") + '"/>' +
        '<g transform="rotate(' + i * 45 + ')"><text y="-98" text-anchor="middle" font-family="Noto Serif Display,Georgia,serif" font-size="' + (t[0].length > 3 ? 18 : 22) + '" style="fill:' + (gold ? "#1a1408" : "var(--a2)") + '">' + esc(t[0]) + '</text>' +
        '<text y="-80" text-anchor="middle" font-family="Be Vietnam Pro,system-ui,sans-serif" font-size="9.5" style="fill:' + (gold ? "#3b2c10" : "#c3c9d6") + '">' + esc(t[1]) + '</text></g>';
    });
    return s;
  }
  function helm(go) {
    var s = helmSvg();
    var f = frame('<p class="qua-rule">Bánh lái may mắn</p><h2 id="qua-h">Xoay bánh lái</h2><p class="qua-hint">Dừng ở ô nào, nhận quà ở ô đó</p><div class="qua-helm">' + s + '</div><button class="qua-go" type="button" data-spin>Xoay ngay</button>');
    var btn = f.querySelector("[data-spin]"), g = f.querySelector(".qua-turn"), flag = f.querySelector(".qua-flag");
    btn.onclick = function () {
      if (busy) return;
      busy = true; btn.disabled = true; btn.textContent = "Đang xoay…";
      ask().then(function (r) {
        var at = []; SEG.forEach(function (x, k) { if (x === r.giai) at.push(k); });
        if (!at.length && FACE[r.giai]) {                       // the prize won is not on this mix: it takes a cell away from the pointer
          var k = 2 + Math.floor(Math.random() * 5); SEG[k] = r.giai; at = [k];
          f.querySelector(".qua-segs").innerHTML = segs();
        }
        var i = at[Math.floor(Math.random() * at.length)] || 0;
        // eight turns, then a long slow crawl: the last cells pass one by one (owner: slow down at the end)
        var end = 360 * 8 + ((360 - i * 45) % 360) + (Math.random() * 30 - 15), t0 = performance.now(), dur = 9000, last = 0;
        (function step() {
          var t = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - t, 5), a = end * e, n = Math.floor((a + 22.5) / 45);
          g.setAttribute("transform", "rotate(" + a.toFixed(2) + ")");
          if (n !== last) { last = n; tick(); flag.classList.remove("tick"); void flag.getBoundingClientRect(); flag.classList.add("tick"); }
          if (t < 1) setTimeout(step, 16); else setTimeout(function () { busy = false; ticket(r); }, 600);
        })();
      }, function () {});
    };
    if (go === true) setTimeout(function () { btn.onclick(); }, 450);   // came from the big tile: spin at once
  }

  /* game 2: six cards face down, one is turned */
  function cards() {
    var f = frame('<p class="qua-rule">Lá bài may mắn</p><h2 id="qua-h">Chọn một lá</h2><p class="qua-hint">Lá bạn lật là quà của bạn</p><div class="qua-cards">' +
      [1, 2, 3, 4, 5, 6].map(function (n) { return '<button class="qua-card" type="button" aria-label="Lá bài ' + n + '"><span class="qua-back"><b><i>Q</i></b></span><span class="qua-face"></span></button>'; }).join("") + '</div>');
    swish();
    [].forEach.call(f.querySelectorAll(".qua-card"), function (c) {
      c.onclick = function () {
        if (busy || f.querySelector(".qua-cards.done")) return;
        busy = true; c.style.transform = "translateY(-10px)"; f.querySelector(".qua-hint").textContent = "Đang lật…";
        ask().then(function (r) {
          var t = FACE[r.giai] || [r.nhan, ""];
          c.querySelector(".qua-face").innerHTML = "<em>◆</em><div><strong>" + esc(t[0]) + "</strong><small>" + esc(t[1]) + "</small></div><em>◆</em>";
          c.style.transform = ""; c.classList.add("me"); f.querySelector(".qua-cards").classList.add("done"); swish();
          f.querySelector(".qua-hint").textContent = "";
          setTimeout(function () { busy = false; ticket(r); }, 1500);
        }, function () {});
      };
    });
  }

  /* game 3: the safe — three turns of the dial, the door swings open */
  function safe() {
    var ticks = "", nums = "";
    for (var k = 0; k < 50; k++) ticks += '<path d="M150 ' + (k % 5 ? 82 : 78) + 'V88" style="stroke:var(--a)" stroke-width="' + (k % 5 ? 1 : 2) + '" transform="rotate(' + k * 7.2 + ' 150 150)"/>';
    for (var n = 0; n < 10; n++) nums += '<text x="150" y="104" text-anchor="middle" font-size="11" style="fill:var(--a2)" font-family="Be Vietnam Pro,sans-serif" transform="rotate(' + n * 36 + ' 150 150)">' + n * 10 + '</text>';
    var f = frame('<p class="qua-rule">Két quà</p><h2 id="qua-h">Mở két sắt</h2><p class="qua-hint">Chạm vào núm xoay 3 lần để dò mã</p>' +
      '<div class="qua-safe"><div class="qua-vault"><div></div></div><button class="qua-door" type="button" aria-label="Núm xoay của két"><svg viewBox="0 0 300 300">' +
      '<defs><linearGradient id="qd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--s1)"/><stop offset="1" style="stop-color:var(--s2)"/></linearGradient>' +
      '<radialGradient id="qk" cx=".4" cy=".35" r=".7"><stop offset="0" style="stop-color:var(--a2)"/><stop offset=".6" style="stop-color:var(--a3)"/><stop offset="1" stop-color="#3a2810"/></radialGradient></defs>' +
      '<rect x="4" y="4" width="292" height="292" rx="16" fill="url(#qd)" style="stroke:var(--a3)" stroke-width="2"/><rect x="18" y="18" width="264" height="264" rx="10" fill="none" style="stroke:var(--a3)" opacity=".5"/>' +
      [[30, 30], [270, 30], [30, 270], [270, 270]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="url(#qk)"/>'; }).join("") +
      '<rect x="0" y="60" width="12" height="40" rx="3" style="fill:var(--a3)"/><rect x="0" y="200" width="12" height="40" rx="3" style="fill:var(--a3)"/>' +
      '<rect x="262" y="128" width="16" height="44" rx="6" fill="url(#qk)"/>' +
      '<circle class="qua-lamp" cx="126" cy="42" r="6"/><circle class="qua-lamp" cx="150" cy="42" r="6"/><circle class="qua-lamp" cx="174" cy="42" r="6"/>' +
      '<path d="M150 60l-7 12h14z" style="fill:var(--a2)"/><circle cx="150" cy="150" r="78" style="fill:var(--b1);stroke:var(--a3)" stroke-width="2"/>' +
      '<g class="qua-dial">' + ticks + nums + '<circle cx="150" cy="150" r="42" fill="url(#qk)"/><circle cx="150" cy="150" r="30" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2" stroke-dasharray="3 5"/><rect x="146" y="112" width="8" height="22" rx="3" fill="rgba(0,0,0,.5)"/></g>' +
      '<text x="150" y="268" text-anchor="middle" font-size="11" letter-spacing="4" style="fill:var(--a3)" font-family="Be Vietnam Pro,sans-serif">QUÝ ÔNG</text></svg></button></div>');
    var box = f.querySelector(".qua-safe"), d = f.querySelector(".qua-door"), dial = f.querySelector(".qua-dial"), lamps = f.querySelectorAll(".qua-lamp"), hint = f.querySelector(".qua-hint");
    var turns = 0, angle = 0, answer = null, asked = false;
    d.onclick = function () {
      if (turns >= 3 || box.classList.contains("open")) return;
      if (!asked) { asked = true; busy = true; ask().then(function (r) { answer = r; }, function () { answer = false; }); }
      turns++;
      angle += (turns % 2 ? 1 : -1) * (200 + Math.floor(Math.random() * 160));
      dial.style.transform = "rotate(" + angle + "deg)"; click(7);
      d.classList.remove("nudge"); void d.offsetWidth; d.classList.add("nudge");
      var lamp = lamps[turns - 1]; setTimeout(function () { lamp.classList.add("on"); click(1); }, 800);
      hint.textContent = ["", "Còn 2 lần…", "Lần cuối!", "Đang mở két…"][turns];
      if (turns === 3) (function hold() {
        if (answer === false) return; if (!answer) return setTimeout(hold, 150);
        setTimeout(function () {
          var t = FACE[answer.giai] || [answer.nhan, ""];
          box.querySelector(".qua-vault div").innerHTML = esc(t[0]) + '<br><small style="font-size:.9rem">' + esc(t[1]) + "</small>";
          box.classList.add("open"); door(); hint.textContent = "";
          setTimeout(function () { busy = false; ticket(answer); }, 1900);
        }, 900);
      })();
    };
  }

  /* the prize ticket */
  /* a cash prize: the claim code and a way to write to the academy; nothing is applied at checkout */
  function cash(r) {
    fanfare();
    var tg = r.lien_he && r.lien_he.indexOf("https://t.me/") === 0, more = r.con > 0;
    var msg = "Chào Học viện Quý Ông, tôi trúng giải " + r.dai + ", mã nhận thưởng " + r.ma + ", email " + who.email + ".";
    var f = frame('<p class="qua-rule">Giải tiền mặt</p><h2 id="qua-h">Chúc mừng bạn</h2>' +
      '<div class="qua-ticket"><div class="qua-t1"><p>Học viện Quý Ông</p><h3>' + esc(r.dai) + '</h3></div>' +
      '<div class="qua-t2"><div class="qua-code" aria-label="Mã nhận thưởng">' + esc(r.ma) + '</div><small>Mã nhận thưởng · nhắn Học viện trước ' + esc(r.han) + '</small></div></div>' +
      '<div class="qua-row"><button class="qua-ghost" type="button" data-copy>Chép mã</button><a class="qua-go" href="' + esc(tg ? r.lien_he + "?text=" + encodeURIComponent(msg) : r.lien_he) + '" target="_blank" rel="noopener" data-msg>' + (tg ? "Nhắn nhận tiền" : "Liên hệ nhận tiền") + '</a></div>' +
      '<p class="qua-note"><b>Chụp màn hình phiếu này.</b> Bấm "' + (tg ? "Nhắn nhận tiền" : "Liên hệ nhận tiền") + '" để gửi mã cho Học viện' + (tg ? " qua Telegram (tin nhắn đã được chép sẵn, bạn dán rồi gửi)" : "") + '. Học viện kiểm tra mã rồi chuyển tiền cho bạn.</p>' +
      (more ? '<div class="qua-row" style="grid-template-columns:1fr"><button class="qua-go" type="button" data-again>Rút tiếp (còn ' + r.con + ' lượt)</button></div>' : "") + invite(r));
    confetti(); setTimeout(confetti, 900);
    var c = f.querySelector("[data-copy]");
    c.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(r.ma) : Promise.reject()).then(function () { c.textContent = "Đã chép ✓"; }, function () { c.textContent = r.ma; }); };
    f.querySelector("[data-msg]").addEventListener("click", function () { try { navigator.clipboard.writeText(msg); } catch (e) {} });
    var a = f.querySelector("[data-again]"); if (a) a.onclick = function () { pick(); };
    share(f, r);
  }
  function ticket(r) {
    if (r.tienmat) return cash(r);
    var code = r.ma, none = r.giai === "mm", more = r.con > 0;
    if (none) tone(392, 0, .5, .04, "triangle", 330); else fanfare();
    var f = frame('<p class="qua-rule">' + (none ? "Lần này chưa trúng" : "Phiếu quà") + '</p><h2 id="qua-h">' + (none ? "Hẹn bạn lần sau" : "Chúc mừng bạn") + '</h2>' +
      '<div class="qua-ticket"><div class="qua-t1"><p>Học viện Quý Ông</p><h3>' + esc(r.dai) + '</h3></div>' +
      (code ? '<div class="qua-t2"><div class="qua-code" aria-label="Mã quà">' + esc(code) + '</div><small>Dùng một lần · hạn đến ' + esc(r.han) + '</small></div>'
            : '<div class="qua-t2"><small>' + (more ? "Bạn được rút thêm một lượt ngay bây giờ." : "Gửi thiệp mời bạn bè để có thêm lượt nhé.") + '</small></div>') + '</div>' +
      (code ? '<div class="qua-row"><button class="qua-ghost" type="button" data-copy>Chép mã</button><a class="qua-go" href="' + esc(r.link) + '" target="_blank" rel="noopener" data-use>' + (r.giai === "tb30" ? "Dùng ngay" : "Chọn khóa") + '</a></div>' +
        '<p class="qua-note"><b>Dùng ở trang Học viện Quý Ông.</b> Bấm "' + (r.giai === "tb30" ? "Dùng ngay" : "Chọn khóa") + '": trang hocvienquyong.com mở ra kèm mã của bạn. Nên chép mã lại phòng khi đổi máy.</p>' : "") +
      (more ? '<div class="qua-row" style="grid-template-columns:1fr"><button class="qua-go" type="button" data-again>Rút tiếp (còn ' + r.con + ' lượt)</button></div>' : "") +
      tgBox(r) + invite(r));
    if (!none) confetti();
    var c = f.querySelector("[data-copy]");
    if (c) c.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () { c.textContent = "Đã chép ✓"; }, function () { c.textContent = code; }); };
    var a = f.querySelector("[data-again]"); if (a) a.onclick = function () { pick(); };
    share(f, r); tgWire(f, r);
  }
  /* the Telegram group set in /quan-ly/: opening it gives extra draws (once per e-mail per round) */
  function tgBox(r) {
    if (!r.tg) return "";
    return '<a class="qua-tg" href="' + esc(r.tg) + '" target="_blank" rel="noopener" data-tg><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3l-3.2 15.1c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.1l-4.8-1.5c-1-.3-1-1 .2-1.5L20.5 2.9c.9-.3 1.6.2 1.4 1.4z"/></svg><span><b>Tham gia ' + (r.tg_so > 1 ? "thêm nhóm Telegram" : "nhóm Telegram") + '</b><small>Nhận thêm ' + (r.tg_luot || 2) + ' lượt rút quà</small></span></a>';
  }
  function tgWire(f, r) {
    var t = f.querySelector("[data-tg]"); if (!t) return;
    t.onclick = function () {   // the link opens in a new tab; the draws are added here at the same time
      fetch("/api/qua", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "tg", email: who.email, the_le: true, link: r.tg }) })
        .then(function (x) { return x.json(); }).then(function (x) {
          if (x.loi) return;
          fanfare(); t.outerHTML = '<p class="qua-tg-ok">' + (x.moi_them ? "Đã cộng " + (r.tg_luot || 2) + " lượt. " : "") + 'Bạn còn ' + x.con + ' lượt. <button type="button" data-again2>Rút quà ngay</button></p>';
          var g = f.querySelector("[data-again2]"); if (g) g.onclick = function () { pick(); };
        }).catch(function () {});
    };
  }
  /* invite friends: the link, and how many draws each new friend brings */
  function invite(r) {
    if (!r.moi) return "";
    return '<div class="qua-invite"><b>Mời bạn bè, nhận thêm ' + (r.moi_luot || 2) + ' lượt</b><p>Mỗi người bạn mới nhận quà qua link của bạn, bạn được thêm ' + (r.moi_luot || 2) + ' lượt rút quà (tối đa ' + (r.moi_toida || 6) + ' lượt mỗi đợt).</p>' +
      '<div class="qua-link"><input readonly value="' + esc(r.moi) + '" aria-label="Link mời bạn"><button type="button" data-share>Chia sẻ</button></div></div>';
  }
  function share(f, r) {
    var s = f.querySelector("[data-share]"); if (!s) return;
    s.onclick = function () {
      if (navigator.share) navigator.share({ title: "Thiệp quà xgaigu", text: "Rút thiệp quà khóa học giao tiếp của Học viện Quý Ông:", url: r.moi }).catch(function () {});
      else { f.querySelector(".qua-link input").select(); try { navigator.clipboard.writeText(r.moi); } catch (e) {} s.textContent = "Đã chép"; }
    };
  }
  /* out of draws (owner, 2026-12-18): say so, say when, and offer the invite link */
  function out(r) {
    tone(392, 0, .4, .04, "triangle", 330);
    var f = frame('<p class="qua-rule">Hết lượt</p><h2 id="qua-h">' + (r.het === "may" ? "Hẹn bạn ngày mai" : "Bạn đã hết lượt") + '</h2>' +
      '<div class="qua-out"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" style="stroke:var(--a)" stroke-width="3"/><path d="M32 16v17l11 7" fill="none" style="stroke:var(--a2)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<p>' + esc(r.loi) + '</p></div>' + tgBox(r) + invite(r) +
      '<div class="qua-row" style="grid-template-columns:1fr 1fr;margin-top:14px"><button class="qua-ghost" type="button" data-x2>Đóng</button><a class="qua-go" href="' + esc(SITE) + '/#khoa-hoc" target="_blank" rel="noopener" data-k>Xem khóa học</a></div>');
    share(f, r); tgWire(f, r);
    f.querySelector("[data-x2]").onclick = close; f.querySelector("[data-k]").onclick = close;
  }
  function confetti() {
    var box = document.createElement("div"), st = getComputedStyle(root), col = [st.getPropertyValue("--a2"), st.getPropertyValue("--a"), st.getPropertyValue("--x"), "#ffffff", st.getPropertyValue("--a3")];
    box.className = "qua-confetti";
    for (var i = 0; i < 60; i++) {
      var p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%"; p.style.background = col[i % col.length];
      p.style.animationDuration = 2.4 + Math.random() * 2.2 + "s"; p.style.animationDelay = Math.random() * .7 + "s";
      box.appendChild(p);
    }
    root.appendChild(box); setTimeout(function () { box.remove(); }, 6000);
  }

  /* ---------- the button ---------- */
  var b = document.createElement("button");
  b.className = "qua-btn"; b.type = "button"; b.innerHTML = I.card + "<span>" + (HOL ? HOL[1] : "Rút quà") + "</span><i></i>";
  if (HOL) { var cc = LECOL[HOL[0]]; b.style.background = "linear-gradient(160deg," + cc[1] + ",#0b0f1c)"; b.style.color = cc[0]; b.style.borderColor = cc[0]; }
  b.onclick = open;
  document.body.appendChild(b);
  window.quaOpen = open; window.quaBtn = b;
  var gate = document.getElementById("agegate");
  function blocked() { return /^#\/admin/.test(location.hash) || !!(gate && !gate.hidden) || !!document.querySelector(".modal-bg, .modal"); }
  function showBtn() { b.hidden = /^#\/admin/.test(location.hash); if (b.hidden && root) { busy = false; close(); } }
  showBtn(); window.addEventListener("hashchange", showBtn);
  if (keep("qua-moi") && q.get("moi") || location.hash === "#qua" || q.get("qua") === "1") (function later() { if (gate && !gate.hidden) return setTimeout(later, 1500); setTimeout(open, 1200); })();
  else auto();

  /* ---------- opening by itself (owner, 2026-12-18; set in /quan-ly/): after N seconds on the site, and when the customer is about to leave.
     At most once a day on a device, never for one who already drew a prize, never over the cookie question. ---------- */
  function auto() {
    var tu = CFG.tu || [0, false], day = new Date().toDateString(), since = Date.now();
    var may = function () { return !root && !keep("qua-da") && keep("qua-tu") !== day; };
    if (!may()) return;
    var go = function () {
      if (!may() || document.visibilityState !== "visible") return;
      if (blocked()) return setTimeout(go, 4000);   // never over the 18+ gate, an open window or the admin pages
      keep("qua-tu", day); open();
    };
    if (tu[0] > 0) setTimeout(go, tu[0] * 1000);
    if (!tu[1]) return;
    if (matchMedia("(pointer: fine)").matches) {   // computer: the mouse goes up to the tabs or the address bar
      document.addEventListener("mouseout", function (e) { if (!e.relatedTarget && e.clientY <= 8 && Date.now() - since > 4000) go(); });
    } else {                                       // phone: the Back button. One extra step in the history, added after the first touch (browsers skip it otherwise)
      var here = "";
      document.addEventListener("pointerdown", function arm() {
        document.removeEventListener("pointerdown", arm);
        if (!may() || history.state && history.state.qua) return;
        here = location.href; history.pushState({ qua: 1 }, "", here);
      });
      window.addEventListener("popstate", function (e) { if (here && !(e.state && e.state.qua) && location.href === here) { here = ""; go(); } });
    }
  }
}
/* load the settings; nothing is shown when the box is off */
(function () {
  if (!window.fetch || !window.Promise) return;
  fetch("/api/qua", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (c) { if (c && c.on) quaStart(c); }).catch(function () {});
})();
