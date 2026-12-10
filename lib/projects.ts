/**
 * Project pages data layer (server-only, build time)
 *
 * Each file in content/projects/<slug>.json becomes a page at /<slug>.
 * The weekly sync job (scripts/sync-projects.ts) rewrites the generated fields
 * from the repo's README / releases / metadata. The `overrides` block is
 * hand-edited and never touched by the job - anything set there wins. `notes`
 * are hand-written facts the job must use when it rewrites the page.
 */

import fs from 'node:fs';
import path from 'node:path';

export interface ProjectContent {
  title: string;
  tagline: string;
  /** Overview, one paragraph per entry. */
  summary: string[];
  highlights: string[];
  tech: string[];
  status: 'active' | 'shipped' | 'archived';
}

export interface ProjectFile extends ProjectContent {
  slug: string;
  /** owner/name on GitHub. */
  repo: string;
  demo?: string | null;
  /**
   * Hand-written facts (e.g. from your resume) the sync job hands to Claude as
   * authoritative, so pages can state things the README doesn't. Never rewritten.
   */
  notes?: string[];
  /** Hand-written values that take precedence over generated ones. */
  overrides?: Partial<ProjectContent> & { demo?: string | null; hidden?: boolean };
  source?: { fingerprint: string; syncedAt: string };
}

export interface Project extends ProjectContent {
  slug: string;
  repo: string;
  repoUrl: string;
  demo: string | null;
  syncedAt: string | null;
}

export const PROJECTS_DIR = path.join(process.cwd(), 'content', 'projects');

/** Paths that a project slug must never shadow. */
export const RESERVED_SLUGS = new Set([
  'api', 'app', 'llms.txt', 'favicon.ico', 'robots.txt', 'sitemap.xml',
  'projects', 'static', 'public', '_next',
]);

const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && !RESERVED_SLUGS.has(slug);
}

export function resolveProject(file: ProjectFile): Project {
  const { overrides = {}, ...base } = file;
  const merged = { ...base, ...overrides };
  return {
    slug: file.slug,
    repo: file.repo,
    repoUrl: `https://github.com/${file.repo}`,
    title: merged.title,
    tagline: merged.tagline,
    summary: merged.summary ?? [],
    highlights: merged.highlights ?? [],
    tech: merged.tech ?? [],
    status: merged.status ?? 'active',
    demo: merged.demo ?? null,
    syncedAt: file.source?.syncedAt ?? null,
  };
}

export function readProjectFiles(dir = PROJECTS_DIR): ProjectFile[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as ProjectFile);
}

/** All visible project pages, newest sync first. */
export function getProjects(): Project[] {
  return readProjectFiles()
    .filter((f) => isValidSlug(f.slug) && !f.overrides?.hidden)
    .map(resolveProject)
    .sort((a, b) => (b.syncedAt ?? '').localeCompare(a.syncedAt ?? ''));
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}
