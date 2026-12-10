/**
 * GitHub data layer (server-only)
 *
 * Fetches live data for the portfolio's GitHub sections:
 *   - activity: repos you pushed to / opened PRs on recently (last 7 days,
 *     widening to 30 when fewer than 3 repos were active), plus a ~12-week calendar
 *   - open-source contributions (merged PRs to repos you don't own)
 *
 * Everything is fetched server-side and cached for a day via unstable_cache,
 * so visitors get static pages, the token never reaches the browser, and the
 * data refreshes itself. When GITHUB_TOKEN is absent the functions degrade to
 * empty so the site still builds and renders.
 */

import { unstable_cache } from 'next/cache';

const USERNAME = process.env.GITHUB_USERNAME || 'abhinavaditya811';
const TOKEN = process.env.GITHUB_TOKEN;
const REVALIDATE_SECONDS = 60 * 60 * 24; // daily
const MAX_ACTIVE = 6;
/** Fewer active repos than this in 7 days widens the window to 30. */
const MIN_WEEKLY_REPOS = 3;
const MAX_OSS = 8;
const CALENDAR_WEEKS = 12;
const DAY = 24 * 60 * 60 * 1000;
/** Repos that are about the portfolio itself, not work worth showing. */
const EXCLUDED = new Set(
  [`${USERNAME}/${USERNAME}`, `${USERNAME}/abhinav-portfolio`].map((r) => r.toLowerCase()),
);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ActiveRepo {
  repo: string; // owner/name
  name: string;
  url: string;
  description: string | null;
  language: string | null;
  /** Commits you authored on the default branch within the window (capped at 100). */
  commits: number;
  /** Pull requests you opened within the window. */
  prs: number;
  lastMessage: string | null;
  lastActiveAt: string;
}

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface GitHubActivity {
  /** 7 when there was enough activity this week, otherwise 30. */
  windowDays: 7 | 30;
  repos: ActiveRepo[];
  /** Weeks (Sunday first) of days; null without a token or on error. */
  calendar: { total: number; weeks: CalendarDay[][] } | null;
}

export interface OpenSourceContribution {
  repo: string; // owner/name
  owner: string;
  url: string;
  prCount: number;
  lastTitle: string;
}

export interface GitHubData {
  activity: GitHubActivity;
  openSource: OpenSourceContribution[];
}

// ---------------------------------------------------------------------------
// Low-level fetch helpers
// ---------------------------------------------------------------------------

