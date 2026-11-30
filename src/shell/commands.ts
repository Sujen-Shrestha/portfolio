import { ansi, terminal, type Executor } from "./terminal";
import { baseName, fileByPath, files, runOutput } from "../data/files";
import { education, experience, profile, projects, skills } from "../data/profile";
import { allThemes } from "../themes";
import { getState, setState } from "../state/store";
import * as A from "../state/actions";
import * as ed from "../editor/monaco";
import { matrix, snake } from "./games";
import { calc } from "./calc";
import { switchUser } from "../session";

const t = terminal;
const p = (s = "") => t.print(s);

let cwd = "";
const dirs = new Set(files.flatMap((f) => f.path.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"))));
const HOME = "/home/sujen/portfolio";

function resolve(arg = "") {
  let parts = arg.startsWith("/") || arg.startsWith("~") ? [] : cwd ? cwd.split("/") : [];
  for (const seg of arg.replace(/^~\/?/, "").replace(/^\/home\/sujen\/portfolio\/?/, "").split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts = parts.slice(0, -1);
    else parts.push(seg);
  }
  return parts.join("/");
}
const isDir = (path: string) => path === "" || dirs.has(path);
const contentOf = (path: string) => ed.getModel(path)?.getValue() ?? fileByPath(path)?.content ?? "";

function entries(dir: string) {
  const prefix = dir ? dir + "/" : "";
  const names = new Map<string, boolean>();
  for (const f of files) {
    if (!f.path.startsWith(prefix)) continue;
    const rest = f.path.slice(prefix.length).split("/");
    names.set(rest[0], rest.length > 1);
  }
  return [...names.entries()].sort(([a, ad], [b, bd]) => (ad === bd ? a.localeCompare(b) : ad ? -1 : 1));
}

const colorName = (name: string, dir: boolean) => (dir ? ansi.bblue(name) : name.endsWith(".py") ? ansi.green(name) : name.endsWith(".pdf") ? ansi.magenta(name) : name.endsWith(".html") ? ansi.yellow(name) : name);

const prompt = () => `${ansi.bgreen("sujen@portfolio")}:${ansi.bblue("~/portfolio" + (cwd ? "/" + cwd : ""))} ${ansi.yellow("(main)")}$ `;

const egg = () => A.achieve("easterEgg");

const jokes = [
  "Why did the Python programmer wear glasses? Because they couldn't C#.",
  "How many programmers does it take to change a light bulb? None, it's a hardware problem.",
  "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?'",
  "Why do Java developers wear glasses? Because they don't C#.",
  "What's a snake's favorite programming language? Python!",
  "Why was the JavaScript developer sad? Because they didn't Node how to Express themselves.",
  "I told my LLM a joke about recursion. It told me a joke about recursion. It told me a joke about recursion...",
  "There are 10 types of people: those who understand binary and those who don't.",
  "My RAG pipeline and I have a lot in common: we both retrieve snacks before generating anything.",
];

const zen = [
  "The Zen of Python, by Tim Peters", "",
  "Beautiful is better than ugly.", "Explicit is better than implicit.", "Simple is better than complex.", "Complex is better than complicated.",
  "Flat is better than nested.", "Sparse is better than dense.", "Readability counts.", "Special cases aren't special enough to break the rules.",
  "Although practicality beats purity.", "Errors should never pass silently.", "Unless explicitly silenced.",
  "In the face of ambiguity, refuse the temptation to guess.", "There should be one-- and preferably only one --obvious way to do it.",
  "Although that way may not be obvious at first unless you're Dutch.", "Now is better than never.", "Although never is often better than *right* now.",
  "If the implementation is hard to explain, it's a bad idea.", "If the implementation is easy to explain, it may be a good idea.",
  "Namespaces are one honking great idea -- let's do more of those!",
];

const banner = [
  " ____          _              ____  _                   _   _           ",
  "/ ___| _   _  (_) ___ _ __   / ___|| |__  _ __ ___  ___| |_| |__   __ _ ",
  "\\___ \\| | | | | |/ _ \\ '_ \\  \\___ \\| '_ \\| '__/ _ \\/ __| __| '_ \\ / _` |",
  " ___) | |_| | | |  __/ | | |  ___) | | | | | |  __/\\__ \\ |_| | | | (_| |",
  "|____/ \\__,_|_/ |\\___|_| |_| |____/|_| |_|_|  \\___||___/\\__|_| |_|\\__,_|",
  "            |__/                                                         ",
];

export function welcomeBanner() {
  const small = t.cols < 76;
  if (!small) banner.forEach((l) => p(ansi.cyan(l)));
  else p(ansi.bcyan("Sujen Shrestha"));
  p(`${ansi.bold(profile.role)} · ${profile.location} · ${ansi.dim("sujsh 1.0")}`);
  p(`Type ${ansi.byellow("help")} to get started, or try ${ansi.byellow("neofetch")}, ${ansi.byellow("snake")}, ${ansi.byellow("matrix")}.`);
  p();
}

const help = () => {
  const rows: [string, string][] = [
    ["about", "Who is Sujen?"], ["experience", "Work history"], ["projects", "Things I've built"], ["skills", "Tech stack"],
    ["education", "Degree and coursework"], ["contact", "Ways to reach me"], ["resume", "Open the resume (PDF)"],
    ["ls, cd, cat, pwd", "Explore the workspace"], ["code <file>", "Open a file in the editor"], ["python <file>", "Run a Python file (or start a REPL)"],
    ["git log | status | diff", "Inspect history and your edits"], ["theme [name]", "List or switch color themes"], ["neofetch", "System info"],
    ["ping", "Real round trip to the laptop serving this site"], ["guide", "How this site is self-hosted"], ["clear", "Clear the terminal"], ["exit", "Close the terminal"], ["logout", "Back to the login screen"],
  ];
  p(ansi.bold("Available commands:"));
  rows.forEach(([c, d]) => p(`  ${ansi.byellow(c.padEnd(24))}${d}`));
  p();
  p(`Try to find hidden Easter eggs! 🥚  ${ansi.dim("(psst: type secret)")}`);
  A.achieve("terminalHelp");
};

function lsCmd(args: string[]) {
  const flags = args.filter((a) => a.startsWith("-")).join("");
  const target = resolve(args.find((a) => !a.startsWith("-")) ?? "");
  if (fileByPath(target)) return p(colorName(baseName(target), false));
  if (!isDir(target)) return p(`ls: cannot access '${target}': No such file or directory`);
  const list = entries(target).filter(([n]) => flags.includes("a") || !n.startsWith("."));
  if (!flags.includes("l")) return p(list.map(([n, d]) => colorName(n, d)).join("  "));
  const date = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  p(`total ${list.length * 4}`);
  for (const [n, d] of list) {
    const path = (target ? target + "/" : "") + n;
    const size = d ? 4096 : fileByPath(path)?.kind === "pdf" ? 45944 : fileByPath(path)?.kind === "page" ? 31744 : contentOf(path).length;
    const sz = size > 1024 ? (size / 1024).toFixed(1) + "K" : String(size);
    p(`${d ? "drwxr-xr-x" : "-rw-r--r--"} 1 sujen sujen ${sz.padStart(6)} ${date} 22:40 ${colorName(n, d)}`);
  }
}

function catCmd(args: string[]) {
  if (!args.length) return p("cat: missing file operand");
  for (const a of args) {
    const path = resolve(a);
    const f = fileByPath(path);
    if (!f) p(isDir(path) ? `cat: ${a}: Is a directory` : `cat: ${a}: No such file or directory`);
    else if (f.kind === "page") p(`cat: ${a}: a rendered guide. Try ${ansi.byellow("open " + a)} or ${ansi.byellow("guide")}`);
    else if (f.kind === "pdf") p(`cat: ${a}: binary file. Try ${ansi.byellow("open " + a)}`);
    else p(contentOf(path).replace(/\n$/, ""));
  }
}

function openCmd(args: string[], cmd: string) {
  const a = args[0];
  if (!a || a === ".") {
    A.showView("explorer");
    return p(ansi.dim("Explorer focused."));
  }
  const path = resolve(a);
  if (!fileByPath(path)) return p(`${cmd}: ${a}: No such file or directory`);
  A.openFile(path);
  p(ansi.dim(`Opened ${path} in the editor.`));
}

async function runPython(args: string[]) {
  if (args[0] === "-c") {
    const code = args.slice(1).join(" ").replace(/^["']|["']$/g, "");
    return pyEval(code);
  }
  if (!args.length) return startRepl();
  const path = resolve(args[0]);
  const f = fileByPath(path);
  if (!f || !path.endsWith(".py")) return p(`python: can't open file '${HOME}/${path}': [Errno 2] No such file or directory`);
  if (path === "src/main.py") A.achieve("runMain");
  for (const line of runOutput(path)) {
    if (t.cancelled()) return p(ansi.red("KeyboardInterrupt"));
    p(line);
    await t.sleep(25);
  }
}

function pyEval(code: string) {
  const c = code.trim();
  if (!c) return;
  if (c === "import this") { egg(); return zen.forEach((l) => p(l)); }
  if (c === "import antigravity") { egg(); p("Opening https://xkcd.com/353/ ..."); A.openExternal("https://xkcd.com/353/"); return; }
  if (/^(exit|quit)\(\)$/.test(c)) return "exit";
  const pr = c.match(/^print\((.*)\)$/);
  if (pr) {
    const inner = pr[1].trim();
    const str = inner.match(/^(['"])(.*)\1$/);
    if (str) return p(str[2]);
    const v = calc(inner);
    return p(v === null ? `NameError: name '${inner}' is not defined` : String(v));
  }
  const v = calc(c);
  if (v !== null) return p(String(v));
  const str = c.match(/^(['"])(.*)\1$/);
  if (str) return p(`'${str[2]}'`);
  if (c === "sujen" || c === "sujen.skills") return p(JSON.stringify(c === "sujen" ? { name: profile.name, role: profile.role, location: profile.location } : skills, null, 2));
  if (c === "help") return p("Type help() for interactive help, or exit() to leave. Try: import this · 6 * 7 · print('hi') · sujen.skills");
  const name = c.match(/^[A-Za-z_]\w*/)?.[0];
  p(`Traceback (most recent call last):\n  File "<stdin>", line 1, in <module>\n${name ? `NameError: name '${name}' is not defined` : "SyntaxError: invalid syntax"}`);
}

function startRepl() {
  p("Python 3.12.3 (main, Oct 25 2026, 22:40:00) [GCC 13.2.0 · sujen edition] on linux");
  p('Type "help", "copyright", "credits" or "license" for more information.');
  t.pushExecutor({
    prompt: () => ">>> ",
    exec: (line) => {
      if (pyEval(line) === "exit") t.popExecutor();
    },
  });
}

function lcsDiff(a: string[], b: string[]) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: { op: " " | "-" | "+"; text: string }[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push({ op: " ", text: a[i] }); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) ops.push({ op: "+", text: b[j++] });
    else ops.push({ op: "-", text: a[i++] });
  }
  return ops;
}

function gitCmd(args: string[]) {
  const sub = args[0];
  const dirty = Object.keys(getState().dirty).filter((k) => getState().dirty[k] && !k.startsWith("Untitled-"));
  switch (sub) {
    case "log": {
      const oneline = args.includes("--oneline");
      for (const c of getState().commits) {
        const refs = c.tags?.length ? " " + ansi.yellow("(") + c.tags.map((r) => (r.startsWith("HEAD") ? ansi.bcyan(r) : ansi.byellow(r))).join(ansi.yellow(", ")) + ansi.yellow(")") : "";
        if (oneline) p(`${ansi.yellow(c.hash)}${refs} ${c.message}`);
        else {
          p(ansi.yellow(`commit ${c.hash}${"0".repeat(33)}`) + refs);
          p(`Author: ${profile.name} <${profile.email}>`);
          p(`Date:   ${new Date(c.date).toDateString()}`);
          p();
          p(`    ${c.message}`);
          if (c.body) p(`\n    ${c.body}`);
          p();
        }
      }
      return;
    }
    case "status":
      p("On branch main\nYour branch is up to date with 'origin/main'.\n");
      if (!dirty.length) return p("nothing to commit, working tree clean");
      p('Changes not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)');
      dirty.forEach((d) => p(ansi.red(`\tmodified:   ${d}`)));
      return p('\nno changes added to commit (use "git add" and/or "git commit -a")');
    case "diff":
      if (!dirty.length) return;
      for (const path of dirty) {
        p(ansi.bold(`diff --git a/${path} b/${path}`));
        p(ansi.bold(`--- a/${path}\n+++ b/${path}`));
        const ops = lcsDiff(ed.getBaseline(path).split("\n"), contentOf(path).split("\n"));
        const show = ops.map((o, i) => o.op !== " " || ops.slice(Math.max(0, i - 3), i + 4).some((x) => x.op !== " "));
        let gap = false;
        ops.forEach((o, i) => {
          if (!show[i]) { gap = true; return; }
          if (gap) { p(ansi.cyan("@@ ... @@")); gap = false; }
          p(o.op === "+" ? ansi.green("+" + o.text) : o.op === "-" ? ansi.red("-" + o.text) : " " + o.text);
        });
      }
      return;
    case "add":
      return p(ansi.dim(dirty.length ? `staged ${dirty.length} file(s)` : "nothing to add"));
    case "commit": {
      const mi = args.indexOf("-m");
      const msg = mi >= 0 ? args.slice(mi + 1).join(" ").replace(/^["']|["']$/g, "") : "";
      if (!dirty.length) return p("On branch main\nnothing to commit, working tree clean");
      if (!msg) return p('error: switch `m\' requires a value. Usage: git commit -m "message"');
      commitChanges(msg, dirty);
      return p(`[main ${getState().commits[0].hash}] ${msg}\n ${dirty.length} file(s) changed`);
    }
    case "branch":
      return p(`* ${ansi.green("main")}\n  open-to-work\n  feature/next-big-thing`);
    case "push":
      return p(`remote: Permission to Sujen's career denied. 😄\nfatal: unable to access 'https://github.com/Sujen-Shrestha/career.git/'\nhint: try ${ansi.byellow("hire")} instead.`);
    case "pull":
      return p("Already up to date.");
    case "blame":
      return p(`${ansi.yellow("c41f0e2")} (${profile.name} 2026-08-01) Everything in this repo.`);
    case undefined:
      return p("usage: git [--version] [--help] <command> [<args>]\n\nTry: git log, git status, git diff, git commit -m \"msg\"");
    default:
      return p(`git: '${sub}' is not a git command. See 'git --help'.`);
  }
}

export function commitChanges(message: string, paths: string[]) {
  ed.commitPaths(paths);
  const hash = Math.random().toString(16).slice(2, 9);
  setState((s) => ({
    commits: [{ hash, message, date: new Date().toISOString(), tags: ["HEAD -> main"] }, ...s.commits.map((c) => ({ ...c, tags: c.tags?.filter((x) => !x.startsWith("HEAD")) }))],
  }));
  A.log(`Committed ${paths.length} file(s): ${message}`);
}

function neofetch() {
  egg();
  const up = Math.max(1, Math.round((Date.now() - t.startedAt) / 60000));
  const theme = allThemes.find((x) => x.id === getState().settings.theme)?.label;
  const logo = [
    "      .-''''''-.     ", "    .'  _    _  '.   ", "   /   (o)  (o)   \\  ", "  |      .--.      | ", "  |     ( SS )     | ",
    "   \\     '--'     /  ", "    '.  \\____/  .'   ", "      '-.____.-'     ", "                     ", "                     ",
    "                     ", "                     ", "                     ", "                     ",
  ];
  const info = [
    `${ansi.bcyan("sujen")}@${ansi.bcyan("portfolio")}`,
    "-".repeat(15),
    `${ansi.bcyan("OS")}: Portfolio OS 2026.10 (Kathmandu edition)`,
    `${ansi.bcyan("Host")}: old laptop + Cloudflare Tunnel`,
    `${ansi.bcyan("Kernel")}: ${profile.role} 4.0 (years of experience)`,
    `${ansi.bcyan("Uptime")}: ${up} min${up > 1 ? "s" : ""}`,
    `${ansi.bcyan("Shell")}: sujsh 1.0`,
    `${ansi.bcyan("Resolution")}: ${window.innerWidth}x${window.innerHeight}`,
    `${ansi.bcyan("Theme")}: ${theme}`,
    `${ansi.bcyan("Languages")}: ${skills.Languages.slice(0, 5).join(", ")}`,
    `${ansi.bcyan("AI stack")}: LangGraph, LangChain, Qdrant, Gemini, MCP`,
    `${ansi.bcyan("Location")}: ${profile.location}`,
    `${ansi.bcyan("Contact")}: ${profile.email}`,
    "",
    [40, 41, 42, 43, 44, 45, 46, 47].map((c) => `\x1b[${c}m   `).join("") + "\x1b[0m",
  ];
  const narrow = t.cols < 70;
  info.forEach((line, i) => p(narrow ? line : ansi.cyan(logo[i] ?? " ".repeat(21)) + "  " + line));
}

async function ping(args: string[]) {
  const host = args[0] || location.hostname;
  const ok = host === location.hostname || host === "sujenshrestha.com.np" || host === "localhost";
  if (!ok) return p(`ping: ${host}: Name or service not known\n${ansi.dim("(this shell runs in your browser, so it can only reach the server that sent it)")}`);
  egg();
  p(`PING ${host}: HTTPS round trips to the laptop serving this page`);
  const times: number[] = [];
  for (let i = 0; i < 4 && !t.cancelled(); i++) {
    const t0 = performance.now();
    try {
      await fetch(`/?ping=${Date.now()}`, { method: "HEAD", cache: "no-store" });
      const ms = performance.now() - t0;
      times.push(ms);
      p(`reply from ${host}: seq=${i} time=${ms.toFixed(1)} ms`);
    } catch {
      p(`request timeout for seq ${i}`);
    }
    await t.sleep(700);
  }
  if (!times.length) return;
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  p(`\n--- ${host} ping statistics ---\n${times.length} packets transmitted, ${times.length} received, 0% packet loss`);
  p(`rtt min/avg/max = ${Math.min(...times).toFixed(1)}/${avg.toFixed(1)}/${Math.max(...times).toFixed(1)} ms`);
}

function cowsay(text: string) {
  egg();
  const msg = text || "Hire Sujen. Moo.";
  p(" " + "_".repeat(msg.length + 2));
  p(`< ${msg} >`);
  p(" " + "-".repeat(msg.length + 2));
  p("        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||");
}

async function rmCmd(args: string[]) {
  const joined = args.join(" ");
  if (/-\w*r\w*f|-\w*f\w*r/.test(joined) && /(^|\s)(\/|\*|~|\.)(\s|$)/.test(joined)) {
    egg();
    for (const f of ["bugs/", "procrastination.log", "imposter_syndrome.tmp", "node_modules/ (all 4GB of it)"]) {
      p(`removing ${f} ... ${ansi.green("done")}`);
      await t.sleep(300);
    }
    return p(`\nNice try 😄 Nothing important was harmed. The portfolio is ${ansi.bold("read-only")}.`);
  }
  p(`rm: cannot remove '${args.filter((a) => !a.startsWith("-")).join(" ") || ""}': Read-only file system (it's a portfolio)`);
}

function themeCmd(args: string[]) {
  const q = args.join(" ").toLowerCase();
  if (!q || q === "list") {
    const cur = getState().settings.theme;
    allThemes.forEach((th) => p(`${th.id === cur ? ansi.bgreen("* ") : "  "}${th.id.padEnd(14)}${ansi.dim(th.label)}`));
    return p(ansi.dim("\nUsage: theme <name>"));
  }
  const th = allThemes.find((x) => x.id === q || x.label.toLowerCase() === q || x.id.startsWith(q) || x.label.toLowerCase().startsWith(q));
  if (!th) return p(`theme: unknown theme '${q}'. Try: theme list`);
  A.setTheme(th.id);
  p(`Color theme set to ${ansi.bold(th.label)}.`);
}

function pip(args: string[]) {
  if (args[0] !== "install" || !args[1]) return p("Usage: pip install <package>");
  const pkg = args[1];
  const known = Object.values(skills).flat().some((s) => s.toLowerCase().replace(/[^a-z]/g, "") === pkg.toLowerCase().replace(/[^a-z]/g, ""));
  if (known) return p(`Requirement already satisfied: ${pkg} in /home/sujen (Sujen already knows it)`);
  p(`Collecting ${pkg}\n  Downloading ${pkg}-1.0.0-py3-none-any.whl (42 kB)\nSuccessfully installed ${pkg}-1.0.0 ${ansi.dim("(added to Sujen's learning list 📚)")}`);
}

const env: Record<string, string> = { USER: "sujen", HOME: "/home/sujen", SHELL: "/bin/sujsh", EDITOR: "code", LANG: "en_US.UTF-8", OPEN_TO_WORK: "true" };

type Handler = (args: string[], raw: string) => unknown;

const table: Record<string, Handler> = {
  help: help,
  clear: () => t.clear(),
  cls: () => t.clear(),
  ls: lsCmd,
  ll: (a) => lsCmd(["-la", ...a]),
  dir: lsCmd,
  cat: catCmd,
  less: catCmd,
  head: catCmd,
  code: (a) => openCmd(a, "code"),
  open: (a) => openCmd(a, "open"),
  cd: (a) => {
    const target = resolve(a[0] ?? "~");
    if (fileByPath(target)) return p(`cd: ${a[0]}: Not a directory`);
    if (!isDir(target)) return p(`cd: ${a[0]}: No such file or directory`);
    cwd = target;
  },
  pwd: () => p(HOME + (cwd ? "/" + cwd : "")),
  whoami: () => p("root (browsing Sujen's workspace)"),
  logout: () => { p("logout"); setTimeout(switchUser, 400); },
  hostname: () => p("knightmarecastle"),
  date: () => p(new Date().toString()),
  echo: (_a, raw) => p(raw.replace(/^echo\s*/, "").replace(/\$(\w+)/g, (_, k) => env[k] ?? (k === "PWD" ? HOME + (cwd ? "/" + cwd : "") : "")).replace(/^["']|["']$/g, "")),
  env: () => Object.entries(env).forEach(([k, v]) => p(`${k}=${v}`)),
  printenv: () => Object.entries(env).forEach(([k, v]) => p(`${k}=${v}`)),
  history: () => t.history.forEach((h, i) => p(`${String(i + 1).padStart(5)}  ${h}`)),
  uptime: () => {
    const m = Math.max(1, Math.round((Date.now() - t.startedAt) / 60000));
    p(` ${new Date().toLocaleTimeString([], { hour12: false })} up ${m} min,  1 user,  load average: 0.08, 0.04, 0.01`);
  },
  about: () => {
    p(ansi.bold(`${profile.name} · ${profile.role}`));
    p(profile.summary);
    p(`\nCurrently: ${ansi.bcyan(experience[0].title)} @ ${experience[0].company}`);
  },
  experience: () => {
    p(ansi.bold("Work Experience:"));
    experience.forEach((r) => {
      p(`  ${ansi.yellow(r.period.padEnd(21))}${ansi.bold(r.title)} @ ${r.company}`);
      r.highlights.forEach((h) => p(ansi.dim(`  ${" ".repeat(21)}• ${h}`)));
    });
  },
  projects: () => {
    p(ansi.bold("Projects:"));
    projects.forEach((pr, i) => p(`  ${String(i + 1).padStart(2)}. ${ansi.bcyan(pr.title)} ${ansi.dim("- " + pr.tech.join(", "))}`));
    p(`\nView more at: ${profile.github}`);
  },
  skills: () => {
    p(ansi.bold("Technical Skills:"));
    Object.entries(skills).forEach(([k, v]) => p(`  ${ansi.yellow(k.padEnd(11))} ${v.join(", ")}`));
  },
  education: () => {
    p(`${ansi.bold(education.degree)}, ${education.university} (${education.years})`);
    p(`${education.college} · CGPA ${education.cgpa}`);
    p(ansi.dim(`Coursework: ${education.coursework.join(", ")}`));
  },
  contact: () => {
    p(ansi.bold("Contact Information:"));
    p(`  Email:    ${profile.email}`);
    p(`  LinkedIn: ${profile.linkedin}`);
    p(`  GitHub:   ${profile.github}`);
    p(`  Website:  ${profile.website}`);
  },
  resume: () => { A.openFile("resume.pdf"); p("Opened resume.pdf in the editor. Download it with: Sujen: Download Resume (F1)."); },
  cv: () => table.resume([], ""),
  github: () => { A.openExternal(profile.github); p(`Opening ${profile.github} ...`); },
  linkedin: () => { A.openExternal(profile.linkedin); p(`Opening ${profile.linkedin} ...`); },
  email: () => { A.openExternal(`mailto:${profile.email}`); p(`Opening mail to ${profile.email} ...`); },
  guide: () => { A.openFile("guides/laptop-as-a-vps.html"); p(`Opened the guide in the editor. Share it: ${profile.website}/guides/laptop-vps/`); },
  hire: () => {
    egg();
    p(ansi.bgreen("🚀 Excellent choice!"));
    p(`Opening an email to ${profile.email} ...`);
    A.setExtensionState("sujen.hire-sujen", "enabled");
  },
  python: runPython,
  python3: runPython,
  pip,
  pip3: pip,
  git: gitCmd,
  neofetch,
  ping,
  theme: themeCmd,
  cowsay: (_a, raw) => cowsay(raw.replace(/^cowsay\s*/, "")),
  fortune: () => p(zen[2 + Math.floor(Math.random() * (zen.length - 2))]),
  joke: () => { egg(); p(jokes[Math.floor(Math.random() * jokes.length)]); },
  ascii: () => { egg(); banner.forEach((l) => p(ansi.cyan(l))); },
  banner: () => table.ascii([], ""),
  calc: () => p('Simple Calculator: type an expression like "2 + 2" or "(3 + 4) * 6".\nSupported: + - * / % ** and parentheses.'),
  "42": () => { egg(); p("The Answer to the Ultimate Question of Life, the Universe, and Everything"); },
  coffee: () => { egg(); p("☕ Here's your coffee! Now back to coding..."); },
  sudo: (a) => { egg(); p(a.length ? `You are already root. \nNice try anyway! This isn't a real terminal 😉` : "usage: sudo <command>  (not that it'll help 😉)"); },
  secret: () => {
    egg();
    p("🔒 You found a secret! 🔒");
    p("Here are all the Easter eggs:");
    [
      ["matrix", "Enter the Matrix (press q or Esc to exit)"], ["snake", "Play Snake (arrow keys / WASD)"], ["joke", "Get a programming joke"],
      ["import this", "The Zen of Python (also in the python REPL)"], ["ascii", "ASCII art"], ["6 * 7", "Use the shell as a calculator"], ["42", "The meaning of life"],
      ["coffee", "Virtual coffee"], ["konami", "↑ ↑ ↓ ↓ ← → ← → B A, anywhere on the page"], ["sudo", "Attempt to get admin access"],
      ["neofetch", "System info"], ["ping", "Real latency to the laptop in Kathmandu"], ["cowsay <text>", "Moo"], ["rm -rf /", "Go on, try it"],
      ["python", "REPL: try import antigravity"], ["hire", "The best command"],
    ].forEach(([c, d]) => p(`  - ${ansi.byellow(c)}: ${d}`));
  },
  konami: () => p("Now press: ↑ ↑ ↓ ↓ ← → ← → B A"),
  matrix: () => { egg(); return matrix(); },
  snake: () => { egg(); return snake(); },
  rm: rmCmd,
  vim: (a) => { egg(); p("Opening in the editor instead. You're welcome: no need to figure out how to exit. 😄"); if (a[0]) openCmd(a, "vim"); },
  vi: (a) => table.vim(a, ""),
  nano: (a) => table.vim(a, ""),
  emacs: (a) => table.vim(a, ""),
  man: (a) => p(a[0] ? `No manual entry for ${a[0]}. Try ${ansi.byellow("help")}.` : "What manual page do you want?"),
  exit: () => { p("logout"); setTimeout(() => setState({ panelVisible: false }), 300); },
  npm: () => p("npm WARN this is a Python household 🐍"),
  curl: () => p("curl: (6) Could not resolve host: this terminal runs in your browser. Try ping."),
};

export const commandNames = Object.keys(table);

function tokenize(line: string) {
  return (line.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((s) => s.replace(/^(["'])(.*)\1$/, "$2"));
}

export const shell: Executor = {
  prompt,
  async exec(line) {
    const raw = line.trim();
    if (!raw) return;
    A.log(`terminal: ${raw}`);
    if (raw.toLowerCase() === "import this") { egg(); return zen.forEach((l) => p(l)); }
    if (/^[\d\s+\-*/%^().]+$/.test(raw) && /\d/.test(raw) && raw !== "42") {
      const v = calc(raw);
      return p(v === null ? "Invalid expression" : `Result: ${v}`);
    }
    const [cmd, ...args] = tokenize(raw);
    const h = table[cmd.toLowerCase()];
    if (!h) return p(`Command not found: ${cmd}. Type "help" for available commands.`);
    await h(args, raw);
  },
  complete(line) {
    const parts = line.split(/\s+/);
    if (parts.length <= 1) return commandNames.filter((c) => c.startsWith(parts[0] ?? "")).sort();
    const word = parts[parts.length - 1];
    const slash = word.lastIndexOf("/");
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : "";
    const dir = resolve(dirPart);
    if (!isDir(dir)) return [];
    return entries(dir)
      .map(([n, d]) => dirPart + n + (d ? "/" : ""))
      .filter((n) => n.startsWith(word));
  },
};

export function initShell() {
  t.setShell(shell);
  t.onFirstOpen = welcomeBanner;
}
