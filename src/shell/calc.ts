// Recursive-descent arithmetic parser: + - * / % ** ^ and parentheses. Never uses eval.
export function calc(src: string): number | null {
  const tokens = src.match(/\d*\.?\d+(?:e[+-]?\d+)?|\*\*|[-+*/%^()]/gi);
  if (!tokens || tokens.join("") !== src.replace(/\s+/g, "")) return null;
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];

  function primary(): number {
    const tk = next();
    if (tk === "(") {
      const v = expr();
      if (next() !== ")") throw new Error("paren");
      return v;
    }
    if (tk === "-") return -primary();
    if (tk === "+") return primary();
    const n = Number(tk);
    if (tk === undefined || Number.isNaN(n)) throw new Error("num");
    return n;
  }
  function power(): number {
    const base = primary();
    if (peek() === "**" || peek() === "^") {
      next();
      return base ** power();
    }
    return base;
  }
  function term(): number {
    let v = power();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = next();
      const r = power();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function expr(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") v = next() === "+" ? v + term() : v - term();
    return v;
  }

  try {
    const v = expr();
    if (i !== tokens.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1e10) / 1e10;
  } catch {
    return null;
  }
}
