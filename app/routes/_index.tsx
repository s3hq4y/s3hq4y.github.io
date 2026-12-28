import { useEffect, useState } from "react";
import { NavHeader } from "~/components/nav-header";
import { HeroSection } from "~/components/hero-section";
import { DubiasSection } from "~/components/dubias-section";
import { ProjectsSection } from "~/components/projects-section";
import { ContactSection } from "~/components/contact-section";
import fingerprints from "~/lib/dubias-fingerprints.json";
import { fetchGitHubRepos } from "~/lib/github.client";
import { type GitHubRepo, siteConfig } from "~/lib/site-config";

export function meta() {
  const coverUrl = `${siteConfig.siteUrl}${siteConfig.coverImage}`;
  return [
    { title: siteConfig.displayName },
    { property: "og:type", content: "website" },
    { property: "og:url", content: siteConfig.siteUrl },
    { property: "og:title", content: siteConfig.displayName },
    { property: "og:image", content: coverUrl },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

export default function Index() {
  const [repos, setRepos] = useState<GitHubRepo[]>(() => [...siteConfig.fallbackRepos]);

  useEffect(() => {
    let alive = true;
    fetchGitHubRepos().then((fetched) => {
      if (alive && fetched.length > 0) setRepos(fetched);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <NavHeader />
      <main>
        <div data-pushed>
          <HeroSection />
          <DubiasSection fingerprints={fingerprints} />
          <ProjectsSection repos={repos} />
        </div>
        <ContactSection />
      </main>
    </>
  );
}
