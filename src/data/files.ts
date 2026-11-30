import { education, experience, profile, projects, skills } from "./profile";

export type FileKind = "text" | "pdf" | "page";
export type VFile = { path: string; language: string; content: string; kind: FileKind; url?: string };

const py = (s: string) => s.replace(/^\n/, "");

const MAIN = py(`
"""
Sujen Shrestha - portfolio entry point.

Run me with F5, the play button above, or \`python src/main.py\` in the terminal.
"""
from about import About
from experience import Journey
from projects import ProjectManager
from skills import Skills
from contact import Contact


class Portfolio:
    def __init__(self):
        self.name = "Sujen Shrestha"
        self.role = "AI Engineer"
        self.location = "Kathmandu, Nepal"
        self.years_experience = 4
        self.open_to_work = True
        self.sections = ["intro", "journey", "projects", "skills", "contact"]

    def render(self):
        print(f"Welcome to {self.name}'s Portfolio")
        for section in self.sections:
            method = getattr(self, f"render_{section}")
            method()

    def render_intro(self):
        print(f"Hi, I'm {self.name}, an {self.role} from {self.location}.")
        About().display()

    def render_journey(self):
        Journey().timeline()

    def render_projects(self):
        print(f"{len(ProjectManager().projects)} projects loaded.")

    def render_skills(self):
        Skills().summary()

    def render_contact(self):
        Contact().say_hello()


if __name__ == "__main__":
    portfolio = Portfolio()
    portfolio.render()
`);

const ABOUT = py(`
class About:
    def __init__(self):
        self.name = "${profile.name}"
        self.role = "${profile.role}"
        self.location = "${profile.location}"
        self.coffee_per_day = 4
        self.bio = """
        AI Engineer with nearly 4 years of experience in data science,
        backend development, and advanced LLM implementation. I build and
        automate AI-driven systems using Python, FastAPI and LangGraph,
        and specialize in RAG pipelines, LLM optimization, knowledge
        graphs, voice agents, and research on GraphRAG architectures.
        Strong documentation advocate who enjoys mentoring and
        cross-functional collaboration.
        """
        self.education = {
            "degree": "${education.degree}",
            "university": "${education.university}",
            "college": "${education.college}",
            "years": "${education.years}",
            "cgpa": "${education.cgpa}",
        }
        self.interests = [
            "RAG & GraphRAG",
            "LLM Optimization",
            "Knowledge Graphs",
            "Voice Agents",
            "Automation",
            "Open Source",
        ]

    def display(self):
        print(f"Name: {self.name}")
        print(f"Role: {self.role}")
        print(f"Location: {self.location}")
        print("Interests: " + ", ".join(self.interests))


if __name__ == "__main__":
    About().display()
`);

const EXPERIENCE = py(`
from dataclasses import dataclass
from typing import List


@dataclass
class Role:
    title: str
    company: str
    period: str
    highlights: List[str]


class Journey:
    def __init__(self):
        self.roles = [
${experience
  .map(
    (r) => `            Role(
                title="${r.title}",
                company="${r.company}",
                period="${r.period}",
                highlights=[
${r.highlights.map((h) => `                    "${h}",`).join("\n")}
                ],
            ),`,
  )
  .join("\n")}
            # TODO: your company here? -> contact.py
        ]

    def timeline(self):
        for role in self.roles:
            print(f"{role.period:<22}{role.title} @ {role.company}")


if __name__ == "__main__":
    Journey().timeline()
`);

const PROJECTS = py(`
import json
from dataclasses import dataclass, asdict
from typing import List


@dataclass
class Project:
    title: str
    year: str
    description: str
    technologies: List[str]
    github: str


class ProjectManager:
    def __init__(self):
        self.projects = [
${projects
  .map(
    (p) => `            Project(
                title="${p.title}",
                year="${p.year}",
                description="${p.description}",
                technologies=[${p.tech.map((t) => `"${t}"`).join(", ")}],
                github="${p.url}",
            ),`,
  )
  .join("\n")}
        ]

    def get_project(self, title):
        return next((p for p in self.projects if p.title == title), None)

    def to_json(self):
        return json.dumps([asdict(p) for p in self.projects], indent=2)


if __name__ == "__main__":
    for p in ProjectManager().projects:
        print(f"{p.year}  {p.title:<26}{', '.join(p.technologies)}")
`);

const SKILLS = py(`
class Skills:
    stack = {
${Object.entries(skills)
  .map(([k, v]) => `        "${k}": [${v.map((s) => `"${s}"`).join(", ")}],`)
  .join("\n")}
    }

    focus = [
        "RAG pipelines",
        "LLM optimization",
        "Knowledge graphs",
        "Voice agents",
        "GraphRAG research",
    ]

    def summary(self):
        for group, items in self.stack.items():
            print(f"{group:>11}: {', '.join(items)}")


if __name__ == "__main__":
    Skills().summary()
`);

