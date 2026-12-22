import { draw, el, examples, icon, logo, preview, setSymbols } from "./art.js";
import { type Action, Game, type Wave } from "./game.js";
import { landscape } from "./landscape.js";

let game = new Game();
let timer: number | undefined;
let waves: Wave[] = [];
const flashMs = 170;
const oneCellMs = 185;
let elapsed = 0;
let duration = 0;
let lastFrame = 0;
let frame = 0;
let bonusAnimation: Animation | undefined;
const play = el("play"),
  sound = el("sound"),
  help = el<HTMLDialogElement>("help-dialog");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let audio: AudioContext | undefined;
function load(key: string) {
  try {
    return localStorage.getItem(`kaskad.${key}`);
  } catch {
    return null;
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(`kaskad.${key}`, value);
  } catch {
    /* Private storage can be disabled. */
  }
}
let best = Number(load("best")) || 0;
let audible = load("audio") !== "off";
function tone(hz: number, duration = 0.08) {
  if (!audible || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const oscillator = audio.createOscillator(),
    gain = audio.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = hz;
  gain.gain.value = 0.1;
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}
sound.setAttribute("aria-pressed", String(audible));
sound.onclick = () => {
  audible = !audible;
  save("audio", audible ? "on" : "off");
  sound.setAttribute("aria-pressed", String(audible));
  tone(660);
};
function refresh() {
  const paused = game.phase === "paused",
    over = game.phase === "over",
    playing = game.phase === "playing";
  if (game.score > best) {
    best = game.score;
    save("best", String(best));
  }
  el("score").textContent = String(game.score).padStart(6, "0");
  el("score").classList.toggle("long", game.score >= 1e6);
  for (const [id, n] of Object.entries({
    best,
    level: game.level,
    lines: game.lines,
    groups: game.groups,
  }))
    el(id).textContent = String(n);
  el("overlay").hidden = !(paused || over);
  el("status").textContent = over ? "Игра окончена" : "Пауза";
  el("result").textContent = `Счёт • ${game.score}`;
  el("resume").textContent = over ? "Ещё раз" : "Продолжить";
  el("restart").hidden = over;
  const label = playing ? "Пауза" : paused ? "Продолжить" : over ? "Ещё раз" : "Играть";
  const span = play.querySelector("span"),
    i = play.querySelector("i");
  if (span && i && span.textContent !== label) {
    span.textContent = label;
    icon(i, playing ? "pause" : "play");
  }
  preview(game.queue);
  paint();
}
function schedule() {
  clearTimeout(timer);
  if (game.phase === "playing" && !waves.length)
    timer = window.setTimeout(() => move("tick"), game.interval);
}
function paint() {
  // All unsupported cells accelerate together. Each stops at its own support.
  const fall = elapsed < flashMs ? undefined : ((elapsed - flashMs) / oneCellMs) ** 2;
  draw(game, waves[0], fall);
}
function advanceWave(now: number) {
  elapsed += Math.max(0, now - lastFrame);
  lastFrame = now;
  if (elapsed < duration) {
    paint();
    frame = requestAnimationFrame(advanceWave);
    return;
  }
  waves.shift();
  showWave();
}
function resumeWave() {
  lastFrame = performance.now();
  frame = requestAnimationFrame(advanceWave);
  bonusAnimation?.play();
}
function clearWave() {
  cancelAnimationFrame(frame);
  bonusAnimation?.cancel();
  bonusAnimation = undefined;
  el("bonus").textContent = "";
  elapsed = 0;
}
function showWave() {
  clearWave();
  const wave = waves[0];
  if (!wave) {
    refresh();
    schedule();
    return;
  }
  const bonus = el("bonus");
  bonus.textContent = `+${wave.points}`;
  const longest = Math.max(0, ...wave.survivors.map((b) => b.distance));
  duration = motion.matches ? 140 : flashMs + oneCellMs * Math.sqrt(longest) + 60;
  if (!motion.matches)
    bonusAnimation = bonus.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-1.5em)", opacity: 0 }],
      { duration },
    );
  tone(wave.groups ? 790 : 990, 0.25);
  paint();
  resumeWave();
}
function toggle(restart = false) {
  if (restart || game.phase === "over") {
    clearWave();
    waves = [];
    game = new Game();
  }
  game.toggle();
  if (waves.length) {
    if (game.phase === "paused") {
      cancelAnimationFrame(frame);
      bonusAnimation?.pause();
    } else resumeWave();
  }
  tone(game.phase === "playing" ? 520 : 320, 0.15);
  refresh();
  schedule();
}
function move(action: Action) {
  if (waves.length || game.phase === "over" || game.phase === "paused") return;
  if (game.phase === "ready") toggle();
  const turns = game.turns;
  waves = game.act(action);
  if (turns !== game.turns || action === "down") refresh();
  else draw(game);
  if (waves.length) {
    clearTimeout(timer);
    showWave();
    return;
  }
  if (!game.fits(game.x, game.y)) tone(95, 0.45);
  else if (action !== "tick" || turns !== game.turns)
    tone(action === "rotate" ? 490 : turns !== game.turns ? 155 : 260);
  if (action === "tick" || turns !== game.turns) schedule();
}
play.onclick = el("resume").onclick = () => toggle();
el("restart").onclick = () => toggle(true);
let resumeAfterHelp = false;
el("help").onclick = () => {
  resumeAfterHelp = game.phase === "playing";
  if (resumeAfterHelp) toggle();
  help.showModal();
};
help.onclose = () => {
  if (resumeAfterHelp && !document.hidden) toggle();
};
const symbols = el<HTMLInputElement>("symbols");
symbols.checked = load("symbols") === "yes";
symbols.onchange = () => {
  setSymbols(symbols.checked);
  save("symbols", symbols.checked ? "yes" : "no");
  examples();
  refresh();
};
const keyMap: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "rotate",
  ArrowDown: "down",
  Space: "drop",
};
document.addEventListener("click", (event) => {
  if (event.detail > 0) (event.target as Element).closest("button")?.blur();
});
document.addEventListener("keydown", (e) => {
  if (help.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === "KeyP" || e.code === "Escape") {
    if (!e.repeat && ["playing", "paused"].includes(game.phase)) toggle();
    return;
  }
  if (!keyMap[e.code]) return;
  if (e.code === "Space" && document.activeElement?.matches("button:focus-visible")) return;
  e.preventDefault();
  const action = keyMap[e.code];
  if (e.repeat && (action === "drop" || action === "rotate")) return;
  move(action);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.phase === "playing") toggle();
});
for (const button of document.querySelectorAll<HTMLButtonElement>("button[data-action]")) {
  button.onclick = () => move(button.dataset.action as Action);
}
const board = el("board");
let start: { x: number; y: number } | undefined;
board.onpointerdown = (e) => {
  board.setPointerCapture(e.pointerId);
  start = { x: e.clientX, y: e.clientY };
};
board.onpointercancel = () => {
  start = undefined;
};
board.onpointerup = (e) => {
  if (!start) return;
  const dx = e.clientX - start.x,
    dy = e.clientY - start.y;
  start = undefined;
  if (Math.abs(dy) > Math.abs(dx) && dy > 30) move("drop");
  else if (Math.abs(dx) > 16) {
    const steps = Math.max(1, Math.round((Math.abs(dx) * 10) / board.clientWidth));
    for (let i = 0; i < steps; i++) move(dx > 0 ? "right" : "left");
  } else move("rotate");
};
function resize() {
  landscape(el("sky"));
  paint();
}
window.addEventListener("resize", resize);
logo();
setSymbols(symbols.checked);
examples();
resize();
refresh();
