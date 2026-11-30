import { education, experience, profile, projects, skills } from "./profile";

type Intent = { keys: RegExp; answer: () => string };

const intents: Intent[] = [
  { keys: /\b(hi|hello|hey|namaste|yo)\b/i, answer: () => `Namaste! 👋 I'm **SujenBot**. Ask me about Sujen's experience, projects, skills, education, or how to get in touch.` },
  {
    keys: /(current|now|today|present|where.*work|working)/i,
    answer: () => `Sujen is currently **${experience[0].title}** at **${experience[0].company}** (${experience[0].period}).\n\n${experience[0].highlights.map((h) => `- ${h}`).join("\n")}`,
  },
  { keys: /\b(rag|retrieval|vector|qdrant|weaviate|embedding)/i, answer: () => `RAG is Sujen's specialty: a modular pipeline on **Weaviate + Qdrant** with custom prompt templates delivered **50% faster** responses at Frost, and **Vidhi-AI** is a full RAG engine for Nepalese law (scraper → OCR/parsing → Qdrant → FastAPI).` },
  { keys: /(agent|langgraph|langchain|llm|gpt|gemini|mcp|voice)/i, answer: () => `Agents & LLMs: **LangGraph** (TrackLab: 2 days → under 10 minutes), a **Gemini voice receptionist** that calls health APIs over **MCP**, and LangChain RAG chatbots.` },
  { keys: /(site|website|vscode|vs code|how.*made|hosted|hosting)/i, answer: () => `This portfolio is a working VS Code clone: **Monaco** (VS Code's editor), **xterm.js** for the terminal, React, and codicons. It runs on nginx on a laptop in Kathmandu, exposed with **Cloudflare Tunnel**.` },
  {
    keys: /(experience|career|job|work|role|company|companies|journey)/i,
    answer: () => `Nearly **4 years** across ${experience.length} roles:\n\n${experience.map((r) => `- **${r.title}** · ${r.company} _(${r.period})_`).join("\n")}\n\nOpen \`src/experience.py\` for the details.`,
  },
  {
    keys: /(project|built|portfolio|github|repo)/i,
    answer: () => `Some highlights:\n\n${projects.slice(0, 5).map((p) => `- [${p.title}](${p.url}): ${p.description}`).join("\n")}\n\nAll ${projects.length} are in \`src/projects.py\`.`,
  },
  { keys: /(skill|stack|tech|language|framework|tool)/i, answer: () => Object.entries(skills).map(([k, v]) => `- **${k}:** ${v.join(", ")}`).join("\n") },
  { keys: /(education|degree|college|university|study|studied|cgpa|gpa)/i, answer: () => `**${education.degree}**, ${education.university} (${education.years})\n${education.college} · CGPA **${education.cgpa}**` },
  { keys: /(contact|email|reach|hire|available|linkedin|phone|connect)/i, answer: () => `Sujen is open to opportunities!\n\n- ✉️ [${profile.email}](mailto:${profile.email})\n- 💼 [LinkedIn](${profile.linkedin})\n- 🐙 [GitHub](${profile.github})\n- 📄 [Resume (PDF)](/resume.pdf)` },
  { keys: /(resume|cv|pdf)/i, answer: () => `Here's the [resume (PDF)](/resume.pdf). You can also open \`resume.pdf\` from the Explorer.` },
  { keys: /(where|location|based|live|nepal|kathmandu)/i, answer: () => `Based in **${profile.location}**. 🇳🇵 This very site is served from an old laptop there, through a Cloudflare Tunnel.` },
  { keys: /(joke|funny|laugh)/i, answer: () => `Why do Python developers wear glasses? Because they can't C#. 😄 (Try \`joke\` in the terminal for more.)` },
  { keys: /(easter|secret|egg|hidden)/i, answer: () => `Type \`secret\` in the terminal. 🥚 Also try the Konami code anywhere: ↑ ↑ ↓ ↓ ← → ← → B A` },
];

export const chatSuggestions = ["What is Sujen working on now?", "Tell me about RAG experience", "Show projects", "How do I contact Sujen?"];

export function answer(question: string): string {
  const hit = intents.find((i) => i.keys.test(question));
  return hit
    ? hit.answer()
    : `I'm a small offline bot, so I only know about Sujen. Try asking about **experience**, **projects**, **skills**, **education** or **contact**.`;
}
