export const profile = {
  name: "Sujen Shrestha",
  role: "AI Engineer",
  location: "Kathmandu, Nepal",
  email: "kneel.stha@gmail.com",
  phone: "+977-9846873239",
  github: "https://github.com/Sujen-Shrestha",
  linkedin: "https://www.linkedin.com/in/sujen-shrestha-923ab9229/",
  website: "https://sujenshrestha.com.np",
  summary:
    "AI Engineer with nearly 4 years of experience in data science, backend development, and advanced LLM implementation. " +
    "Builds and automates AI-driven systems using Python, FastAPI and LangGraph. Specialized in RAG pipelines, LLM optimization, " +
    "knowledge graphs, voice agents, and research on GraphRAG architectures.",
};

export type Role = { title: string; company: string; period: string; start: string; highlights: string[] };

export const experience: Role[] = [
  {
    title: "Mid-level Team Lead & AI Engineer (Contract)",
    company: "Techtrums",
    period: "Aug 2026 - Present",
    start: "2026-08-01",
    highlights: [
      "Building a pregnancy platform with personalized nutrition diets and health recommendations from a knowledge graph aligned to Nepal and Australian health standards",
      "Built an automatic tagging system that recommends products by pregnancy status / trimester",
      "Built a voice-agent platform on Gemini models for a custom voice receptionist, with MCP integration to call health APIs",
    ],
  },
  {
    title: "AI and Automation",
    company: "Logitective Solutions",
    period: "Feb 2026 - Jul 2026",
    start: "2026-02-01",
    highlights: [
      "Built video generation for the launch event of new ISP Voxtra",
      "Built Voxtra's location-availability service on PHP / CodeIgniter for fast coverage lookups across Australia",
      "Built an internal tool combining website vulnerability scanning with a custom automation form for new-client requirements",
      "Built a competitor-intelligence platform with n8n and custom endpoints for weekly leads and Meta Ads insights",
    ],
  },
  {
    title: "AI Engineer (Contract)",
    company: "Awasarlogic",
    period: "Feb 2026 - May 2026",
    start: "2026-02-01",
    highlights: [
      "Built a module that auto-generates problem-solving videos per topic using Python, Manim and an open-source voice agent",
      "Built the bus-module backend: route management, ETA estimation and arrival-delay notifications",
    ],
  },
  {
    title: "Associate AI Engineer",
    company: "Frost Digital Ventures Pvt. Ltd",
    period: "Feb 2024 - Feb 2026",
    start: "2024-02-01",
    highlights: [
      "Architected the Discover module integrating Apollo, Invicta and Wikipedia APIs: +60% company data coverage",
      "Developed TrackLab (LangGraph), consolidating 40+ weekly status reports: 2 days down to under 10 minutes",
      "Introduced LangGraph orchestration into SI8: top-ranked report accuracy in internal benchmarks",
      "Designed a modular RAG pipeline on Weaviate and Qdrant: 50% faster responses",
      "Led Sphinx documentation standardization across 5 major repos: 40% faster onboarding",
    ],
  },
  {
    title: "Jr. AI Engineer",
    company: "InfoDevelopers Pvt. Ltd",
    period: "Dec 2022 - Feb 2024",
    start: "2022-12-01",
    highlights: [
      "Automated financial data pipelines with 25+ FastAPI microservices: 70% less manual ETL",
      "Built ARIMA and Exponential Smoothing forecasting models with 90%+ accuracy",
      "Developed automated trading workflow logic for the TMS: +30% trade throughput",
      "Scraped and structured a labeled corpus of 40,000+ job entries with Selenium and BeautifulSoup",
    ],
  },
];

export type Project = { title: string; description: string; tech: string[]; url: string; year: string };

