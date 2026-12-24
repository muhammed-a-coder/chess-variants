const E = require('./engine.js');

let fails = 0;
function ok(cond, msg) {
  if (!cond) { fails++; console.log('FAIL  ' + msg); }
  else console.log('ok    ' + msg);
}

/* ---------- perft ---------- */
function perft(g, depth) {
  if (depth === 0) return 1;
  const moves = E.legalMoves(g);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) {
    const s = E.snapshot(g);
    E.apply(g, m);
    n += perft(g, depth - 1);
    E.restore(g, s);
  }
  return n;
}

function fromFEN(fen, castle, kingStart, variant) {
  const g = E.newGame(variant || 'standard');
  const rows = fen.split(' ')[0].split('/');
  g.board = new Array(64).fill(null);
  for (let i = 0; i < 8; i++) {
    let f = 0;
    for (const ch of rows[i]) {
      if (ch >= '1' && ch <= '8') f += +ch;
      else { g.board[(7 - i) * 8 + f] = ch; f++; }
    }
  }
  g.turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  g.ep = -1;
  if (castle) g.castle = castle;
  if (kingStart) g.kingStart = kingStart;
  return g;
}

let g = E.newGame('standard');
ok(perft(g, 1) === 20, 'perft start depth 1 = 20 (got ' + perft(g, 1) + ')');
ok(perft(g, 2) === 400, 'perft start depth 2 = 400 (got ' + perft(g, 2) + ')');
ok(perft(g, 3) === 8902, 'perft start depth 3 = 8902 (got ' + perft(g, 3) + ')');
const t4 = Date.now();
const p4 = perft(g, 4);
ok(p4 === 197281, 'perft start depth 4 = 197281 (got ' + p4 + ', ' + (Date.now() - t4) + 'ms)');

const kiwi = fromFEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  { w: { k: 7, q: 0 }, b: { k: 63, q: 56 } }, { w: 4, b: 60 });
ok(perft(kiwi, 1) === 48, 'kiwipete depth 1 = 48 (got ' + perft(kiwi, 1) + ')');
ok(perft(kiwi, 2) === 2039, 'kiwipete depth 2 = 2039 (got ' + perft(kiwi, 2) + ')');
ok(perft(kiwi, 3) === 97862, 'kiwipete depth 3 = 97862 (got ' + perft(kiwi, 3) + ')');

// en passant + promotion position (perft "position 3")
const pos3 = fromFEN('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1');
ok(perft(pos3, 1) === 14, 'pos3 depth 1 = 14 (got ' + perft(pos3, 1) + ')');
ok(perft(pos3, 3) === 2812, 'pos3 depth 3 = 2812 (got ' + perft(pos3, 3) + ')');

/* ---------- fool's mate ---------- */
g = E.newGame('standard');
E.play(g, { from: E.sqFromName('f2'), to: E.sqFromName('f3') });
E.play(g, { from: E.sqFromName('e7'), to: E.sqFromName('e5') });
E.play(g, { from: E.sqFromName('g2'), to: E.sqFromName('g4') });
const mate = E.play(g, { from: E.sqFromName('d8'), to: E.sqFromName('h4') });
ok(mate.ok && mate.san === 'Qh4#' && mate.result && mate.result.winner === 'b', "fool's mate ends the game as Qh4# (got " + JSON.stringify(mate) + ')');
ok(E.legalMoves(g).length === 0, 'no moves after checkmate');

/* ---------- stalemate ---------- */
const stale = fromFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } });
ok(E.computeResult(stale) && E.computeResult(stale).winner === null, 'stalemate is a draw');

/* ---------- castling in standard ---------- */
g = fromFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', { w: { k: 7, q: 0 }, b: { k: 63, q: 56 } }, { w: 4, b: 60 });
const castles = E.legalMoves(g).filter(m => m.flags === 'castle');
ok(castles.length === 2, 'both castles available (got ' + castles.length + ')');
E.play(g, { from: 4, to: 6 });
ok(g.board[6] === 'K' && g.board[5] === 'R' && !g.board[4] && !g.board[7], 'kingside castle moves king and rook');

/* ---------- chess960 castling ---------- */
g = E.newGame('chess960');
// force a known 960 layout: R K R on a,b,c files
g.board = new Array(64).fill(null);
['R', 'K', null, null, null, null, null, 'R'].forEach((p, f) => { if (p) g.board[f] = p; });
g.kingStart = { w: 1, b: 63 };
g.castle = { w: { q: 0, k: 7 }, b: { q: -1, k: -1 } };
g.board[63] = 'k';
const c960 = E.legalMoves(g).filter(m => m.flags === 'castle');
ok(c960.length === 2, '960 with R K on b1 and rooks on a1/h1 offers both castles (got ' + c960.length + ')');
const qs = c960.find(m => m.to === 2);
ok(!!qs && qs.rookFrom === 0 && qs.rookTo === 3, '960 queenside: king c1, rook d1');

