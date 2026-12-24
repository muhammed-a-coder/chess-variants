/* The Variant Room — interface. */
(function () {
  'use strict';

  var E = window.Engine;

  /* ------------------------------------------------------------------ */
  /* variant catalogue                                                   */
  /* ------------------------------------------------------------------ */

  var VARIANTS = [
    {
      id: 'knightrace', numeral: 'I', name: 'Knight Race', mark: '\u265E',
      short: 'One knight each. No square twice. Cover the board first.',
      long: 'Each side has a single knight, starting in opposite corners. A knight may never land on a square it has already visited, and may not land on the other knight. The first knight to visit all 64 squares wins. A knight with no legal move loses on the spot.',
      facts: [['Board', 'One knight each, corners a1 and h8'], ['Win', 'All 64 squares, or the other knight stuck']]
    },
    {
      id: 'chess960', numeral: 'II', name: 'Chess 960', mark: '\u265C',
      short: 'The back rank is shuffled. Castling survives.',
      long: 'The pieces behind the pawns are shuffled at random, with bishops on opposite colours and the king between the rooks. Everything else is ordinary chess, castling included: the king still finishes on c1 or g1 and the rook on d1 or f1.',
      facts: [['Setup', 'A new shuffle every game'], ['Win', 'Checkmate']]
    },
    {
      id: 'kingofthehill', numeral: 'III', name: 'King of the Hill', mark: '\u265A',
      short: 'March your king onto d4, e4, d5 or e5.',
      long: 'Ordinary chess with a second way to win: get your king onto one of the four centre squares, d4, e4, d5 or e5, and the game is yours. Checkmate still wins.',
      facts: [['Win', 'King on a centre square, or checkmate']]
    },
    {
      id: 'threecheck', numeral: 'IV', name: 'Three-Check', mark: '\u2020',
      short: 'Give check three times and the game is yours.',
      long: 'Ordinary chess, but every check you give is counted. Give three checks and you win, whether or not the king escapes the third. Checkmate also wins.',
      facts: [['Counter', 'Three checks a side'], ['Win', 'Third check, or checkmate']]
    },
    {
      id: 'antichess', numeral: 'V', name: 'Antichess', mark: '\u21BB',
      short: 'Captures are forced. Lose every piece to win.',
      long: 'There is no check and no checkmate: kings are captured like any other piece. If a capture is available you must take it. You win by losing every piece you own, or by having no legal move at all.',
      facts: [['Captures', 'Forced whenever one exists'], ['Win', 'Lose all your pieces']]
    },
    {
      id: 'horde', numeral: 'VI', name: 'Horde', mark: '\u25A6',
      short: 'Thirty-six pawns against a full army.',
      long: 'White commands thirty-six pawns and no king; black has the normal army. White wins by checkmating the black king. Black wins by capturing every last pawn, promoted ones included. White pawns on the first rank may move two squares.',
      facts: [['White', '36 pawns, no king'], ['Win', 'White mates; black wipes out the horde']]
    },
    {
      id: 'racingkings', numeral: 'VII', name: 'Racing Kings', mark: '\u2691',
      short: 'No checks allowed. Race your king to the far rank.',
      long: 'No pawns and no castling. You may not give check and you may not walk into it: a move that leaves either king attacked is illegal. The first king to reach the far rank wins. If the white king lands on the eighth rank and black can answer by putting its own king on the first, the game is a draw.',
      facts: [['Kings', 'White on h2, black on a2'], ['Win', 'King across the board']]
    },
    {
      id: 'atomic', numeral: 'VIII', name: 'Atomic', mark: '\u2739',
      short: 'Every capture detonates the square around it.',
      long: 'When a piece captures, it is destroyed along with the captured piece and every piece on the eight surrounding squares. Pawns survive an explosion, but a pawn that captures still dies with it. Kings may not capture at all, and you may not leave your king where the next explosion would take it. Blow up the enemy king to win.',
      facts: [['Explosion', 'The 3x3 square around every capture'], ['Pawns', 'Survive blasts, still die capturing'], ['Win', 'Explode the enemy king']]
    },
    {
      id: 'crazyhouse', numeral: 'IX', name: 'Crazyhouse', mark: '\u25C8',
      short: 'Captured pieces change sides. Drop them back in.',
      long: 'Standard chess plus a pocket. Every piece you capture joins your pocket, and on any turn you may drop a pocket piece onto an empty square instead of moving. Pawns may not be dropped on the first or eighth rank. A promoted piece goes back to the pocket as a pawn.',
      facts: [['Pocket', 'Everything you capture'], ['Win', 'Checkmate']]
    },
    {
      id: 'fog', numeral: 'X', name: 'Fog of War', mark: '\u25D0',
      short: 'You only see what your pieces can reach.',
      long: 'Ordinary chess behind a blindfold: you see your own pieces, every square they could move to, and any enemy piece standing on those squares. Everything else stays dark. Hand the device over between turns. The rules are still enforced in full, so you can be in check without being able to see the piece giving it.',
      facts: [['Visible', 'Your pieces and what they attack'], ['Win', 'Checkmate']]
    }
  ];

  var BY_ID = {};
  VARIANTS.forEach(function (v) { BY_ID[v.id] = v; });

  /* ------------------------------------------------------------------ */
  /* piece art                                                           */
  /* ------------------------------------------------------------------ */

  var DEFS =
    '<defs>' +
    '<linearGradient id="gw" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#fffdf6"/><stop offset=".42" stop-color="#f4e7cd"/>' +
    '<stop offset=".78" stop-color="#d6bd93"/><stop offset="1" stop-color="#b0926a"/></linearGradient>' +
    '<linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#655a4f"/><stop offset=".38" stop-color="#372d26"/>' +
    '<stop offset="1" stop-color="#0f0b09"/></linearGradient>' +
    '<linearGradient id="gm" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#e8cd7a"/><stop offset="1" stop-color="#a8862a"/></linearGradient>' +
    '</defs>';

  var SHAPES = {
    p: '<ellipse cx="22.5" cy="38.4" rx="9.2" ry="3.2"/>' +
       '<path d="M18.3 36.7c-.3-3.3.4-6.3 1.7-8.9l1.2-2.3h2.6l1.2 2.3c1.3 2.6 2 5.6 1.7 8.9z"/>' +
       '<ellipse cx="22.5" cy="25.3" rx="4.7" ry="2"/>' +
       '<circle cx="22.5" cy="19.5" r="5.2"/>',
    r: '<ellipse cx="22.5" cy="38.4" rx="9.8" ry="3.2"/>' +
       '<path d="M16.5 36.6c-.2-3.5-.1-6.7.3-9.8h11.4c.4 3.1.5 6.3.3 9.8z"/>' +
       '<path d="M16.4 26.8v-3.4h12.2v3.4z"/>' +
       '<path d="M14.6 23.4V14.2h4.2v3.2h2.8v-3.2h4.8v3.2h2.8v-3.2h4.2v9.2z"/>',
    n: '<ellipse cx="22.5" cy="38.4" rx="9.6" ry="3.2"/>' +
       '<path d="M15.6 37.6c.2-4.4 1-8.2 2.8-11.6.9-1.7 1.5-3.2 1.6-4.6-.8-.2-1.3-.6-1.4-1.2-.1-.8.5-1.6 1.4-2.2 1.1-.8 2-2.4 2.5-4l.9-4.2 2 3.2c2.7.8 5 3.2 6.1 6.6 1 3.2.8 7.2.2 11.2l-.8 6.8z"/>' +
       '<path d="M20.1 20.3c.9.5 1.7.6 2.5.4" fill="none" stroke-width=".9"/>' +
       '<circle cx="25.6" cy="18.6" r="1" fill="#2a1d13" stroke="none"/>',
    b: '<ellipse cx="22.5" cy="38.4" rx="9.2" ry="3.2"/>' +
       '<path d="M17.3 36.6c-.2-3.5.3-6.6 1.4-9.4h7.6c1.1 2.8 1.6 5.9 1.4 9.4z"/>' +
       '<ellipse cx="22.5" cy="26.2" rx="5.1" ry="2.1"/>' +
       '<path d="M22.5 9.4c3.9 2.9 6.5 7.1 6.5 11.1 0 2.8-1.1 4.9-2.7 6.1h-7.6c-1.6-1.2-2.7-3.3-2.7-6.1 0-4 2.6-8.2 6.5-11.1z"/>' +
       '<path d="M22.5 12.8v7.4" fill="none" stroke-width="1"/>' +
       '<circle cx="22.5" cy="8.2" r="1.7"/>',
    q: '<ellipse cx="22.5" cy="38.4" rx="10" ry="3.3"/>' +
       '<path d="M16.4 36.6c-.2-3.7.4-6.9 1.6-9.8h9c1.2 2.9 1.8 6.1 1.6 9.8z"/>' +
       '<ellipse cx="22.5" cy="26.4" rx="5.7" ry="2.2"/>' +
       '<path d="M16 26.2 14.2 14.4 18.8 19.4 22.5 9.6 26.2 19.4 30.8 14.4 29 26.2z"/>' +
       '<circle cx="14.2" cy="13.4" r="1.8"/><circle cx="22.5" cy="8.6" r="1.9"/><circle cx="30.8" cy="13.4" r="1.8"/>',
    k: '<ellipse cx="22.5" cy="38.4" rx="10" ry="3.3"/>' +
       '<path d="M16.2 36.6c-.2-3.7.4-6.9 1.6-9.8h9.4c1.2 2.9 1.8 6.1 1.6 9.8z"/>' +
       '<ellipse cx="22.5" cy="26.4" rx="6" ry="2.2"/>' +
       '<path d="M15.2 26.4 14.8 15.8c2.4 2.4 5 3.4 7.7 3.4s5.3-1 7.7-3.4l-.4 10.6z"/>' +
       '<path d="M22.5 5.4v7.2M18.9 9h7.2" fill="none" stroke-width="2.6" stroke-linecap="round"/>'
  };

  function pieceSVG(type, color) {
    var fill = color === 'w' ? 'url(#gw)' : 'url(#gb)';
    var stroke = color === 'w' ? '#8a6f49' : '#050403';
    return '<svg class="piece" viewBox="0 0 45 45" aria-hidden="true" focusable="false">' +
      '<g fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.15" stroke-linejoin="round">' +
      SHAPES[type] + '</g></svg>';
  }

  /* ------------------------------------------------------------------ */
  /* state                                                               */
  /* ------------------------------------------------------------------ */

  var S = {
    screen: 'home',
    variantId: null,
    game: null,
    sel: null,
    drop: null,
    promo: null,
    handover: false,
    viewer: 'w'
  };

  window.VRPieces = pieceSVG;
  window.VR = { state: S, render: function () { render(); }, start: function (id) { startGame(id); } };

  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  document.getElementById('defs').innerHTML = DEFS;

  /* ------------------------------------------------------------------ */
  /* small helpers                                                       */
  /* ------------------------------------------------------------------ */

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function pieceName(code) {
    var t = E.typeOf(code);
    return { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' }[t] || 'piece';
  }

  function resultTitle(res) {
    if (!res) return '';
    if (!res.winner) return 'Draw';
    return (res.winner === 'w' ? 'White' : 'Black') + ' wins';
  }

  function resultLine(res) {
    if (!res) return '';
    var map = {
      'checkmate': 'Checkmate.',
      'stalemate': 'Stalemate: no legal move, no check.',
      'king on the hill': 'The king reached the centre.',
      'three checks given': 'Three checks given.',
      'no pieces left': 'Every piece gone.',
      'no legal move': 'No legal move left.',
      'the horde is wiped out': 'The last pawn fell.',
      'black has no legal move': 'The black king has nowhere to go.',
      'the horde is stuck': 'The horde ran out of moves.',
      'white king crossed': 'The white king crossed the board.',
      'black king crossed': 'The black king crossed the board.',
      'both kings crossed': 'Both kings crossed on the same turn.',
      'white king blown up': 'The white king was blown up.',
      'black king blown up': 'The black king was blown up.',
      'full tour': 'Every square covered.',
      'stuck': 'Nowhere left to land.',
      'fifty-move rule': 'Fifty moves without a pawn move or capture.',
      'bare kings': 'Bare kings.'
    };
    return map[res.reason] || (res.reason + '.');
  }

  /* ------------------------------------------------------------------ */
  /* home                                                               */
  /* ------------------------------------------------------------------ */

  function renderHome() {
    S.screen = 'home';
    S.game = null;
    var rows = VARIANTS.map(function (v) {
      return '<li><button class="entry" data-act="open" data-variant="' + v.id + '">' +
        '<span class="numeral">' + v.numeral + '</span>' +
        '<span><span class="entry-name">' + esc(v.name) + '</span>' +
        '<span class="entry-rule">' + esc(v.short) + '</span></span>' +
        '<span class="entry-mark">' + v.mark + '</span>' +
        '</button></li>';
    }).join('');

    app.innerHTML =
      '<div class="home">' +
      '<header class="masthead">' +
      '<div class="eyebrow">Two players &middot; one screen</div>' +
      '<h1>The Variant<br><em>Room</em></h1>' +
      '<p class="lede">Ten ways to break the rules of chess. Pick a table, pass the device, play to the end.</p>' +
      '<p class="note">Every rule here is enforced by a move generator, not a diagram: illegal moves cannot be made, and each variant ends the way it is supposed to.</p>' +
      '</header>' +
      '<ol class="program">' + rows + '</ol>' +
      '<p class="colophon">Rules enforced, not suggested</p>' +
      '</div>';
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ */
  /* game                                                               */
  /* ------------------------------------------------------------------ */

  function startGame(id) {
    S.variantId = id;
    S.game = E.newGame(id);
    S.sel = null;
    S.drop = null;
    S.promo = null;
    S.screen = 'game';
    S.viewer = 'w';
    S.handover = (id === 'fog');
    render();
    if (S.handover) showHandover();
  }

  function render() {
    if (S.screen === 'home') { renderHome(); return; }
    var v = BY_ID[S.variantId];
    var g = S.game;

    app.innerHTML =
      '<div class="table">' +
      '<header class="bar">' +
      '<button class="ghost" data-act="home">&lsaquo; The room</button>' +
      '<div class="bar-title"><span class="numeral">' + v.numeral + '</span><span>' + esc(v.name) + '</span></div>' +
      '<button class="ghost" data-act="rules">Rules</button>' +
      '</header>' +
      '<div class="stage">' +
      '<div class="board-wrap">' +
      '<div class="board-frame"><div class="board" id="board"></div></div>' +
      '<div class="status" id="status"></div>' +
      '</div>' +
      '<aside class="panel">' +
      '<p class="rule-line">' + esc(v.short) + '</p>' +
      '<div id="counters" class="counters"></div>' +
      '<div class="moves" id="moves"></div>' +
      '<div class="controls">' +
      '<button class="btn" data-act="undo">Take back</button>' +
      '<button class="btn quiet" data-act="new">New game</button>' +
      '</div>' +
      '<div class="facts-mini">' + v.facts.map(function (f) {
        return '<div class="fact"><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>';
      }).join('') + '</div>' +
      '<p class="footnote">Two players, one screen. Tap a piece, then a square. ' +
      '<button class="linkish" data-act="rules">Full rules</button></p>' +
      '</aside>' +
      '</div>' +
      '</div>';

    renderBoard();
    renderStatus();
    renderCounters();
    renderMoves();
    renderOverlay();
  }

  function visibleSet() {
    var g = S.game;
    if (S.variantId !== 'fog') return null;
    return E.fogVisible(g, S.viewer);
  }

  function renderBoard() {
    var g = S.game, board = document.getElementById('board');
    if (!board) return;
    var vis = visibleSet();
    var targets = {};
    if (S.sel !== null) {
      E.legalMoves(g).forEach(function (m) {
        if (m.from === S.sel) {
          if (!targets[m.to]) targets[m.to] = [];
          targets[m.to].push(m);
        }
      });
    }
    var dropTargets = {};
    if (S.drop) {
      E.legalMoves(g).forEach(function (m) {
        if (m.drop === S.drop) dropTargets[m.to] = true;
      });
    }
    var last = g.lastMove;
    var checkSq = -1;
    var k = E.findKing(g.board, g.turn);
    if (k >= 0 && E.isAttacked(g.board, k, g.turn === 'w' ? 'b' : 'w')) checkSq = k;

    var html = '';
    for (var r = 7; r >= 0; r--) {
      for (var f = 0; f < 8; f++) {
        var s = r * 8 + f;
        var cls = 'sq' + (((f + r) % 2 === 0) ? ' dark' : '');
        if (last && (last.from === s || last.to === s)) cls += ' last';
        if (s === S.sel) cls += ' sel';
        if (s === checkSq) cls += ' check';
        if (vis && !vis.has(s)) cls += ' fogged';

        var inner = '';
        var p = g.board[s];
        if (p && (!vis || vis.has(s))) {
          inner += pieceSVG(E.typeOf(p).toLowerCase(), E.colorOf(p));
        }
        if (S.variantId === 'knightrace') {
          if (g.visited.w.has(s)) cls += ' trailw';
          if (g.visited.b.has(s)) cls += ' trailb';
        }
        if (targets[s]) {
          inner += p ? '<span class="ring"></span>' : '<span class="dot"></span>';
        }
        if (dropTargets[s] && !p) inner += '<span class="dot"></span>';
        if (r === 0) inner += '<span class="coord file">' + 'abcdefgh'[f] + '</span>';
        if (f === 0) inner += '<span class="coord rank">' + (r + 1) + '</span>';

        html += '<button class="' + cls + '" data-sq="' + s + '" aria-label="' + E.sqName(s) + '">' + inner + '</button>';
      }
    }
    board.innerHTML = html;
  }

  function renderStatus() {
    var g = S.game, el = document.getElementById('status');
    if (!el) return;
    var side = g.turn === 'w' ? 'White' : 'Black';
    var k = E.findKing(g.board, g.turn);
    var inCheck = k >= 0 && E.isAttacked(g.board, k, g.turn === 'w' ? 'b' : 'w');
    var badge = '';
    if (g.result) badge = '<span class="badge brass">Game over</span>';
    else if (inCheck) badge = '<span class="badge">Check</span>';
    el.innerHTML =
      '<div class="turn"><span class="chip ' + g.turn + '"></span>' +
      (g.result ? resultTitle(g.result) : side + ' to move') + '</div>' + badge;
  }

  function renderCounters() {
    var g = S.game, el = document.getElementById('counters');
    if (!el) return;
    var html = '';

    if (S.variantId === 'knightrace') {
      html = '<div class="bars">' +
        barRow('White', g.visited.w.size) + barRow('Black', g.visited.b.size) + '</div>';
    } else if (S.variantId === 'threecheck') {
      html = '<div class="counter-row"><span>White checks</span>' + pips(g.checks.w) + '</div>' +
        '<div class="counter-row"><span>Black checks</span>' + pips(g.checks.b) + '</div>';
    } else if (S.variantId === 'crazyhouse') {
      html = '<div class="pockets">' + pocketRow('w') + pocketRow('b') + '</div>';
    } else if (S.variantId === 'horde') {
      html = '<div class="counter-row"><span>Horde pawns</span><strong>' + E.countColor(g.board, 'w') + '</strong></div>';
    } else if (S.variantId === 'racingkings') {
      var kw = E.findKing(g.board, 'w'), kb = E.findKing(g.board, 'b');
      html = '<div class="counter-row"><span>White king</span><strong>rank ' + (kw >= 0 ? E.rankOf(kw) + 1 : '-') + ' of 8</strong></div>' +
        '<div class="counter-row"><span>Black king</span><strong>rank ' + (kb >= 0 ? E.rankOf(kb) + 1 : '-') + ' of 8</strong></div>';
    } else if (S.variantId === 'fog') {
      html = '<div class="counter-row"><span>Showing</span><strong>' + (S.viewer === 'w' ? 'White' : 'Black') + '\u2019s side</strong></div>';
    }
    el.innerHTML = html;
  }

  function barRow(label, n) {
    return '<div class="bar-row"><span>' + label + '</span>' +
      '<span class="track"><span class="fill ' + (label === 'White' ? 'w' : 'b') + '" style="width:' + Math.round(n / 64 * 100) + '%"></span></span>' +
      '<strong>' + n + '/64</strong></div>';
  }

  function pips(n) {
    var out = '<span class="pips">';
    for (var i = 0; i < 3; i++) out += '<span class="pip' + (i < n ? ' on' : '') + '"></span>';
    return out + '</span>';
  }

  function pocketRow(side) {
    var pocket = S.game.pockets[side] || {};
    var order = ['q', 'r', 'b', 'n', 'p'];
    var any = false;
    var inner = '';
    for (var i = 0; i < order.length; i++) {
      var t = order[i];
      if (!pocket[t]) continue;
      any = true;
      var active = (S.drop === t && S.game.turn === side) ? ' active' : '';
      inner += '<button class="pocket-btn' + active + '" data-act="pocket" data-piece="' + t + '" data-side="' + side + '">' +
        pieceSVG(t, side) + '<span class="count">' + pocket[t] + '</span></button>';
    }
    if (!any) inner = '<span class="pocket-empty">empty</span>';
    return '<div class="pocket-row"><span class="label">' + (side === 'w' ? 'White' : 'Black') + '</span>' + inner + '</div>';
  }

  function renderMoves() {
    var g = S.game, el = document.getElementById('moves');
    if (!el) return;
    if (!g.moves.length) {
      el.innerHTML = '<span class="empty">No moves yet. White opens.</span>';
      return;
    }
    var html = '';
    for (var i = 0; i < g.moves.length; i += 2) {
      var n = (i / 2) + 1;
      html += '<span class="n">' + n + '.</span>';
      html += '<span class="mv w">' + esc(g.moves[i].san) + '</span>';
      if (g.moves[i + 1]) html += '<span class="mv b">' + esc(g.moves[i + 1].san) + '</span>';
    }
    el.innerHTML = html;
    el.scrollTop = el.scrollHeight;
  }

  /* ------------------------------------------------------------------ */
  /* interaction                                                        */
  /* ------------------------------------------------------------------ */

  function onSquare(s) {
    var g = S.game;
    if (!g || g.result) return;

    if (S.drop) {
      var legal = E.legalMoves(g).some(function (m) { return m.drop === S.drop && m.to === s; });
      if (legal) { commit({ drop: S.drop, to: s }); return; }
      S.drop = null;
      render();
      return;
    }

    var p = g.board[s];
    if (p && E.colorOf(p) === g.turn) {
      S.sel = (S.sel === s) ? null : s;
      render();
      return;
    }

    if (S.sel !== null) {
      var options = E.legalMoves(g).filter(function (m) { return m.from === S.sel && m.to === s; });
      if (options.length === 1) { commit(options[0]); return; }
      if (options.length > 1) { S.promo = options; renderPromo(); return; }
    }
    S.sel = null;
    render();
  }

  function commit(move) {
    var g = S.game;
    var res = E.play(g, move);
    if (!res.ok) { S.sel = null; render(); return; }
    S.sel = null;
    S.drop = null;
    S.promo = null;
    if (S.variantId === 'fog' && !g.result) {
      S.viewer = g.turn;
      S.handover = true;
    }
    render();
    if (S.handover) showHandover();
  }

  function renderPromo() {
    var g = S.game;
    var color = g.turn;
    var options = S.promo;
    var types = ['q', 'r', 'b', 'n'];
    var html = '<div class="card">' +
      '<div class="eyebrow">Promotion</div>' +
      '<h2>Choose a piece</h2>' +
      '<p>' + (color === 'w' ? 'White' : 'Black') + ' pawn reaches the last rank.</p>' +
      '<div class="promo-row">' +
      types.map(function (t) {
        return '<button class="promo-btn" data-act="promote" data-piece="' + t + '">' + pieceSVG(t, color) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="actions"><button class="btn quiet" data-act="cancel-promo">Cancel</button></div>' +
      '</div>';
    overlay(html);
  }

  function renderOverlay() {
    var g = S.game;
    if (!g || !g.result) { clearOverlay(); return; }
    var html = '<div class="card">' +
      '<div class="eyebrow">' + esc(BY_ID[S.variantId].name) + '</div>' +
      '<h2>' + esc(resultTitle(g.result)) + '</h2>' +
      '<p>' + esc(resultLine(g.result)) + '</p>' +
      '<div class="actions">' +
      '<button class="btn solid" data-act="again">Play again</button>' +
      '<button class="btn quiet" data-act="home">Back to the room</button>' +
      '</div></div>';
    overlay(html);
  }

  function showHandover() {
    var g = S.game;
    var side = g.turn === 'w' ? 'White' : 'Black';
    var html = '<div class="card">' +
      '<div class="eyebrow">Fog of war</div>' +
      '<h2>Pass to ' + side + '</h2>' +
      '<p>The board is dark until you take it. Nobody else should be looking.</p>' +
      '<div class="actions"><button class="btn solid" data-act="reveal">I am ' + side + '</button></div>' +
      '</div>';
    overlay(html);
  }

  function overlay(inner) {
    var existing = document.getElementById('overlay');
    if (existing) existing.remove();
    var div = document.createElement('div');
    div.id = 'overlay';
    div.className = 'overlay';
    div.innerHTML = inner;
    document.body.appendChild(div);
  }

  function clearOverlay() {
    var existing = document.getElementById('overlay');
    if (existing) existing.remove();
  }

  /* ------------------------------------------------------------------ */
  /* rules sheet                                                        */
  /* ------------------------------------------------------------------ */

  function showRules() {
    var v = BY_ID[S.variantId];
    sheet.hidden = false;
    sheet.innerHTML = '<div class="sheet-inner">' +
      '<div class="eyebrow">' + v.numeral + ' &middot; ' + esc(v.name) + '</div>' +
      '<h3>' + esc(v.short) + '</h3>' +
      '<p>' + esc(v.long) + '</p>' +
      '<ul class="facts">' + v.facts.map(function (f) {
        return '<li><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>';
      }).join('') + '</ul>' +
      '<button class="btn solid" data-act="close-rules" style="width:100%">Back to the table</button>' +
      '</div>';
  }

  function hideRules() {
    sheet.hidden = true;
    sheet.innerHTML = '';
  }

  /* ------------------------------------------------------------------ */
  /* events                                                             */
  /* ------------------------------------------------------------------ */

  document.addEventListener('click', function (ev) {
    var sq = ev.target.closest('.sq');
    if (sq && S.screen === 'game') { onSquare(+sq.dataset.sq); return; }

    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;

    if (act === 'open') { startGame(el.dataset.variant); return; }
    if (act === 'home') { clearOverlay(); hideRules(); renderHome(); return; }
    if (act === 'rules') { showRules(); return; }
    if (act === 'close-rules') { hideRules(); return; }
    if (act === 'new' || act === 'again') { startGame(S.variantId); return; }
    if (act === 'undo') {
      if (S.game && E.undo(S.game)) {
        S.sel = null; S.drop = null; S.promo = null;
        if (S.variantId === 'fog') { S.viewer = S.game.turn; S.handover = true; }
        render();
        if (S.handover) showHandover();
      }
      return;
    }
    if (act === 'pocket') {
      if (el.dataset.side !== S.game.turn) return;
      S.drop = (S.drop === el.dataset.piece) ? null : el.dataset.piece;
      S.sel = null;
      render();
      return;
    }
    if (act === 'promote') {
      var chosen = S.promo.filter(function (m) { return m.promo.toLowerCase() === el.dataset.piece; });
      if (chosen.length) commit(chosen[0]);
      return;
    }
    if (act === 'cancel-promo') { S.promo = null; S.sel = null; render(); return; }
    if (act === 'reveal') { S.handover = false; clearOverlay(); render(); return; }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (!sheet.hidden) { hideRules(); return; }
      if (S.promo) { S.promo = null; S.sel = null; render(); return; }
      if (S.screen === 'game') { clearOverlay(); renderHome(); }
    }
  });

  /* deep link: ?v=atomic&moves=e2e4,e7e5 (used for previews and sharing a position) */
  function boot() {
    var q = new URLSearchParams(window.location.search);
    var id = q.get('v');
    if (id && BY_ID[id]) {
      startGame(id);
      var list = (q.get('moves') || '').split(',').filter(Boolean);
      for (var i = 0; i < list.length; i++) {
        var tok = list[i], m = null;
        if (tok.indexOf('@') > 0) {
          m = { drop: tok[0], to: E.sqFromName(tok.slice(2, 4)) };
        } else {
          m = { from: E.sqFromName(tok.slice(0, 2)), to: E.sqFromName(tok.slice(2, 4)) };
          if (tok.length > 4) m.promo = tok[4];
        }
        if (!E.play(S.game, m).ok) break;
      }
      if (S.variantId === 'fog' && !S.game.result) { S.viewer = S.game.turn; S.handover = true; }
      render();
      if (S.handover) showHandover();
      return;
    }
    renderHome();
  }

  boot();
})();
