// Draws what Pedro's two typefaces have no form for, and the accents of all 20 drawn styles: `node docs/shape/signs.mjs` writes them into src/engine/shapes/*.json. No letter that is there is touched.
// The rule: a form of his is taken as it is; else a sign is put together from parts of his letters in that style (stroke, dot, ring, curve, slant). Which sign comes from which letter: docs/shape/signs.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const paper = createRequire(import.meta.url)('paper/dist/paper-core.js'); paper.setup(new paper.Size(10, 10));
const { Path, Point, CompoundPath } = paper, HERE = new URL('.', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, HERE), 'utf8'));
const HIS = { creatrio: read('creatrio.json').glyphs, cassiopeia: read('cassiopeia.json').glyphs };

// ---- parts: all of them are closed areas ----
const P = (x, y) => new Point(x, y), rad = Math.PI / 180;
const poly = (...p) => new Path({ segments: p, closed: true });
const disc = (x, y, r) => new Path.Circle(P(x, y), r);
const one = (...a) => a.flat(9).filter(Boolean).reduce((p, q) => p.unite(q, { insert: false }));
const less = (a, ...b) => b.flat(9).reduce((p, q) => p.subtract(q, { insert: false }), a);
const box = (x0, y0, x1, y1) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
const both = (a, b) => a.intersect(b, { insert: false });
const path = d => { const c = new CompoundPath(d); c.fillRule = 'nonzero'; return c; };
const move = (a, x, y) => { const b = a.clone({ insert: false }); b.translate(P(x, y)); return b; };
const turned = (a, x, y) => { const b = a.clone({ insert: false }); b.rotate(180, P(x, y)); return b; }; // half a turn around a point
const flipX = (a, x) => { const b = a.clone({ insert: false }); b.scale(-1, 1, P(x, 0)); return b; };
const flipY = (a, y) => { const b = a.clone({ insert: false }); b.scale(1, -1, P(0, y)); return b; };

/** The pen of a style: t its stroke, round: its ends. Lines and arcs are given by their middle line. An end is 'r' round, 'f' flat. */
function pen(t, round) {
  const h = t / 2, dflt = round ? 'rr' : 'ff';
  const line = (x0, y0, x1, y1, ends = dflt) => { const l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l, v = (y1 - y0) / l; return one(poly([x0 - v * h, y0 + u * h], [x0 + v * h, y0 - u * h], [x1 + v * h, y1 - u * h], [x1 - v * h, y1 + u * h]), ends[0] === 'r' && disc(x0, y0, h), ends[1] === 'r' && disc(x1, y1, h)); };
  const at = (x, y, r, a) => P(x + r * Math.cos(a * rad), y + r * Math.sin(a * rad));
  /** From the angle a to the angle b around (x, y), at most 270 degrees. */
  const arc = (x, y, r, a, b, ends = 'ff') => { const m = (a + b) / 2, p = new Path(); p.moveTo(at(x, y, r + h, a)); p.arcTo(at(x, y, r + h, m), at(x, y, r + h, b)); p.lineTo(at(x, y, r - h, b)); p.arcTo(at(x, y, r - h, m), at(x, y, r - h, a)); p.closePath(); const e = [at(x, y, r, a), at(x, y, r, b)]; return one(p, ends[0] === 'r' && disc(e[0].x, e[0].y, h), ends[1] === 'r' && disc(e[1].x, e[1].y, h)); };
  const ring = (x, y, r) => less(disc(x, y, r + h), disc(x, y, r - h));
  /** A slanted stroke with level ends, from the line y0 to the line y1. */
  const slant = (x0, y0, x1, y1) => { const w = h * Math.hypot(x1 - x0, y1 - y0) / Math.abs(y1 - y0); return poly([x0 - w, y0], [x0 + w, y0], [x1 + w, y1], [x1 - w, y1]); };
  /** Two strokes that meet in a point at (x, y); their far ends are at dx, and dy up and down. */
  const fork = (x, y, dx, dy) => { if (round) return one(line(x, y, x + dx, y + dy), line(x, y, x + dx, y - dy)); const w = h * Math.hypot(dx, dy) / dy * Math.sign(dx); return poly([x - w, y], [x + dx - w, y + dy], [x + dx + w, y + dy], [x + w, y], [x + dx + w, y - dy], [x + dx - w, y - dy]); };
  return { t, h, line, arc, ring, slant, fork, round };
}

