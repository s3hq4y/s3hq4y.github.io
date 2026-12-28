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

export type KurisuPresetId = "pleased" | "calm" | "thinking" | "hello" | "wink";

export const siteConfig = {
  handle: "s3hq4y",
  displayName: "s3hq4y",
  reading: "@s3hq4y",
  pronouns: "Lab Member",
  siteUrl: "https://s3hq4y.github.io",
  email: "slashqwerty@outlook.com",
  avatar: "/images/avatar.jpg",
  coverImage: "/images/cover.jpg",
  github: {
    username: "s3hq4y",
    profileUrl: "https://github.com/s3hq4y",
    maxRepos: 6,
    cacheTtlMs: 10 * 60 * 1000,
  },
  links: [
    { label: "GitHub", href: "https://github.com/s3hq4y" },
    { label: "Email", href: "mailto:slashqwerty@outlook.com" },
  ] satisfies SocialLink[],
  showcase: {
    title: "Divergence",
    command: "git clone https://github.com/s3hq4y/s3hq4y.github.io",
    primaryLink: { label: "Live Lab", href: "https://s3hq4y.github.io" },
    repoLink: { label: "GitHub", href: "https://github.com/s3hq4y" },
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
