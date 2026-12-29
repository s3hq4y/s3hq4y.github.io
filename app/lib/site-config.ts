export interface SocialLink {
  label: string;
  href: string;
}

export interface GitHubRepo {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  archived: boolean;
  language: { name: string; color: string | null } | null;
}

export interface BridgedSite {
  name: string;
  domain: string;
  route: string;
  protocol: "OpenAI" | "Anthropic" | "SSE";
}

export type KurisuPresetId = "pleased" | "calm" | "thinking" | "hello" | "wink";

const FEATURED_REPOS: GitHubRepo[] = [
  {
    name: "portal",
    description:
      "Turn a local folder into a public MCP endpoint — shell commands and file transfer over a tunnel.",
    url: "https://github.com/s3hq4y/portal",
    stars: 0,
    archived: false,
    language: { name: "TypeScript", color: "#3178c6" },
  },
  {
    name: "Premiano",
    description:
      "Falling-note piano rhythm game built with Bun, Vue 3 and TypeScript — 4K-S / 4K-M / 7K / 12K.",
    url: "https://github.com/s3hq4y/Premiano",
    stars: 0,
    archived: false,
    language: { name: "Vue", color: "#41b883" },
  },
];

export const siteConfig = {
  handle: "s3hq4y",
  displayName: "s3hq4y",
  reading: "@s3hq4y",
  pronouns: "Lab Member",
  siteUrl: "https://s3hq4y.github.io",
  email: "s9y@outlook.sg",
  avatar: "/images/avatar.jpg",
  coverImage: "/images/cover.jpg",
  github: {
    username: "s3hq4y",
    profileUrl: "https://github.com/s3hq4y",
    maxRepos: 6,
    cacheTtlMs: 10 * 60 * 1000,
  },
  featuredRepos: FEATURED_REPOS,
  links: [
    { label: "GitHub", href: "https://github.com/s3hq4y" },
    { label: "Email", href: "mailto:s9y@outlook.sg" },
  ] satisfies SocialLink[],
  showcase: {
    title: "Universal Web API",
    version: "v3.0.3",
    port: "8199",
    command: "python start.py  # http://127.0.0.1:8199/v1",
    repoLink: { label: "GitHub", href: "https://github.com/lumingya/universal-web-api" },
    releasesLink: {
      label: "Releases",
      href: "https://github.com/lumingya/universal-web-api/releases",
    },
    sites: [
      { name: "ChatGPT", domain: "chatgpt.com", route: "/v1/chat/completions", protocol: "OpenAI" },
      { name: "DeepSeek", domain: "chat.deepseek.com", route: "/v1/chat/completions", protocol: "SSE" },
      { name: "Gemini", domain: "gemini.google.com", route: "/v1/responses", protocol: "OpenAI" },
      { name: "Claude", domain: "claude.ai", route: "/v1/messages", protocol: "Anthropic" },
      { name: "Kimi", domain: "www.kimi.com", route: "/v1/chat/completions", protocol: "OpenAI" },
      { name: "Qwen", domain: "chat.qwen.ai", route: "/v1/chat/completions", protocol: "SSE" },
      { name: "Grok", domain: "grok.com", route: "/v1/responses", protocol: "SSE" },
      { name: "Doubao", domain: "www.doubao.com", route: "/v1/chat/completions", protocol: "OpenAI" },
      { name: "AI Studio", domain: "aistudio.google.com", route: "/v1/models", protocol: "OpenAI" },
      { name: "Arena AI", domain: "arena.ai", route: "/v1/messages", protocol: "Anthropic" },
    ] satisfies BridgedSite[],
    streamTokens: [
      "POST",
      "GET",
      "SSE",
      "200",
      "8199",
      "JSON",
      'DOM', 'data:', 'EOF', '/v1', 'chat', 'pool',
      "sync",
      "tool",
      "tabs",
      "auth",
      "msg",
      "resp",
      "cors",
      "http",
      "api",
      "key",
      "hook",
      "flow",
      "node",
    ],
  },
  live2d: {
    modelDir: "/live2d/Kurisu04",
    runtimeDir: "/live2d/runtime",
    defaultPreset: "calm" as KurisuPresetId,
    credit: "Kurisu 04 Live2D by @linaqruf_ × Astra",
  },
  fallbackRepos: [
    {
      name: "s3hq4y.github.io",
      description: "Personal homepage with WebGL2 dither shaders and interactive Live2D.",
      url: "https://github.com/s3hq4y/s3hq4y.github.io",
      stars: 0,
      archived: false,
      language: { name: "TypeScript", color: "#3178c6" },
    },
  ] satisfies GitHubRepo[],
} as const;

export function withBase(assetPath: string): string {
  if (/^https?:\/\//.test(assetPath) || assetPath.startsWith("mailto:")) return assetPath;
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base.slice(0, -1) : base;
  const cleanPath = assetPath.startsWith("/") ? assetPath : "/" + assetPath;
  return cleanBase + cleanPath;
}
