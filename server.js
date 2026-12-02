//   ____   ___   ____ _  __    _        /\___/\
//  |  _ \ / _ \ / ___| |/ /   / \      ( ò   ó )  BOZKURT
//  | | | | | | | |   | ' /   / _ \      \_vVv_/
//  | |_| | |_| | |___| . \  / ___ \
//  |____/ \___/ \____|_|\_\/_/   \_\    Coded by DOÇKA
//  Çiz-Bil v1.0.0 demo  |  Çalıştır: npm install && npm start

const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, MAX = 10, ROUND_T = 60, ROUNDS = 2;
const WORDS = 'elma araba ev ağaç güneş kedi köpek balık kitap saat şemsiye uçak gemi bisiklet çiçek bulut ay yıldız kalem telefon masa sandalye ayakkabı gözlük pasta muz kuş tavşan balon anahtar kapı pencere top gitar piyano kalp dağ deniz yılan fil aslan zürafa pizza havuç çorap şapka tren otobüs roket robot'.split(' ');
const BOTS = 'Pixel Karabaş Tekir Zeytin Bulut Pamuk Şimşek Fındık Mırmır'.split(' ');
const norm = s => s.trim().toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => 'cgiosu'['çğıöşü'.indexOf(c)]);
const rnd = n => Math.floor(Math.random() * n);
const rooms = new Map(); let uid = 1;
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const bc = (r, o, skip) => r.players.forEach(p => !p.bot && p !== skip && send(p.ws, o));
const push = r => bc(r, { t: 'state', phase: r.phase, host: r.host, drawer: r.drawer && r.drawer.id, got: [...r.got],
  players: r.players.map(p => ({ id: p.id, name: p.name, score: p.score })) });
const stop = r => { clearInterval(r.tick); r.timers.forEach(clearTimeout); r.timers = []; };

function start(r) {
  r.players.forEach(p => p.score = 0);
  const hs = r.players.filter(p => !p.bot);
  r.order = r.train ? Array(5).fill(hs[0]) : Array.from({ length: ROUNDS }, () => hs).flat();
  r.turn = 0; next(r);
}
function next(r) {
  while (r.turn < r.order.length && !r.players.includes(r.order[r.turn])) r.turn++;
  if (r.turn >= r.order.length) return over(r);
  const d = r.drawer = r.order[r.turn++];
  r.phase = 'draw'; r.word = WORDS[rnd(WORDS.length)]; r.t0 = Date.now(); r.strokes = []; r.got = new Set();
  bc(r, { t: 'clear' }); push(r);
  send(d.ws, { t: 'word', w: r.word });
  bc(r, { t: 'mask', n: r.word.length }, d);
  r.tick = setInterval(() => {
    const left = ROUND_T - Math.floor((Date.now() - r.t0) / 1000);
    bc(r, { t: 'tick', left }); if (left <= 0) endRound(r);
  }, 1000);
  if (r.train) r.players.filter(p => p.bot).forEach(b => {
    if (Math.random() < .8) r.timers.push(setTimeout(() => say(r, b, r.word), 3000 + rnd(52000)));
    r.timers.push(setTimeout(() => say(r, b, WORDS[rnd(WORDS.length)]), 2000 + rnd(50000)));
  });
}
function say(r, p, m) {
  m = String(m).slice(0, 60);
  if (r.phase !== 'draw') return bc(r, { t: 'chat', n: p.name, m });
  if (p === r.drawer || r.got.has(p.id)) return !p.bot && send(p.ws, { t: 'chat', m: 'Tur sonuna kadar yazamazsın.', c: 'sys' });
  if (norm(m) !== norm(r.word)) return bc(r, { t: 'chat', n: p.name, m });
  const e = (Date.now() - r.t0) / 1000;
  const gp = e < 10 ? 30 : e < 20 ? 20 : e < 30 ? 15 : e < 50 ? 10 : 5;
  const dp = e < 10 ? 20 : e < 20 ? 15 : e < 30 ? 10 : 5;
  p.score += gp; r.drawer.score += dp; r.got.add(p.id);
  bc(r, { t: 'chat', m: p.name + ' doğru bildi! (+' + gp + ')', c: 'ok' }); push(r);
  if (r.players.filter(x => x !== r.drawer).every(x => r.got.has(x.id))) endRound(r);
}
function endRound(r) {
  if (r.phase !== 'draw') return;
  stop(r); r.phase = 'between'; bc(r, { t: 'end', word: r.word }); push(r);
  r.timers.push(setTimeout(() => r.phase === 'between' && next(r), 4000));
}
function over(r) {
  stop(r); r.phase = 'lobby'; r.drawer = null;
  bc(r, { t: 'over', rank: [...r.players].sort((a, b) => b.score - a.score).map(p => p.name + ' — ' + p.score) });
  push(r);
}
function join(ws, r, name) {
  const p = { id: uid++, name: name.slice(0, 16) || 'Oyuncu', score: 0, ws };
  ws.p = p; ws.r = r; r.players.push(p);
  if (!r.host) r.host = p.id;
  send(ws, { t: 'joined', you: p.id, room: r.name });
  send(ws, { t: 'hist', s: r.strokes });
  if (r.phase === 'draw') send(ws, { t: 'mask', n: r.word.length });
  push(r);
}
function leave(ws) {
  const r = ws.r, p = ws.p; if (!r) return; ws.r = ws.p = null;
  r.players = r.players.filter(x => x !== p);
  const hs = r.players.filter(x => !x.bot);
  if (!hs.length) { stop(r); rooms.delete(r.id); return; }
  if (r.host === p.id) r.host = hs[0].id;
  if (r.phase === 'draw' && p === r.drawer) endRound(r);
  else if (r.phase !== 'lobby' && !r.train && hs.length < 2) return over(r);
  push(r);
}

