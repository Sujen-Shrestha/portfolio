export type Commit = { hash: string; message: string; body?: string; date: string; tags?: string[] };

export const careerCommits: Commit[] = [
  { hash: "7e1c0aa", message: "feat: voice receptionist on Gemini with MCP tools", body: "Custom voice receptionist that calls the platform's health APIs over MCP.", date: "2026-10-01" },
  { hash: "5b2d913", message: "feat: trimester-aware product tagging", body: "Automatic tagging that recommends products by pregnancy status and trimester.", date: "2026-09-10" },
  { hash: "c41f0e2", message: "feat: join Techtrums as Mid-level Team Lead & AI Engineer", body: "Knowledge-graph pregnancy nutrition platform aligned to Nepal and Australian health standards.", date: "2026-08-01", tags: ["HEAD -> main", "origin/main"] },
  { hash: "92ab7d4", message: "feat: competitor intelligence with n8n + Meta Ads insights", date: "2026-05-15" },
  { hash: "e8d1c55", message: "feat: AI & automation at Logitective Solutions", body: "Voxtra launch video generation, location-availability service, new-client tooling.", date: "2026-02-01" },
  { hash: "1f9e6b0", message: "feat: Awasarlogic contract - Manim video generation + bus ETA backend", date: "2026-02-01" },
  { hash: "b6c2a17", message: "perf: TrackLab cuts weekly reporting from 2 days to <10 min", body: "LangGraph app consolidating 40+ weekly status reports.", date: "2025-03-01" },
  { hash: "0d4e8f3", message: "feat: modular RAG pipeline on Weaviate + Qdrant (50% faster)", date: "2024-09-01" },
  { hash: "a3f7c19", message: "feat: Associate AI Engineer at Frost Digital Ventures", date: "2024-02-01", tags: ["v2.0"] },
  { hash: "64be2d8", message: "feat: 25+ FastAPI microservices for financial ETL (-70% manual work)", date: "2023-06-01" },
  { hash: "f2c9a6e", message: "chore: graduate B.E. Computer Science (CGPA 3.56)", date: "2023-03-01" },
  { hash: "9a8b7c6", message: "feat: Jr. AI Engineer at InfoDevelopers", date: "2022-12-01", tags: ["v1.0"] },
  { hash: "0000001", message: "init: print('hello, world')", body: "Started B.E. at Acme Engineering College.", date: "2018-09-01" },
];

export function timeAgo(iso: string, now = new Date()) {
  const s = Math.max(1, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [n, u] of units) if (s >= n) { const v = Math.floor(s / n); return `${v} ${u}${v > 1 ? "s" : ""} ago`; }
  return "just now";
}
