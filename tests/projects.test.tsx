import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { FeaturedProjects } from '../components/FeaturedProjects';
import { getProjects, isValidSlug, resolveProject, type ProjectFile } from '../lib/projects';

const base: ProjectFile = {
  slug: 'demo',
  repo: 'someone/demo',
  title: 'Generated title',
  tagline: 'Generated tagline',
  summary: ['p1'],
  highlights: [],
  tech: ['Python'],
  status: 'active',
  demo: null,
};

describe('project content', () => {
  it('lets overrides win over generated fields', () => {
    const p = resolveProject({ ...base, overrides: { title: 'Mine', demo: 'https://x.dev' } });
    expect(p.title).toBe('Mine');
    expect(p.tagline).toBe('Generated tagline');
    expect(p.demo).toBe('https://x.dev');
    expect(p.repoUrl).toBe('https://github.com/someone/demo');
  });

  it('rejects slugs that would shadow real routes', () => {
    expect(isValidSlug('coo')).toBe(true);
    expect(isValidSlug('llms.txt')).toBe(false);
    expect(isValidSlug('api')).toBe(false);
    expect(isValidSlug('Bad Slug')).toBe(false);
  });

  it('loads every committed page with the fields the page renders', () => {
    const pages = getProjects();
    expect(pages.length).toBeGreaterThan(0);
    for (const p of pages) {
      expect(isValidSlug(p.slug)).toBe(true);
      expect(p.title && p.tagline).toBeTruthy();
      expect(p.summary.length).toBeGreaterThan(0);
    }
  });
});

describe('FeaturedProjects with pages', () => {
  it('links featured cards to their pages and lists the other pages', () => {
    render(
      <FeaturedProjects
        pages={[
          { slug: 'settl', title: 'Settl', tagline: 'invoices' },
          { slug: 'coo', title: 'Coo', tagline: 'text your mac' },
          { slug: 'side', title: 'Side', tagline: 'a side project' },
        ]}
      />,
    );
    expect(screen.getByText(/^Settl - /).closest('a')).toHaveAttribute('href', '/settl');
    expect(screen.getByText(/^Coo - /).closest('a')).toHaveAttribute('href', '/coo');
    expect(screen.getByText('/side').closest('a')).toHaveAttribute('href', '/side');
    expect(screen.queryByText('/settl')).toBeNull();
  });
});
