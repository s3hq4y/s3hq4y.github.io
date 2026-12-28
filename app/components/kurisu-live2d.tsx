import { useEffect, useRef, useState } from "react";
import {
  createKurisuDirector,
  type EchoFigure,
  type HitResult,
  loadKurisuAssets,
} from "~/lib/kurisu-director";
import { type KurisuPresetId, siteConfig, withBase } from "~/lib/site-config";
import { cn } from "~/lib/utils";

interface KurisuLive2DProps {
  mode: "hero" | "peek";
  alt: string;
  wide?: boolean;
  preset?: KurisuPresetId;
  presetNonce?: number;
  startleNonce?: number;
  onRise?: (distancePx: number) => void;
  className?: string;
}

function clamp(x: number, min: number, max: number) {
  return Math.max(min, Math.min(max, x));
}

export function KurisuLive2D({
  mode,
  alt,
  wide = true,
  preset = siteConfig.live2d.defaultPreset,
  presetNonce = 0,
  startleNonce = 0,
  onRise,
  className,
}: KurisuLive2DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const directorRef = useRef<ReturnType<typeof createKurisuDirector> | null>(null);
  const dirtyRef = useRef(true);
  const onRiseRef = useRef(onRise);
  onRiseRef.current = onRise;

  useEffect(() => {
    const director = directorRef.current;
    if (!director || mode !== "hero") return;
    director.playPreset(preset);
    dirtyRef.current = true;
  }, [preset, presetNonce, mode]);

  useEffect(() => {
    const director = directorRef.current;
    if (!director || mode !== "hero" || startleNonce === 0) return;
    director.setExpression("alert");
    director.playClip("startle");
    dirtyRef.current = true;
    const timer = window.setTimeout(() => {
      director.setExpression("pleased");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [startleNonce, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
    });
    if (!gl) {
      setFailed(true);
      return;
    }

    let disposed = false;
    let rafId = 0;
    let fig: EchoFigure | null = null;
    let tex: WebGLTexture | null = null;
    let isVisible = true;
    let isLost = false;
    let firstFrame = true;
    let lastNow = 0;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let box = { w: 0, h: 0, ratio: 1, density: 0 };
    let view: { h: number; offset: number; cx: number; aspect: number } | null = null;
    let peekGoal = 0;
    let peekRise = 0;
    let peekHoldUntil = 0;

    function fitCanvas() {
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const density = window.devicePixelRatio || 1;
      if (!(w > 0 && h > 0)) return false;
      if (w === box.w && h === box.h && density === box.density) return true;
      const factor = Math.min(density, 2560 / w, 1920 / h);
      const bw = Math.max(2, Math.round(w * factor));
      const bh = Math.max(2, Math.round(h * factor));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      box = { w, h, ratio: w / h, density };
      dirtyRef.current = true;
      view = null;
      return true;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
        if (isVisible) lastNow = 0;
      },
      { rootMargin: "120px" }
    );
    observer.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      fitCanvas();
    });
    resizeObserver.observe(canvas);

    const onVisChange = () => {
      dirtyRef.current = true;
      lastNow = 0;
    };
    document.addEventListener("visibilitychange", onVisChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      isLost = true;
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const cleanupInteractions: Array<() => void> = [];

    (async () => {
      try {
        const assets = await loadKurisuAssets();
        if (disposed || !window.EchoSDK) return;

        fig = new window.EchoSDK.Figure();
        fig.loadModel(assets.moc, false);
        fig.loadPhysics(assets.physicsBytes.buffer, assets.physicsBytes.byteLength);

        const model = fig.m.getModel();
        const ids = model.parameters.ids.map((v) => v.slice(5));

        const bmp = await createImageBitmap(assets.textureBlob, {
          premultiplyAlpha: "premultiply",
          colorSpaceConversion: "none",
        });
        if (disposed) {
          bmp.close();
          return;
        }

        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindTexture(gl.TEXTURE_2D, null);
        bmp.close();

        const pick = window.afterPick
          ? window.afterPick.create(
              model,
              assets.alphaMask.data,
              assets.alphaMask.width,
              assets.alphaMask.height
            )
          : () => null;

        fitCanvas();
        fig.createRenderer(canvas.width || 2, canvas.height || 2);
        const renderer = fig.getRenderer();
        renderer.setClippingMaskBufferSize(1024);
        renderer.startUp(gl);
        if (tex) renderer.bindTexture(0, tex);
        renderer.setIsPremultipliedAlpha(true);
        renderer.loadShaders();

        const shader = window.EchoSDK.CubismShaderManager_WebGL.getInstance().getShader(gl);
        for (let i = 0; i < 250 && !shader?._isShaderLoaded; i++) {
          await new Promise((r) => setTimeout(r, 10));
          if (disposed) return;
        }
        if (!shader?._isShaderLoaded) throw new Error("Live2D shader failed to load");

        const matrix = new window.EchoSDK.CubismMatrix44();
        const director = createKurisuDirector(
          model.parameters,
          assets.clips,
          assets.expressions,
          reducedMotion,
          { peek: mode === "peek", initialPreset: preset }
        );
        directorRef.current = director;

        if (mode === "hero" && !reducedMotion) {
          director.playClip("Settle");
        }

        const host = mode === "hero" ? container.parentElement ?? container : container;
        let hold: {
          id: number;
          hit: HitResult | null;
          hair: boolean;
          x: number;
          y: number;
          px: number;
          at: number;
          travel: number;
          petting: boolean;
        } | null = null;
        let elapsed = 0;

        const getPoint = (clientX: number, clientY: number) => {
          const b = canvas.getBoundingClientRect();
          return {
            x: (clientX - b.left) / Math.max(1, b.width),
            y: (clientY - b.top) / Math.max(1, b.height),
          };
        };

        const hitTest = (p: { x: number; y: number }): HitResult | null => {
          if (!view) return null;
          return pick(
            ((p.x - view.cx) * view.aspect * view.h) / 832,
            (980 - (p.y - view.offset) * view.h) / 832
          );
        };

        const onPointerMove = (e: PointerEvent) => {
          if (!view) return;
          const p = getPoint(e.clientX, e.clientY);
          const insideHost = host.contains(e.target as Node);

          if (mode === "peek") {
            if (insideHost) {
              peekGoal = 1;
              peekHoldUntil = performance.now() + 2600;
              director.look((p.x - view.cx) * 2.1, (view.offset + 232 / view.h - p.y) * 2.4);
            }
            return;
          }

          if (!insideHost && !hold) {
            director.leave();
            canvas.style.cursor = "";
            return;
          }

          if (hold && hold.id === e.pointerId) {
            hold.travel = Math.max(
              hold.travel,
              Math.hypot((p.x - hold.x) * canvas.clientWidth, (p.y - hold.y) * canvas.clientHeight)
            );
            hold.px = p.x;
            if (hold.hair && (hold.travel > 5 || hold.petting)) {
              hold.petting = true;
              director.pet(((p.x - view.cx) * view.h * view.aspect) / 120);
              return;
            }
          }

          const hit = hitTest(p);
          if (!hold && e.pointerType !== "touch") {
            canvas.style.cursor =
              hit?.zone === "crown" || hit?.zone === "hair" ? "grab" : hit ? "pointer" : "";
          }
          director.look((p.x - view.cx) * 2.3, (view.offset + 232 / view.h - p.y) * 2.7);
        };

        const onPointerDown = (e: PointerEvent) => {
          if (!e.isPrimary || e.button !== 0 || !view) return;
          const p = getPoint(e.clientX, e.clientY);
          if (mode === "peek") {
            peekGoal = 1;
            peekHoldUntil = performance.now() + 3200;
            director.playGesture("smile", 1);
            return;
          }
          const hit = hitTest(p);
          if (!hit) return;
          const hair = hit.zone === "crown" || hit.zone === "hair";
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors on synthetic events.
          }
          hold = {
            id: e.pointerId,
            hit,
            hair,
            x: p.x,
            y: p.y,
            px: p.x,
            at: elapsed,
            travel: 0,
            petting: false,
          };
          if (!hair) {
            director.look((p.x - view.cx) * 2.3, (view.offset + 232 / view.h - p.y) * 2.7);
          }
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!hold || hold.id !== e.pointerId) return;
          const { hit, travel, petting } = hold;
          if (petting) director.release();
          try {
            if (canvas.hasPointerCapture(hold.id)) canvas.releasePointerCapture(hold.id);
          } catch {
            // Ignore.
          }
          hold = null;
          if (e.pointerType === "touch") director.leave();
          if (!hit || petting || travel > 14) return;

          const { zone, side } = hit;
          if (zone === "crown") director.playClip("giggle");
          else if (zone === "body") director.playClip("Pleased");
          else if (zone === "face") director.playGesture("hello", side);
          else if (zone === "nose") director.playGesture("boop", side);
          else if (zone === "cheek") director.playGesture("cheek", side);
          else if (zone === "eye") director.playGesture("wink", side);
          else if (zone === "hand") director.playGesture("hand", side);
          else if (zone === "sleeve") director.playGesture("hem", side);
          else if (zone === "hair" || zone === "tie") director.playClip("tilt");
        };

        const onPointerLeave = () => {
          canvas.style.cursor = "";
          if (!hold) director.leave();
          if (mode === "peek") peekHoldUntil = Math.min(peekHoldUntil, performance.now() + 900);
        };

        window.addEventListener("pointermove", onPointerMove, { passive: true });
        canvas.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("pointerup", onPointerUp);
        container.addEventListener("pointerleave", onPointerLeave);

        cleanupInteractions.push(() => {
          window.removeEventListener("pointermove", onPointerMove);
          canvas.removeEventListener("pointerdown", onPointerDown);
          window.removeEventListener("pointerup", onPointerUp);
          container.removeEventListener("pointerleave", onPointerLeave);
        });

        if (mode === "peek") {
          const isAtEnd = () =>
            document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 8;
          const onWheel = (e: WheelEvent) => {
            if (isAtEnd() && e.deltaY > 0) {
              peekGoal = clamp(peekGoal + e.deltaY / 260, 0, 1);
              peekHoldUntil = performance.now() + 2600;
            }
          };
          const onScroll = () => {
            const dist = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
            if (dist > 180) {
              peekGoal = 0;
              onRiseRef.current?.(0);
            }
          };
          window.addEventListener("wheel", onWheel, { passive: true });
          window.addEventListener("scroll", onScroll, { passive: true });
          cleanupInteractions.push(() => {
            window.removeEventListener("wheel", onWheel);
            window.removeEventListener("scroll", onScroll);
          });
        }

        function drawFrame(dt: number) {
          if (!fig || !renderer || !gl) return;
          elapsed += dt;
          if (hold?.hair && !hold.petting && elapsed - hold.at > 0.19) {
            hold.petting = true;
            if (view) director.pet(((hold.px - view.cx) * view.h * view.aspect) / 120);
          }

          if (mode === "peek") {
            if (peekGoal > 0 && performance.now() > peekHoldUntil) peekGoal = 0;
            peekRise += (peekGoal - peekRise) * (1 - Math.exp(-dt * 6));
            onRiseRef.current?.(peekRise * 48);
          }

          const pose = director.advance(dt);
          const raw = model.parameters.values;
          for (let i = 0; i < ids.length; i++) raw[i] = pose[ids[i]];
          if (firstFrame) fig.phys.stabilization(fig.m);
          fig.phys.evaluate(fig.m, dt);
          fig.m.update();

          const a = box.ratio;
          let desired: { h: number; offset: number; cx: number };
          if (mode === "peek") {
            desired = {
              h: Math.max(660, 320 / a),
              offset: 0.56 - peekRise * 0.24,
              cx: 0.5,
            };
          } else if (wide) {
            desired = {
              h: Math.max(920, 620 / a),
              offset: 0.035,
              cx: a >= 1.45 ? 0.72 : 0.74,
            };
          } else {
            desired = {
              h: Math.max(960, 520 / a),
              offset: 0.05,
              cx: 0.5,
            };
          }

          const blendFactor = reducedMotion || !view ? 1 : 1 - Math.exp(-dt * 7.7);
          if (!view) view = { ...desired, aspect: a };
          view.h += (desired.h - view.h) * blendFactor;
          view.offset += (desired.offset - view.offset) * blendFactor;
          view.cx += (desired.cx - view.cx) * blendFactor;
          view.aspect = a;

          const sy = 1664 / view.h;
          matrix.setMatrix(
            new Float32Array([
              sy / view.aspect,
              0,
              0,
              0,
              0,
              sy,
              0,
              0,
              0,
              0,
              1,
              0,
              2 * view.cx - 1,
              1 - 2 * (view.offset + 980 / view.h),
              0,
              1,
            ])
          );

          gl.viewport(0, 0, canvas!.width, canvas!.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          renderer.setMvpMatrix(matrix);
          renderer.setRenderState(null, [0, 0, canvas!.width, canvas!.height]);
          renderer.drawModel();
          firstFrame = false;
          dirtyRef.current = false;
        }

        function loop(now: number) {
          if (disposed) return;
          const dt = lastNow ? Math.min(0.066, Math.max(0.001, (now - lastNow) / 1000)) : 1 / 60;
          lastNow = now;
          if (!isLost && !document.hidden && isVisible && fitCanvas()) {
            if (!reducedMotion || dirtyRef.current) {
              drawFrame(dt);
            }
          }
          rafId = requestAnimationFrame(loop);
        }

        if (fitCanvas()) drawFrame(1 / 60);
        if (!disposed) {
          setReady(true);
          rafId = requestAnimationFrame(loop);
        }
      } catch (err) {
        console.error("KurisuLive2D init error:", err);
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      directorRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      for (const fn of cleanupInteractions) fn();
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      if (tex) gl.deleteTexture(tex);
      if (fig) {
        try {
          fig.release();
        } catch {
          // Ignore release errors during teardown.
        }
      }
    };
  }, [mode, wide]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={alt}
      className={cn("relative overflow-hidden select-none", className)}
    >
      {mode === "hero" && (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-700",
            ready ? "opacity-100" : "opacity-0",
            wide
              ? "bg-[radial-gradient(ellipse_48%_68%_at_72%_48%,oklch(0.36_0.08_262_/_0.55),transparent_72%)]"
              : "bg-[radial-gradient(ellipse_75%_55%_at_50%_38%,oklch(0.36_0.08_262_/_0.5),transparent_72%)]"
          )}
        />
      )}

      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          ready && !failed ? "opacity-100" : "opacity-0",
          mode === "hero" && wide && "mask-l-from-58% mask-l-to-92%",
          mode === "hero" && !wide && "mask-b-from-64% mask-b-to-96%"
        )}
      />

      {failed && mode === "hero" && (
        <img
          src={withBase(siteConfig.coverImage)}
          alt=""
          aria-hidden
          className={cn(
            "absolute inset-0 size-full object-cover opacity-85",
            wide ? "object-right mask-l-from-45% mask-l-to-80%" : "object-top mask-b-from-65%"
          )}
        />
      )}
    </div>
  );
}
