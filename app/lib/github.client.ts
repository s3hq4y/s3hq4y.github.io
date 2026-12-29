import { type GitHubRepo, siteConfig } from "~/lib/site-config";

const CACHE_KEY = "s3hq4y_github_repos_v1";

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  C: "#555555",
  "C++": "#f34b7d",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
};

interface RawGitHubRepo {
  name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  archived: boolean;
  fork: boolean;
  language: string | null;
  pushed_at: string;
}

function mergeFeatured(repos: GitHubRepo[]): GitHubRepo[] {
  const byName = new Map(repos.map((repo) => [repo.name.toLowerCase(), repo]));
  const featured = siteConfig.featuredRepos.map(
    (repo) => byName.get(repo.name.toLowerCase()) ?? repo,
  );
  const featuredNames = new Set(featured.map((repo) => repo.name.toLowerCase()));
  const rest = repos.filter((repo) => !featuredNames.has(repo.name.toLowerCase()));
  return [...featured, ...rest].slice(0, siteConfig.github.maxRepos);
}

export async function fetchGitHubRepos(): Promise<GitHubRepo[]> {
  if (typeof window === "undefined") return [...siteConfig.fallbackRepos];

  try {
    const cachedRaw = sessionStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { timestamp: number; repos: GitHubRepo[] };
      if (Date.now() - cached.timestamp < siteConfig.github.cacheTtlMs && cached.repos.length > 0) {
        return mergeFeatured(cached.repos);
      }
    }
  } catch {
    // Ignore storage access errors.
  }

  try {
    const url = `https://api.github.com/users/${encodeURIComponent(siteConfig.github.username)}/repos?sort=updated&per_page=12`;
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const data = (await res.json()) as RawGitHubRepo[];
    if (!Array.isArray(data)) throw new Error("Unexpected GitHub API payload");

    const repos: GitHubRepo[] = data
      .filter((repo) => !repo.fork)
      .sort((a, b) => {
        if (a.archived !== b.archived) return Number(a.archived) - Number(b.archived);
        if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count;
        return Date.parse(b.pushed_at) - Date.parse(a.pushed_at);
      })
      .slice(0, siteConfig.github.maxRepos)
      .map((repo) => ({
        name: repo.name,
        description: repo.description,
        url: repo.html_url,
        stars: repo.stargazers_count,
        archived: repo.archived,
        language: repo.language
          ? { name: repo.language, color: LANGUAGE_COLORS[repo.language] ?? null }
          : null,
      }));

    if (repos.length === 0) return mergeFeatured([...siteConfig.fallbackRepos]);

    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), repos }));
    } catch {
      // Ignore storage quota errors.
    }
    return mergeFeatured(repos);
  } catch {
    return mergeFeatured([...siteConfig.fallbackRepos]);
  }
}