/* ---------- king of the hill ---------- */
g = fromFEN('7k/8/8/8/4K3/8/8/8 w - - 0 1', { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } }, { w: 4, b: 60 }, 'kingofthehill');
E.play(g, { from: E.sqFromName('e4'), to: E.sqFromName('d4') });
ok(g.result && g.result.winner === 'w' && /hill/.test(g.result.reason), 'king on d4 wins King of the Hill');

/* ---------- three-check ---------- */
g = E.newGame('threecheck');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('e1')] = 'K';
g.board[E.sqFromName('e8')] = 'k';
g.board[E.sqFromName('d1')] = 'Q';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
g.checks = { w: 2, b: 0 };
const chk = E.play(g, { from: E.sqFromName('d1'), to: E.sqFromName('d8') });
ok(chk.ok && chk.san.endsWith('+') && g.result && g.result.winner === 'w', 'third check wins Three-check');

/* ---------- antichess ---------- */
g = E.newGame('antichess');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('a1')] = 'K';
g.board[E.sqFromName('h8')] = 'k';
g.board[E.sqFromName('a2')] = 'R';
g.board[E.sqFromName('a7')] = 'r';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
let am = E.legalMoves(g);
ok(am.length > 0 && am.every(m => !!g.board[m.to]), 'antichess forces captures when one exists (' + am.map(m => E.notation(g, m)).join(' ') + ')');
// with no capture available, quiet moves come back
g = E.newGame('antichess');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('a1')] = 'K';
g.board[E.sqFromName('a2')] = 'R';
g.board[E.sqFromName('h7')] = 'r';
g.board[E.sqFromName('h8')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
ok(E.legalMoves(g).some(m => !g.board[m.to]), 'antichess allows quiet moves when no capture exists');
// king capture allowed
g = E.newGame('antichess');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('a1')] = 'K';
g.board[E.sqFromName('a2')] = 'Q';
g.board[E.sqFromName('b2')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
const kcap = E.play(g, { from: E.sqFromName('a2'), to: E.sqFromName('b2') });
ok(kcap.ok && g.result && g.result.winner === 'b', 'antichess: capturing the king ends the game for the mover\'s opponent');
// losing your last piece wins
g = E.newGame('antichess');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('a1')] = 'K';
g.board[E.sqFromName('b3')] = 'q';
g.board[E.sqFromName('h8')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
g.turn = 'w';
ok(E.computeResult(g) === null, 'antichess: game continues while white still has a piece');
g.turn = 'w';
g.board[E.sqFromName('a1')] = null;
const ares = E.computeResult(g);
ok(ares && ares.winner === 'w', 'antichess: side with no pieces left wins (' + JSON.stringify(ares) + ')');

/* ---------- horde ---------- */
g = E.newGame('horde');
ok(E.countColor(g.board, 'w') === 36, 'horde: 36 white pawns (got ' + E.countColor(g.board, 'w') + ')');
ok(E.findKing(g.board, 'w') === -1, 'horde: white has no king');
g.board[E.sqFromName('a2')] = null; g.board[E.sqFromName('a3')] = null;
const hordeMoves = E.legalMoves(g);
ok(hordeMoves.some(m => m.from === E.sqFromName('a1') && m.to === E.sqFromName('a3')), 'horde: first-rank pawn may double-step');
ok(!hordeMoves.some(m => m.flags === 'castle'), 'horde: white has no king, so no castling');
// black wins by wiping the horde
g = E.newGame('horde');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('h8')] = 'k';
g.board[E.sqFromName('a5')] = 'q';
g.board[E.sqFromName('a4')] = 'P';
g.turn = 'b';
const wipe = E.play(g, { from: E.sqFromName('a5'), to: E.sqFromName('a4') });
ok(wipe.ok && g.result && g.result.winner === 'b', 'horde: capturing the last pawn wins for black');

/* ---------- racing kings ---------- */
g = E.newGame('racingkings');
ok(E.countColor(g.board, 'w') === 8 && E.countColor(g.board, 'b') === 8, 'racing kings: 8 pieces a side');
ok(g.board[E.sqFromName('h2')] === 'K' && g.board[E.sqFromName('a2')] === 'k', 'racing kings: kings on h2 / a2');
ok(E.legalMoves(g).every(m => m.flags !== 'castle'), 'racing kings: no castling');
// giving check is illegal
g = E.newGame('racingkings');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('a1')] = 'K';
g.board[E.sqFromName('a8')] = 'k';
g.board[E.sqFromName('b2')] = 'R';
g.turn = 'w';
const rkMoves = E.legalMoves(g);
ok(!rkMoves.some(m => m.from === E.sqFromName('b2') && m.to === E.sqFromName('b8')), 'racing kings: a rook move giving check is illegal');
// crossing wins
g = E.newGame('racingkings');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('h7')] = 'K';
g.board[E.sqFromName('a3')] = 'k';
E.play(g, { from: E.sqFromName('h7'), to: E.sqFromName('h8') });
ok(g.result && g.result.winner === 'w', 'racing kings: white king on the eighth wins');

