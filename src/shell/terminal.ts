import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";

export type Executor = { prompt: () => string; exec: (line: string) => Promise<void> | void; complete?: (line: string) => string[] };
export type AppHandler = { onData: (d: string) => void; onResize?: () => void };

const ESC = "\x1b";
export const ansi = {
  bold: (s: string) => `${ESC}[1m${s}${ESC}[0m`,
  dim: (s: string) => `${ESC}[2m${s}${ESC}[0m`,
  red: (s: string) => `${ESC}[31m${s}${ESC}[0m`,
  green: (s: string) => `${ESC}[32m${s}${ESC}[0m`,
  yellow: (s: string) => `${ESC}[33m${s}${ESC}[0m`,
  blue: (s: string) => `${ESC}[34m${s}${ESC}[0m`,
  magenta: (s: string) => `${ESC}[35m${s}${ESC}[0m`,
  cyan: (s: string) => `${ESC}[36m${s}${ESC}[0m`,
  bgreen: (s: string) => `${ESC}[1;32m${s}${ESC}[0m`,
  bblue: (s: string) => `${ESC}[1;34m${s}${ESC}[0m`,
  bcyan: (s: string) => `${ESC}[1;36m${s}${ESC}[0m`,
  byellow: (s: string) => `${ESC}[1;33m${s}${ESC}[0m`,
};
// visible length of a string containing ANSI escapes
export const vlen = (s: string) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").length;

class TerminalService {
  term: Terminal;
  private fitAddon = new FitAddon();
  private opened = false;
  private buffer = "";
  private cursor = 0;
  history: string[] = [];
  private histIdx = 0;
  private busy = false;
  private cancelFlag = false;
  private app: AppHandler | null = null;
  private executors: Executor[] = [];
  private queue: string[] = [];
  readonly startedAt = Date.now();
  onFirstOpen: (() => void) | null = null;

  constructor() {
    this.term = new Terminal({
      fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, 'Droid Sans Mono', 'Ubuntu Mono', monospace",
      fontSize: 13,
      lineHeight: 1.2,
      cursorBlink: true,
      cursorStyle: "bar",
      scrollback: 3000,
      allowTransparency: false,
    });
    this.term.loadAddon(this.fitAddon);
    this.term.onData((d) => this.onData(d));
    this.term.onResize(() => this.app?.onResize?.());
  }

  setShell(exec: Executor) {
    this.executors = [exec];
  }

  attach(el: HTMLElement) {
    if (!this.opened) {
      this.term.open(el);
      this.opened = true;
      this.fit();
      this.onFirstOpen?.();
      this.prompt();
    } else if (this.term.element && this.term.element.parentElement !== el) {
      el.appendChild(this.term.element);
    }
    this.fit();
  }

  fit() {
    try {
      if (this.term.element?.offsetParent) this.fitAddon.fit();
    } catch {
      /* container not measurable yet */
    }
  }

  focus() {
    this.term.focus();
  }

  setTheme(theme: Record<string, string>) {
    this.term.options.theme = theme;
  }

  get cols() {
    return this.term.cols;
  }
  get rows() {
    return this.term.rows;
  }

  write(s: string) {
    this.term.write(s);
  }

  print(s = "") {
    this.term.write(s.replace(/\r?\n/g, "\r\n") + "\r\n");
  }

  private get exec() {
    return this.executors[this.executors.length - 1];
  }

  pushExecutor(e: Executor) {
    this.executors.push(e);
  }

  popExecutor() {
    if (this.executors.length > 1) this.executors.pop();
  }

  prompt() {
    this.buffer = "";
    this.cursor = 0;
    this.histIdx = this.history.length;
    this.term.write(this.exec.prompt());
  }

  private redraw() {
    this.term.write(`\r${ESC}[K${this.exec.prompt()}${this.buffer}`);
    const back = this.buffer.length - this.cursor;
    if (back > 0) this.term.write(`${ESC}[${back}D`);
  }

  private insert(text: string) {
    this.buffer = this.buffer.slice(0, this.cursor) + text + this.buffer.slice(this.cursor);
    this.cursor += text.length;
    if (this.cursor === this.buffer.length) this.term.write(text);
    else this.redraw();
  }

  cancelled() {
    return this.cancelFlag;
  }

  sleep(ms: number) {
    return new Promise<void>((r) => setTimeout(r, ms));
  }

  clear() {
    this.term.clear();
    if (!this.busy && !this.app) this.redraw();
  }

  reset() {
    this.app = null;
    this.busy = false;
    this.executors = this.executors.slice(0, 1);
    this.term.reset();
    this.onFirstOpen?.();
    this.prompt();
  }