/** The accent ~ for the 18 others: one hump and one hollow, both of one circle with the radius r. Both go far enough to turn back, or it reads as a grave. The ends are cut square to the curve, as on his 3. */
const WAVE = (k, r) => { const a = 52, X = r * Math.sin(a * rad), Y = r * Math.cos(a * rad), e = k.round ? 'fr' : 'ff'; return one(k.arc(-X, -Y, r, 90 - a, 90 + a, e), k.arc(X, Y, r, 270 - a, 270 + a, e)); };
/** &: one stroke that crosses itself. From the foot at the right up along the upper ring, around it, down to the lower bowl, around that, and up to an arm. a and b: the ring and the bowl, [x, y, radius]; foot: where the leg stands; arm: how high the arm goes. */
const and = (k, [ax, ay, ar], [bx, by, br], foot, arm) => {
  const F = [foot, k.round ? k.h : 0], A = Math.atan2(F[1] - ay, F[0] - ax) - Math.acos(ar / Math.hypot(F[0] - ax, F[1] - ay)), P = [ax + ar * Math.cos(A), ay + ar * Math.sin(A)]; // where the leg touches the ring, at its left side
  const B = Math.atan2(by - ay, bx - ax) + Math.acos((ar + br) / Math.hypot(bx - ax, by - ay)), Q = [ax + ar * Math.cos(B), ay + ar * Math.sin(B)], R = [bx - br * Math.cos(B), by - br * Math.sin(B)]; // from the right side of the ring to the left side of the bowl
  return one(k.arc(ax, ay, ar, B / rad, A / rad + 360), k.line(...Q, ...R, 'ff'), k.arc(bx, by, br, B / rad + 180, 360), k.line(bx + br, by - 1, bx + br, arm, k.round ? 'fr' : 'ff'), k.round ? k.line(...P, ...F, 'fr') : both(k.line(...P, F[0] + (F[0] - P[0]), F[1] + (F[1] - P[1]), 'ff'), box(-100, 0, 900, 800)));
};
// ---- Creatrio ----
function creatrio() {
  const L = HIS.creatrio.Regular, k = pen(77.8, true), { h, line, arc, ring } = k, his = c => path(L[c].d), TOP = 700 - h, FOOT = h, R = 155.5, r = 97.2, D = 48.6, dot = (x, y) => disc(x, y, D), mid = 233.3, V = 0.281, Y = 0.562;
  const post = (x, y0, y1) => line(x, y0, x, y1 - h, 'fr'); // foot flat, top round, as his I
  const e1 = both(his('E'), box(0, 200, 600, 520)), wave = flipX(move(e1, -e1.bounds.center.x, 0), 0), o = {};
  const comma = (x, y) => line(x, y - h, x - V * 128, y - h - 128), up = 104;
  const question = one(line(116.7, TOP, 272.2, TOP, 'rf'), arc(272.2, 505.6, R, -90, 90), arc(272.2, 194.5, R, 90, 180), line(116.7, 172, 116.7, 194.5, 'ff')); // his P without its stem: the bar, the bowl and the curve back to the foot
  o['.'] = dot(108, D); o[','] = comma(118, 90); o[':'] = one(dot(108, D), dot(108, 466.7 - D)); o[';'] = one(comma(118, 90), dot(108, 466.7 - D));
  o['!'] = one(post(108, 176, 700), dot(108, D)); o['?'] = one(question, dot(116.7, D));
  o['¡'] = turned(o['!'], 108, 233.3); o['¿'] = turned(o['?'], 250, 233.3);
  o['\u2019'] = comma(130, 700); o['\u2018'] = flipX(o['\u2019'], 112); o['\u201D'] = one(comma(130, 700), comma(130 + 150, 700)); o['\u201C'] = flipX(o['\u201D'], 187);
  o["'"] = post(108, 510, 700); o['"'] = one(post(108, 510, 700), post(108 + 150, 510, 700));
  o['-'] = line(90, mid, 260, mid); o['\u2013'] = line(80, mid, 420, mid); o['\u2014'] = line(80, mid, 760, mid);
  o['/'] = line(70, -60, 70 + 0.4 * 820, 760); o['\\'] = flipX(o['/'], 234);
  const bow = one(arc(100 + r, 720 - r, r, 90, 180, 'rf'), line(100, -58 + r, 100, 720 - r, 'ff'), arc(100 + r, -58 + r, r, 180, 270, 'fr'));
  o['('] = bow; o[')'] = flipX(bow, 135);
  const hook = one(line(110, -58, 110, 720), line(110, 720, 225, 720), line(110, -58, 225, -58)); o['['] = hook; o[']'] = flipX(hook, 155);
  { const q = 78, x = 150, m = 331, half = one(arc(x + q, 720 - q, q, 90, 180, 'rf'), line(x, m + q, x, 720 - q, 'ff'), arc(x - q, m + q, q, 270, 360, 'rf')); o['{'] = one(half, flipY(half, m)); o['}'] = flipX(o['{'], 150); }
  o['|'] = post(108, -97, 759); o['_'] = box(0, -130, 500, -130 + 77.8);
  o['+'] = one(line(80, 300, 400, 300), line(240, 140, 240, 460)); o['='] = one(line(80, 225, 400, 225), line(80, 375, 400, 375));
  o['<'] = k.fork(90, 300, 270, Y * 270); o['>'] = flipX(o['<'], 225); { const f = k.fork(0, 0, 160, 0.9 * 160); f.rotate(-90, P(0, 0)); o['^'] = move(f, 230, 661); }
  o['‹'] = k.fork(80, mid, 95, 130); o['›'] = flipX(o['‹'], 130); o['«'] = one(o['‹'], move(o['‹'], 170, 0)); o['»'] = flipX(o['«'], 215);
  o['~'] = move(wave, 230, -61); // the wave of his E, in the way it goes on his J, G and Z: the hump first
  o['*'] = one([90, 30, -30].map(a => { const c = 150 * Math.cos(a * rad), s = 150 * Math.sin(a * rad); return line(230 - c, 511 - s, 230 + c, 511 + s); }));
  o['#'] = one(line(170, 0, 170, 661.1, 'fr'), line(340, 0, 340, 661.1, 'fr'), line(65, 235, 445, 235), line(65, 465, 445, 465));
  o['$'] = one(his('S'), line(243.7, 661, 243.7, 760, 'fr'), line(243.7, 39, 243.7, -97, 'ff')); 
  o['%'] = one(ring(145, 555, 82), ring(505, 145, 82), line(181, 38.9, 469, 661.1));
  o['&'] = and(k, [232, 700 - h - 117, 117], [220, 194.5, R], 500, 340);
  { const x0 = 100, x1 = 690, y0 = -58, y1 = 661.1, q = 194.4, a = 300, b = 500, i0 = 175, i1 = 428, z = 95; o['@'] = one(line(x0, y0 + q, x0, y1 - q, 'ff'), arc(x0 + q, y1 - q, q, 90, 180), line(x0 + q, y1, x1 - q, y1, 'ff'), arc(x1 - q, y1 - q, q, 0, 90), line(x1, i0 + z, x1, y1 - q, 'ff'), arc(x0 + q, y0 + q, q, 180, 270), line(x0 + q, y0, 560, y0, 'fr'),
    arc((a + b) / 2, i1, 100, 0, 180), arc((a + b) / 2, i0 + 100, 100, 180, 360), line(a, i0 + 100, a, i1, 'ff'), line(b, i0 + z, b, i1, 'ff'), arc(b + z, i0 + z, z, 180, 270), arc(x1 - z, i0 + z, z, 270, 360)); }
  o['€'] = move(one(his('C'), line(20, 412, 290, 412), line(20, 288, 290, 288)), 40, 0);
  // figures: the way of the pen of his figures in Cassiopeia, with the strokes and the curves of Creatrio
  const l = 88, c = l + R, e = c + R;
  o['0'] = one(his('O'), dot(252.4, 350)); // his O with the dot of i in it, as his 0 of Cassiopeia is his O with a ring in it
  o['1'] = one(post(230, 0, 700), arc(230 - R, TOP, R, 270, 360, 'rf'));
  o['2'] = one(arc(c, 505.6, R, -90, 180, 'fr'), arc(c, 194.5, R, 90, 180), line(l, FOOT, l, 194.5, 'rf'), line(l, FOOT, e + 20, FOOT, 'rf'));
  o['3'] = one(arc(c, 505.6, R, -90, 180, 'fr'), arc(c, 194.4, R, -180, 90, 'rf'), line(c - 45, 350, c, 350, 'rf'));
  o['4'] = one(less(his('H'), box(0, -5, 155.6, 277)), disc(116.7, 277, h), poly([102.8, 240.7], [155.7, 220.1], [170, 300], [116.7, 300]));
  o['5'] = one(line(l + 6, 350, l + 6, TOP), line(l + 6, TOP, e - 10, TOP, 'rf'), line(l + 6, 350, c, 350, 'rf'), arc(c, 194.5, R, -90, 90), line(l, FOOT, c, FOOT, 'rf'));
  o['6'] = one(ring(c, 194.4, R), line(l, 194.4, l, 505.6, 'ff'), arc(c, 505.6, R, 45, 180, 'rf')); o['9'] = turned(o['6'], c, 350);
  o['7'] = one(line(70, TOP, 400, TOP), k.slant(400 - 0.465 * 661, 0, 400, TOP), disc(400, TOP, h));
  o['8'] = one(ring(c, 505.6, R), ring(c, 194.4, R));
  // joined letters
  { const right = his('a').bounds.right, left = his('e').bounds.left; o['æ'] = one(his('a'), move(his('e'), right - k.t - left, 0)); o['œ'] = one(his('o'), move(his('e'), his('o').bounds.right - k.t - left, 0)); }
  { const A = his('A'), x = A.bounds.right - 80; o['Æ'] = one(A, line(300, TOP, x + 380, TOP, 'ff'), line(x, FOOT, x + 380, FOOT, 'ff')); }
  o['Œ'] = one(his('O'), line(252, TOP, 780, TOP, 'ff'), line(252, FOOT, 780, FOOT, 'ff'), move(both(his('E'), box(0, 200, 600, 520)), 408 - 40, -15));
  o['ø'] = one(his('o'), line(30, -10, 408, 476)); o['Ø'] = one(his('O'), line(40, 0, 465, 700));
  o['ß'] = one(line(116.7, 0, 116.7, 505.6, 'ff'), arc(272.2, 505.6, R, -90, 180), line(240, 350, 272.2, 350, 'rf'), arc(272.2, 194.5, R, -90, 90), line(240, FOOT, 272.2, FOOT, 'rf'));
  const m = {};
  m['\u0301'] = line(-45, h, 45, 175 - h); m['\u0300'] = flipX(m['\u0301'], 0); m['\u0302'] = one(line(-100, h, 0, 150), line(100, h, 0, 150));
  m['\u0303'] = move(wave, 0, -wave.bounds.top); m['\u0308'] = one(dot(-88, D), dot(88, D)); m['\u030A'] = ring(0, 82 + h - 18, 64); m['\u0327'] = line(0, 0, 0, -120, 'fr');
  o['`'] = move(m['\u0300'], 100, 700 - m['\u0300'].bounds.bottom); return { o, m };
}