/* ---------- atomic ---------- */
g = E.newGame('atomic');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('e1')] = 'K';
g.board[E.sqFromName('e8')] = 'k';
g.board[E.sqFromName('d4')] = 'R';
g.board[E.sqFromName('d5')] = 'p';
g.board[E.sqFromName('c5')] = 'n';
g.board[E.sqFromName('e5')] = 'b';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
E.play(g, { from: E.sqFromName('d4'), to: E.sqFromName('d5') });
ok(!g.board[E.sqFromName('d5')] && !g.board[E.sqFromName('c5')] && !g.board[E.sqFromName('e5')], 'atomic: capture clears the centre and its neighbours');
ok(g.board[E.sqFromName('e1')] === 'K', 'atomic: distant pieces survive');
// king may not capture
g = E.newGame('atomic');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('e1')] = 'K';
g.board[E.sqFromName('e2')] = 'p';
g.board[E.sqFromName('a8')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
ok(!E.legalMoves(g).some(m => m.to === E.sqFromName('e2')), 'atomic: the king may not capture');
// a capture next to the king is illegal (it would blow up your own king)
g = E.newGame('atomic');
g.board = new Array(64).fill(null);
g.board[E.sqFromName('d2')] = 'K';
g.board[E.sqFromName('e2')] = 'R';
g.board[E.sqFromName('e3')] = 'p';
g.board[E.sqFromName('a8')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
ok(!E.legalMoves(g).some(m => m.from === E.sqFromName('e2') && m.to === E.sqFromName('e3')), 'atomic: a capture that would blow up your own king is illegal');

/* ---------- crazyhouse ---------- */
g = E.newGame('crazyhouse');
E.play(g, { from: E.sqFromName('e2'), to: E.sqFromName('e4') });
E.play(g, { from: E.sqFromName('d7'), to: E.sqFromName('d5') });
E.play(g, { from: E.sqFromName('e4'), to: E.sqFromName('d5') });
ok(g.pockets.w.p === 1, 'crazyhouse: a captured pawn lands in the pocket (got ' + JSON.stringify(g.pockets.w) + ')');
E.play(g, { from: E.sqFromName('g8'), to: E.sqFromName('f6') });
const drops = E.legalMoves(g).filter(m => m.drop === 'p');
ok(drops.length === 32 && drops.every(m => !g.board[m.to]), 'crazyhouse: 32 pawn drops onto empty squares (got ' + drops.length + ')');
const dropRes = E.play(g, { from: -1, to: E.sqFromName('e4'), drop: 'p' });
ok(dropRes.ok && g.board[E.sqFromName('e4')] === 'P' && g.pockets.w.p === 0, 'crazyhouse: drop places the piece and empties the pocket');
// no pawn drop on the last rank
g = E.newGame('crazyhouse');
g.pockets.w = { p: 1 };
g.board = new Array(64).fill(null);
g.board[E.sqFromName('e1')] = 'K';
g.board[E.sqFromName('a8')] = 'k';
g.castle = { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } };
ok(!E.legalMoves(g).some(m => m.drop === 'p' && E.rankOf(m.to) === 7), 'crazyhouse: no pawn drops on the eighth rank');

/* ---------- fog ---------- */
g = E.newGame('fog');
const visW = E.fogVisible(g, 'w');
ok(visW.has(E.sqFromName('a1')) && visW.has(E.sqFromName('a3')), 'fog: own piece and its reachable squares are visible');
ok(!visW.has(E.sqFromName('e7')), 'fog: the far side of the board is hidden');

/* ---------- knight race ---------- */
g = E.newGame('knightrace');
ok(E.legalMoves(g).length === 2, 'knight race: two opening moves from a1 (got ' + E.legalMoves(g).length + ')');
E.play(g, { from: E.sqFromName('a1'), to: E.sqFromName('b3') });
ok(g.visited.w.has(E.sqFromName('b3')) && g.visited.w.size === 2, 'knight race: squares are marked visited');
ok(!E.legalMoves(g).some(m => m.to === E.sqFromName('a1')), 'knight race: a knight may not revisit its own square');
// completing the tour wins
g = E.newGame('knightrace');
g.visited.w = new Set(); for (let s = 0; s < 64; s++) g.visited.w.add(s);
g.visited.w.delete(E.sqFromName('b3'));
g.knightPos.w = E.sqFromName('a1');
g.turn = 'w';
const tour = E.play(g, { from: E.sqFromName('a1'), to: E.sqFromName('b3') });
ok(tour.ok && g.result && g.result.winner === 'w', 'knight race: completing all 64 squares wins');

console.log(fails === 0 ? '\nALL CHECKS PASSED' : '\n' + fails + ' FAILURES');
process.exit(fails ? 1 : 0);
