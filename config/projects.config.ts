/**
 * Projects Configuration
 *
 * Hand-curated flagship projects. Breadth (and freshness) is carried by the
 * live GitHub section - tag a repo with the `showcase` topic on GitHub to
 * surface it there. Keep this list short and high-signal.
 */

export interface ProjectItem {
  name: string;
  url: string;
  description: string;
  // Tech stack tags (rendered as chips)
  tech?: string[];
  // Optional flag for in-progress work
  ongoing?: boolean;
  // Optional accolade line (award, venue, etc.)
  badge?: string;
  // Slug of a page in content/projects - the card links to /<slug> instead of url
  slug?: string;
}

export const projectsConfig = {
  title: "Featured Projects",
  items: [
    {
      name: "Settl - Payment & Compliance Agent",
      url: "https://github.com/settldown/settl-web",
      slug: "settl",
      description:
        "A 5-step multi-agent pipeline that runs payment outreach end to end on Python, FastAPI and Gemini, where only a customer's first message needs human approval. A 16-rule deterministic compliance engine screens every outbound message and AI voice call, and Stripe webhooks sync settlements to a Next.js dashboard. 271 automated tests.",
      tech: ["Python", "FastAPI", "Gemini", "Stripe", "ElevenLabs", "Next.js"],
      ongoing: true,
    },
    {
      name: "Coo - SMS-Controlled Local Agent for macOS",
      url: "https://github.com/abhinavaditya811/coo",
      slug: "coo",
      description:
        "Text your Mac and it acts: a Python kernel maps requests to AppleScript executors through JSON-schema structured outputs from Qwen on llama.cpp, so the LLM picks actions but never writes code. An always-on edge node handles auth and confirmations, with Tailscale-only binding and separate tokens.",
      tech: ["Python", "AppleScript", "llama.cpp", "Qwen", "Tailscale"],
      ongoing: true,
    },
    {
      name: "Workhuman HR Analytics Capstone",
      url: "https://github.com/carnageitself/HR-Capstone",
      description:
        "A 4-stage LLM document-processing pipeline over 1,000+ unstructured HR records - Llama-3-8B for NER + behavioral extraction, HDBSCAN clustering, and SLM/LLM routing that cut model costs ~10x.",
      tech: ["Llama 3", "HDBSCAN", "NER", "SLM/LLM Routing"],
      badge: "Nominated - Ferretti & Yamamura Award",
    },
    {
      name: "CiteConnect - MLOps & Citation Retrieval",
      url: "https://github.com/Cite-Connect",
      description:
        "Automated deployment of MiniLM-L6-v2 and SPECTER2 on Kubernetes with GitHub Actions, Docker and Airflow, with drift detection that triggers retraining, plus a Pinecone retrieval layer over 100K+ papers with hybrid semantic + citation-graph search.",
      tech: ["MLOps", "Airflow", "Kubernetes", "Pinecone"],
      badge: "Presented at Google Expo, Cambridge",
    },
    {
      name: "LA Crime Analysis - Tableau Dashboard",
      url: "https://public.tableau.com/app/profile/abhinav.aditya1054/viz/Salesforce20Sales20Cloud20-20Weighted20Sales20Pipeline_17438883798640/CrimeDashboard?publish=yes",
      description:
        "An analysis of 180K Los Angeles crime records, published as an interactive Tableau dashboard. Built at Northeastern's Data Mining Hackathon (2025), where it took 1st place.",
      tech: ["Tableau", "Python", "Data Analysis"],
      badge: "1st Place - NEU Data Mining Hackathon",
    },
    {
      name: "BIBOT - Business Intelligence Bot",
      url: "https://github.com/heisenberg1804/BIBOT-genBi-hackathon",
      description:
        "A LangChain multi-agent chatbot, built in a hackathon sprint, that turns user-uploaded CSVs into business-intelligence insights and visualisations.",
      tech: ["LangChain", "Multi-Agent", "Python"],
    },
  ] as ProjectItem[],
};

export type ProjectsConfig = typeof projectsConfig;