// ---- Cassiopeia, at the stroke of his Black and of his Hairline ----
function cassiopeia(face, t) {
  const L = HIS.cassiopeia[face], k = pen(t, false), { h, line, arc, ring, slant } = k, his = c => path(L[c].d), thin = t < 50, TOP = 700 - h, xh = 475, mid = 237.5, D = thin ? 56.2 : 75, dot = (x, y) => thin ? less(disc(x, y, 56.2), disc(x, y, 28.2)) : disc(x, y, D);
  const o = {}, up = (x, y0, y1) => line(x, y0, x, y1), A = 200 - h; // A: the curve of his S, 200 to its outside
  // his own signs, as they are in cassiopeia.json. On his sheet " stands at the middle of the row of | and ~ ´ ` in a row with no base line: in a text " hangs from the top, and ~ stands at the middle of + and -
  for (const c of '.,:;!?|\\/-+=`\u2013') o[c] = his(c); o['"'] = move(his('"'), 0, 250); o['~'] = move(his('~'), 0, 350 - his('~').bounds.center.y);
  o['\u2014'] = box(his('\u2013').bounds.left, 350 - h, 700, 350 + h);
  o['¡'] = turned(o['!'], o['!'].bounds.center.x, mid); o['¿'] = turned(o['?'], o['?'].bounds.center.x, mid);
  { const c = his(','), b = c.bounds, two = his('"').bounds, tick = move(c, 0, 700 - b.bottom), pair = one(tick, move(tick, two.width - b.width, 0)); o['\u2019'] = o['\u2018'] = tick; o['\u201D'] = o['\u201C'] = pair; o["'"] = box(b.left, 500, b.right, 700); } // his comma is a post, so a curly quote is one too, and left and right are the same
  const bow = one(arc(60 + 200, 500, A, 90, 180), up(60 + h, 200, 500), arc(60 + 200, 200, A, 180, 270)); o['('] = bow; o[')'] = flipX(bow, 160); // as high as his |
  const hook = one(box(70, 0, 70 + t, 700), box(70, 700 - t, 245, 700), box(70, 0, 245, t)); o['['] = hook; o[']'] = flipX(hook, 160);
  { const q = 150 - h, x = 210, m = 350, half = one(arc(x + q, 550, q, 90, 180), up(x, m + q, 550), arc(x - q, m + q, q, 270, 360)); o['{'] = one(half, flipY(half, m)); o['}'] = flipX(o['{'], 210); }
  o['_'] = box(0, -150, 500, -150 + t);
  const side = (x, y, dx, dy) => { const w = h * Math.hypot(dx, dy) / dx; return poly([x, y], [x + dx, y + dy], [x + dx, y + dy - 2 * w], [x + 2 * w * dx / dy, y], [x + dx, y - dy + 2 * w], [x + dx, y - dy]); }; // his V on its side, opened wider, its ends cut upright
  o['<'] = side(60, 350, 300, 170); o['>'] = flipX(o['<'], 260);
  { const v = h * Math.hypot(0.5, 1) * 2, H = 290, dx = 0.55 * H; o['^'] = move(poly([-dx - 0, 0], [-dx + v, 0], [0, H - v / 0.55], [dx - v, 0], [dx, 0], [0, H]), 230, 410); }
  { const dy = 170, dx = 135, v = k.t * Math.hypot(dx, dy) / dy, x = 60; const a = poly([x, mid], [x + dx, mid + dy], [x + dx + v, mid + dy], [x + v, mid], [x + dx + v, mid - dy], [x + dx, mid - dy]); o['‹'] = a; o['›'] = flipX(a, a.bounds.center.x); o['«'] = one(a, move(a, 105 + v * 0.75, 0)); o['»'] = flipX(o['«'], o['«'].bounds.center.x); }
  o['*'] = one([90, 30, -30].map(a => { const c = 185 * Math.cos(a * rad), s = 185 * Math.sin(a * rad); return line(240 - c, 515 - s, 240 + c, 515 + s); }));
  o['#'] = one(up(210, 0, 700), up(430, 0, 700), line(50, 220, 590, 220), line(50, 480, 590, 480));
  { const S = his('S'), x = L.S.adv / 2 + (thin ? 0 : 4.7); void x; const cx = (S.bounds.left + S.bounds.right) / 2; o['$'] = one(S, up(cx, 700 - h, 790), up(cx, -90, h)); }
  { const q = 125, z = (x, y) => ring(x, y, q - h); o['%'] = one(z(155, 575), z(555, 125), slant(210, 0, 500, 700)); }
  o['&'] = and(k, [250, 700 - 135, 135 - h], [215, 200, 200 - h], 560, 380);
  { const X = 365, Y = 350, Q = 350 - h, q = 171.4 - h, x1 = X + q, x2 = X + Q, z = (x2 - x1) / 2, yy = Y - 45; o['@'] = move(one(arc(X, Y, Q, 0, 200), arc(X, Y, Q, 190, 300), ring(X, Y, q), up(x1, yy, Y), up(x2, yy, Y), arc((x1 + x2) / 2, yy, z, 180, 360)), 20, 0); }
  { const C = his('C'), l = C.bounds.left; o['€'] = move(one(C, line(l - 50, 420, l + 330, 420), line(l - 50, 280, l + 330, 280)), 40, 0); }
  const e = his('e2'), join = a => one(a, move(e, a.bounds.right - t - e.bounds.left, 0)); o['æ'] = join(his('a2')); o['œ'] = join(his('o2'));
  { const a = his('A').bounds, ax = (a.left + a.right) / 2, x = ax + 115, wide = thin ? 37.6 : 112.5, sl = (ax - a.left) / 707.2, y = 196; // the left leg of his A with its dot, and his E with its dot
    o['Æ'] = one(poly([a.left, 0], [a.left + wide, 0], [a.left + wide + sl * 700, 700], [a.left + sl * 700, 700]), box(a.left + sl * 700, 700 - t, x + 400, 700), box(x, 0, x + t, 700), box(x, 0, x + 400, t), dot(x + t + 125, 337.5), dot((a.left + wide + sl * y + x) / 2, y)); }
  { const O = his('O'), cx = (O.bounds.left + O.bounds.right) / 2, r = O.bounds.right; o['Œ'] = one(O, box(cx, 700 - t, r + 250, 700), box(cx, 0, r + 250, t), dot(r + 50 + 75, 350)); }
  { const O = his('O'), c = O.bounds.center, d = (O.bounds.width / 2 - h) * Math.SQRT1_2; o['Ø'] = one(O, line(c.x - d, c.y - d, c.x + d, c.y + d)); const s = his('o'), g = s.bounds.center, f = (237.5 - h) * Math.SQRT1_2; o['ø'] = one(s, line(g.x - f, g.y - f, g.x + f, g.y + f)); }
  { const q = (TOP - 350) / 2, x = 76 + h, c = x + q, w = c - 22; o['ß'] = one(up(x, 0, TOP - q), arc(c, TOP - q, q, -90, 180), box(w, 350 - h, c + 1, 350 + h), arc(c, 350 - (350 - h) / 2, (350 - h) / 2, -90, 90), box(w, 0, c + 1, t)); }
  const m = {};
  const low = c => { const g = his(c), b = g.bounds; return move(g, -b.center.x, -b.top); }; m['\u0301'] = low('´'); m['\u0300'] = low('`'); m['\u0303'] = low('~');
  { const X = 165, Y = 72, v = t * Math.hypot(X, Y) / X; m['\u0302'] = poly([-X, 0], [-X, v], [0, Y + v], [X, v], [X, 0], [0, Y]); } // his ´ and ` one after the other, half as long and about as steep as the long stroke of his ~, or it reads as a bar
  m['\u0308'] = one(dot(-105, D), dot(105, D)); { const q = thin ? 90 : 107; m['\u030A'] = less(disc(0, q, q), disc(0, q, thin ? q - t : 32)); } { const c = his(',').bounds; m['\u0327'] = box(-h, c.top, h, 0); } // the part of his comma under the line; under his other C the same post stands
  return { o, m };
}

