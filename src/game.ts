export const WIDTH = 10,
  HEIGHT = 18,
  COLORS = 5,
  MATCH = 5;
export type Board = number[][];
export type Block = { x: number; y: number; color: number };
export type Piece = Block[];
export type Wave = {
  before: Board;
  removed: number[];
  rows: number;
  groups: number;
  points: number;
};
export type Action = "left" | "right" | "rotate" | "down" | "drop" | "tick";
export type Phase = "ready" | "playing" | "paused" | "over";
export const empty = (): Board => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

// The opening position teaches the first colour match with a straight drop.
export function opening() {
  const board = empty();
  const pattern = [
    "0000000004",
    "2000000044",
    "2200000032",
    "5100110332",
    "5140150525",
    "3342550411",
  ];
  board.splice(-pattern.length, pattern.length, ...pattern.map((row) => Array.from(row, Number)));
  return board;
}

export function scan(board: Board) {
  const removed = new Set<number>();
  const visited = new Set<number>();
  let rows = 0,
    groups = 0;
  board.forEach((row, y) => {
    if (row.every(Boolean)) {
      rows++;
      row.forEach((_, x) => {
        removed.add(y * WIDTH + x);
      });
    }
    row.forEach((color, x) => {
      const start = y * WIDTH + x;
      if (!color || visited.has(start)) return;
      const connected = [start];
      visited.add(start);
      for (const index of connected) {
        const cx = index % WIDTH,
          cy = Math.floor(index / WIDTH);
        for (const [nx, ny] of [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ]) {
          const next = ny * WIDTH + nx;
          if (board[ny]?.[nx] !== color || visited.has(next)) continue;
          visited.add(next);
          connected.push(next);
        }
      }
      if (connected.length >= MATCH) {
        groups++;
        for (const i of connected) removed.add(i);
      }
    });
  });
  return { rows, groups, removed: [...removed] };
}

export function resolve(board: Board) {
  const waves: Wave[] = [];
  while (true) {
    const hit = scan(board);
    if (!hit.removed.length) return waves;
    const points =
      (10 * hit.removed.length + 50 * hit.groups + 100 * hit.rows) * (waves.length + 1);
    waves.push({ ...hit, points, before: board.map((row) => row.slice()) });
    for (const i of hit.removed) board[Math.floor(i / WIDTH)][i % WIDTH] = 0;
    for (let x = 0; x < WIDTH; x++) {
      let bottom = HEIGHT - 1;
      for (let y = HEIGHT - 1; y >= 0; y--) {
        if (board[y][x]) board[bottom--][x] = board[y][x];
      }
      while (bottom >= 0) board[bottom--][x] = 0;
    }
  }
}

const shapes = [
  "111",
  "11/10",
  "110/011",
  "111/010",
  "10/10/11",
  "11/11",
  "010/111/010",
  "011/110",
  "1111",
  "101/111",
];
function piece(shape: string, colors: number[]): Piece {
  const result: Piece = [];
  shape.split("/").forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      if (char === "1") result.push({ x, y, color: colors[result.length] });
    });
  });
  return result;
}
export function translate(blocks: Piece, dx: number, dy: number) {
  return blocks.map(({ x, y, color }) => ({ x: x + dx, y: y + dy, color }));
}
export function size(blocks: Piece) {
  return { w: Math.max(...blocks.map((b) => b.x)) + 1, h: Math.max(...blocks.map((b) => b.y)) + 1 };
}
export function rotate(blocks: Piece) {
  const { h } = size(blocks);
  return blocks.map(({ x, y, color }) => ({ x: h - y - 1, y: x, color }));
}
export class Game {
  board = opening();
  phase: Phase = "ready";
  score = 0;
  lines = 0;
  groups = 0;
  turns = 0;
  queue = [
    piece("110/011", [4, 4, 2, 2]),
    piece("01/01/11", [3, 3, 5, 3]),
    piece("111", [1, 5, 1]),
  ];
  active = piece("010/111", [5, 1, 1, 2]);
  x = 3;
  y = 3;
  private bag: string[] = [];
  private random: () => number;
  constructor(random = Math.random) {
    this.random = random;
  }
  get level() {
    return 1 + Math.floor(this.turns / 12);
  }
  get interval() {
    return Math.max(130, 1000 * 0.86 ** (this.level - 1));
  }
  private generate() {
    if (!this.bag.length) this.bag = shapes.slice();
    const [shape] = this.bag.splice(Math.floor(this.random() * this.bag.length), 1);
    const a = 1 + Math.floor(this.random() * COLORS);
    const b = 1 + ((a + Math.floor(this.random() * (COLORS - 1))) % COLORS);
    return piece(shape, [a, b, this.random() < 0.5 ? a : b, a, b]);
  }
  fits(x: number, y: number, blocks = this.active) {
    return blocks.every((b) => this.board[y + b.y]?.[x + b.x] === 0);
  }
  get landing() {
    let y = this.y;
    while (this.fits(this.x, y + 1)) y++;
    return y;
  }
  toggle() {
    if (this.phase === "over") return;
    this.phase = this.phase === "playing" ? "paused" : "playing";
  }
  act(action: Action): Wave[] {
    if (this.phase !== "playing") return [];
    if (action === "rotate") {
      const next = rotate(this.active);
      for (const [dx, dy] of [
        [0, 0],
        [-1, 0],
        [1, 0],
        [-2, 0],
        [2, 0],
        [-3, 0],
        [0, -1],
        [0, -2],
        [0, -3],
      ]) {
        if (!this.fits(this.x + dx, this.y + dy, next)) continue;
        this.active = next;
        this.x += dx;
        this.y += dy;
        break;
      }
    } else if (action === "left" || action === "right") {
      const x = this.x + (action === "left" ? -1 : 1);
      if (this.fits(x, this.y)) this.x = x;
    } else if (action !== "drop" && this.fits(this.x, this.y + 1)) {
      this.y++;
      if (action === "down") this.score++;
    } else {
      this.score += 2 * (this.landing - this.y);
      for (const { x, y, color } of translate(this.active, this.x, this.landing))
        this.board[y][x] = color;
      const waves = resolve(this.board);
      for (const wave of waves) {
        this.score += wave.points;
        this.lines += wave.rows;
        this.groups += wave.groups;
      }
      this.turns++;
      this.queue.push(this.generate());
      this.active = this.queue.shift() as Piece;
      this.x = Math.floor((WIDTH - size(this.active).w) / 2);
      this.y = 0;
      if (!this.fits(this.x, this.y)) this.phase = "over";
      return waves;
    }
    return [];
  }
}
