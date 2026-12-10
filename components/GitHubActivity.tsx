import Link from 'next/link';
import type { CalendarDay, GitHubActivity as Activity } from '@/lib/github';
import { ArrowUpRight } from './icons';

// GitHub's language colours for the languages most likely to appear.
const LANG_COLORS: Record<string, string> = {
  Python: '#3572A5',
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Java: '#b07219',
  'Jupyter Notebook': '#DA5B0B',
  HTML: '#e34c26',
  CSS: '#563d7c',
  'C++': '#f34b7d',
  C: '#555555',
  Go: '#00ADD8',
  Rust: '#dea584',
  Astro: '#ff5a03',
  Shell: '#89e051',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
};

export type ProjectLink = { slug: string; tagline: string };

function timeAgo(iso: string, now = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

function plural(n: number, word: string) {
  return `${n}${n === 100 ? '+' : ''} ${word}${n === 1 ? '' : 's'}`;
}

/**
 * "Currently building": repos ranked by recent activity, plus a 12-week
 * contribution heatmap. Repos with a project page link there and use its tagline.
 */
export function GitHubActivity({
  activity,
  projects = {},
}: {
  activity: Activity;
  /** Keyed by lower-cased owner/name. */
  projects?: Record<string, ProjectLink>;
}) {
  const { repos, windowDays, calendar } = activity;
  if (repos.length === 0 && !calendar) return null;

  return (
    <div>
      {calendar && <Heatmap weeks={calendar.weeks} total={calendar.total} />}

      {repos.length > 0 && (
        <>
          <p className="label mb-3 mt-10 text-[10px] text-text-faint">
            most active · {windowDays === 7 ? 'this week' : 'last 30 days'}
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {repos.map((repo) => {
              const project = projects[repo.repo.toLowerCase()];
              const cardClass =
                'group flex flex-col rounded-lg border border-border bg-surface/50 p-5 transition-colors hover:border-accent/40';
              const body = (
                <>
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <span className="font-mono text-sm font-medium text-text group-hover:text-accent">
                      {project ? `/${project.slug}` : repo.name}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-text-faint transition-colors group-hover:text-accent" />
                  </div>

                  {(project?.tagline || repo.description) && (
                    <p className="mb-3 text-sm leading-relaxed text-text-muted line-clamp-2">
                      {project?.tagline || repo.description}
                    </p>
                  )}

                  {repo.lastMessage && (
                    <p className="mb-4 flex-1 truncate font-mono text-xs text-text-faint">
                      <span className="text-accent">›</span> {repo.lastMessage}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-faint tnum">
                    {repo.language && (
                      <span className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: LANG_COLORS[repo.language] || 'rgb(var(--accent))' }}
                        />
                        {repo.language}
                      </span>
                    )}
                    {repo.commits > 0 && <span>{plural(repo.commits, 'commit')}</span>}
                    {repo.prs > 0 && <span>{plural(repo.prs, 'PR')}</span>}
                    <span>{timeAgo(repo.lastActiveAt)}</span>
                  </div>
                </>
              );

              return project ? (
                <Link key={repo.repo} href={`/${project.slug}`} className={cardClass}>
                  {body}
                </Link>
              ) : (
                <a key={repo.repo} href={repo.url} target="_blank" rel="noopener noreferrer" className={cardClass}>
                  {body}
                </a>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Heatmap: one hue (the accent), stepped by opacity; zero uses the border tone.
// ---------------------------------------------------------------------------

const LEVEL_CLASSES = [
  'bg-border',
  'bg-accent/30',
  'bg-accent/55',
  'bg-accent/80',
  'bg-accent',
];

function levelOf(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.ceil((count / max) * 4));
}

function fmtDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function Heatmap({ weeks, total }: { weeks: CalendarDay[][]; total: number }) {
  const max = Math.max(0, ...weeks.flat().map((d) => d.count));
  const weeksLabel = `${weeks.length} weeks`;

  return (
    <figure className="w-fit max-w-full">
      <figcaption className="mb-3 flex items-baseline justify-between gap-4">
        <span className="label text-[10px] text-text-faint">
          contributions · last {weeksLabel}
        </span>
        <span className="font-mono text-sm text-text tnum">{total}</span>
      </figcaption>

      <div
        role="img"
        aria-label={`${total} GitHub contributions in the last ${weeksLabel}`}
        className="flex gap-[3px] overflow-x-auto"
      >
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((d) => (
              <div
                key={d.date}
                title={`${fmtDate(d.date)}: ${d.count} contribution${d.count === 1 ? '' : 's'}`}
                className={`h-3 w-3 rounded-[2px] md:h-[14px] md:w-[14px] ${LEVEL_CLASSES[levelOf(d.count, max)]}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-text-faint" aria-hidden>
        less
        {LEVEL_CLASSES.map((c) => (
          <span key={c} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
        ))}
        more
      </div>

      {/* Table view for screen readers. */}
      <table className="sr-only">
        <caption>Weekly GitHub contributions</caption>
        <thead>
          <tr>
            <th>Week of</th>
            <th>Contributions</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w[0]?.date}>
              <td>{w[0] && fmtDate(w[0].date)}</td>
              <td>{w.reduce((n, d) => n + d.count, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
