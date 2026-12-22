import assert from "node:assert/strict";
import { test } from "node:test";
import { empty, Game, HEIGHT, opening, resolve, rotate, scan, WIDTH } from "../dist/game.js";

test("four neighbours and diagonal contact do not count", () => {
  const board = empty();
  board[16].fill(3, 0, 4);
  board[17][4] = 3;
  assert.deepEqual(scan(board).removed, []);
});
test("a bent group of exactly five clears independently of a disconnected pair", () => {
  const board = empty();
  board[16].fill(2, 1, 4);
  board[17].fill(2, 2, 4);
  board[16].fill(2, 7, 9);
  const [wave] = resolve(board);
  assert.equal(wave.groups, 1);
  assert.equal(wave.removed.length, 5);
  assert.deepEqual(board.flat().filter(Boolean), [2, 2]);
  assert.equal(board[17][7], 2);
});
test("overlapping row and two colour matches count each block once", () => {
  const b = empty();
  b[17] = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2];
  b[16][5] = 2;
  const [wave] = resolve(b);
  assert.equal(wave.groups, 2);
  assert.equal(wave.rows, 1);
  assert.equal(wave.removed.length, 11);
  assert.equal(wave.points, 310);
  assert.deepEqual(b, empty());
});
test("two full rows clear at once and survivors keep their order", () => {
  const b = empty();
  b[16] = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
  b[17] = b[16].slice().reverse();
  b[15][0] = 4;
  b[12][0] = 1;
  const [wave] = resolve(b);
  assert.equal(wave.rows, 2);
  assert.equal(wave.groups, 0);
  assert.equal(b[16][0], 1);
  assert.equal(b[17][0], 4);
});
test("a second wave after gravity doubles the bonus", () => {
  const b = empty();
  b[17].fill(2, 0, 3);
  b[17].fill(1, 3, 8);
  b[16].fill(2, 3, 5);
  const waves = resolve(b);
  assert.deepEqual(
    waves.map((w) => w.points),
    [100, 200],
  );
  assert.deepEqual(b, empty());
});
test("opening is stable, first drop clears five; pausing blocks all moves", () => {
  const g = new Game();
  assert.equal(scan(opening()).removed.length, 0);
  g.toggle();
  g.act("drop");
  assert.equal(g.score, 120);
  assert.equal(g.groups, 1);
  g.toggle();
  const snapshot = JSON.stringify(g);
  for (const a of ["left", "right", "down", "rotate", "tick", "drop"]) g.act(a);
  assert.equal(JSON.stringify(g), snapshot);
});
test("wall collision and rotation preserve the piece and its colours", () => {
  const g = new Game();
  g.toggle();
  for (let i = 0; i < 10; i++) g.act("left");
  assert.equal(g.x, 0);
  const p = g.active;
  assert.deepEqual(rotate(rotate(rotate(rotate(p)))), p);
  for (let i = 0; i < 10; i++) g.act("right");
  assert.equal(g.x, 7);
  g.act("rotate");
  g.act("right");
  g.act("rotate");
  assert.equal(g.x, 7);
  assert.ok(g.fits(g.x, g.y));
});
test("level increases every twelve locks and speed is bounded", () => {
  const g = new Game();
  g.toggle();
  const first = g.interval;
  for (let i = 0; i < 12; i++) {
    g.board = empty();
    g.act("drop");
  }
  assert.equal(g.level, 2);
  assert.ok(g.interval < first);
  g.turns = 10000;
  assert.ok(g.interval >= 130);
});
test("seeded games remain stable after every lock and stop on blocked spawn", () => {
  let seed = 501;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let run = 0; run < 50; run++) {
    const g = new Game(rng);
    g.toggle();
    for (let i = 0; i < 100 && g.phase === "playing"; i++) {
      for (let j = 0; j < 4; j++) g.act(["left", "rotate", "right", "down"][Math.floor(rng() * 4)]);
      if (g.phase === "playing") g.act("drop");
      assert.equal(scan(g.board).removed.length, 0);
      assert.equal(g.board.flat().length, WIDTH * HEIGHT);
      assert.equal(g.queue.length, 3);
      assert.equal(g.fits(g.x, g.y), g.phase === "playing");
    }
    assert.equal(g.phase, "over");
    const score = g.score;
    g.act("drop");
    assert.equal(g.score, score);
  }
});

test("a broken piece splits while a neighbouring overhang stays rigid", () => {
  const g = new Game();
  g.toggle();
  for (const action of ["rotate", "rotate", "right", "drop"]) g.act(action);
  const intact = g.board.map((row) => row.slice(4, 7));
  for (const action of ["rotate", "rotate", "left", "left", "left", "left"]) g.act(action);
  const waves = g.act("drop");
  assert.equal(waves.length, 1);
  assert.deepEqual(
    waves[0].survivors.filter((cell) => cell.distance),
    [
      { x: 1, y: 13, color: 4, distance: 1 },
      { x: 2, y: 13, color: 4, distance: 2 },
    ],
  );
  assert.deepEqual(
    g.board.map((row) => row.slice(4, 7)),
    intact,
  );
  assert.equal(g.lines, 0);
  assert.equal(g.groups, 1);
});

test("stacked pieces land on the highest support together, then split only when hit", () => {
  const b = empty(),
    ids = empty();
  b[17][2] = 5;
  for (let y = 13; y <= 15; y++) b[y][2] = 1;
  b[16].fill(1, 2, 4);
  b[12].splice(0, 3, 2, 3, 4);
  ids[12].fill(7, 0, 3);
  b[11].splice(0, 3, 4, 5, 2);
  ids[11].fill(8, 0, 3);
  const waves = resolve(b, ids);
  assert.equal(waves.length, 1);
  assert.deepEqual(
    waves[0].survivors.filter((cell) => cell.y <= 12).map((cell) => cell.distance),
    [4, 4, 4, 4, 4, 4],
  );
  assert.deepEqual(ids[16].slice(0, 3), [7, 7, 7]);
  assert.deepEqual(ids[15].slice(0, 3), [8, 8, 8]);
  assert.equal(b[17][0], 0);
  b[16].fill(4, 3, 7);
  const [next] = resolve(b, ids);
  assert.equal(next.groups, 1);
  assert.deepEqual(b[17].slice(0, 3), [2, 3, 5]);
  assert.deepEqual(ids[17].slice(0, 3), [0, 0, 0]);
  assert.deepEqual(ids[16].slice(0, 3), [8, 8, 8]);
});

test("a full row breaks a piece but leaves another piece intact", () => {
  const b = empty(),
    ids = empty();
  b[17] = [2, 2, 2, 2, 3, 4, 5, 1, 3, 4];
  b[16][4] = 2;
  b[16][5] = 2;
  ids[16][4] = ids[17][4] = ids[17][5] = 1;
  ids[16][5] = ids[16][6] = ids[16][7] = 2;
  b[16][6] = 3;
  b[16][7] = 4;
  b[15].splice(5, 3, 5, 1, 2);
  ids[15].fill(3, 5, 8);
  const [wave] = resolve(b, ids);
  assert.equal(wave.rows, 1);
  assert.equal(ids[17][4], 0);
  assert.deepEqual(ids[17].slice(5, 8), [2, 2, 2]);
  assert.deepEqual(ids[16].slice(5, 8), [3, 3, 3]);
});