const CONTACT = py(`
from dataclasses import dataclass


@dataclass
class Contact:
    email: str = "${profile.email}"
    phone: str = "${profile.phone}"
    location: str = "${profile.location}"
    github: str = "${profile.github}"
    linkedin: str = "${profile.linkedin}"
    website: str = "${profile.website}"

    def say_hello(self):
        print(f"Let's build something together: {self.email}")


class ContactForm:
    def __init__(self, name="", email="", message=""):
        self.name = name
        self.email = email
        self.message = message

    def validate(self):
        if not self.name:
            return False, "Name is required"
        if "@" not in self.email:
            return False, "Invalid email format"
        if not self.message:
            return False, "Message is required"
        return True, "Form is valid"

    def submit(self):
        ok, reason = self.validate()
        if not ok:
            return False, reason
        print(f"Sending email to Sujen from {self.name} ({self.email})")
        return True, "Message sent successfully!"


if __name__ == "__main__":
    Contact().say_hello()
`);

const GITHUB = py(`
import requests

USERNAME = "Sujen-Shrestha"


def fetch_repos(username: str = USERNAME):
    """The projects tab of this portfolio was built from this call."""
    url = f"https://api.github.com/users/{username}/repos?sort=updated"
    response = requests.get(url, timeout=10)
    response.raise_for_status()
    return [
        {
            "name": repo["name"],
            "language": repo["language"],
            "description": repo["description"],
            "stars": repo["stargazers_count"],
        }
        for repo in response.json()
    ]


if __name__ == "__main__":
    for repo in fetch_repos():
        print(f"{repo['name']:<24}{repo['language'] or '-':<18}{repo['stars']} stars")
`);

const README = `# Sujen Shrestha

**AI Engineer** · Kathmandu, Nepal

> I build RAG pipelines, knowledge graphs, voice agents and automation with Python, FastAPI and LangGraph.

[Resume](resume.pdf) · [GitHub](${profile.github}) · [LinkedIn](${profile.linkedin}) · [${profile.email}](mailto:${profile.email})

## Now

**Mid-level Team Lead & AI Engineer** at **Techtrums** (Aug 2026 - present): a knowledge-graph-driven pregnancy nutrition platform, trimester-aware product tagging, and a Gemini voice receptionist wired to health APIs over MCP.

## Highlights

| Impact | Where |
| --- | --- |
| Weekly reporting cut from **2 days to under 10 minutes** with TrackLab (LangGraph) | Frost Digital Ventures |
| **50% faster** answers from a modular RAG pipeline on Weaviate + Qdrant | Frost Digital Ventures |
| **+60%** company data coverage from the Discover module | Frost Digital Ventures |
| **70% less** manual ETL with 25+ FastAPI microservices | InfoDevelopers |
| **90%+** forecasting accuracy with ARIMA / Exponential Smoothing | InfoDevelopers |

## Explore this workspace

| File | What's inside |
| --- | --- |
| [src/main.py](src/main.py) | Entry point - press **F5** to debug it |
| [src/about.py](src/about.py) | Bio, education, interests |
| [src/experience.py](src/experience.py) | Every role, with highlights |
| [src/projects.py](src/projects.py) | Projects, synced from GitHub |
| [src/skills.py](src/skills.py) | The stack |
| [src/contact.py](src/contact.py) | How to reach me |
| [resume.pdf](resume.pdf) | The one-pager |
| [guides/laptop-as-a-vps.html](guides/laptop-as-a-vps.html) | How this site is self-hosted |

## Guides

- [Your laptop as a VPS](guides/laptop-as-a-vps.html): how this site is hosted from an old laptop with Cloudflare Tunnel

## This is a working VS Code

- **Ctrl+P** quick open · **F1** command palette · **Ctrl+\`** terminal · **Ctrl+B** sidebar
- Edit any file, then open **Source Control** to see the diff, commit or discard it
- Try \`help\`, \`neofetch\`, \`ping\`, \`snake\` and \`matrix\` in the terminal. \`secret\` lists the rest.
- Ask the **Chat** (top right) anything about me

---

*Served from an old laptop in Kathmandu through a Cloudflare Tunnel.*
`;

const REQUIREMENTS = `# what it takes to run Sujen
python>=3.12
fastapi
langgraph
langchain
qdrant-client
weaviate-client
google-genai
mcp
coffee>=4.0        # cups per day
curiosity==inf
`;

