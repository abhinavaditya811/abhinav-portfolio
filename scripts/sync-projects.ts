/**
 * Sync project pages from GitHub.
 *
 *   npx tsx scripts/sync-projects.ts [--force] [--only <slug>]
 *
 * Candidates = your public repos tagged with the `portfolio` topic, plus every
 * repo already listed in content/projects/*.json (so repos owned by other
 * people or orgs can be added by hand with a stub file: {"slug","repo"}).
 *
 * For each candidate it fingerprints the README, latest release and repo
 * metadata. Only when that fingerprint changed does it ask Claude to rewrite
 * the page's generated fields. `overrides` in each file is never touched.
 *
 * Env: GH_TOKEN (optional, raises rate limits), ANTHROPIC_API_KEY,
 *      GITHUB_USERNAME (default abhinavaditya811),
 *      REPORT_PATH (markdown summary for the PR body / email, default .sync-report.md).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

import { PROJECTS_DIR, isValidSlug, readProjectFiles, type ProjectFile } from '../lib/projects';

const USERNAME = process.env.GITHUB_USERNAME || 'abhinavaditya811';
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const TOPIC = 'portfolio';
const README_CHAR_CAP = 60_000;
const SITE = 'https://1abhinavaditya.vercel.app';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : undefined;
const REPORT_PATH = process.env.REPORT_PATH || '.sync-report.md';

// ---------------------------------------------------------------------------
// GitHub
// ---------------------------------------------------------------------------

async function gh<T>(p: string): Promise<T | null> {
  const res = await fetch(`https://api.github.com${p}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${p} -> ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

interface Repo {
  full_name: string;
  name: string;
  description: string | null;
  homepage: string | null;
  topics?: string[];
  archived: boolean;
  fork: boolean;
  private: boolean;
  language: string | null;
  pushed_at: string;
}

interface RepoSnapshot {
  repo: Repo;
  readme: string;
  readmeSha: string | null;
  readmeTruncated: boolean;
  release: { tag_name: string; name: string | null; body: string | null } | null;
  commits: string[];
  fingerprint: string;
}

async function snapshot(fullName: string): Promise<RepoSnapshot | null> {
  const repo = await gh<Repo>(`/repos/${fullName}`);
  if (!repo) return null;

  const [readmeRes, release, commits] = await Promise.all([
    gh<{ sha: string; content: string }>(`/repos/${fullName}/readme`),
    gh<RepoSnapshot['release']>(`/repos/${fullName}/releases/latest`),
    gh<{ commit: { message: string } }[]>(`/repos/${fullName}/commits?per_page=15`),
  ]);

  const fullReadme = readmeRes ? Buffer.from(readmeRes.content, 'base64').toString('utf8') : '';
  const readmeTruncated = fullReadme.length > README_CHAR_CAP;

  const fingerprint = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        readme: readmeRes?.sha ?? null,
        release: release?.tag_name ?? null,
        description: repo.description,
        homepage: repo.homepage,
        topics: [...(repo.topics ?? [])].sort(),
        archived: repo.archived,
      }),
    )
    .digest('hex')
    .slice(0, 16);

  return {
    repo,
    readme: fullReadme.slice(0, README_CHAR_CAP),
    readmeSha: readmeRes?.sha ?? null,
    readmeTruncated,
    release,
    commits: (commits ?? []).map((c) => c.commit.message.split('\n')[0]),
    fingerprint,
  };
}

// ---------------------------------------------------------------------------
// Claude
// ---------------------------------------------------------------------------

const PageSchema = z.object({
  title: z.string(),
  tagline: z.string(),
  summary: z.array(z.string()),
  highlights: z.array(z.string()),
  tech: z.array(z.string()),
  status: z.enum(['active', 'shipped', 'archived']),
});

const SYSTEM = `You write project pages for a software engineer's portfolio site. Each page is read by recruiters and engineers deciding whether the work is real and interesting.

Write only from the material you are given: the repository data and any facts from the project's author. Do not invent metrics, users, customers, awards, team sizes, or results; if the material states a number, you may use it, otherwise describe what the system does and how. Where the README marks something as planned or not built, say it is planned, never that it exists.

Fields:
- title: the project's name, optionally followed by " - " and a 2-5 word descriptor.
- tagline: one sentence, under 20 words, saying what it does for whom.
- summary: 2-4 short paragraphs. What problem it solves, how it works (architecture and the interesting design decisions), and its current state.
- highlights: 3-6 concrete technical points, each one sentence, specific to this project.
- tech: 3-8 key technologies, as their usual proper names.
- status: "active" if work is ongoing or parts are unbuilt, "shipped" if it is complete and usable, "archived" if abandoned.

Plain, confident, technical prose. No marketing adjectives, no emoji, no markdown syntax inside strings.`;

// Created lazily so a run without credentials can still report what it found.
let client: Anthropic | undefined;
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

async function writePage(
  s: RepoSnapshot,
  notes: string[] = [],
): Promise<z.infer<typeof PageSchema>> {
  const material = [
    notes.length
      ? `Facts from the project's author (authoritative and current; prefer them over the README where they differ):\n${notes.map((n) => `- ${n}`).join('\n')}`
      : '',
    `Repository: ${s.repo.full_name}`,
    `Description: ${s.repo.description ?? '(none)'}`,
    `Primary language: ${s.repo.language ?? 'unknown'}`,
    `Topics: ${(s.repo.topics ?? []).join(', ') || '(none)'}`,
    `Homepage: ${s.repo.homepage || '(none)'}`,
    `Archived: ${s.repo.archived}`,
    `Last push: ${s.repo.pushed_at}`,
    s.release ? `Latest release: ${s.release.tag_name} ${s.release.name ?? ''}\n${s.release.body ?? ''}` : 'Latest release: (none)',
    `Recent commit messages (newest first):\n${s.commits.map((c) => `- ${c}`).join('\n') || '(none)'}`,
    `README${s.readmeTruncated ? ` (first ${README_CHAR_CAP} characters of a longer file)` : ''}:\n<readme>\n${s.readme || '(no README)'}\n</readme>`,
  ]
    .filter(Boolean)
    .join('\n\n');

  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(PageSchema) },
    system: SYSTEM,
    messages: [{ role: 'user', content: material }],
  });

  if (response.stop_reason === 'refusal') {
    throw new Error(`model declined (${response.stop_details?.category ?? 'no category'})`);
  }
  if (!response.parsed_output) {
    throw new Error(`no parseable output (stop_reason ${response.stop_reason})`);
  }
  return response.parsed_output;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function slugFor(repoName: string): string {
  return repoName.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
}

async function main() {
  const existing = new Map(readProjectFiles().map((f) => [f.repo.toLowerCase(), f]));

  // Opted-in repos (public, owned, tagged).
  const owned = (await gh<Repo[]>(`/users/${USERNAME}/repos?per_page=100&type=owner`)) ?? [];
  const tagged = owned.filter((r) => !r.fork && !r.private && (r.topics ?? []).includes(TOPIC));

  const candidates = new Map<string, { repo: string; file?: ProjectFile }>();
  for (const f of existing.values()) candidates.set(f.repo.toLowerCase(), { repo: f.repo, file: f });
  for (const r of tagged) {
    const key = r.full_name.toLowerCase();
    if (!candidates.has(key)) candidates.set(key, { repo: r.full_name });
  }

  const updated: string[] = [];
  const created: string[] = [];
  const unchanged: string[] = [];
  const errors: string[] = [];
  const waiting: string[] = [];

  for (const { repo, file } of candidates.values()) {
    const slug = file?.slug ?? slugFor(repo.split('/')[1]);
    if (ONLY && slug !== ONLY) continue;

    try {
      if (!isValidSlug(slug)) throw new Error(`slug "${slug}" is invalid or reserved`);

      const snap = await snapshot(repo);
      if (!snap) throw new Error('repo not found (deleted, renamed or private?)');

      if (!FORCE && file?.source?.fingerprint === snap.fingerprint) {
        unchanged.push(slug);
        continue;
      }

      if (!HAS_KEY) {
        waiting.push(slug);
        continue;
      }

      console.log(`→ ${slug}: generating from ${repo}`);
      const page = await writePage(snap, file?.notes);
      if (snap.repo.archived) page.status = 'archived';

      const homepage = snap.repo.homepage?.trim() || null;
      const next: ProjectFile = {
        slug,
        repo: snap.repo.full_name,
        ...page,
        demo: homepage && !homepage.startsWith(SITE) ? homepage : null,
        ...(file?.notes?.length ? { notes: file.notes } : {}),
        overrides: file?.overrides ?? {},
        source: { fingerprint: snap.fingerprint, syncedAt: new Date().toISOString() },
      };

      fs.mkdirSync(PROJECTS_DIR, { recursive: true });
      fs.writeFileSync(path.join(PROJECTS_DIR, `${slug}.json`), JSON.stringify(next, null, 2) + '\n');
      (file ? updated : created).push(slug);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`✗ ${slug}: ${msg}`);
      errors.push(`${slug} (${repo}): ${msg}`);
    }
  }

  const link = (s: string) => `- [/${s}](${SITE}/${s})`;
  const report = [
    `## Project pages sync`,
    created.length ? `### New pages\n${created.map(link).join('\n')}` : '',
    updated.length ? `### Updated pages\n${updated.map(link).join('\n')}` : '',
    errors.length ? `### Errors\n${errors.map((e) => `- ${e}`).join('\n')}` : '',
    waiting.length
      ? `### Waiting for ANTHROPIC_API_KEY\nThese repos changed but were not rewritten because no Anthropic key is set: ${waiting.join(', ')}`
      : '',
    unchanged.length ? `Unchanged: ${unchanged.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const runUrl = process.env.GITHUB_RUN_ID
    ? `\n\nRun log: ${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : '';
  fs.writeFileSync(REPORT_PATH, report + runUrl + '\n');
  console.log('\n' + report);

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `changed=${created.length + updated.length}\nerrors=${errors.length + waiting.length}\n`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
