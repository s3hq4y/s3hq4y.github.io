import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Braces,
  Cpu,
  Globe,
  Layers,
  Radio,
  Server,
  Terminal,
  Webhook,
} from "lucide-react";
import { ApiBridgeVisual } from "~/components/api-bridge-visual";
import { ApiStreamField } from "~/components/api-stream-field";
import { SectionReveal, RevealItem } from "~/components/section-reveal";
import { useLanguage } from "~/hooks/use-language";
import { siteConfig } from "~/lib/site-config";

const DECOR_ICONS = [
  { Icon: Globe, cls: "top-24 left-6 md:left-10 -rotate-6" },
  { Icon: Webhook, cls: "top-28 right-8 md:right-14 rotate-6" },
  { Icon: Braces, cls: "bottom-16 left-10 md:left-16 rotate-3" },
  { Icon: Server, cls: "bottom-14 right-8 md:right-16 -rotate-6" },
] as const;

export function ShowcaseSection() {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);
  const sites = siteConfig.showcase.sites;
  const activeSite = sites[current % sites.length];

  const capabilities = [
    { Icon: ArrowLeftRight, label: t("showcaseCapOpenai") },
    { Icon: Webhook, label: t("showcaseCapAnthropic") },
    { Icon: Radio, label: t("showcaseCapSse") },
    { Icon: Layers, label: t("showcaseCapPool") },
  ];

  return (
    <section className="relative isolate overflow-hidden border-y border-chatcn-border/50">
      {/* Subtle crimson ambient glow behind the API bridge diagram */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_55%_60%_at_28%_50%,color-mix(in_oklch,var(--chatcn-accent)_12%,transparent),transparent_72%)]"
      />

      <ApiStreamField activeProtocol={activeSite.protocol} />

      {/* Quiet decorative protocol icons around the showcase perimeter */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden sm:block">
        {DECOR_ICONS.map(({ Icon, cls }, idx) => (
          <span
            key={idx}
            className={`absolute flex size-10 items-center justify-center border border-chatcn-border/55 bg-chatcn-bg/70 text-chatcn-fg-faint/60 backdrop-blur-[2px] ${cls}`}
          >
            <Icon className="size-4" />
          </span>
        ))}
      </div>

      <SectionReveal className="mx-auto grid min-h-svh w-full max-w-6xl content-center items-center gap-10 px-6 py-24 md:grid-cols-2 md:gap-14 md:px-10">
        <RevealItem>
          <div data-smash-target>
            <ApiBridgeVisual sites={sites} current={current} onChange={setCurrent} />
          </div>
        </RevealItem>

        <RevealItem>
          <div data-smash-target data-quiet className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-chatcn-fg-subtle">
              <span className="inline-flex items-center gap-1.5 border border-chatcn-border px-2 py-0.5 text-chatcn-accent">
                <Cpu className="size-3" />
                {siteConfig.showcase.version}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="size-3" />
                {t("showcaseLocalLabel")} · :{siteConfig.showcase.port}
              </span>
            </div>

            <h2 className="font-display text-5xl leading-[1.02] md:text-6xl">
              {siteConfig.showcase.title}
            </h2>

            <p className="text-base leading-relaxed text-pretty">{t("showcaseTagline")}</p>
            <p className="text-sm leading-relaxed text-pretty text-chatcn-fg-muted">
              {t("showcaseBody")}
            </p>

            <div className="flex flex-wrap gap-2">
              {capabilities.map(({ Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 border border-chatcn-border/70 bg-chatcn-bg-subtle/75 px-2.5 py-1 text-xs text-chatcn-fg-muted"
                >
                  <Icon className="size-3 text-chatcn-accent" />
                  {label}
                </span>
              ))}
            </div>

            <code className="inline-flex max-w-full items-center gap-2 overflow-x-auto border border-chatcn-border/60 bg-chatcn-inset/80 px-3 py-2 text-xs text-chatcn-fg-muted">
              <Terminal className="size-3.5 shrink-0 text-chatcn-accent" />
              <span className="whitespace-nowrap">{siteConfig.showcase.command}</span>
            </code>

            <div className="flex flex-wrap gap-2">
              <a
                href={siteConfig.showcase.repoLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-chip"
              >
                <span>{siteConfig.showcase.repoLink.label}</span>
                <ArrowUpRight className="size-3.5" />
              </a>
              <a
                href={siteConfig.showcase.releasesLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-chip"
              >
                <span>{siteConfig.showcase.releasesLink.label}</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>
        </RevealItem>
      </SectionReveal>
    </section>
  );
}
