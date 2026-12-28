import { ArrowUpRight } from "lucide-react";
import { KurisuLive2D } from "~/components/kurisu-live2d";
import { SectionReveal, RevealItem } from "~/components/section-reveal";
import { useLanguage } from "~/hooks/use-language";
import { siteConfig } from "~/lib/site-config";

const ROOM = 24;

function pushUp(rise: number) {
  const distance = Math.max(0, rise - ROOM);
  for (const element of document.querySelectorAll<HTMLElement>("[data-pushed]")) {
    element.style.translate = distance ? `0 ${-distance}px` : "";
  }
}

export function ContactSection() {
  const { t } = useLanguage();

  return (
    <section className="px-3 md:px-6">
      <div className="dark relative overflow-hidden text-chatcn-fg">
        <div data-pushed className="absolute inset-0 bg-chatcn-bg" />
        <KurisuLive2D
          mode="peek"
          alt={t("contactImageAlt")}
          onRise={pushUp}
          className="absolute inset-x-0 bottom-0 h-80 md:h-[min(30rem,75svh)]"
        />

        <div data-pushed className="pointer-events-none relative">
          <SectionReveal className="flex flex-col items-center px-5 pt-16 pb-36 text-center md:pt-20 md:pb-52">
            <RevealItem>
              <h2 data-smash-target className="font-display text-xl text-chatcn-fg-muted">
                {t("contactTitle")}
              </h2>
            </RevealItem>
            <RevealItem>
              <a
                data-smash-target
                href={`mailto:${siteConfig.email}`}
                className="pointer-events-auto mt-4 block font-display max-w-full break-all text-[clamp(1.25rem,5.4vw,5.25rem)] sm:break-normal leading-none transition-colors hover:text-chatcn-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-chatcn-accent"
              >
                {siteConfig.email}
              </a>
            </RevealItem>
            <RevealItem className="pointer-events-auto mt-8 flex gap-2">
              {siteConfig.links.map((link) => (
                <a
                  key={link.label}
                  data-smash-target
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="hud-chip bg-chatcn-bg"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="size-3.5" />
                </a>
              ))}
            </RevealItem>
          </SectionReveal>
        </div>
      </div>

      <footer
        data-smash-target
        className="flex flex-wrap justify-between gap-2 py-5 text-xs text-chatcn-fg-subtle"
      >
        <span>© {new Date().getFullYear()} {siteConfig.handle}</span>
        <span>{t("madeWith")}</span>
      </footer>
    </section>
  );
}