const srv = http.createServer((q, s) => fs.readFile(path.join(__dirname, 'index.html'), (e, d) => {
  s.writeHead(e ? 500 : 200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(e ? 'index.html bulunamadı' : d);
}));
new WebSocketServer({ server: srv }).on('connection', ws => {
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const r = ws.r, p = ws.p;
    switch (m.t) {
      case 'list': return send(ws, { t: 'rooms', rooms: [...rooms.values()].filter(x => !x.train)
        .map(x => ({ id: x.id, name: x.name, n: x.players.length, lock: !!x.pass, play: x.phase !== 'lobby' })) });
      case 'create': {
        if (r) return;
        const room = { id: 'r' + uid++, name: String(m.room || 'Oda').slice(0, 24), pass: String(m.pass || ''), train: !!m.train,
          players: [], host: 0, phase: 'lobby', order: [], turn: 0, strokes: [], got: new Set(), timers: [], drawer: null };
        rooms.set(room.id, room); join(ws, room, String(m.name || ''));
        if (room.train) { BOTS.forEach(n => room.players.push({ id: uid++, name: n + ' 🤖', score: 0, bot: true })); push(room); }
        return;
      }
      case 'join': {
        if (r) return;
        const room = rooms.get(m.id);
        if (!room || room.train) return send(ws, { t: 'err', m: 'Oda bulunamadı.' });
        if (room.players.length >= MAX) return send(ws, { t: 'err', m: 'Oda dolu.' });
        if (room.pass && room.pass !== m.pass) return send(ws, { t: 'err', m: 'Şifre yanlış.' });
        return join(ws, room, String(m.name || ''));
      }
      case 'start':
        if (r && p.id === r.host && r.phase === 'lobby') {
          if (!r.train && r.players.length < 2) return send(ws, { t: 'err', m: 'En az 2 oyuncu gerekli.' });
          start(r);
        } return;
      case 'd':
        if (r && p === r.drawer && r.phase === 'draw' && Array.isArray(m.p) && r.strokes.length < 20000) {
          const s = { c: String(m.c).slice(0, 9), w: +m.w || 4, p: m.p.slice(0, 4).map(Number) };
          r.strokes.push(s); bc(r, { t: 'd', ...s }, p);
        } return;
      case 'clear': if (r && p === r.drawer && r.phase === 'draw') { r.strokes = []; bc(r, { t: 'clear' }); } return;
      case 'chat': if (r) say(r, p, m.m); return;
    }
  });
  ws.on('error', () => {});
  ws.on('close', () => leave(ws));
});
srv.listen(PORT, () => console.log('DOÇKA Çiz-Bil v1.0.0 → http://localhost:' + PORT));