  runApp(app: AppHandler) {
    this.app = app;
  }

  endApp() {
    this.app = null;
  }

  private async execute(line: string) {
    this.busy = true;
    this.cancelFlag = false;
    try {
      await this.exec.exec(line);
    } catch (err) {
      this.print(ansi.red(String(err)));
    }
    while (this.app) await this.sleep(50);
    this.busy = false;
    this.prompt();
    const next = this.queue.shift();
    if (next) this.typeAndRun(next);
  }

  /** Types a command into the prompt (visibly) and runs it, like VS Code's "Run Python File". */
  async runCommand(cmd: string) {
    if (this.busy || this.app) {
      this.queue.push(cmd);
      return;
    }
    await this.typeAndRun(cmd);
  }

  private async typeAndRun(cmd: string) {
    this.buffer = "";
    this.cursor = 0;
    this.redraw();
    for (const ch of cmd) {
      this.insert(ch);
      await this.sleep(12);
    }
    this.onData("\r");
  }

  private complete() {
    const before = this.buffer.slice(0, this.cursor);
    const matches = this.exec.complete?.(before) ?? [];
    if (!matches.length) return;
    const word = before.split(/\s+/).pop() ?? "";
    if (matches.length === 1) {
      const m = matches[0];
      this.insert(m.slice(word.length) + (m.endsWith("/") ? "" : " "));
      return;
    }
    let common = matches[0];
    for (const m of matches) while (!m.startsWith(common)) common = common.slice(0, -1);
    if (common.length > word.length) return this.insert(common.slice(word.length));
    this.term.write("\r\n" + matches.map((m) => (m.endsWith("/") ? ansi.bblue(m) : m)).join("  ") + "\r\n");
    this.redraw();
  }

  private onData(data: string) {
    if (this.app) return this.app.onData(data);
    if (this.busy) {
      if (data === "\x03") {
        this.cancelFlag = true;
        this.term.write("^C");
      }
      return;
    }
    switch (data) {
      case "\r":
        this.term.write("\r\n");
        {
          const line = this.buffer;
          if (line.trim() && this.history[this.history.length - 1] !== line) this.history.push(line);
          void this.execute(line);
        }
        return;
      case "\x7f":
      case "\b":
        if (this.cursor > 0) {
          this.buffer = this.buffer.slice(0, this.cursor - 1) + this.buffer.slice(this.cursor);
          this.cursor--;
          if (this.cursor === this.buffer.length) this.term.write("\b \b");
          else this.redraw();
        }
        return;
      case `${ESC}[3~`:
        if (this.cursor < this.buffer.length) {
          this.buffer = this.buffer.slice(0, this.cursor) + this.buffer.slice(this.cursor + 1);
          this.redraw();
        }
        return;
      case `${ESC}[A`:
        if (this.histIdx > 0) {
          this.histIdx--;
          this.buffer = this.history[this.histIdx];
          this.cursor = this.buffer.length;
          this.redraw();
        }
        return;
      case `${ESC}[B`:
        if (this.histIdx < this.history.length) {
          this.histIdx++;
          this.buffer = this.history[this.histIdx] ?? "";
          this.cursor = this.buffer.length;
          this.redraw();
        }
        return;
      case `${ESC}[C`:
        if (this.cursor < this.buffer.length) {
          this.cursor++;
          this.term.write(data);
        }
        return;
      case `${ESC}[D`:
        if (this.cursor > 0) {
          this.cursor--;
          this.term.write(data);
        }
        return;
      case `${ESC}[H`:
      case `${ESC}OH`:
      case "\x01":
        this.cursor = 0;
        return this.redraw();
      case `${ESC}[F`:
      case `${ESC}OF`:
      case "\x05":
        this.cursor = this.buffer.length;
        return this.redraw();
      case "\t":
        return this.complete();
      case "\x03":
        this.term.write("^C\r\n");
        return this.prompt();
      case "\x0c":
        this.term.clear();
        return this.redraw();
      case "\x15":
        this.buffer = this.buffer.slice(this.cursor);
        this.cursor = 0;
        return this.redraw();
      case "\x04":
        if (!this.buffer && this.executors.length > 1) {
          this.term.write("\r\n");
          this.popExecutor();
          return this.prompt();
        }
        return;
    }
    if (data.startsWith(ESC)) return;
    const lines = data.split(/\r\n|\r|\n/);
    lines.forEach((part, i) => {
      const clean = part.replace(/[\x00-\x1f]/g, "");
      if (clean) this.insert(clean);
      if (i < lines.length - 1) this.onData("\r");
    });
  }
}

export const terminal = new TerminalService();
