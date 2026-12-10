/**
 * Experience Configuration
 *
 * Work experience, internships, and education. Each entry's `description` is a
 * list of bullet points; HTML (e.g. <b>...</b>) is allowed inside a bullet.
 */

export interface ExperienceItem {
  // Company / institution name
  name: string;
  // Role / position / degree
  role: string;
  // Location, degree subtitle, etc.
  subtitle: string;
  // Date range
  timeline: string;
  // Bullet points
  description: string[];
  // Link to company / institution
  url: string;
  // Logo path (place in /public)
  logo: string;
}

export const experienceConfig = {
  work: {
    title: "Experience",
    items: [
      {
        name: "Asset Analytix",
        role: "Software Development Engineer II",
        subtitle: "Remote",
        timeline: "Oct 2026 - Present",
        description: [
          "Built a local AI assistant that answers reliability questions over 120K+ work orders, using a router and specialist sub-agents with tool calling and read-only text-to-SQL on Qwen3 via Ollama, keeping proprietary data on-premises.",
          "Engineered a Python and pandas pipeline that turns raw maintenance exports into analysis-ready SQLite tables with normalized dates and precomputed reliability metrics (MTBF, PM due dates), so answers rely on computed statistics.",
          "Designed a governance layer that auto-discovers table relationships and enforces column-level read-only access through SQLite's authorizer, grounding answers in validated business rules.",
        ],
        url: "",
        logo: "",
      },
      {
        name: "Radius",
        role: "SDE - Applied AI & Product Engineering",
        subtitle: "San Francisco, USA",
        timeline: "Jun 2023 - Jun 2024",
        description: [
          "Deployed a GenAI agent for natural-language property search over MLS listings, using AWS microservices with cosine-similarity retrieval and semantic caching, cutting query latency 40% (5s → 3s).",
          "Redesigned the customer-facing homepage in Next.js and React, targeting drop-off points found in Heap funnel analysis, lifting homepage sign-ups 19% in 3 months.",
          "Shipped product changes behind A/B tests across 1,000+ users, measuring each variant with event tracking and Metabase dashboards on MySQL, raising lead conversion 17%.",
        ],
        url: "https://radiusagent.com",
        logo: "/radiuslogo.jpg",
      },
      {
        name: "Radius",
        role: "SDE - DevOps & Platform",
        subtitle: "San Francisco, USA",
        timeline: "Jun 2022 - Jun 2023",
        description: [
          "Established CI/CD pipelines that test and gate every change before release, using GitHub Actions with automated test suites (78.3% coverage) and code-review gates, cutting build times 57%.",
          "Containerized core services and set up production monitoring with Docker on AWS and Prometheus real-time anomaly alerting, and led on-call triage and resolution.",
          "Launched Radius Rooms, a live video platform for educational and networking sessions, using WebRTC on Agora alongside web, Android, and iOS teams, scaling it to 500+ monthly active users.",
        ],
        url: "https://radiusagent.com",
        logo: "/radiuslogo.jpg",
      },
    ] as ExperienceItem[],
  },

  // Internships - sourced from LinkedIn. Logos pending; empty `logo` renders a
  // monogram placeholder. Bullets are minimal/factual - flesh out as needed.
  internships: {
    title: "Internships",
    items: [
      {
        name: "Thrillophilia",
        role: "Software Development Engineer Intern",
        subtitle: "Internship",
        timeline: "Jan 2022 - May 2022",
        description: [
          "Built and shipped web features in JavaScript, collaborating through Git-based workflows.",
        ],
        url: "https://www.thrillophilia.com",
        logo: "",
      },
      {
        name: "turf Football",
        role: "Senior Editor & Head of Product Development",
        subtitle: "Delhi, India",
        timeline: "May 2020 - Jan 2022",
        description: [
          "Led editorial and product for an Indian football platform covering news, transfers, and match analysis.",
          "Drove product development as Head of Product Development (Nov 2020 - Dec 2021).",
        ],
        url: "",
        logo: "",
      },
      {
        name: "Altorum Leren",
        role: "Software Engineer Intern",
        subtitle: "Internship",
        timeline: "Jun 2021 - Jul 2021",
        description: [
          "Contributed to engineering work using Git-based development workflows.",
        ],
        url: "https://www.altorumleren.com",
        logo: "",
      },
    ] as ExperienceItem[],
  },

  education: {
    title: "Education",
    items: [
      {
        name: "Northeastern University",
        role: "MS, Data Analytics Engineering",
        subtitle: "Boston, Massachusetts",
        timeline: "Aug 2024 - Apr 2026",
        description: [
          "<b>GPA: 3.87 / 4.0</b>",
          "<b>Relevant coursework:</b> MLOps, Applied Generative AI, Data Mining, Data Management for Analytics, Databases, Machine Learning.",
        ],
        url: "https://www.northeastern.edu/",
        logo: "/neulogo.png",
      },
      {
        name: "Manipal University Jaipur",
        role: "BTech, Computer & Communication Engineering",
        subtitle: "Jaipur, India",
        timeline: "Jun 2018 - Jun 2022",
        description: [
          "<b>CGPA: 8.13 / 10.0</b>",
          "<b>Leadership:</b> Captain of the university soccer team; co-mentor for Java at ACM MUJ.",
        ],
        url: "https://jaipur.manipal.edu/",
        logo: "/muj.png",
      },
    ] as ExperienceItem[],
  },
};

export type ExperienceConfig = typeof experienceConfig;
