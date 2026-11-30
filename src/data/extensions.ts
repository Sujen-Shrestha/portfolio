import * as si from "simple-icons";

export type Extension = {
  id: string;
  name: string;
  publisher: string;
  description: string;
  icon: { path?: string; hex: string; letter?: string };
  rating: number;
  usedIn: number;
  since: string;
  categories: string[];
  details: string;
  recommended?: boolean;
};

type SI = { path: string; hex: string };
const ic = (icon: SI | undefined, fallbackHex = "0078D4", letter?: string) =>
  icon ? { path: icon.path, hex: icon.hex } : { hex: fallbackHex, letter };

const ext = (e: Omit<Extension, "publisher"> & { publisher?: string }): Extension => ({ publisher: "sujen", ...e });

export const extensions: Extension[] = [
  ext({ id: "sujen.python", name: "Python", icon: ic(si.siPython), rating: 5, usedIn: 30, since: "2018", categories: ["Programming Languages"], description: "Daily driver for AI systems, APIs, data pipelines and automation.", details: "Python powers almost everything here: **FastAPI** microservices, **LangGraph** agents, RAG pipelines, forecasting models and scrapers.\n\n- 25+ FastAPI microservices at InfoDevelopers\n- TrackLab and the Discover module at Frost Digital Ventures\n- traceviz, Vidhi-AI and the Manim video generator" }),
  ext({ id: "sujen.fastapi", name: "FastAPI", icon: ic(si.siFastapi), rating: 5, usedIn: 25, since: "2022", categories: ["Web", "APIs"], description: "High-performance async APIs for AI products and data services.", details: "Built **25+ FastAPI microservices** that automated financial data acquisition (70% less manual ETL), plus the API gateway for Vidhi-AI and backends for the Techtrums health platform." }),
  ext({ id: "sujen.langgraph", name: "LangGraph", icon: ic(undefined, "1C3C3C", "LG"), rating: 5, usedIn: 6, since: "2024", categories: ["AI", "Agents"], description: "Stateful, multi-step LLM agents and report-generation workflows.", details: "- **TrackLab**: consolidated 40+ weekly status reports, from **2 days to under 10 minutes**\n- **SI8**: orchestration for report columns and narrative generation, top-ranked accuracy in internal benchmarks" }),
  ext({ id: "sujen.langchain", name: "LangChain", icon: ic(si.siLangchain), rating: 5, usedIn: 8, since: "2023", categories: ["AI", "RAG"], description: "Retrieval, prompt templates and LLM tooling.", details: "Used for RAG chatbots (USMLE First-Aid bot with Qdrant + Mixtral) and company-intelligence querying with custom prompt templates." }),
  ext({ id: "sujen.qdrant", name: "Qdrant", icon: ic(undefined, "DC244C", "Q"), rating: 5, usedIn: 5, since: "2023", categories: ["Vector Databases"], description: "Vector search for RAG pipelines.", details: "Vector store for Vidhi-AI's legal clauses, the USMLE chatbot, and the modular RAG pipeline that delivered **50% faster** responses." }),
  ext({ id: "sujen.weaviate", name: "Weaviate", icon: ic(undefined, "00B37E", "W"), rating: 4, usedIn: 2, since: "2024", categories: ["Vector Databases"], description: "Hybrid vector search for company intelligence.", details: "Part of the modular RAG pipeline at Frost Digital Ventures for context-aware company intelligence queries." }),
  ext({ id: "sujen.gemini", name: "Gemini API", icon: ic(si.siGooglegemini), rating: 5, usedIn: 3, since: "2025", categories: ["AI", "Voice"], description: "Realtime voice agents and multimodal LLM features.", details: "Powers the **voice receptionist** at Techtrums: a Gemini voice agent that calls health APIs through MCP." }),
  ext({ id: "sujen.mcp", name: "Model Context Protocol", icon: ic(undefined, "6E56CF", "MCP"), rating: 5, usedIn: 3, since: "2025", categories: ["AI", "Agents"], description: "Tool access for agents through MCP servers.", details: "Exposed health APIs to the voice agent as MCP tools so it can look up diets, recommendations and products mid-conversation." }),
  ext({ id: "sujen.knowledge-graphs", name: "Knowledge Graphs", icon: ic(undefined, "F59E0B", "KG"), rating: 5, usedIn: 3, since: "2025", categories: ["AI", "Data"], description: "GraphRAG and ontology-driven recommendations.", details: "Ingested Nepal and Australian health standards into a knowledge graph that drives **personalized pregnancy nutrition diets** and trimester-aware product tagging." }),
  ext({ id: "sujen.docker", name: "Docker", icon: ic(si.siDocker), rating: 5, usedIn: 15, since: "2022", categories: ["DevOps"], description: "Containerized services and one-command setups.", details: "Every recent project ships as a container. traceviz ships its web UI, CLI, mtr and geo data in **one unprivileged image**." }),
  ext({ id: "sujen.postgresql", name: "PostgreSQL", icon: ic(si.siPostgresql), rating: 4, usedIn: 10, since: "2021", categories: ["Databases"], description: "Primary relational database for APIs.", details: "Backbone for FastAPI services and analytics workloads." }),
  ext({ id: "sujen.mongodb", name: "MongoDB", icon: ic(si.siMongodb), rating: 4, usedIn: 4, since: "2022", categories: ["Databases"], description: "Document storage for scraped and semi-structured data.", details: "Stored the 40,000+ job-entry corpus used for CV-parsing R&D." }),
  ext({ id: "sujen.n8n", name: "n8n", icon: ic(si.siN8n), rating: 4, usedIn: 3, since: "2026", categories: ["Automation"], description: "Workflow automation glued to custom endpoints.", details: "Competitor-intelligence platform: tracks competitor posts and audiences, and delivers **weekly leads and Meta Ads insights**." }),
  ext({ id: "sujen.manim", name: "Manim", icon: ic(undefined, "5C6BC0", "M"), rating: 4, usedIn: 2, since: "2026", categories: ["Video", "Python"], description: "Programmatic math and explainer videos.", details: "Auto-generates **problem-solving videos per topic**, narrated by an open-source voice agent (Awasarlogic)." }),
  ext({ id: "sujen.pytorch", name: "PyTorch", icon: ic(si.siPytorch), rating: 4, usedIn: 4, since: "2021", categories: ["Machine Learning"], description: "Deep learning experiments and fine-tuning.", details: "Model experiments alongside TensorFlow and scikit-learn." }),
  ext({ id: "sujen.scikit-learn", name: "scikit-learn", icon: ic(si.siScikitlearn), rating: 5, usedIn: 8, since: "2020", categories: ["Machine Learning"], description: "Classic ML: classification, regression, pipelines.", details: "News classifiers (SVC, RFC, Naive Bayes) reaching **0.89 F1** on a Nepali news corpus." }),
  ext({ id: "sujen.pandas", name: "pandas", icon: ic(si.siPandas), rating: 5, usedIn: 12, since: "2020", categories: ["Data Science"], description: "Data wrangling and time-series analysis.", details: "Feature engineering for ARIMA / Exponential Smoothing forecasting with **90%+ accuracy**." }),
  ext({ id: "sujen.selenium", name: "Selenium", icon: ic(si.siSelenium), rating: 4, usedIn: 4, since: "2022", categories: ["Scraping"], description: "Resilient crawlers for real-world sites.", details: "Crawled lawcommission.gov.np for Vidhi-AI and scraped 40,000+ job entries with BeautifulSoup." }),
  ext({ id: "sujen.django", name: "Django", icon: ic(si.siDjango), rating: 4, usedIn: 4, since: "2021", categories: ["Web"], description: "Batteries-included web apps.", details: "Admin-heavy web apps and dashboards." }),
  ext({ id: "sujen.php", name: "PHP / CodeIgniter", icon: ic(si.siPhp), rating: 4, usedIn: 5, since: "2019", categories: ["Web"], description: "Production PHP services.", details: "Voxtra's **location-availability service** on CodeIgniter, storing coverage across Australia for fast lookups. Also the GPS tracking FYP." }),
  ext({ id: "sujen.sphinx", name: "Sphinx", icon: ic(si.siSphinx), rating: 5, usedIn: 5, since: "2024", categories: ["Documentation"], description: "Searchable, versioned documentation.", details: "Standardized docs for **5 major repos**, improving onboarding and handover efficiency by 40%." }),
  ext({ id: "sujen.git", name: "Git", icon: ic(si.siGit), rating: 5, usedIn: 30, since: "2018", categories: ["SCM"], description: "Version control for everything.", details: "Open the Source Control view to browse the career history as commits." }),
  ext({ id: "sujen.linux", name: "Linux", icon: ic(si.siUbuntu), rating: 5, usedIn: 30, since: "2019", categories: ["Platform"], description: "Ubuntu everywhere, including the server behind this site.", details: "This site runs on an **old Ubuntu laptop** with nginx. powercut-display-watch came from living with power cuts on Linux." }),
  ext({ id: "sujen.cloudflare", name: "Cloudflare Tunnel", icon: ic(si.siCloudflare), rating: 5, usedIn: 1, since: "2026", categories: ["Networking"], description: "Exposes this laptop-hosted site to the internet.", details: "sujenshrestha.com.np is served through a **Cloudflare Tunnel**: no open ports, no VPS. Check the PORTS tab in the panel." }),
  ext({ id: "sujen.hire-sujen", name: "Hire Sujen", recommended: true, icon: ic(undefined, "0078D4", "S"), rating: 5, usedIn: 0, since: "2026", categories: ["Productivity"], description: "Adds an AI Engineer to your team. Zero config.", details: "Installs a teammate who ships RAG pipelines, agents and automation, and writes the docs too.\n\n**Install** to start an email to Sujen." }),
];
