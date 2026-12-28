import { useEffect, useRef } from "react";
import { useElementSize } from "~/hooks/use-chatcn-pro-effect-image";
import { useEffectMotion, useFrameClock } from "~/hooks/use-chatcn-pro-effect-motion";
import { useEffectColors, useThemeColor } from "~/hooks/use-chatcn-pro-theme-color";
import { useLanguage } from "~/hooks/use-language";
import { bayerMatrix } from "~/lib/chatcn-pro-dither";
import { rgbaToCss } from "~/lib/chatcn-pro-effects";
import { type BridgedSite } from "~/lib/site-config";

const HOLD_SEC = 3.0;
const VISIBLE_SLOTS = 5;

function cubicPoint(
  t: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number
): [number, number] {
  const mt = 1 - t;
  const x = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
  const y = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
  return [x, y];
}

export function ApiBridgeVisual({
  sites,
  current,
  onChange,
}: {
  sites: readonly BridgedSite[];
  current: number;
  onChange: (index: number) => void;
}) {
  const { t } = useLanguage();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useElementSize(rootRef);
  const colors = useEffectColors({}, rootRef);
  const accent = useThemeColor("var(--chatcn-accent)", rootRef);
  const { running, reducedMotion } = useEffectMotion(rootRef);
  const bayerRef = useRef<Float32Array | null>(null);
  const lastRoundRef = useRef(0);
  const currentRef = useRef(current);
  currentRef.current = current;

  if (!bayerRef.current) {
    bayerRef.current = bayerMatrix(8);
  }

  function renderFrame(timeSec: number) {
    const canvas = canvasRef.current;
    if (!canvas || size.width <= 0 || size.height <= 0 || colors.version === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = size.width;
    const H = size.height;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const inkCss = rgbaToCss(colors.ink);
    const accentCss = rgbaToCss(accent);
    const paperCss = rgbaToCss(colors.paper);
    const matrix = bayerRef.current!;

    // 1. Subtle Bayer-dithered background matrix fading radially from the center hub.
    const hubX = W * 0.41;
    const hubY = H * 0.5;
    const step = Math.max(8, Math.round(W / 54));
    for (let gy = step / 2; gy < H; gy += step) {
      for (let gx = step / 2; gx < W; gx += step) {
        const dx = (gx - hubX) / (W * 0.55);
        const dy = (gy - hubY) / (H * 0.55);
        const r = Math.hypot(dx, dy);
        const ringWave = reducedMotion ? 0 : 0.14 * Math.sin(r * 10 - timeSec * 2.1);
        const tone = Math.max(0, 0.36 * (1 - r) + ringWave);
        const ix = Math.floor(gx / step) & 7;
        const iy = Math.floor(gy / step) & 7;
        if (tone > (matrix[iy * 8 + ix] ?? 0.5)) {
          ctx.fillStyle = r < 0.35 ? accentCss : inkCss;
          ctx.globalAlpha = r < 0.35 ? 0.22 : 0.12;
          ctx.fillRect(Math.round(gx) - 1, Math.round(gy) - 1, 2, 2);
        }
      }
    }

    // 2. Corner reticle brackets.
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = inkCss;
    ctx.lineWidth = 1;
    const pad = 12;
    const tick = 10;
    const corners: Array<[number, number, number, number]> = [
      [pad, pad, 1, 1],
      [W - pad, pad, -1, 1],
      [pad, H - pad, 1, -1],
      [W - pad, H - pad, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * tick, cy);
      ctx.stroke();
    }

    // 3. Layout coordinates (scaled smoothly on narrow viewports).
    const s = Math.min(1, W / 460);
    const hubR = Math.round(34 * s);
    const lw = Math.round(54 * s);
    const lh = Math.round(48 * s);
    const bw = Math.round(122 * s);
    const bh = Math.round(30 * s);
    const clientX = W * 0.12;
    const clientY = H * 0.5;
    const siteX = W * 0.79;
    const slotSpan = Math.min(H * 0.72, 290);
    const activeIndex = currentRef.current % sites.length;
    const windowStart = Math.max(
      0,
      Math.min(sites.length - VISIBLE_SLOTS, activeIndex - Math.floor(VISIBLE_SLOTS / 2))
    );
    const visible = sites.slice(windowStart, windowStart + VISIBLE_SLOTS);
    const activeSlot = activeIndex - windowStart;

    const slotY = (i: number) =>
      H * 0.5 + (i - (VISIBLE_SLOTS - 1) / 2) * (slotSpan / Math.max(1, VISIBLE_SLOTS - 1));

    // 4. Connection trace: Client -> Hub.
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = inkCss;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(clientX + lw / 2, clientY);
    ctx.lineTo(hubX - hubR - 4, hubY);
    ctx.stroke();

    // Animated request packet Client -> Hub.
    const phase = reducedMotion ? 0.5 : (timeSec * 0.72) % 1;
    const reqX = clientX + lw / 2 + (hubX - hubR - 4 - (clientX + lw / 2)) * phase;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = accentCss;
    ctx.fillRect(reqX - 3, clientY - 2, 6, 4);

    // 5. Traces: Hub -> Visible site slots.
    visible.forEach((site, i) => {
      const sy = slotY(i);
      const isActive = i === activeSlot;
      const x0 = hubX + hubR + 4;
      const y0 = hubY;
      const x3 = siteX - bw / 2;
      const y3 = sy;
      const cx1 = x0 + (x3 - x0) * 0.45;
      const cx2 = x0 + (x3 - x0) * 0.55;

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, y0, cx2, y3, x3, y3);
      ctx.strokeStyle = isActive ? accentCss : inkCss;
      ctx.lineWidth = isActive ? 1.5 : 1;
      ctx.globalAlpha = isActive ? 0.88 : 0.18;
      if (isActive) {
        ctx.setLineDash([4, 3]);
        ctx.lineDashOffset = reducedMotion ? 0 : -timeSec * 28;
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (isActive) {
        // Outbound request dot.
        const outT = reducedMotion ? 0.35 : (timeSec * 0.9) % 1;
        const [ox, oy] = cubicPoint(outT, x0, y0, cx1, y0, cx2, y3, x3, y3);
        ctx.globalAlpha = 1;
        ctx.fillStyle = accentCss;
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI * 2);
        ctx.fill();

        // Inbound SSE stream token dot.
        const inT = reducedMotion ? 0.72 : 1 - ((timeSec * 0.9 + 0.5) % 1);
        const [ix, iy] = cubicPoint(inT, x0, y0, cx1, y0, cx2, y3, x3, y3);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = inkCss;
        ctx.fillRect(ix - 2.5, iy - 2.5, 5, 5);
      }

      // Site node chip.

      const bx = siteX - bw / 2;
      const by = sy - bh / 2;
      ctx.globalAlpha = isActive ? 1 : 0.55;
      ctx.fillStyle = paperCss;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = isActive ? accentCss : inkCss;
      ctx.lineWidth = isActive ? 1.5 : 1;
      ctx.globalAlpha = isActive ? 0.95 : 0.25;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

      // Status dot.
      ctx.globalAlpha = isActive ? 1 : 0.35;
      ctx.fillStyle = isActive ? accentCss : inkCss;
      ctx.fillRect(bx + 9, sy - 2, 4, 4);

      // Site name.
      ctx.font = `${Math.max(9, Math.round(11 * s))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = isActive ? 1 : 0.55;
      ctx.fillStyle = isActive ? accentCss : inkCss;
      ctx.fillText(site.name, bx + 20, sy + 0.5);

      // Small protocol tag inside active node.
      if (isActive) {
        ctx.font = `500 9px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "right";
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = inkCss;
        ctx.fillText(site.protocol, bx + bw - 8, sy + 0.5);
      }
    });

    // 6. Center Bridge Hub (:8199) with concentric pulse rings.
    const pulseR = reducedMotion ? hubR + 10 * s : hubR + 6 * s + ((timeSec * 18 * s) % (24 * s));
    const pulseA = reducedMotion ? 0.18 : (1 - ((timeSec * 18 * s) % (24 * s)) / (24 * s)) * 0.42;
    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 1;
    ctx.globalAlpha = pulseA;
    ctx.beginPath();
    ctx.arc(hubX, hubY, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.fillStyle = paperCss;
    ctx.beginPath();
    ctx.arc(hubX, hubY, hubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner dashed ring.
    ctx.save();
    ctx.translate(hubX, hubY);
    if (!reducedMotion) ctx.rotate(timeSec * 0.35);
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = inkCss;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, Math.round(26 * s), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 1;
    ctx.fillStyle = accentCss;
    ctx.font = `600 12px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(":8199", hubX, hubY - 5);
    ctx.fillStyle = inkCss;
    ctx.globalAlpha = 0.7;
    ctx.font = `500 9px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText("BRIDGE", hubX, hubY + 9);

    // 7. Left Client Node.

    const lx = clientX - lw / 2;
    const ly = clientY - lh / 2;
    ctx.globalAlpha = 1;
    ctx.fillStyle = paperCss;
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = inkCss;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx + 0.5, ly + 0.5, lw - 1, lh - 1);

    ctx.globalAlpha = 0.9;
    ctx.fillStyle = inkCss;
    ctx.font = `600 10px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText("/v1", clientX, clientY - 6);
    ctx.globalAlpha = 0.6;
    ctx.font = `500 9px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText("CLIENT", clientX, clientY + 8);
  }

  const clock = useFrameClock(
    (time) => {
      if (!reducedMotion) {
        const round = Math.floor(time / HOLD_SEC);
        if (round !== lastRoundRef.current) {
          lastRoundRef.current = round;
          onChange(round % sites.length);
        }
      }
      renderFrame(time);
    },
    { running: running && size.width > 0 && colors.version > 0, fps: 30 }
  );

  useEffect(() => {
    clock.renderNow();
  }, [size.width, size.height, colors, accent, current, clock]);

  const active = sites[current % sites.length];

  return (
    <figure data-quiet className="relative">
      <div
        ref={rootRef}
        role="img"
        aria-label={t("showcaseVisualAlt")}
        className="relative aspect-[5/4] w-full border border-chatcn-border/70 bg-chatcn-bg/70"
      >
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-chatcn-border pt-3 text-xs text-chatcn-fg-subtle tabular-nums">
        <span className="font-mono text-chatcn-fg">{active.domain}</span>
        <span className="font-mono text-chatcn-accent">POST {active.route}</span>
      </figcaption>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Bridged sites">
        {sites.map((site, idx) => {
          const isActive = idx === current;
          return (
            <button
              key={site.domain}
              type="button"
              onClick={() => onChange(idx)}
              aria-pressed={isActive}
              aria-label={site.name}
              title={`${site.name} (${site.domain})`}
              className={`h-1.5 cursor-pointer transition-all ${
                isActive
                  ? "w-5 bg-chatcn-accent"
                  : "w-1.5 bg-chatcn-border-strong/70 hover:bg-chatcn-fg-subtle"
              }`}
            />
          );
        })}
      </div>
    </figure>
  );
}