// ---- the accents of the other 18 styles ----
// size: a smaller ~ for narrow letters. t: the stroke of an accent, from the stem or the dash of the style. e: its ends, flat or round. bend: the tilde is a wave or has corners. ring: the ring of å.
const OTHERS = {
  pen: { t: 62 }, roman: { t: 58 }, circle: { t: 66 }, roadsign: { t: 78, bend: 'zig', ring: 'square' }, screen: { t: 78, bend: 'zig', ring: 'square' }, compass: { t: 84 }, gothic: { t: 58, thin: 34, bend: 'zig', ring: 'kite' }, melted: { t: 96, e: 'round' }, slit: { t: 100, bend: 'zig', ring: 'square' },
  track: { t: 51.1 }, bell: { t: 20.8 }, vowels: { t: 22.7 }, misfits: { t: 58.6 }, halves: { t: 58 }, rings: { t: 62, size: 0.72 }, gone: { t: 88 }, kites: { t: 42, bend: 'zig', ring: 'kite' }, maze: { t: 64, bend: 'zig', ring: 'square' },
};
function others({ t, e = 'flat', bend = 'wave', ring = 'round', size = 1 }, dot) {
  const round = e === 'round', k = pen(t, round), { h, line, slant } = k, m = {}, H = Math.max(140, 1.65 * t + 20), v = t * Math.SQRT2;
  m['\u0301'] = round ? line(-32, h, 32, H - h) : slant(-0.24 * H, 0, 0.24 * H, H); m['\u0300'] = flipX(m['\u0301'], 0);
  m['\u0302'] = round ? one(line(-92, h, 0, H - h + 8), line(92, h, 0, H - h + 8)) : poly([-H, 0], [v - H, 0], [0, H - v], [H - v, 0], [H, 0], [0, H]);
  if (bend === 'zig') { const X = 72 + 0.55 * t, Y = 26 + 0.12 * t, z = 38 + 0.2 * t, w = 0.62 * t; m['\u0303'] = poly([-X, -Y - w + 20], [-z, Y - w + 20], [z, -Y - w], [X, Y - w], [X, Y + w - 20], [z, -Y + w - 20], [-z, Y + w], [-X, -Y + w]); } else m['\u0303'] = WAVE(k, size * (62 + 0.32 * t));
  const b = m['\u0303'].bounds; m['\u0303'] = move(m['\u0303'], 0, -b.top);
  const point = path(dot), w = point.bounds, at = Math.max(w.width / 2 + 0.17 * w.width + 8, 62); m['\u0308'] = one(...[-at, at].map(x => move(point, x - w.center.x, -w.top)));
  const u = ring === 'round' ? t : 0.8 * t, q = Math.max(66, 32 + u), i = q - u; m['\u030A'] = ring === 'round' ? less(disc(0, q, q), disc(0, q, i)) : ring === 'square' ? less(box(-q, 0, q, 2 * q), box(-i, q - i, i, q + i)) : less(poly([-q * 1.15, q * 1.15], [0, 0], [q * 1.15, q * 1.15], [0, 2.3 * q]), poly([-(q * 1.15 - 0.8 * v), q * 1.15], [0, 0.8 * v], [q * 1.15 - 0.8 * v, q * 1.15], [0, 2.3 * q - 0.8 * v]));
  m['\u0327'] = round ? line(0, 0, 0, -125 + h, 'fr') : box(-h, -110 - 0.1 * t, h, 0);
  return m;
}

