const E = require('./engine.js');

function rnd(n) { return Math.floor(Math.random() * n); }

const stats = {};
for (const v of E.VARIANTS) {
  stats[v] = { games: 0, finished: 0, plies: 0, maxPlies: 0, reasons: {} };
  for (let i = 0; i < 30; i++) {
    const g = E.newGame(v);
    let n = 0;
    while (!g.result && n < 400) {
      const moves = E.legalMoves(g);
      if (!moves.length) break;
      const m = moves[rnd(moves.length)];
      const r = E.play(g, m);
      if (!r.ok) { console.log('BAD MOVE', v, JSON.stringify(m), r.error); process.exit(1); }
      n++;
      // integrity: exactly one king per side where the variant has one
      if (!g.result && v !== 'knightrace' && v !== 'horde' && v !== 'racingkings' && v !== 'antichess') {
        const kw = E.findKing(g.board, 'w'), kb = E.findKing(g.board, 'b');
        if (kw < 0 || kb < 0) { console.log('LOST KING', v, kw, kb); process.exit(1); }
      }
      if (!g.result && v === 'horde' && E.findKing(g.board, 'b') < 0) { console.log('HORDE LOST BLACK KING'); process.exit(1); }
    }
    stats[v].games++;
    stats[v].plies += n;
    stats[v].maxPlies = Math.max(stats[v].maxPlies, n);
    if (g.result) {
      stats[v].finished++;
      stats[v].reasons[g.result.reason] = (stats[v].reasons[g.result.reason] || 0) + 1;
    }
    // undo everything back to the start, then replay: checks undo + replay determinism
    if (i === 0) {
      const moves = g.moves.map(x => x.m);
      while (E.undo(g));
      if (g.moves.length !== 0 || g.ply !== 0) { console.log('UNDO LEFT RESIDUE', v, g.moves.length, g.ply); process.exit(1); }
      for (const m of moves) {
        if (!E.play(g, m).ok) { console.log('REPLAY FAILED', v, JSON.stringify(m)); process.exit(1); }
      }
    }
  }
}

for (const v of E.VARIANTS) {
  const s = stats[v];
  console.log(
    v.padEnd(14),
    'games', s.games,
    '| ended', s.finished,
    '| avg plies', Math.round(s.plies / s.games),
    '| max', s.maxPlies,
    '|', JSON.stringify(s.reasons)
  );
}
