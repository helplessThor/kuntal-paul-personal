import { OWNER_PROFILE } from '../data/cosmosData';

export interface RepoMetric {
  name: string;
  stars: number;
  language: string | null;
  updatedAt: string;
  htmlUrl: string;
  description: string | null;
}

interface CachedGithubPayload {
  fetchedAt: number;
  repos: Record<string, RepoMetric>;
}

const CACHE_KEY = 'kuntal_portfolio_gh_repos_v1';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

interface RawGithubRepo {
  name?: string;
  stargazers_count?: number;
  language?: string | null;
  pushed_at?: string;
  updated_at?: string;
  html_url?: string;
  description?: string | null;
}

export async function fetchGithubRepos(): Promise<{
  repos: Record<string, RepoMetric>;
  source: 'live' | 'cached' | 'fallback';
}> {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedGithubPayload;
      if (parsed && typeof parsed.fetchedAt === 'number' && Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
        return { repos: parsed.repos ?? {}, source: 'cached' };
      }
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6500);
    const response = await fetch(OWNER_PROFILE.githubReposEndpoint, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return { repos: {}, source: 'fallback' };
    }

    const data = (await response.json()) as RawGithubRepo[];
    if (!Array.isArray(data)) {
      return { repos: {}, source: 'fallback' };
    }

    const repos: Record<string, RepoMetric> = {};
    for (const item of data) {
      if (!item.name) continue;
      repos[item.name.toLowerCase()] = {
        name: item.name,
        stars: typeof item.stargazers_count === 'number' ? item.stargazers_count : 0,
        language: item.language ?? null,
        updatedAt: item.pushed_at ?? item.updated_at ?? '',
        htmlUrl: item.html_url ?? `${OWNER_PROFILE.github}/${item.name}`,
        description: item.description ?? null,
      };
    }

    try {
      const payload: CachedGithubPayload = { fetchedAt: Date.now(), repos };
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }

    return { repos, source: 'live' };
  } catch {
    return { repos: {}, source: 'fallback' };
  }
}

export function formatRelativeDate(isoDate: string): string {
  if (!isoDate) return 'Active';
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 'Active';
  const diffDays = Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Updated today';
  if (diffDays === 1) return 'Updated 1d ago';
  if (diffDays < 30) return `Updated ${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `Updated ${months}mo ago`;
  const years = Math.floor(months / 12);
  return `Updated ${years}y ago`;
}