// ---- to data ----
/** The path as text, without points that change nothing. */
function text(item) {
  const kids = (item.children ? [...item.children] : [item]).map(c => c.clone({ insert: false })).filter(c => Math.abs(c.area) > 4), n = v => String(Math.round(v * 10) / 10 + 0);
  return kids.map(c => {
    for (let i = 0; i < c.segments.length && c.segments.length > 3;) { const s = c.segments[i], p = s.previous, q = s.next; if (s.point.getDistance(p.point) < 0.15) { p.handleOut = s.handleOut; s.remove(); continue; } const flat = !s.hasHandles() && p.handleOut.isZero() && q.handleIn.isZero(), a = s.point.subtract(p.point), b = q.point.subtract(s.point); if (flat && Math.abs(a.x * b.y - a.y * b.x) < 0.02 * a.length * b.length ** 0 * 5 && a.dot(b) > 0) { s.remove(); continue; } i++; }
    const S = c.segments; let d = `M${n(S[0].point.x)} ${n(S[0].point.y)}`; for (let i = 1; i <= S.length; i++) { const p = S[i - 1], q = S[i % S.length]; if (p.handleOut.isZero() && q.handleIn.isZero()) { if (i < S.length) d += `L${n(q.point.x)} ${n(q.point.y)}`; } else d += `C${n(p.point.x + p.handleOut.x)} ${n(p.point.y + p.handleOut.y)} ${n(q.point.x + q.handleIn.x)} ${n(q.point.y + q.handleIn.y)} ${n(q.point.x)} ${n(q.point.y)}`; } return d + 'Z';
  }).join('');
}

