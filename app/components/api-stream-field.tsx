import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useElementSize } from "~/hooks/use-chatcn-pro-effect-image";
import { useEffectMotion, useFrameClock } from "~/hooks/use-chatcn-pro-effect-motion";
import { useThemeColor } from "~/hooks/use-chatcn-pro-theme-color";
import { rgbaToCss } from "~/lib/chatcn-pro-effects";
import { siteConfig } from "~/lib/site-config";

const CELL_WIDTH = 72;
const CELL_HEIGHT = 36;
const CLEARANCE = 28;
const FADE = 170;
const EDGE_FADE = 120;
const BASE_ALPHA = 0.2;
const GRID_ALPHA = 0.08;
const HIGHLIGHT_TOKENS = new Set(Array.of('SSE', '200', '8199', '/v1', 'POST', 'EOF'));

interface CellEntry {
  token: string;
  accent: boolean;
  bornAt: number;
}

export function ApiStreamField({ activeProtocol }: { activeProtocol: string }) {
  const tokens = siteConfig.showcase.streamTokens;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cellsRef = useRef<Array<CellEntry | undefined>>([]);
  const cursorRef = useRef(0);
  const size = useElementSize(canvasRef);
  const ink = useThemeColor("var(--chatcn-fg)", canvasRef);
  const accent = useThemeColor("var(--chatcn-accent)", canvasRef);
  const { running, reducedMotion } = useEffectMotion(canvasRef);
  const columns = Math.floor(size.width / CELL_WIDTH);
  const rows = Math.floor(size.height / CELL_HEIGHT);
  const margin = (size.width - columns * CELL_WIDTH) / 2;

  const { scrollYProgress } = useScroll({
    target: canvasRef,
    offset: ["start end", "end start"],
  });
  const opacity = useTransform(scrollYProgress, [0.22, 0.42, 0.58, 0.78], [0, 1, 1, 0]);

  function measureStrength() {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return () => 0;
    const origin = canvas.getBoundingClientRect();
    const quiet = Array.from(
      canvas.parentElement.querySelectorAll("[data-quiet]"),
      (el) => el.getBoundingClientRect()
    );
    return (cell: number) => {
      const col = cell % columns;
      const row = Math.floor(cell / columns);
      const cx = origin.left + margin + (col + 0.5) * CELL_WIDTH;
      const cy = origin.top + row * CELL_HEIGHT + CELL_HEIGHT / 2;
      const dist = quiet.length
        ? Math.min(
            ...quiet.map((rect) =>
              Math.hypot(
                Math.max(rect.left - cx, cx - rect.right, 0),
                Math.max(rect.top - cy, cy - rect.bottom, 0)
              )
            )
          )
        : 999;
      const edge = Math.min(row * CELL_HEIGHT, size.height - (row + 1) * CELL_HEIGHT);
      return Math.max(Math.min((dist - CLEARANCE) / FADE, edge / EDGE_FADE, 1), 0);
    };
  }

  function paintCell(cell: number, strength: number, nowSec: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const x = margin + (cell % columns) * CELL_WIDTH;
    const y = Math.floor(cell / columns) * CELL_HEIGHT;
    ctx.clearRect(x, y, CELL_WIDTH, CELL_HEIGHT);
    if (strength <= 0) return;

    // Hairline intersection dot (subtle blueprint grid).
    ctx.globalAlpha = strength * GRID_ALPHA;
    ctx.fillStyle = rgbaToCss(ink);
    ctx.fillRect(x + CELL_WIDTH / 2 - 0.5, y + CELL_HEIGHT / 2 - 0.5, 1, 1);

    // Subtle horizontal routing guide every few cells.
    if ((cell + Math.floor(cell / Math.max(1, columns))) % 5 === 0) {
      ctx.globalAlpha = strength * 0.05;
      ctx.fillRect(x + 8, y + CELL_HEIGHT / 2, CELL_WIDTH - 16, 1);
    }

    const entry = cellsRef.current[cell];
    if (!entry) return;
    const age = Math.max(0, nowSec - entry.bornAt);
    const pulse = entry.accent && !reducedMotion ? Math.exp(-age * 1.4) : 0;
    ctx.globalAlpha = strength * (entry.accent ? 0.45 + 0.5 * pulse : BASE_ALPHA);
    ctx.fillStyle = rgbaToCss(entry.accent ? accent : ink);
    ctx.fillText(entry.token, x + CELL_WIDTH / 2, y + CELL_HEIGHT / 2);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || columns <= 0 || rows <= 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.font = `10px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const total = columns * rows;
    const strengthOf = measureStrength();
    const list = Array.from({ length: total });
    for (let i = 0; i < total; i++) {
      const token = tokens[(i * 7 + Math.floor(i / Math.max(1, columns)) * 3) % tokens.length];
      const show = (i * 13 + Math.floor(i / Math.max(1, columns)) * 5) % 3 !== 0;
      cellsRef.current[i] = show
        ? {
            token,
            accent:
              HIGHLIGHT_TOKENS.has(token) &&
              (i % 11 === 0 || (activeProtocol === "SSE" && token === "SSE")),
            bornAt: -10,
          }
        : undefined;
      paintCell(i, strengthOf(i), 0);
    }
    void list;
  }, [size.width, size.height, columns, rows, ink, accent, reducedMotion, activeProtocol, tokens]);

  useFrameClock(
    (time) => {
      const total = columns * rows;
      if (total <= 0) return;
      const strengthOf = measureStrength();
      // Update a few cells per tick for a calm, living API telemetry stream.
      for (let step = 0; step < 3; step++) {
        const cell = (cursorRef.current * 17 + step * 31) % total;
        const strength = strengthOf(cell);
        if (strength <= 0) {
          cursorRef.current = (cursorRef.current + 1) % total;
          continue;
        }
        const token = tokens[(cursorRef.current + Math.floor(time * 5)) % tokens.length];
        cellsRef.current[cell] = {
          token,
          accent: HIGHLIGHT_TOKENS.has(token) && cursorRef.current % 4 === 0,
          bornAt: time,
        };
        paintCell(cell, strength, time);
        cursorRef.current = (cursorRef.current + 1) % total;
      }
    },
    { running: running && size.width > 0 && columns > 0 && rows > 0, fps: 10 }
  );

  return (
    <motion.canvas
      ref={canvasRef}
      aria-hidden
      style={{ opacity }}
      className="pointer-events-none absolute inset-0 -z-10 size-full"
    />
  );
}
