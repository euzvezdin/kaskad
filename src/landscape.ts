// Seeded pixel art. Coordinates are in logical pixels, independent of screen density.
export function landscape(canvas: HTMLCanvasElement) {
  const h = 320,
    w = Math.round((h * canvas.clientWidth) / canvas.clientHeight);
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c || !w) return;
  let seed = 903;
  function rand(n = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed / 4294967296) * n;
  }
  const int = (n: number) => Math.floor(rand(n));
  const rect = (x: number, y: number, width: number, height: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height));
  };
  const sky = c.createLinearGradient(0, 0, 0, h);
  ["#100e36", "#1e1a55", "#463181", "#9260bd", "#fa879e", "#523891", "#151542"].forEach(
    (col, i) => {
      sky.addColorStop([0, 0.18, 0.38, 0.53, 0.67, 0.79, 1][i], col);
    },
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  function star(x: number, y: number, d: number) {
    rect(x - d, y, 2 * d + 1, 1, "#ffe2a8");
    rect(x, y - d, 1, 2 * d + 1, "#fff4d8");
    rect(x - 1, y - 1, 3, 3, "#ffeeb648");
  }
  for (let i = 0; i < w * 0.78; i++) {
    const x = int(w),
      y = int(180);
    if (y < 45 && Math.abs(x - w / 2) < 70) continue;
    if (i % 34 === 0) star(x, y, 1 + int(2));
    else rect(x, y, 1, 1, ["#857ed6", "#fff6da", "#b4a1f2", "#685db0"][int(4)]);
  }
  const mx = Math.floor(w * 0.853),
    my = w < 300 ? 26 : 58;
  const halo = c.createRadialGradient(mx, my, 5, mx, my, 46);
  halo.addColorStop(0, "#ffb77250");
  halo.addColorStop(1, "#ff968000");
  c.fillStyle = halo;
  c.fillRect(mx - 46, my - 46, 92, 92);
  for (let x = -15; x <= 15; x++)
    for (let y = -15; y <= 15; y++) {
      const r = Math.hypot(x, y);
      if (r <= 15 && Math.hypot(x - 6, y + 5) > 13.6)
        rect(mx + x, my + y, 1, 1, r > 14 ? "#ffbf76" : y > 10 ? "#ffcf85" : "#ffe6a3");
    }
  star(mx + 13, my - 7, 1);
  star(mx + 22, my + 6, 2);
  for (let i = 0; i < w / 14; i++) {
    const x = int(w),
      y = 86 + int(113);
    c.globalAlpha = 0.16 + rand(0.24);
    const color = y < 140 ? "#aa79ee" : "#ffb4cc";
    for (let k = 0; k < 8; k++) {
      const height = int(5) + 1;
      rect(x + int(54) - 27, y - height, 6 + int(30), height, color);
    }
    rect(x - 25, y + 3, 45, 1, color);
  }
  c.globalAlpha = 1;
  // Ridgelines and sunlit rock faces
  function range(base: number, rough: number, col: string, lit: string) {
    let noise = 0;
    const phase = rand(7);
    for (let x = 0; x < w; x++) {
      noise = noise * 0.91 + rand(3) - 1.5;
      const t = x + phase * 13;
      const peak = rough * (Math.abs(Math.sin(t / 43)) + 0.34 * Math.abs(Math.sin(t / 14))) + noise;
      const y = Math.floor(base + peak);
      rect(x, y, 1, 247 - y, col);
      if (Math.sin(t / 21.5) > 0)
        rect(x, y, 1, 1 + int(3) + Math.abs(rough * 0.52 - peak) * 0.54, lit);
    }
  }
  range(154, 41, "#7551ac", "#b57ac5");
  range(179, 36, "#473a8a", "#7455ac");
  range(202, 23, "#302964", "#513d89");
  function pine(x: number, y: number, height: number, col: string) {
    const top = y - height;
    rect(x, top, 1, height, col);
    for (let j = 2; j < height * 0.93; j++) {
      const b = Math.floor(
        j * 0.22 * (0.58 + ((j % (height / 5)) / (height / 5)) * 0.51) + rand(1.3),
      );
      rect(x - b, top + j, b * 2 + 1, 1, col);
      if (height > 32 && j % 3 === 0) rect(x - b - 1, top + j + 1, b * 2 + 3, 1, col);
    }
  }
  for (let x = 0; x < w; x += 2 + int(3))
    pine(x, 247, 6 + int(20) + 8 * Math.sin(x / 22), "#211e53");
  const lake = c.createLinearGradient(0, 246, 0, 320);
  lake.addColorStop(0, "#9363bf");
  lake.addColorStop(0.24, "#514098");
  lake.addColorStop(1, "#171742");
  c.fillStyle = lake;
  c.fillRect(0, 246, w, 74);
  for (let i = 0; i < w * 1.1; i++) {
    const x = int(w),
      y = 246 + int(73);
    rect(
      x,
      y,
      int(20),
      1,
      Math.abs(x - mx) < rand(34) ? "#ffbca8a1" : ["#c296ed55", "#1e185832"][int(2)],
    );
  }
  for (const side of [-1, 1]) {
    for (let d = 0; d < w * 0.42; d++) {
      const x = side === 1 ? d : w - d - 1;
      const y = 251 - Math.max(0, 24 - d * 0.18) + Math.sin(d / 12) * 2;
      if (d % 5 === 0) pine(x, y, 6 + int(12) + Math.max(0, 42 - d * 0.35), "#191641");
      rect(x, y, 1, 3 + Math.max(0, 22 - d * 0.13), "#191641");
    }
    for (let d = 0; d < w * 0.51; d++) {
      const x = side === 1 ? d : w - d - 1;
      const y = 266 + Math.sin(d / 16) * 4 + d * 0.31 + int(5);
      if (d % 10 === 0) pine(x, y, Math.max(0, 100 - d * 1.14) + int(48) + 10, "#0c0d29");
      rect(x, y, 1, Math.max(0, 320 - y), "#0c0d29");
      if (int(4) === 1) rect(x, y - 2, 2, 2, "#443576");
    }
  }
  for (let i = 0; i < w * 0.18; i++) {
    const x = int(w),
      y = 230 + int(90);
    if (Math.min(x, w - x) > w * 0.23) continue;
    rect(x - 1, y - 1, 3, 3, "#ff95461f");
    rect(x, y, 1, 1, "#ffca73");
  }
}
