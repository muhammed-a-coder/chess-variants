# The Variant Room

**Ten chess variants played on one screen, with every rule enforced by a real move generator.**

**[Play it →](https://muhammed-a-coder.github.io/chess-variants/)**

Two players, one device, pass and play. No accounts, no server, no build step.

## Quick Start

```bash
git clone https://github.com/muhammed-a-coder/chess-variants.git
cd chess-variants
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` directly works too.

Run the rules tests (they need nothing but Node):

```bash
node test.js
node soak.js
```

## What It Does

1. **Knight Race** — each side has one knight, starting in opposite corners. You may not land on a square you have already visited, and you may not land on the other knight. First knight to visit all 64 squares wins; a knight with no legal move loses on the spot.
2. **Chess 960** — the back rank is shuffled at random with bishops on opposite colours and the king between the rooks. Castling still works, with the 960 landing squares: king to c1 or g1, rook to d1 or f1.
3. **King of the Hill** — ordinary chess, plus a second win: get your king onto d4, e4, d5 or e5.
4. **Three-Check** — ordinary chess, but give check three times and you win, whether or not the king escapes.
5. **Antichess** — no check, no checkmate, kings are captured like anything else. Captures are forced whenever one exists. You win by losing every piece, or by having no legal move.
6. **Horde** — white has thirty-six pawns and no king, black has the normal army. White wins by checkmating the black king; black wins by capturing every last pawn. White pawns on the first rank may move two squares.
7. **Racing Kings** — no pawns, no castling. Checking is illegal in both directions. The first king to reach the far rank wins, with the standard draw if white arrives and black can answer on the same turn.
8. **Atomic** — every capture detonates the 3×3 square around it. Pawns survive blasts but still die capturing. Kings may not capture at all, and you may not leave your king where the next explosion would take it. Blow up the enemy king to win.
9. **Crazyhouse** — standard chess plus a pocket. Captured pieces join your pocket and can be dropped onto empty squares instead of moving. No pawn drops on the first or eighth rank; promoted pieces return to the pocket as pawns.
10. **Fog of War** — you see your own pieces, every square they could move to, and enemy pieces standing on those squares. Hand the device over between turns.

Each variant shows a one-line rule summary above the board, with the full rules behind the **Rules** button.

## How the rules are enforced

The move generator is a full chess engine core: castling (including 960 castling), en passant, promotion, check, checkmate and stalemate. Every variant plugs into it, so an illegal move cannot be played and each variant's own ending is real, not a label.

Verified with perft (the standard node-count test for move generators):

| Position | Depth | Nodes | Expected |
| --- | --- | --- | --- |
| Starting position | 1 | 20 | 20 |
| Starting position | 2 | 400 | 400 |
| Starting position | 3 | 8,902 | 8,902 |
| Starting position | 4 | 197,281 | 197,281 |
| Kiwipete (castling, pins, en passant) | 3 | 97,862 | 97,862 |
| Position 3 (promotion, en passant) | 3 | 2,812 | 2,812 |

On top of that, `test.js` asserts the behaviour of each variant (forced captures in Antichess, explosions in Atomic, king drops in Crazyhouse, the Horde's first-rank double step, Racing Kings' ban on giving check, the three-check counter, the 960 castling squares, fog visibility, and the knight race's tour and stuck rules). `soak.js` plays thirty random games per variant, checks the board stays consistent, and checks that undo and replay return the same game.

## What is not implemented

- **No online play, no accounts, no saved games.** Two players on one device, and a refresh starts a new game.
- **No engine opponent.** There is no AI to play against in any variant.
- **No repetition or insufficient-material draws** beyond bare kings. The fifty-move rule is applied.
- **Fog of War** enforces every rule in full, so you can be in check without being able to see the piece giving it. It does not try to hide the move list.
- **Atomic** treats "in check" as "your king could be exploded next move", which is the usual reading, and ends the game when a side has no legal move. There is no separate exploded-king animation.
- **Crazyhouse** keeps a promoted piece's identity on capture only as "a pawn in the pocket", which is correct, but it does not track promoted pieces for any other purpose.

## Design

A lamplit chess parlor rather than a dashboard: warm near-black, linen type, brass inlay, a walnut board on felt, and pieces drawn as turned wood in SVG. Layout is phone first (checked at 360, 390 and 1280) and the whole app is one screen of state with no framework.

## License and Disclaimer

MIT with attribution. See [LICENSE](LICENSE). Play at your own risk; this is a game, not a tournament clock, and it is not affiliated with FIDE, Chess.com or Lichess.
