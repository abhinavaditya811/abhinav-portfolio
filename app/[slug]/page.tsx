import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { siteConfig } from '@/config';
import { getProject, getProjects } from '@/lib/projects';
import { SectionHeading } from '@/components/Section';
import { Footer } from '@/components/Footer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ArrowUpRight } from '@/components/icons';

// Only slugs present in content/projects at build time exist; anything else 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const title = `${project.title} - ${siteConfig.metadata.author}`;
  return {
    title,
    description: project.tagline,
    alternates: { canonical: `/${project.slug}` },
    openGraph: { title, description: project.tagline, type: 'article', url: `/${project.slug}` },
    twitter: { card: 'summary', title, description: project.tagline },
  };
}

const STATUS_LABEL: Record<string, string> = {
  active: 'in progress',
  shipped: 'shipped',
  archived: 'archived',
};

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <div className="min-h-screen bg-bg text-text selection:bg-accent selection:text-bg">
      <header className="border-b border-border">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3 md:px-8">
          <Link href="/#projects" className="font-mono text-sm text-text-muted hover:text-text">
            <span className="text-accent">~/</span>projects/{project.slug}
          </Link>
          <ThemeToggle />
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-5 md:px-8">
        <article className="py-14 md:py-20">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="label inline-flex items-center gap-1.5 rounded-full border border-accent/30 px-2 py-0.5 text-[9px] text-accent">
              <span className="h-1 w-1 rounded-full bg-accent" />
              {STATUS_LABEL[project.status] ?? project.status}
            </span>
          </div>

          <h1 className="text-3xl font-semibold leading-tight md:text-4xl">{project.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-text-muted">{project.tagline}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-[10px] text-text-muted transition-colors hover:border-accent/50 hover:text-text"
            >
              source <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="label inline-flex items-center gap-1.5 rounded-md border border-accent/40 px-3 py-2 text-[10px] text-accent transition-colors hover:border-accent"
              >
                live demo <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <section className="mt-14">
            <SectionHeading index="01" title="Overview" />
            <div className="space-y-4 text-[15px] leading-relaxed text-text-muted">
              {project.summary.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>

          {project.highlights.length > 0 && (
            <section className="mt-14">
              <SectionHeading index="02" title="Highlights" />
              <ul className="space-y-3">
                {project.highlights.map((h, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-text-muted">
                    <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                    {h}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.tech.length > 0 && (
            <section className="mt-14">
              <SectionHeading index="03" title="Stack" />
              <div className="flex flex-wrap gap-1.5">
                {project.tech.map((t) => (
                  <span key={t} className="label rounded border border-border px-2 py-1 text-[9px] text-text-faint">
                    {t}
                  </span>
                ))}
              </div>
            </section>
          )}

          {project.syncedAt && (
            <p className="label mt-16 text-[9px] text-text-faint">
              synced from github · {project.syncedAt.slice(0, 10)}
            </p>
          )}
        </article>

        <Footer />
      </main>
    </div>
  );
}