/** The white at the left and at the right of a sign. A joined letter has the one of its two letters. */
const SIDE = { creatrio: { all: 48, stem: 62, 'ß': [77.8, 48], _: 0, æ: [15, 15], œ: [42, 15], Æ: [55, 20], Œ: [58, 20], ø: [25, 25], Ø: [30, 30], $: 48, '€': [18, 20] }, cassiopeia: { all: 40, stem: 60, 'ß': [76, 25], _: 0, æ: [18, 18], œ: [18, 18], Æ: [15, 15], Œ: [15, 15], ø: [18, 18], Ø: [15, 15], '€': [12, 15], '&': 30 } };
const LIKE = { '¡': '!', '¿': '?', '\u2018': ',', '\u2019': ',', "'": ',', '\u201C': '"', '\u201D': '"' }; // these have the advance of a sign of his
const STEMS = `!¡'"|[](){}`;
export const MARKS = ['\u0300', '\u0301', '\u0302', '\u0303', '\u0308', '\u030A', '\u0327'];
export function made() {
  const out = {}, num = v => Math.round(v * 10) / 10, mark = v => [num(v.bounds.width), text(v)];
  for (const style of ['creatrio', 'cassiopeia']) {
    const F = style === 'creatrio' ? [creatrio()] : [cassiopeia('Black', 100), cassiopeia('Hairline', 27.8)], side = SIDE[style]; out[style] = {};
    for (const c of Object.keys(F[0].o)) { if (c === '0' && style === 'creatrio') { out[style][c] = [[HIS.creatrio.Regular.O.adv, text(F[0].o[c])]]; continue; } if (style === 'cassiopeia' && HIS.cassiopeia.Black[LIKE[c] ?? c] && !/\d/.test(c)) { const like = LIKE[c] ?? c; out[style][c] = F.map(({ o }, i) => { const from = HIS.cassiopeia[i ? 'Hairline' : 'Black'][like]; return [from.adv, like === c && !'"~'.includes(c) ? from.d : text(o[c])]; }); continue; } const own = side[c] ?? (STEMS.includes(c) ? side.stem : side.all), [l, r] = Array.isArray(own) ? own : [own, own]; out[style][c] = F.map(({ o }) => { const b = o[c].bounds; return [num(b.width + l + r), text(move(o[c], l - b.left, 0))]; }); }
    for (const c of MARKS) out[style][c] = F.map(({ m }) => mark(m[c]));
  }
  for (const [style, how] of Object.entries(OTHERS)) { const M = read(`../../src/engine/shapes/${style}.json`)['.'].map(([, dot], i) => others({ ...how, t: i ? how.thin : how.t }, dot)); out[style] = Object.fromEntries(MARKS.map(c => [c, M.map(m => mark(m[c]))])); }
  return out;
}
const file = style => new URL(`../../src/engine/shapes/${style}.json`, HERE), row = ([c, forms]) => `${JSON.stringify(c).replace(/[\u0300-\u036f]/g, v => '\\u' + v.charCodeAt(0).toString(16).padStart(4, '0'))}: [${forms.map(([adv, d]) => `[${adv}, ${JSON.stringify(d)}]`).join(', ')}]`;
if (process.argv[1] === new URL(import.meta.url).pathname) for (const [style, signs] of Object.entries(made())) { // the rows that are there and not made here stay as they are, letter for letter
  const old = readFileSync(file(style), 'utf8').trim().replace(/^\{\s*/, '').replace(/\s*\}$/, '').split(/,?\n/).filter(l => !(JSON.parse(`{${l}}`) && Object.keys(JSON.parse(`{${l}}`))[0] in signs));
  writeFileSync(file(style), `{\n${[...old, ...Object.entries(signs).map(row)].join(',\n')}\n}\n`);
}
