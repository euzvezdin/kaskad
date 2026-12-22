import { type Game, HEIGHT, type Piece, size, translate, type Wave, WIDTH } from "./game.js";
export function el<T extends HTMLElement = HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw Error(id);
  return node as T;
}
const shades = [
  [],
  ["#087a80", "#14b6a8", "#3ce4c1", "#94ffdb"],
  ["#a92e66", "#ea4779", "#ff729a", "#ffb8c2"],
  ["#2850b8", "#3d80f1", "#5bb6ff", "#a2e3ff"],
  ["#ae5726", "#f38a31", "#ffbe42", "#ffdf88"],
  ["#6534bc", "#8a4ced", "#af7aff", "#d6b1ff"],
];
const glyphs = [
  [],
  [4, 14, 31, 14, 4],
  [0, 10, 31, 14, 4],
  [4, 14, 21, 4, 4],
  [31, 17, 17, 17, 31],
  [17, 10, 4, 10, 17],
];
const icons: Record<string, [string, number[]]> = {
  cup: ["#ffce59", [124, 254, 214, 214, 124, 56, 16, 56, 124]],
  level: ["#af8cff", [16, 56, 124, 254, 56, 56, 56, 56, 0]],
  lines: ["#6cbaff", [0, 255, 255, 0, 126, 126, 0, 255, 255]],
  match: ["#ff7aa7", [0, 102, 255, 255, 126, 60, 24, 0, 0]],
  play: ["#122f3d", [128, 224, 248, 254, 255, 254, 248, 224, 128]],
  pause: ["#122f3d", [0, 231, 231, 231, 231, 231, 231, 231, 0]],
};
function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas 2D");
  return ctx;
}
function pixels(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rows: number[],
  bits: number,
  color: string,
) {
  c.fillStyle = color;
  rows.forEach((v, j) => {
    for (let i = 0; i < bits; i++) if (v & (1 << (bits - i - 1))) c.fillRect(x + i, y + j, 1, 1);
  });
}
function add(parent: Element, w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  parent.replaceChildren(canvas);
  return context(canvas);
}
export function icon(parent: Element, name: string) {
  const [col, rows] = icons[name];
  pixels(add(parent, 9, 9), 0, 0, rows, 8, col);
}
export function logo() {
  const c = context(el("logo"));
  const glyph: Record<string, number[]> = {
    К: [99, 102, 108, 120, 112, 120, 108, 102, 99],
    А: [62, 127, 99, 99, 127, 127, 99, 99, 99],
    С: [62, 127, 99, 96, 96, 96, 99, 127, 62],
    Д: [30, 63, 51, 51, 51, 51, 99, 255, 255, 195],
  };
  c.canvas.width = 73;
  for (const [i, ch] of Array.from("КАСКАД").entries()) {
    const x = 10 + i * 9;
    for (const [j, color] of ["#100e36", "#503794", "#8e69e9", "#d5d6ff", "#fffceb"].entries())
      pixels(c, x, 6 - j, glyph[ch], ch === "Д" ? 8 : 7, color);
  }
  for (const x of [0, 66]) {
    pixels(c, x, 4, [8, 8, 28, 127, 28, 8, 8], 7, "#ffd56d");
    pixels(c, x === 0 ? 6 : 64, 1, [2, 7, 2], 3, "#83f5da");
  }
  for (const item of document.querySelectorAll<HTMLElement>("[data-icon]"))
    icon(item, item.dataset.icon ?? "cup");
}
export let symbols = false;
export function setSymbols(on: boolean) {
  symbols = on;
}
function gem(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: number,
  cell: number,
  ghost = false,
) {
  c.save();
  c.translate(x * cell, y * cell);
  c.scale(cell / 20, cell / 20);
  const [dark, low, face, light] = shades[color];
  if (ghost) {
    c.globalAlpha = 0.16;
    c.fillStyle = face;
    c.fillRect(1, 1, 18, 18);
    c.globalAlpha = 0.85;
    c.strokeStyle = face;
    c.lineWidth = 1;
    c.setLineDash([3, 1.5]);
    c.strokeRect(1.5, 1.5, 17, 17);
  } else {
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    };
    box(2, 1, 16, 18, dark);
    box(1, 2, 18, 16, dark);
    box(1, 2, 18, 14, low);
    box(2, 1, 16, 16, low);
    box(1, 2, 16, 2, light);
    box(2, 1, 16, 2, light);
    box(1, 4, 2, 11, light);
    box(3, 3, 14, 12, face);
    box(4, 15, 12, 1, face);
    box(3, 3, 4, 1, "#ffffffaa");
    box(3, 4, 1, 2, "#ffffff80");
    box(15, 13, 2, 2, "#00000012");
  }
  if (symbols) {
    c.scale(2, 2);
    pixels(c, 2.5, 2, glyphs[color], 5, "#110e368f");
  }
  c.restore();
}
export function examples() {
  for (const [id, colors] of [
    ["row-demo", [2, 3, 4, 1, 5, 4, 2]],
    ["color-demo", [1, 1, 1, 1, 1]],
  ] as const) {
    const c = add(el(id), colors.length * 20, 20);
    colors.forEach((color, x) => {
      gem(c, x, 0, color, 20);
    });
  }
}
export function preview(queue: Piece[]) {
  const root = el("next");
  root.replaceChildren();
  for (const p of queue) {
    const div = document.createElement("div");
    root.append(div);
    const { w, h } = size(p);
    const c = add(div, w * 20, h * 20);
    c.canvas.style.width = `${w * (h === 3 ? 1.18 : 1.55)}em`;
    for (const b of p) gem(c, b.x, b.y, b.color, 20);
  }
}
export function draw(game: Game, wave?: Wave, fall?: number) {
  const c = context(el("board"));
  const step = Math.max(24, Math.round((c.canvas.clientWidth * devicePixelRatio) / WIDTH));
  if (c.canvas.width !== WIDTH * step) {
    c.canvas.width = WIDTH * step;
    c.canvas.height = HEIGHT * step;
  }
  c.fillStyle = "#242343";
  c.fillRect(0, 0, WIDTH * step, HEIGHT * step);
  const gap = Math.max(1, Math.round(devicePixelRatio));
  c.fillStyle = "#10102b";
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      c.fillRect(x * step, y * step, step - gap, step - gap);
    }
  }
  // Draw over the completed grid: a moving cube spans two rows.
  if (wave && fall !== undefined) {
    for (const { x, y, color, distance } of wave.survivors) {
      gem(c, x, y + Math.min(fall, distance), color, step);
    }
    return;
  }
  const grid = wave?.before ?? game.board;
  grid.forEach((row, y) => {
    row.forEach((color, x) => {
      if (color) gem(c, x, y, color, step);
      if (wave?.removed.includes(y * WIDTH + x)) {
        c.fillStyle = "#fffeeac4";
        c.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
      }
    });
  });
  if (wave || game.phase === "over") return;
  for (const b of translate(game.active, game.x, game.landing))
    gem(c, b.x, b.y, b.color, step, true);
  for (const b of translate(game.active, game.x, game.y)) gem(c, b.x, b.y, b.color, step);
}
