import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { FeaturedProjects } from '../components/FeaturedProjects';
import { ExperienceList } from '../components/Experience';
import { GitHubActivity } from '../components/GitHubActivity';
import { OpenSourceContributions } from '../components/OpenSourceContributions';
import { projectsConfig, experienceConfig } from '../config';

describe('FeaturedProjects', () => {
  it('renders every curated project from config', () => {
    render(<FeaturedProjects />);
    for (const project of projectsConfig.items) {
      expect(screen.getByText(project.name)).toBeInTheDocument();
    }
  });
});

describe('ExperienceList', () => {
  it('renders each role and company from config', () => {
    render(<ExperienceList items={experienceConfig.work.items} />);
    for (const item of experienceConfig.work.items) {
      expect(screen.getByText(item.role)).toBeInTheDocument();
    }
    // Each Radius role shows the company name on its own entry.
    const radiusRoles = experienceConfig.work.items.filter((i) => i.name === 'Radius').length;
    expect(screen.getAllByText('Radius').length).toBe(radiusRoles);
  });
});

describe('GitHubActivity', () => {
  const activity = {
    windowDays: 7 as const,
    repos: [
      {
        repo: 'abhinavaditya811/coo',
        name: 'coo',
        url: 'https://github.com/abhinavaditya811/coo',
        description: null,
        language: 'Python',
        commits: 12,
        prs: 1,
        lastMessage: 'Add Tailscale-only binding',
        lastActiveAt: new Date().toISOString(),
      },
      {
        repo: 'someone/other',
        name: 'other',
        url: 'https://github.com/someone/other',
        description: 'Other repo',
        language: 'Go',
        commits: 1,
        prs: 0,
        lastMessage: null,
        lastActiveAt: new Date().toISOString(),
      },
    ],
    calendar: {
      total: 5,
      weeks: [[{ date: '2026-12-06', count: 0 }, { date: '2026-12-07', count: 5 }]],
    },
  };

  it('links repos with a project page internally and others to GitHub', () => {
    render(
      <GitHubActivity
        activity={activity}
        projects={{ 'abhinavaditya811/coo': { slug: 'coo', tagline: 'Text your Mac home' } }}
      />,
    );
    expect(screen.getByText('/coo').closest('a')).toHaveAttribute('href', '/coo');
    expect(screen.getByText('Text your Mac home')).toBeInTheDocument();
    expect(screen.getByText('12 commits')).toBeInTheDocument();
    expect(screen.getByText('other').closest('a')).toHaveAttribute('href', 'https://github.com/someone/other');
    expect(screen.getByText(/this week/)).toBeInTheDocument();
  });

  it('labels the heatmap with the contribution total', () => {
    render(<GitHubActivity activity={activity} />);
    expect(screen.getByRole('img', { name: /5 GitHub contributions/ })).toBeInTheDocument();
    expect(screen.getByTitle('Dec 7: 5 contributions')).toBeInTheDocument();
  });
});

describe('OpenSourceContributions', () => {
  it('renders contribution rows grouped by repo', () => {
    render(
      <OpenSourceContributions
        contributions={[
          {
            repo: 'carnageitself/HR-Capstone',
            owner: 'carnageitself',
            url: 'https://github.com/carnageitself/HR-Capstone',
            prCount: 2,
            lastTitle: 'testing change',
          },
        ]}
      />,
    );
    expect(screen.getByText('carnageitself/HR-Capstone')).toBeInTheDocument();
    expect(screen.getByText('2 merged PRs')).toBeInTheDocument();
  });
});