const SETTINGS = `{
  "workbench.colorTheme": "Dark Modern",
  "editor.fontSize": 14,
  "editor.minimap.enabled": true,
  "python.defaultInterpreterPath": "/usr/bin/coffee",
  "sujen.openToWork": true,
  "sujen.hosting": "old laptop + Cloudflare Tunnel"
}
`;

const GITIGNORE = `__pycache__/
.env
node_modules/
bugs/
procrastination.log
`;

export const files: VFile[] = [
  { path: ".vscode/settings.json", language: "json", content: SETTINGS, kind: "text" },
  { path: "src/main.py", language: "python", content: MAIN, kind: "text" },
  { path: "src/about.py", language: "python", content: ABOUT, kind: "text" },
  { path: "src/experience.py", language: "python", content: EXPERIENCE, kind: "text" },
  { path: "src/projects.py", language: "python", content: PROJECTS, kind: "text" },
  { path: "src/skills.py", language: "python", content: SKILLS, kind: "text" },
  { path: "src/contact.py", language: "python", content: CONTACT, kind: "text" },
  { path: "src/github.py", language: "python", content: GITHUB, kind: "text" },
  { path: ".gitignore", language: "plaintext", content: GITIGNORE, kind: "text" },
  { path: "README.md", language: "markdown", content: README, kind: "text" },
  { path: "requirements.txt", language: "plaintext", content: REQUIREMENTS, kind: "text" },
  { path: "resume.pdf", language: "pdf", content: "", kind: "pdf" },
  { path: "guides/laptop-as-a-vps.html", language: "html", content: "", kind: "page", url: "/guides/laptop-vps/" },
];

export const fileByPath = (p: string) => files.find((f) => f.path === p);
export const baseName = (p: string) => p.split("/").pop() || p;

export type TreeNode = { name: string; path: string; children?: TreeNode[] };

export function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: "", path: "", children: [] };
  for (const p of paths) {
    const parts = p.split("/");
    let node = root;
    parts.forEach((part, i) => {
      const sub = parts.slice(0, i + 1).join("/");
      if (i === parts.length - 1) node.children!.push({ name: part, path: sub });
      else {
        let next = node.children!.find((c) => c.path === sub && c.children);
        if (!next) node.children!.push((next = { name: part, path: sub, children: [] }));
        node = next;
      }
    });
  }
  const sort = (n: TreeNode[]): TreeNode[] =>
    n
      .map((c) => (c.children ? { ...c, children: sort(c.children) } : c))
      .sort((a, b) => (!!b.children === !!a.children ? a.name.localeCompare(b.name) : b.children ? 1 : -1));
  return sort(root.children!);
}

export function runOutput(path: string): string[] {
  const about = [`Name: ${profile.name}`, `Role: ${profile.role}`, `Location: ${profile.location}`, "Interests: RAG & GraphRAG, LLM Optimization, Knowledge Graphs, Voice Agents, Automation, Open Source"];
  const timeline = experience.map((r) => `${r.period.padEnd(22)}${r.title} @ ${r.company}`);
  const skillLines = Object.entries(skills).map(([k, v]) => `${k.padStart(11)}: ${v.join(", ")}`);
  switch (path) {
    case "src/main.py":
      return [
        `Welcome to ${profile.name}'s Portfolio`,
        `Hi, I'm ${profile.name}, an ${profile.role} from ${profile.location}.`,
        ...about,
        ...timeline,
        `${projects.length} projects loaded.`,
        ...skillLines,
        `Let's build something together: ${profile.email}`,
      ];
    case "src/about.py":
      return about;
    case "src/experience.py":
      return timeline;
    case "src/projects.py":
      return projects.map((p) => `${p.year}  ${p.title.padEnd(26)}${p.tech.join(", ")}`);
    case "src/skills.py":
      return skillLines;
    case "src/contact.py":
      return [`Let's build something together: ${profile.email}`];
    case "src/github.py":
      return projects.filter((p) => p.url.includes("Sujen-Shrestha")).map((p) => `${p.url.split("/").pop()!.padEnd(24)}${p.tech[0].padEnd(18)}`);
    default:
      return [];
  }
}

export type MarkerDef = { path: string; find: string; severity: "error" | "warning" | "info"; message: string; source: string; code?: string };

export const markerDefs: MarkerDef[] = [
  { path: "src/main.py", find: "Shrestha", severity: "info", message: '"Shrestha": Unknown word.', source: "cSpell" },
  { path: "src/about.py", find: "coffee_per_day = 4", severity: "warning", message: "Value may be too low for a deadline week. Consider 6.", source: "sujen-lint", code: "caffeine-budget" },
  { path: "src/experience.py", find: "# TODO: your company here? -> contact.py", severity: "warning", message: "TODO: Unresolved TODO - hire Sujen to resolve.", source: "todo-tree" },
];
