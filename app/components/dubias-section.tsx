import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { DitherFingerprint, type ShowcaseFingerprint } from "~/components/dither-fingerprint";
import { NumberField } from "~/components/number-field";
import { SectionReveal, RevealItem } from "~/components/section-reveal";
import { useLanguage } from "~/hooks/use-language";
import { siteConfig } from "~/lib/site-config";

export function DubiasSection({
  fingerprints,
}: {
  fingerprints: ShowcaseFingerprint[];
}) {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);

  return (
    <section className="relative isolate">
      <NumberField fingerprint={fingerprints[current]} />
      <SectionReveal className="mx-auto grid min-h-svh w-full max-w-6xl content-center items-center gap-10 px-6 py-20 md:grid-cols-2 md:gap-14 md:px-10">
        <RevealItem>
          <div data-smash-target>
            <DitherFingerprint
              fingerprints={fingerprints}
              current={current}
              onChange={setCurrent}
            />
          </div>
        </RevealItem>

        <RevealItem>
          <div data-smash-target data-quiet className="flex flex-col gap-5">
            <h2 className="font-display text-6xl">{siteConfig.showcase.title}</h2>
            <p className="text-base leading-relaxed text-pretty">{t("showcaseTagline")}</p>
            <p className="text-sm leading-relaxed text-pretty text-chatcn-fg-muted">
              {t("showcaseBody")}
            </p>
            <code className="text-xs text-chatcn-fg-muted">{siteConfig.showcase.command}</code>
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
            </div>
          </div>
        </RevealItem>
      </SectionReveal>
    </section>
  );
}