function restHeaders(): HeadersInit {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function restGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: restHeaders(),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) {
      console.error(`GitHub REST ${path} -> ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`GitHub REST ${path} failed`, err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Raw GitHub response shapes (only the fields we use)
// ---------------------------------------------------------------------------

interface RawRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  private: boolean;
}

interface RawEvent {
  type: string;
  created_at: string;
  repo: { name: string };
  payload: { action?: string };
}

interface RawCommit {
  commit: { message: string };
}

interface RawSearchIssues {
  items: { title: string; html_url: string; repository_url: string }[];
}

// ---------------------------------------------------------------------------
// Section fetchers
// ---------------------------------------------------------------------------

async function fetchActivity(): Promise<GitHubActivity> {
  // The public events feed covers ~90 days / 300 events, in pages of 100.
  const pages = await Promise.all(
    [1, 2, 3].map((page) =>
      restGet<RawEvent[]>(`/users/${USERNAME}/events/public?per_page=100&page=${page}`),
    ),
  );
  const events = pages.flatMap((p) => p ?? []);
  const now = Date.now();

  const tally = (days: number) => {
    const since = now - days * DAY;
    const byRepo = new Map<string, { score: number; prs: number; last: string }>();
    for (const e of events) {
      if (new Date(e.created_at).getTime() < since) continue;
      if (EXCLUDED.has(e.repo.name.toLowerCase())) continue;
      const isPush = e.type === 'PushEvent';
      const isPrOpen = e.type === 'PullRequestEvent' && e.payload.action === 'opened';
      if (!isPush && !isPrOpen) continue;
      const t = byRepo.get(e.repo.name) ?? { score: 0, prs: 0, last: e.created_at };
      t.score += isPrOpen ? 2 : 1;
      if (isPrOpen) t.prs += 1;
      if (e.created_at > t.last) t.last = e.created_at;
      byRepo.set(e.repo.name, t);
    }
    return byRepo;
  };

  let windowDays: 7 | 30 = 7;
  let tallied = tally(7);
  if (tallied.size < MIN_WEEKLY_REPOS) {
    windowDays = 30;
    tallied = tally(30);
  }

  const picked = [...tallied.entries()]
    .sort((a, b) => b[1].score - a[1].score || b[1].last.localeCompare(a[1].last))
    .slice(0, MAX_ACTIVE);

  const since = new Date(now - windowDays * DAY).toISOString();
  const repos = await Promise.all(
    picked.map(async ([fullName, t]): Promise<ActiveRepo | null> => {
      const [meta, commits] = await Promise.all([
        restGet<RawRepo>(`/repos/${fullName}`),
        restGet<RawCommit[]>(
          `/repos/${fullName}/commits?author=${USERNAME}&since=${since}&per_page=100`,
        ),
      ]);
      if (!meta || meta.private) return null;
      return {
        repo: meta.full_name,
        name: meta.name,
        url: meta.html_url,
        description: meta.description,
        language: meta.language,
        commits: commits?.length ?? 0,
        prs: t.prs,
        lastMessage: commits?.[0]?.commit.message.split('\n')[0] ?? null,
        lastActiveAt: t.last,
      };
    }),
  );

  return {
    windowDays,
    repos: repos.filter((r): r is ActiveRepo => r !== null),
    calendar: await fetchCalendar(),
  };
}

async function fetchCalendar(): Promise<GitHubActivity['calendar']> {
  const to = new Date();
  const from = new Date(to.getTime() - (CALENDAR_WEEKS * 7 - 1) * DAY);
  from.setUTCDate(from.getUTCDate() - from.getUTCDay()); // start on a Sunday

  const query = `query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { ...restHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        variables: { login: USERNAME, from: from.toISOString(), to: to.toISOString() },
      }),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) {
      console.error(`GitHub GraphQL -> ${res.status}`);
      return null;
    }
    const json = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: number;
              weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
            };
          };
        };
      };
    };
    const cal = json.data?.user?.contributionsCollection.contributionCalendar;
    if (!cal) return null;
    return {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w) =>
        w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
      ),
    };
  } catch (err) {
    console.error('GitHub GraphQL failed', err);
    return null;
  }
}

async function fetchMergedPRs(): Promise<OpenSourceContribution[]> {
  const data = await restGet<RawSearchIssues>(
    `/search/issues?q=${encodeURIComponent(
      `author:${USERNAME} is:pr is:merged`,
    )}&per_page=100&sort=created&order=desc`,
  );
  if (!data) return [];

  // Group merged PRs by repo, excluding the user's own repos -> real OSS work.
  const byRepo = new Map<string, OpenSourceContribution>();
  for (const item of data.items) {
    // repository_url: https://api.github.com/repos/{owner}/{name}
    const slug = item.repository_url.split('/repos/')[1];
    if (!slug) continue;
    const [owner] = slug.split('/');
    if (owner.toLowerCase() === USERNAME.toLowerCase()) continue;

    const existing = byRepo.get(slug);
    if (existing) {
      existing.prCount += 1;
    } else {
      byRepo.set(slug, {
        repo: slug,
        owner,
        url: `https://github.com/${slug}`,
        prCount: 1,
        lastTitle: item.title, // results are newest-first
      });
    }
  }

  return [...byRepo.values()]
    .sort((a, b) => b.prCount - a.prCount)
    .slice(0, MAX_OSS);
}

// ---------------------------------------------------------------------------
// Public, cached entry point
// ---------------------------------------------------------------------------

const EMPTY_ACTIVITY: GitHubActivity = { windowDays: 7, repos: [], calendar: null };

async function loadGitHubData(): Promise<GitHubData> {
  if (!TOKEN) return { activity: EMPTY_ACTIVITY, openSource: [] };

  const [activity, openSource] = await Promise.all([fetchActivity(), fetchMergedPRs()]);
  return { activity, openSource };
}

export const getGitHubData = unstable_cache(loadGitHubData, ['github-data-v2'], {
  revalidate: REVALIDATE_SECONDS,
  tags: ['github'],
});