export const projects: Project[] = [
  { title: "traceviz", year: "2026", description: "Visual traceroute and MTR-style route monitor: hops on a live world map, per-hop loss/RTT/jitter, monitor mode and history, fully offline in one Docker image.", tech: ["Python", "TypeScript", "SQLite", "Docker"], url: "https://github.com/Sujen-Shrestha/traceviz" },
  { title: "Vidhi-AI", year: "2025", description: "RAG and legal ingestion engine for Nepalese law: scrapes the Law Commission, parses mixed Nepali/English PDFs and answers legal queries with vector search.", tech: ["Python", "FastAPI", "Qdrant", "Celery", "RabbitMQ", "OCR"], url: "https://github.com/Sujen-Shrestha/Vidhi-AI" },
  { title: "powercut-display-watch", year: "2026", description: "Switches a laptop + monitor setup to mirror mode with laptop speakers during a power cut, and restores the extended layout when power returns.", tech: ["Shell", "systemd", "GNOME", "PipeWire"], url: "https://github.com/Sujen-Shrestha/powercut-display-watch" },
  { title: "USMLE First-Aid Chatbot", year: "2024", description: "RAG chatbot built with LangChain, Qdrant, Hugging Face embeddings and Mixtral-8x7B.", tech: ["Python", "LangChain", "Qdrant", "LLM"], url: "https://github.com/Sujen-Shrestha/langchain" },
  { title: "In a Nutshell", year: "2023", description: "News summarization and classification webapp using TF-IDF and SVC / RFC / Naive Bayes (0.89 F1 on a Nepali news corpus).", tech: ["Python", "scikit-learn", "NLP"], url: "https://github.com/Sujen-Shrestha/In_a_nutshell" },
  { title: "GPS Tracking System", year: "2023", description: "IoT waste-vehicle tracking (final year project) with real-time routes and eSewa subscription billing.", tech: ["PHP", "Arduino", "GPS/GSM", "eSewa API"], url: "https://github.com/Sujen-Shrestha/GPS_tracking" },
  { title: "OCR Citizenship", year: "2023", description: "Optical Character Recognition system for citizenship documents (collaboration).", tech: ["Python", "OCR", "Computer Vision"], url: "https://github.com/sushilld/ocr_citizenship" },
  { title: "Face Filter Application", year: "2023", description: "Real-time face filter application using computer vision (collaboration).", tech: ["Python", "OpenCV"], url: "https://github.com/HordesOfGhost/Face_Filter" },
  { title: "SynoChat", year: "2023", description: "A chat application with real-time messaging capabilities.", tech: ["Python", "Real-time"], url: "https://github.com/Sujen-Shrestha/synochat" },
  { title: "School Management System", year: "2023", description: "School management system for administrative tasks.", tech: ["PHP", "MySQL"], url: "https://github.com/Sujen-Shrestha/schoolmanagement" },
  { title: "Corona Prediction Model", year: "2023", description: "Machine learning model for COVID-19 case prediction.", tech: ["Python", "Machine Learning", "Streamlit"], url: "https://github.com/Sujen-Shrestha/corona_prediciton" },
];

export const skills: Record<string, string[]> = {
  Languages: ["Python", "PHP", "JavaScript", "C", "C++", "SQL", "HTML", "CSS"],
  Frameworks: ["FastAPI", "Flask", "Django", "CodeIgniter", "LangChain", "LangGraph"],
  Databases: ["PostgreSQL", "MySQL", "MongoDB", "Weaviate", "Qdrant"],
  "ML / AI": ["scikit-learn", "NumPy", "pandas", "PyTorch", "TensorFlow"],
  "AI / Voice": ["Gemini API", "MCP", "Manim", "Knowledge Graphs", "Voice Agents"],
  Others: ["Docker", "Git", "n8n", "Linux", "Sphinx"],
  "Web Tools": ["Figma", "cPanel Hosting"],
};

export const education = {
  degree: "B.E. in Computer Science",
  university: "Purbanchal University",
  college: "Acme Engineering College, Sitapaila, Kathmandu",
  years: "2018 - 2023",
  cgpa: "3.56 / 4.0",
  coursework: ["Artificial Intelligence", "Data Mining", "DBMS", "Probability & Statistics", "Discrete Mathematics", "Advanced Computer Architecture"],
};
