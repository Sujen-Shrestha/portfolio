import { ansi, terminal as t } from "./terminal";

const ESC = "\x1b";
const enterAlt = () => t.write(`${ESC}[?1049h${ESC}[?25l${ESC}[2J${ESC}[H`);
const leaveAlt = () => t.write(`${ESC}[?25h${ESC}[?1049l`);
const isQuit = (d: string) => d === "q" || d === "Q" || d === ESC || d === "\x03";

export function matrix() {
  const glyphs = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789Z:.=*+-<>";
  const ch = () => glyphs[Math.floor(Math.random() * glyphs.length)];
  let cols = t.cols, rows = t.rows;
  let drops: number[] = [], lens: number[] = [];
  const seed = () => {
    cols = t.cols;
    rows = t.rows;
    drops = Array.from({ length: cols }, () => -Math.floor(Math.random() * rows * 2));
    lens = Array.from({ length: cols }, () => 6 + Math.floor(Math.random() * 16));
  };
  seed();
  enterAlt();
  const intro = "Wake up, Neo...";
  t.write(`${ESC}[${Math.floor(rows / 2)};${Math.max(1, Math.floor((cols - intro.length) / 2))}H${ansi.bgreen(intro)}`);
  let timer: number | undefined;
  const start = window.setTimeout(() => {
    t.write(`${ESC}[2J`);
    timer = window.setInterval(() => {
      let out = "";
      for (let c = 0; c < cols; c += 2) {
        const y = drops[c];
        if (y >= 0 && y < rows) out += `${ESC}[${y + 1};${c + 1}H${ESC}[1;97m${ch()}`;
        if (y - 1 >= 0 && y - 1 < rows) out += `${ESC}[${y};${c + 1}H${ESC}[0;32m${ch()}`;
        const tail = y - lens[c];
        if (tail >= 0 && tail < rows) out += `${ESC}[${tail + 1};${c + 1}H `;
        drops[c]++;
        if (tail > rows) {
          drops[c] = -Math.floor(Math.random() * rows);
          lens[c] = 6 + Math.floor(Math.random() * 16);
        }
      }
      const hint = " q / Esc to exit ";
      out += `${ESC}[${rows};${cols - hint.length}H${ESC}[0;30;42m${hint}${ESC}[0m`;
      t.write(out);
    }, 55);
  }, 1200);
  t.runApp({
    onData: (d) => {
      if (!isQuit(d)) return;
      clearTimeout(start);
      clearInterval(timer);
      leaveAlt();
      t.print(ansi.green("Exiting the Matrix..."));
      t.endApp();
    },
    onResize: seed,
  });
}

type P = { x: number; y: number };

export function snake() {
  const W = 20;
  const H = Math.max(8, Math.min(14, t.rows - 4));
  let best = 0;
  try {
    best = Number(localStorage.getItem("sujen-portfolio:snake") || 0);
  } catch {
    /* no storage */
  }
  let body: P[], dir: P, next: P, food: P, score: number, alive: boolean, paused: boolean;
  const reset = () => {
    body = [{ x: 8, y: Math.floor(H / 2) }, { x: 7, y: Math.floor(H / 2) }, { x: 6, y: Math.floor(H / 2) }];
    dir = next = { x: 1, y: 0 };
    score = 0;
    alive = true;
    paused = false;
    placeFood();
  };
  const placeFood = () => {
    do food = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) };
    while (body.some((b) => b.x === food.x && b.y === food.y));
  };
  const draw = () => {
    let out = `${ESC}[H`;
    out += `${ansi.bgreen("🐍 SNAKE")}  Score: ${ansi.byellow(String(score))}   Best: ${best}${ESC}[K\r\n`;
    out += "┌" + "─".repeat(W * 2) + "┐\r\n";
    for (let y = 0; y < H; y++) {
      out += "│";
      for (let x = 0; x < W; x++) {
        const i = body.findIndex((b) => b.x === x && b.y === y);
        if (i === 0) out += `${ESC}[1;92m██${ESC}[0m`;
        else if (i > 0) out += `${ESC}[32m██${ESC}[0m`;
        else if (food.x === x && food.y === y) out += `${ESC}[1;91m()${ESC}[0m`;
        else out += "  ";
      }
      out += "│\r\n";
    }
    out += "└" + "─".repeat(W * 2) + "┘\r\n";
    out += (alive ? (paused ? ansi.byellow("PAUSED · p to resume") : ansi.dim("arrows / WASD move · p pause · q quit")) : ansi.red(`GAME OVER · score ${score} · r restart · q quit`)) + `${ESC}[K`;
    t.write(out);
  };
  const tick = () => {
    if (!alive || paused) return;
    dir = next;
    const head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= W || head.y >= H || body.some((b) => b.x === head.x && b.y === head.y)) {
      alive = false;
      if (score > best) {
        best = score;
        try {
          localStorage.setItem("sujen-portfolio:snake", String(best));
        } catch {
          /* no storage */
        }
      }
      return draw();
    }
    body.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++;
      placeFood();
    } else body.pop();
    draw();
  };
  const dirs: Record<string, P> = {
    [`${ESC}[A`]: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
    [`${ESC}[B`]: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
    [`${ESC}[D`]: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
    [`${ESC}[C`]: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
  };
  reset();
  enterAlt();
  draw();
  const timer = window.setInterval(tick, 120);
  t.runApp({
    onData: (d) => {
      if (isQuit(d)) {
        clearInterval(timer);
        leaveAlt();
        t.print(`Thanks for playing! Final score: ${ansi.byellow(String(score))} ${score >= best && score > 0 ? ansi.bgreen("(new best!)") : ""}`);
        t.endApp();
        return;
      }
      if ((d === "r" || d === "R") && !alive) return reset(), draw();
      if (d === "p" || d === "P" || d === " ") return (paused = !paused), draw();
      const nd = dirs[d];
      if (nd && !(nd.x === -dir.x && nd.y === -dir.y)) next = nd;
    },
    onResize: draw,
  });
}
