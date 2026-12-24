/* The Variant Room — rules core.
   Plain script, no build step. Exposes window.Engine (or module.exports in node). */
(function (root) {
  'use strict';

  var FILES = 'abcdefgh';
  var KNIGHT_D = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var BISHOP_D = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var ROOK_D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var KING_D = BISHOP_D.concat(ROOK_D);

  function colorOf(p) { return p ? (p === p.toUpperCase() ? 'w' : 'b') : null; }
  function typeOf(p) { return p ? p.toUpperCase() : null; }
  function other(c) { return c === 'w' ? 'b' : 'w'; }
  function fileOf(s) { return s & 7; }
  function rankOf(s) { return s >> 3; }
  function idx(f, r) { return r * 8 + f; }
  function inB(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }
  function sqName(s) { return FILES[s & 7] + ((s >> 3) + 1); }
  function sqFromName(n) { return idx(FILES.indexOf(n[0]), parseInt(n[1], 10) - 1); }
  function rankChar(r) { return r === 0 ? 'w' : 'b'; }

  /* ---------------- positions ---------------- */

  function emptyBoard() { return new Array(64).fill(null); }

  function parseFEN(fen) {
    var board = emptyBoard();
    var parts = fen.split(' ');
    var rows = parts[0].split('/');
    for (var i = 0; i < 8; i++) {
      var r = 7 - i, f = 0, row = rows[i];
      for (var j = 0; j < row.length; j++) {
        var ch = row[j];
        if (ch >= '1' && ch <= '8') f += parseInt(ch, 10);
        else { board[idx(f, r)] = ch; f++; }
      }
    }
    return { board: board, turn: parts[1] === 'b' ? 'b' : 'w' };
  }

  var STANDARD_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';
  var HORDE_FEN = 'rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w';
  var RACING_FEN = '8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w';

  function standardArmy(board, side, rank) {
    var order = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (var f = 0; f < 8; f++) {
      var p = order[f];
      board[idx(f, rank)] = side === 'w' ? p : p.toLowerCase();
      var pr = side === 'w' ? rank + 1 : rank - 1;
      board[idx(f, pr)] = side === 'w' ? 'P' : 'p';
    }
  }

  function random960BackRank() {
    var rank = new Array(8).fill(null);
    var lights = [1, 3, 5, 7], darks = [0, 2, 4, 6];
    rank[lights[Math.floor(Math.random() * 4)]] = 'B';
    rank[darks[Math.floor(Math.random() * 4)]] = 'B';
    var free = [];
    for (var i = 0; i < 8; i++) if (!rank[i]) free.push(i);
    rank[free.splice(Math.floor(Math.random() * free.length), 1)[0]] = 'Q';
    for (var k = 0; k < 2; k++) {
      rank[free.splice(Math.floor(Math.random() * free.length), 1)[0]] = 'N';
    }
    rank[free[0]] = 'R'; rank[free[1]] = 'K'; rank[free[2]] = 'R';
    return rank;
  }

  /* ---------------- attacks ---------------- */

  function isAttacked(board, s, by) {
    var f = fileOf(s), r = rankOf(s), i, af, ar, p;
    // pawns: a white pawn attacks upward, so it sits one rank below the target
    var pdir = by === 'w' ? -1 : 1;
    for (i = -1; i <= 1; i += 2) {
      af = f + i; ar = r + pdir;
      if (inB(af, ar)) {
        p = board[idx(af, ar)];
        if (p && colorOf(p) === by && typeOf(p) === 'P') return true;
      }
    }
    for (i = 0; i < KNIGHT_D.length; i++) {
      af = f + KNIGHT_D[i][0]; ar = r + KNIGHT_D[i][1];
      if (inB(af, ar)) { p = board[idx(af, ar)]; if (p && colorOf(p) === by && typeOf(p) === 'N') return true; }
    }
    for (i = 0; i < KING_D.length; i++) {
      af = f + KING_D[i][0]; ar = r + KING_D[i][1];
      if (inB(af, ar)) { p = board[idx(af, ar)]; if (p && colorOf(p) === by && typeOf(p) === 'K') return true; }
    }
    for (i = 0; i < BISHOP_D.length; i++) {
      af = f + BISHOP_D[i][0]; ar = r + BISHOP_D[i][1];
      while (inB(af, ar)) {
        p = board[idx(af, ar)];
        if (p) { if (colorOf(p) === by && (typeOf(p) === 'B' || typeOf(p) === 'Q')) return true; break; }
        af += BISHOP_D[i][0]; ar += BISHOP_D[i][1];
      }
    }
    for (i = 0; i < ROOK_D.length; i++) {
      af = f + ROOK_D[i][0]; ar = r + ROOK_D[i][1];
      while (inB(af, ar)) {
        p = board[idx(af, ar)];
        if (p) { if (colorOf(p) === by && (typeOf(p) === 'R' || typeOf(p) === 'Q')) return true; break; }
        af += ROOK_D[i][0]; ar += ROOK_D[i][1];
      }
    }
    return false;
  }

  function findKing(board, side) {
    var k = side === 'w' ? 'K' : 'k';
    for (var s = 0; s < 64; s++) if (board[s] === k) return s;
    return -1;
  }

  /* ---------------- move generation ---------------- */

  // All pseudo-legal moves for the piece standing on square s.
  function movesFrom(g, s, side) {
    var board = g.board, p = board[s];
    if (!p || colorOf(p) !== side) return [];
    var t = typeOf(p), out = [], f = fileOf(s), r = rankOf(s), i, af, ar, q, d;

    if (t === 'P') {
      var dir = side === 'w' ? 1 : -1;
      var startRank = side === 'w' ? 1 : 6;
      var promoRank = side === 'w' ? 7 : 0;
      // horde: white pawns may double-step from the first rank too
      var doubleOK = (r === startRank) || (g.variant === 'horde' && side === 'w' && r === 0);
      var r1 = r + dir;
      if (inB(f, r1) && !board[idx(f, r1)]) {
        pawnPush(out, s, idx(f, r1), side, r1 === promoRank);
        if (doubleOK && !board[idx(f, r + 2 * dir)]) {
          out.push({ from: s, to: idx(f, r + 2 * dir), flags: 'double' });
        }
      }
      for (i = -1; i <= 1; i += 2) {
        af = f + i; ar = r1;
        if (!inB(af, ar)) continue;
        q = idx(af, ar);
        d = board[q];
        if (d && colorOf(d) !== side) pawnPush(out, s, q, side, ar === promoRank);
        else if (!d && g.ep === q) out.push({ from: s, to: q, flags: 'ep' });
      }
      return out;
    }

    if (t === 'N' || t === 'K') {
      var dirs = t === 'N' ? KNIGHT_D : KING_D;
      for (i = 0; i < dirs.length; i++) {
        af = f + dirs[i][0]; ar = r + dirs[i][1];
        if (!inB(af, ar)) continue;
        q = idx(af, ar); d = board[q];
        if (d && colorOf(d) === side) continue;
        if (d && t === 'K' && RULES[g.variant].atomic) continue; // king may not capture in atomic
        out.push({ from: s, to: q, flags: '', cap: d || null });
      }
      return out;
    }

    var rays = t === 'B' ? BISHOP_D : t === 'R' ? ROOK_D : BISHOP_D.concat(ROOK_D);
    for (i = 0; i < rays.length; i++) {
      af = f + rays[i][0]; ar = r + rays[i][1];
      while (inB(af, ar)) {
        q = idx(af, ar); d = board[q];
        if (d) {
          if (colorOf(d) !== side) out.push({ from: s, to: q, flags: '', cap: d });
          break;
        }
        out.push({ from: s, to: q, flags: '' });
        af += rays[i][0]; ar += rays[i][1];
      }
    }
    return out;
  }

  function pawnPush(out, from, to, side, promo) {
    if (!promo) { out.push({ from: from, to: to, flags: '' }); return; }
    var opts = ['Q', 'R', 'B', 'N'];
    for (var i = 0; i < opts.length; i++) {
      out.push({ from: from, to: to, flags: 'promo', promo: side === 'w' ? opts[i] : opts[i].toLowerCase() });
    }
  }

  function genCastles(g, side, out) {
    var R = RULES[g.variant];
    if (!R.castling) return;
    var r = side === 'w' ? 0 : 7;
    var ks = g.kingStart[side];
    if (ks < 0 || ks === null) return;
    var king = g.board[ks];
    if (!king || typeOf(king) !== 'K' || colorOf(king) !== side) return;
    var kf = fileOf(ks);
    var wings = ['k', 'q'];
    for (var w = 0; w < wings.length; w++) {
      var wing = wings[w];
      var rookSq = g.castle[side][wing];
      if (rookSq < 0) continue;
      var rook = g.board[rookSq];
      if (!rook || typeOf(rook) !== 'R' || colorOf(rook) !== side) continue;
      var kToF = wing === 'k' ? 6 : 2;
      var rToF = wing === 'k' ? 5 : 3;
      var rFile = fileOf(rookSq);
      var ok = true, f, s, b2;
      // squares between the king's start and end, and between the rook's start and end,
      // must be empty except for the king and the castling rook themselves
      for (f = Math.min(kf, kToF); f <= Math.max(kf, kToF) && ok; f++) {
        s = idx(f, r);
        if (s === ks || s === rookSq) continue;
        if (g.board[s]) ok = false;
      }
      for (f = Math.min(rFile, rToF); f <= Math.max(rFile, rToF) && ok; f++) {
        s = idx(f, r);
        if (s === ks || s === rookSq) continue;
        if (g.board[s]) ok = false;
      }
      // the king may not start, pass through, or land on an attacked square
      for (f = Math.min(kf, kToF); f <= Math.max(kf, kToF) && ok; f++) {
        s = idx(f, r);
        b2 = g.board.slice();
        b2[ks] = null; b2[rookSq] = null;
        if (isAttacked(b2, s, other(side))) ok = false;
      }
      if (ok) out.push({ from: ks, to: idx(kToF, r), flags: 'castle', rookFrom: rookSq, rookTo: idx(rToF, r) });
    }
  }

  function genDrops(g, side, out) {
    if (!RULES[g.variant].drops) return;
    var pocket = g.pockets[side];
    var types = ['q', 'r', 'b', 'n', 'p'];
    for (var i = 0; i < types.length; i++) {
      var t = types[i];
      if (!pocket[t]) continue;
      for (var s = 0; s < 64; s++) {
        if (g.board[s]) continue;
        if (t === 'p' && (rankOf(s) === 0 || rankOf(s) === 7)) continue;
        out.push({ drop: t, to: s, flags: 'drop' });
      }
    }
  }

  function genPseudo(g, side) {
    if (g.variant === 'knightrace') return knightRaceMoves(g);
    var out = [];
    for (var s = 0; s < 64; s++) {
      var p = g.board[s];
      if (!p || colorOf(p) !== side) continue;
      var ms = movesFrom(g, s, side);
      for (var i = 0; i < ms.length; i++) out.push(ms[i]);
    }
    genCastles(g, side, out);
    genDrops(g, side, out);
    return out;
  }

  /* ---------------- state snapshots ---------------- */

  function snapshot(g) {
    return {
      board: g.board.slice(),
      turn: g.turn,
      ep: g.ep,
      half: g.half,
      full: g.full,
      castle: { w: { k: g.castle.w.k, q: g.castle.w.q }, b: { k: g.castle.b.k, q: g.castle.b.q } },
      pockets: { w: Object.assign({}, g.pockets.w), b: Object.assign({}, g.pockets.b) },
      checks: { w: g.checks.w, b: g.checks.b },
      promoted: new Set(g.promoted),
      visited: { w: new Set(g.visited.w), b: new Set(g.visited.b) },
      knightPos: { w: g.knightPos.w, b: g.knightPos.b },
      result: g.result,
      ply: g.ply
    };
  }

  function restore(g, s) {
    g.board = s.board;
    g.turn = s.turn;
    g.ep = s.ep;
    g.half = s.half;
    g.full = s.full;
    g.castle = s.castle;
    g.pockets = s.pockets;
    g.checks = s.checks;
    g.promoted = s.promoted;
    g.visited = s.visited;
    g.knightPos = s.knightPos;
    g.result = s.result;
    g.ply = s.ply;
  }

  /* ---------------- applying a move ---------------- */

  function explode(g, center) {
    var f = fileOf(center), r = rankOf(center), df, dr, s, p;
    for (df = -1; df <= 1; df++) {
      for (dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        if (!inB(f + df, r + dr)) continue;
        s = idx(f + df, r + dr);
        p = g.board[s];
        if (!p) continue;
        if (typeOf(p) === 'P') continue; // pawns survive an explosion
        g.board[s] = null;
        g.promoted.delete(s);
      }
    }
    g.board[center] = null; // the capturing piece is destroyed too
    g.promoted.delete(center);
  }

  function apply(g, m) {
    var side = g.turn, opp = other(side), R = RULES[g.variant];
    g.ply++;

    if (m.drop) {
      g.pockets[side][m.drop]--;
      g.board[m.to] = side === 'w' ? m.drop.toUpperCase() : m.drop.toLowerCase();
      g.half = 0;
      g.ep = -1;
    } else {
      var piece = g.board[m.from];
      var t = typeOf(piece);
      var cap = null, capSq = -1, capPromoted = false;

      if (m.flags === 'ep') {
        capSq = m.to + (side === 'w' ? -8 : 8);
        cap = g.board[capSq];
        capPromoted = g.promoted.has(capSq);
        g.board[capSq] = null; g.promoted.delete(capSq);
      } else if (g.board[m.to]) {
        capSq = m.to; cap = g.board[m.to]; capPromoted = g.promoted.has(m.to);
      }

      g.board[m.from] = null; g.promoted.delete(m.from);
      if (m.flags === 'promo') {
        g.board[m.to] = side === 'w' ? m.promo.toUpperCase() : m.promo.toLowerCase();
        g.promoted.add(m.to);
      } else {
        g.board[m.to] = piece;
      }

      if (m.flags === 'castle') {
        // 960: the king or rook may already stand on the other's destination,
        // so clear both squares before placing either piece
        g.board[m.rookFrom] = null;
        g.board[m.to] = null;
        g.board[m.to] = side === 'w' ? 'K' : 'k';
        g.board[m.rookTo] = side === 'w' ? 'R' : 'r';
      }

      if (cap && R.drops && typeOf(cap) !== 'K') {
        var pt = capPromoted ? 'p' : typeOf(cap).toLowerCase();
        g.pockets[side][pt] = (g.pockets[side][pt] || 0) + 1;
      }

      if (cap && R.atomic) explode(g, m.to);

      // castling rights
      if (t === 'K') { g.castle[side].k = -1; g.castle[side].q = -1; }
      if (t === 'R') {
        if (m.from === g.castle[side].k) g.castle[side].k = -1;
        if (m.from === g.castle[side].q) g.castle[side].q = -1;
      }
      if (cap && typeOf(cap) === 'R') {
        if (capSq === g.castle[opp].k) g.castle[opp].k = -1;
        if (capSq === g.castle[opp].q) g.castle[opp].q = -1;
      }

      g.half = (t === 'P' || cap) ? 0 : g.half + 1;

      g.ep = -1;
      if (m.flags === 'double') {
        var skip = (g.variant === 'horde' && side === 'w' && rankOf(m.from) === 0);
        if (!skip) g.ep = (m.from + m.to) / 2;
      }

      if (g.variant === 'knightrace') {
        g.knightPos[side] = m.to;
        g.visited[side].add(m.to);
      }

      if (g.variant === 'threecheck') {
        var ok = findKing(g.board, opp);
        if (ok >= 0 && isAttacked(g.board, ok, side)) g.checks[side]++;
      }
    }

    g.turn = opp;
    if (side === 'b') g.full++;
    g.lastMove = m;
  }

  function knightRaceMoves(g) {
    var side = g.turn, from = g.knightPos[side], out = [];
    var f = fileOf(from), r = rankOf(from);
    for (var i = 0; i < KNIGHT_D.length; i++) {
      var af = f + KNIGHT_D[i][0], ar = r + KNIGHT_D[i][1];
      if (!inB(af, ar)) continue;
      var s = idx(af, ar);
      if (g.visited[side].has(s)) continue;
      if (s === g.knightPos[other(side)]) continue;
      out.push({ from: from, to: s, flags: '' });
    }
    return out;
  }

  /* ---------------- legality ---------------- */

  function isCapture(g, m) {
    if (m.drop) return false;
    if (m.flags === 'ep') return true;
    return !!g.board[m.to] || !!m.cap;
  }

  function atomicSafe(g, side) {
    if (findKing(g.board, side) < 0) return false;
    var opp = other(side);
    var pseudo = genPseudo(g, opp);
    for (var i = 0; i < pseudo.length; i++) {
      var m = pseudo[i];
      if (!(m.cap || m.flags === 'ep')) continue;
      var s = snapshot(g);
      g.turn = opp;
      apply(g, m);
      var alive = findKing(g.board, side) >= 0;
      restore(g, s);
      if (!alive) return false;
    }
    return true;
  }

  function defaultLegal(g, m) {
    var side = g.turn, R = RULES[g.variant];
    var s = snapshot(g);
    apply(g, m);
    var k = findKing(g.board, side), ok;
    if (R.atomic) ok = atomicSafe(g, side);
    else if (k < 0) ok = true;             // horde: white has no king
    else ok = !isAttacked(g.board, k, other(side));
    restore(g, s);
    return ok;
  }

  function racingLegal(g, m) {
    var s = snapshot(g);
    apply(g, m);
    var kw = findKing(g.board, 'w'), kb = findKing(g.board, 'b');
    var ok = kw >= 0 && kb >= 0 && !isAttacked(g.board, kw, 'b') && !isAttacked(g.board, kb, 'w');
    restore(g, s);
    return ok;
  }

  function legalMoves(g) {
    if (g.result) return [];
    var R = RULES[g.variant];
    var pseudo = genPseudo(g, g.turn);
    var out = [];
    for (var i = 0; i < pseudo.length; i++) {
      var m = pseudo[i];
      if (R.legal) { if (R.legal(g, m)) out.push(m); }
      else if (defaultLegal(g, m)) out.push(m);
    }
    if (R.captureMandatory) {
      var caps = [];
      for (var j = 0; j < out.length; j++) if (isCapture(g, out[j])) caps.push(out[j]);
      if (caps.length) return caps;
    }
    return out;
  }

  /* ---------------- results ---------------- */

  function countColor(board, side) {
    var n = 0;
    for (var s = 0; s < 64; s++) if (board[s] && colorOf(board[s]) === side) n++;
    return n;
  }

  function bareKings(board) {
    for (var s = 0; s < 64; s++) {
      var p = board[s];
      if (p && typeOf(p) !== 'K') return false;
    }
    return true;
  }

  function standardResult(g) {
    if (!legalMoves(g).length) {
      var k = findKing(g.board, g.turn);
      if (k >= 0 && isAttacked(g.board, k, other(g.turn))) {
        return { winner: other(g.turn), reason: 'checkmate' };
      }
      return { winner: null, reason: 'stalemate' };
    }
    if (g.half >= 100) return { winner: null, reason: 'fifty-move rule' };
    if (bareKings(g.board)) return { winner: null, reason: 'bare kings' };
    return null;
  }

  function kothResult(g) {
    var center = [sqFromName('d4'), sqFromName('e4'), sqFromName('d5'), sqFromName('e5')];
    for (var i = 0; i < 4; i++) {
      var p = g.board[center[i]];
      if (p && typeOf(p) === 'K') return { winner: colorOf(p), reason: 'king on the hill' };
    }
    return null;
  }

  function threeCheckResult(g) {
    if (g.checks.w >= 3) return { winner: 'w', reason: 'three checks given' };
    if (g.checks.b >= 3) return { winner: 'b', reason: 'three checks given' };
    return null;
  }

  function antichessResult(g) {
    if (countColor(g.board, g.turn) === 0) return { winner: g.turn, reason: 'no pieces left' };
    if (!legalMoves(g).length) return { winner: g.turn, reason: 'no legal move' };
    return null;
  }

  function hordeResult(g) {
    if (countColor(g.board, 'w') === 0) return { winner: 'b', reason: 'the horde is wiped out' };
    if (!legalMoves(g).length) {
      if (g.turn === 'b') return { winner: 'w', reason: 'black has no legal move' };
      return { winner: 'b', reason: 'the horde is stuck' };
    }
    return null;
  }

  function racingResult(g) {
    var kw = findKing(g.board, 'w'), kb = findKing(g.board, 'b');
    if (kw >= 0 && rankOf(kw) === 7) {
      var moves = legalMoves(g), s, b, i;
      for (i = 0; i < moves.length; i++) {
        s = snapshot(g);
        apply(g, moves[i]);
        b = findKing(g.board, 'b');
        var reaches = b >= 0 && rankOf(b) === 0;
        restore(g, s);
        if (reaches) return { winner: null, reason: 'both kings crossed' };
      }
      return { winner: 'w', reason: 'white king crossed' };
    }
    if (kb >= 0 && rankOf(kb) === 0) return { winner: 'b', reason: 'black king crossed' };
    if (!legalMoves(g).length) return { winner: other(g.turn), reason: 'no legal move' };
    return null;
  }

  function atomicResult(g) {
    if (findKing(g.board, 'w') < 0) return { winner: 'b', reason: 'white king blown up' };
    if (findKing(g.board, 'b') < 0) return { winner: 'w', reason: 'black king blown up' };
    if (!legalMoves(g).length) return { winner: other(g.turn), reason: 'no legal move' };
    return null;
  }

  function knightRaceResult(g) {
    if (g.visited.w.size >= 64) return { winner: 'w', reason: 'full tour' };
    if (g.visited.b.size >= 64) return { winner: 'b', reason: 'full tour' };
    if (!legalMoves(g).length) return { winner: other(g.turn), reason: 'stuck' };
    return null;
  }

  var RULES = {
    standard: { castling: true, ep: true },
    chess960: { castling: true, ep: true },
    kingofthehill: { castling: true, ep: true, result: kothResult },
    threecheck: { castling: true, ep: true, result: threeCheckResult },
    antichess: { castling: true, ep: true, legal: function () { return true; }, captureMandatory: true, result: antichessResult, fallthrough: false },
    horde: { castling: true, ep: true, result: hordeResult, fallthrough: false },
    racingkings: { castling: false, ep: false, legal: racingLegal, result: racingResult, fallthrough: false },
    atomic: { castling: true, ep: true, atomic: true, result: atomicResult, fallthrough: false },
    crazyhouse: { castling: true, ep: true, drops: true },
    fog: { castling: true, ep: true },
    knightrace: { castling: false, ep: false, result: knightRaceResult, fallthrough: false }
  };

  function computeResult(g) {
    var R = RULES[g.variant];
    var r = R.result ? R.result(g) : null;
    if (r) return r;
    if (R.fallthrough === false) return null;
    return standardResult(g);
  }

  /* ---------------- games ---------------- */

  var VARIANTS = ['knightrace', 'chess960', 'kingofthehill', 'threecheck', 'antichess',
    'horde', 'racingkings', 'atomic', 'crazyhouse', 'fog'];

  function newGame(variant, opts) {
    if (!RULES[variant]) throw new Error('unknown variant: ' + variant);
    opts = opts || {};
    var g = {
      variant: variant,
      board: emptyBoard(),
      turn: 'w',
      ep: -1,
      half: 0,
      full: 1,
      ply: 0,
      castle: { w: { k: -1, q: -1 }, b: { k: -1, q: -1 } },
      kingStart: { w: -1, b: -1 },
      pockets: { w: {}, b: {} },
      checks: { w: 0, b: 0 },
      promoted: new Set(),
      visited: { w: new Set(), b: new Set() },
      knightPos: { w: -1, b: -1 },
      result: null,
      moves: [],
      history: [],
      lastMove: null,
      startFEN: ''
    };
    var f;

    if (variant === 'chess960') {
      var rank = random960BackRank();
      for (f = 0; f < 8; f++) {
        g.board[idx(f, 0)] = rank[f];
        g.board[idx(f, 1)] = 'P';
        g.board[idx(f, 7)] = rank[f].toLowerCase();
        g.board[idx(f, 6)] = 'p';
      }
      var kf = rank.indexOf('K');
      var rFiles = [];
      for (f = 0; f < 8; f++) if (rank[f] === 'R') rFiles.push(f);
      g.kingStart = { w: idx(kf, 0), b: idx(kf, 7) };
      g.castle = {
        w: { q: idx(rFiles[0], 0), k: idx(rFiles[rFiles.length - 1], 0) },
        b: { q: idx(rFiles[0], 7), k: idx(rFiles[rFiles.length - 1], 7) }
      };
      g.startFEN = '960:' + rank.join('');
    } else if (variant === 'horde') {
      g.board = parseFEN(HORDE_FEN).board;
      g.castle = { w: { k: -1, q: -1 }, b: { k: idx(7, 7), q: idx(0, 7) } };
      g.kingStart = { w: -1, b: idx(4, 7) };
      g.startFEN = HORDE_FEN;
    } else if (variant === 'racingkings') {
      g.board = parseFEN(RACING_FEN).board;
      g.startFEN = RACING_FEN;
    } else if (variant === 'knightrace') {
      g.board[0] = 'N';
      g.board[63] = 'n';
      g.knightPos = { w: 0, b: 63 };
      g.visited = { w: new Set([0]), b: new Set([63]) };
      g.startFEN = 'knightrace';
    } else {
      g.board = parseFEN(STANDARD_FEN).board;
      g.castle = { w: { k: idx(7, 0), q: idx(0, 0) }, b: { k: idx(7, 7), q: idx(0, 7) } };
      g.kingStart = { w: idx(4, 0), b: idx(4, 7) };
      g.startFEN = STANDARD_FEN;
    }
    return g;
  }

  function notation(g, m) {
    if (m.drop) return m.drop.toUpperCase() + '@' + sqName(m.to);
    var p = g.board[m.from], t = typeOf(p), s = '';
    if (m.flags === 'castle') {
      return fileOf(m.to) > fileOf(m.from) ? 'O-O' : 'O-O-O';
    }
    var cap = g.board[m.to] || m.flags === 'ep';
    if (t !== 'P') s += t;
    else if (cap) s += FILES[fileOf(m.from)];
    if (cap) s += 'x';
    s += sqName(m.to);
    if (m.flags === 'promo') s += '=' + m.promo.toUpperCase();
    return s;
  }

  function sameMove(g, want, legal) {
    if (!!want.drop !== !!legal.drop) return false;
    if (legal.drop) return want.drop === legal.drop && want.to === legal.to;
    if (want.from !== legal.from || want.to !== legal.to) return false;
    if (legal.flags === 'promo') return (want.promo || '').toUpperCase() === legal.promo.toUpperCase();
    return true;
  }

  function play(g, want) {
    if (g.result) return { ok: false, error: 'the game is over' };
    var legal = legalMoves(g), found = null;
    for (var i = 0; i < legal.length; i++) if (sameMove(g, want, legal[i])) { found = legal[i]; break; }
    if (!found) return { ok: false, error: 'illegal move' };

    var san = notation(g, found);
    var color = g.turn;
    g.history.push(snapshot(g));
    apply(g, found);
    var res = computeResult(g);
    g.result = res;
    var suffix = '';
    if (res && res.reason === 'checkmate') suffix = '#';
    else {
      var k = findKing(g.board, g.turn);
      if (k >= 0 && isAttacked(g.board, k, other(g.turn))) suffix = '+';
    }
    var entry = { san: san + suffix, color: color, m: found, ply: g.ply };
    g.moves.push(entry);
    return { ok: true, san: san + suffix, result: res, color: color };
  }

  function undo(g) {
    if (!g.history.length) return false;
    restore(g, g.history.pop());
    g.moves.pop();
    g.result = null;
    g.lastMove = g.moves.length ? g.moves[g.moves.length - 1].m : null;
    return true;
  }

  function fogVisible(g, side) {
    var vis = new Set();
    for (var s = 0; s < 64; s++) {
      var p = g.board[s];
      if (!p || colorOf(p) !== side) continue;
      vis.add(s);
      var ms = movesFrom(g, s, side);
      for (var i = 0; i < ms.length; i++) vis.add(ms[i].to);
    }
    return vis;
  }

  var Engine = {
    VARIANTS: VARIANTS,
    RULES: RULES,
    newGame: newGame,
    legalMoves: legalMoves,
    genPseudo: genPseudo,
    movesFrom: movesFrom,
    play: play,
    undo: undo,
    computeResult: computeResult,
    fogVisible: fogVisible,
    isAttacked: isAttacked,
    findKing: findKing,
    notation: notation,
    snapshot: snapshot,
    restore: restore,
    apply: apply,
    sqName: sqName,
    sqFromName: sqFromName,
    fileOf: fileOf,
    rankOf: rankOf,
    typeOf: typeOf,
    colorOf: colorOf,
    countColor: countColor
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  root.Engine = Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
