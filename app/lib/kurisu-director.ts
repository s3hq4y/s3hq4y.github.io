import { type KurisuPresetId, siteConfig, withBase } from "~/lib/site-config";
import {
  evaluateGesture,
  GESTURE_LENGTHS,
  type KurisuGestureName,
  mix,
  smooth,
} from "~/lib/kurisu-gestures";

export interface CubismParameters {
  ids: string[];
  defaultValues: Float32Array;
  minimumValues: Float32Array;
  maximumValues: Float32Array;
  values: Float32Array;
}

export interface EchoModelHandle {
  getModel(): {
    parameters: CubismParameters;
    drawables: {
      ids: string[];
      opacities: Float32Array;
      vertexPositions: Float32Array[];
      vertexUvs: Float32Array[];
      indices: Uint16Array[];
      masks: number[][];
    };
    getRenderOrders(): Int32Array;
  };
  update(): void;
}

export interface EchoRenderer {
  setClippingMaskBufferSize(size: number): void;
  startUp(gl: WebGL2RenderingContext): void;
  bindTexture(unit: number, texture: WebGLTexture): void;
  setIsPremultipliedAlpha(flag: boolean): void;
  loadShaders(): void;
  setMvpMatrix(matrix: { setMatrix(m: Float32Array): void }): void;
  setRenderState(fbo: WebGLFramebuffer | null, viewport: [number, number, number, number]): void;
  drawModel(): void;
}

export interface EchoFigure {
  m: EchoModelHandle;
  phys: {
    stabilization(m: EchoModelHandle): void;
    evaluate(m: EchoModelHandle, dt: number): void;
  };
  loadModel(buf: ArrayBuffer, flag: boolean): void;
  loadPhysics(buf: ArrayBufferLike, byteLength: number): void;
  createRenderer(w: number, h: number): void;
  getRenderer(): EchoRenderer;
  release(): void;
}

export interface HitResult {
  zone: string;
  id: string;
  side: number;
}

interface MotionJson {
  Meta: { Duration: number; Loop?: boolean };
  Curves: Array<{ Id: string; Segments: number[] }>;
}

interface ExpressionJson {
  Parameters: Array<{ Id: string; Value: number; Blend: "Overwrite" | "Add" | "Multiply" }>;
}

interface ParsedClip {
  duration: number;
  curves: Array<[string, number[]]>;
}

interface ParsedExpression {
  params: Array<{ key: string; value: number; blend: "Overwrite" | "Add" | "Multiply" }>;
}

export type KurisuClipName =
  | "hello"
  | "Pleased"
  | "Brighten"
  | "Settle"
  | "Consider"
  | "Lean"
  | "wink"
  | "nod"
  | "tilt"
  | "giggle"
  | "Flustered"
  | "startle"
  | "shy"
  | "notice";

export type KurisuExpressionName =
  | "calm"
  | "pleased"
  | "thinking"
  | "soft"
  | "proud"
  | "flustered"
  | "alert";

export interface KurisuAssets {
  moc: ArrayBuffer;
  physicsBytes: Uint8Array;
  textureBlob: Blob;
  alphaMask: { data: Uint8Array; width: number; height: number };
  clips: Record<KurisuClipName, ParsedClip>;
  expressions: Record<KurisuExpressionName, ParsedExpression>;
}

declare global {
  interface Window {
    Live2DCubismCore?: {
      Version: { csmGetVersion(): number };
    };
    EchoSDK?: {
      init(): void;
      Figure: new () => EchoFigure;
      CubismMatrix44: new () => { setMatrix(m: Float32Array): void };
      CubismShaderManager_WebGL: {
        getInstance(): { getShader(gl: WebGL2RenderingContext): { _isShaderLoaded: boolean } | undefined };
      };
    };
    afterPick?: {
      create(
        model: ReturnType<EchoModelHandle["getModel"]>,
        alpha: Uint8Array,
        w: number,
        h: number
      ): (x: number, y: number) => HitResult | null;
    };
  }
}

let runtimePromise: Promise<void> | null = null;
let sdkInitialized = false;
let assetsPromise: Promise<KurisuAssets> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-live2d-src="${src}"]`);
    if (existing?.dataset.loaded === "1") {
      resolve();
      return;
    }
    const script = existing ?? document.createElement("script");
    script.src = src;
    script.async = false;
    script.dataset.live2dSrc = src;
    script.addEventListener("load", () => {
      script.dataset.loaded = "1";
      resolve();
    });
    script.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)));
    if (!existing) document.head.appendChild(script);
  });
}

export async function ensureLive2DRuntime(): Promise<void> {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const base = siteConfig.live2d.runtimeDir;
      await loadScript(withBase(`${base}/live2d-core.js`));
      await loadScript(withBase(`${base}/live2d-framework.js`));
      await loadScript(withBase(`${base}/live2d-pick.js`));

      for (let i = 0; i < 300; i++) {
        try {
          if ((window.Live2DCubismCore?.Version.csmGetVersion() ?? 0) > 0 && window.EchoSDK) break;
        } catch {
          // Wait for WASM/asm init.
        }
        await new Promise((r) => setTimeout(r, 15));
      }
      if (!window.EchoSDK) throw new Error("Live2D runtime unavailable");
      if (!sdkInitialized) {
        window.EchoSDK.init();
        sdkInitialized = true;
      }
    })();
  }
  return runtimePromise;
}

const CLIP_FILES: Record<KurisuClipName, string> = {
  hello: "animations/hello.motion3.json",
  Pleased: "animations/Pleased.motion3.json",
  Brighten: "animations/Brighten.motion3.json",
  Settle: "animations/Settle.motion3.json",
  Consider: "animations/Consider.motion3.json",
  Lean: "animations/Lean.motion3.json",
  wink: "animations/wink.motion3.json",
  nod: "animations/nod.motion3.json",
  tilt: "animations/tilt.motion3.json",
  giggle: "animations/giggle.motion3.json",
  Flustered: "animations/Flustered.motion3.json",
  startle: "animations/startle.motion3.json",
  shy: "animations/shy.motion3.json",
  notice: "animations/notice.motion3.json",
};

const EXPRESSION_FILES: Record<KurisuExpressionName, string> = {
  calm: "expressions/calm.exp3.json",
  pleased: "expressions/pleased.exp3.json",
  thinking: "expressions/thinking.exp3.json",
  soft: "expressions/soft.exp3.json",
  proud: "expressions/proud.exp3.json",
  flustered: "expressions/flustered.exp3.json",
  alert: "expressions/alert.exp3.json",
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  return (await res.json()) as T;
}

export async function loadKurisuAssets(): Promise<KurisuAssets> {
  if (!assetsPromise) {
    assetsPromise = (async () => {
      await ensureLive2DRuntime();
      const dir = siteConfig.live2d.modelDir;
      const [moc, physicsText, textureRes, clipEntries, expEntries] = await Promise.all([
        fetch(withBase(`${dir}/Kurisu04.moc3`)).then((r) => {
          if (!r.ok) throw new Error(`Failed to load Kurisu04.moc3 (${r.status})`);
          return r.arrayBuffer();
        }),
        fetch(withBase(`${dir}/Kurisu04.physics3.json`)).then((r) => {
          if (!r.ok) throw new Error(`Failed to load Kurisu04.physics3.json (${r.status})`);
          return r.text();
        }),
        fetch(withBase(`${dir}/Kurisu04.4096/texture_00.png`)).then((r) => {
          if (!r.ok) throw new Error(`Failed to load Kurisu04 texture (${r.status})`);
          return r.blob();
        }),
        Promise.all(
          (Object.entries(CLIP_FILES) as Array<[KurisuClipName, string]>).map(async ([name, rel]) => {
            const json = await fetchJson<MotionJson>(withBase(`${dir}/${rel}`));
            return [
              name,
              {
                duration: json.Meta.Duration,
                curves: json.Curves.map((c) => [c.Id.slice(5), c.Segments] as [string, number[]]),
              },
            ] as const;
          })
        ),
        Promise.all(
          (Object.entries(EXPRESSION_FILES) as Array<[KurisuExpressionName, string]>).map(
            async ([name, rel]) => {
              const json = await fetchJson<ExpressionJson>(withBase(`${dir}/${rel}`));
              return [
                name,
                {
                  params: json.Parameters.map((p) => ({
                    key: p.Id.slice(5),
                    value: p.Value,
                    blend: p.Blend,
                  })),
                },
              ] as const;
            }
          )
        ),
      ]);

      const bmp = await createImageBitmap(textureRes, {
        premultiplyAlpha: "premultiply",
        colorSpaceConversion: "none",
      });
      const w = Math.max(1, Math.floor(bmp.width / 2));
      const h = Math.max(1, Math.floor(bmp.height / 2));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const alpha = new Uint8Array(w * h);
      if (ctx) {
        ctx.drawImage(bmp, 0, 0, w, h);
        const raw = ctx.getImageData(0, 0, w, h).data;
        for (let i = 0; i < alpha.length; i++) alpha[i] = raw[i * 4 + 3] ?? 0;
      }
      canvas.width = canvas.height = 1;
      bmp.close();

      return {
        moc,
        physicsBytes: new TextEncoder().encode(physicsText),
        textureBlob: textureRes,
        alphaMask: { data: alpha, width: w, height: h },
        clips: Object.fromEntries(clipEntries) as Record<KurisuClipName, ParsedClip>,
        expressions: Object.fromEntries(expEntries) as Record<KurisuExpressionName, ParsedExpression>,
      };
    })();
  }
  return assetsPromise;
}

function sampleLinear(s: number[], t: number): number {
  let a = 0;
  let b = (s.length - 2) / 3;
  if (b <= 0) return s[1] ?? 0;
  if (t >= s[3 * b]) return s[3 * b + 1];
  while (b - a > 1) {
    const i = (a + b) >> 1;
    if (s[3 * i] <= t) a = i;
    else b = i;
  }
  const dt = s[3 * b] - s[3 * a];
  return dt > 0 ? mix(s[3 * a + 1], s[3 * b + 1], (t - s[3 * a]) / dt) : s[3 * a + 1];
}

export function createKurisuDirector(
  parameters: CubismParameters,
  clips: Record<KurisuClipName, ParsedClip>,
  expressions: Record<KurisuExpressionName, ParsedExpression>,
  reducedMotion: boolean,
  options: { peek?: boolean; initialPreset?: KurisuPresetId } = {}
) {
  const { ids, defaultValues, minimumValues, maximumValues } = parameters;
  const keys = ids.map((x) => x.slice(5));
  const rest: Record<string, number> = Object.fromEntries(keys.map((k, i) => [k, defaultValues[i]]));

  let time = 0;
  let tx = 0;
  let ty = 0;
  let followUntil = -10;
  let gx = 0;
  let gy = 0;
  let hx = 0;
  let hy = 0;
  let bx = 0;
  let by = 0;
  let pat = 0;
  let holding = false;
  let petX = 0;
  let petGoal = 0;
  let stroke = 0;
  let nextBlink = 2.4;
  let blinkTime = -5;
  let blinkIdx = 0;
  let nextAmbient = 10.5;
  let expression: KurisuExpressionName =
    options.initialPreset === "calm"
      ? "calm"
      : options.initialPreset === "thinking"
        ? "thinking"
        : "pleased";
  let prevExpression: KurisuExpressionName = expression;
  let expressionBlend = 1;

  let activeClip: { name: KurisuClipName; at: number; base: Record<string, number> } | null = null;
  let activeGesture: { name: KurisuGestureName; side: number; at: number; base: Record<string, number> } | null = null;
  let recover: { base: Record<string, number>; at: number } | null = null;
  let previous: Record<string, number> = { ...rest };

  const blinkGaps = [4.13, 3.24, 5.37, 3.82, 2.96, 4.65];

  function setExpression(next: KurisuExpressionName) {
    if (next === expression) return;
    prevExpression = expression;
    expression = next;
    expressionBlend = 0;
  }

  function playClip(name: KurisuClipName) {
    holding = false;
    activeGesture = null;
    activeClip = { name, at: time, base: { ...previous } };
    recover = null;
    nextAmbient = time + 11 + Math.random() * 5;
  }

  function playGesture(name: KurisuGestureName, side = 1) {
    if (activeClip || activeGesture) recover = { base: { ...previous }, at: time };
    activeClip = null;
    holding = false;
    followUntil = -1;
    nextBlink = time + GESTURE_LENGTHS[name] + 0.65;
    activeGesture = { name, side, at: time, base: { ...previous } };
    recover = null;
    nextAmbient = time + 11 + Math.random() * 5;
  }

  function playPreset(preset: KurisuPresetId) {
    if (preset === "calm") {
      setExpression("calm");
      playClip("Settle");
    } else if (preset === "pleased") {
      setExpression("pleased");
      playClip("Pleased");
    } else if (preset === "thinking") {
      setExpression("thinking");
      playClip("Consider");
    } else if (preset === "hello") {
      setExpression("pleased");
      playGesture("hello", -1);
    } else if (preset === "wink") {
      setExpression("pleased");
      playGesture("wink", 1);
    }
  }

  function end() {
    if (activeClip || activeGesture) recover = { base: { ...previous }, at: time };
    activeClip = null;
    activeGesture = null;
    holding = false;
  }

  function look(x: number, y: number) {
    tx = Math.tanh(x * 1.25);
    ty = Math.tanh(y * 1.15);
    followUntil = time + 2.8;
  }

  function pet(x: number) {
    if (!holding) end();
    holding = true;
    petGoal = Math.max(-1, Math.min(1, x));
    stroke = time;
  }

  function release() {
    holding = false;
    followUntil = -1;
  }

  function applyExpression(p: Record<string, number>, expName: KurisuExpressionName, weight: number) {
    const exp = expressions[expName];
    if (!exp || weight <= 0) return;
    for (const item of exp.params) {
      const cur = p[item.key] ?? 0;
      let target = cur;
      if (item.blend === "Overwrite") target = item.value;
      else if (item.blend === "Add") target = cur + item.value;
      else if (item.blend === "Multiply") target = cur * item.value;
      p[item.key] = mix(cur, target, weight);
    }
  }

  function advance(dt: number): Record<string, number> {
    time += dt;
    const speed = (h: number) => 1 - Math.exp(-dt / h);
    const attend = time < followUntil && !holding;
    const strength = reducedMotion ? 0.4 : 1;

    gx = mix(gx, attend ? tx * strength : 0, speed(0.115));
    gy = mix(gy, attend ? ty * strength : 0, speed(0.13));
    hx = mix(hx, gx, speed(0.33));
    hy = mix(hy, gy, speed(0.37));
    bx = mix(bx, hx, speed(0.52));
    by = mix(by, hy, speed(0.58));

    pat = mix(pat, holding ? 1 : 0, speed(holding ? 0.18 : 0.31));
    petX = mix(petX, holding ? petGoal : 0, speed(0.105));

    if (time >= nextBlink) {
      blinkTime = time;
      nextBlink = time + blinkGaps[blinkIdx++ % blinkGaps.length];
    }
    const b = time - blinkTime;
    const blink = reducedMotion ? 0 : smooth(b / 0.082) * (1 - smooth((b - 0.114) / 0.153));
    const sway = reducedMotion ? 0 : Math.sin(time * 0.86 + 0.21 * Math.sin(time * 1.81));
    const breath = reducedMotion ? 0.24 : 0.35 - 0.254 * Math.cos(time * 1.61 + 0.23 * Math.sin(time * 0.76));
    const nudge = petX * pat * (0.45 + 0.55 * Math.exp(-4 * (time - stroke)));

    if (!reducedMotion && !options.peek && !activeClip && !activeGesture && !holding && time >= nextAmbient) {
      const idleClips: KurisuClipName[] = ["Settle", "nod", "tilt", "Brighten"];
      const pick = idleClips[Math.floor(time) % idleClips.length];
      playClip(pick);
    }

    const p: Record<string, number> = {
      ...rest,
      Breath: breath,
      AngleX: 18.0 * hx + 0.9 * sway + 3.7 * nudge - (options.peek ? 2 : 0),
      AngleY: 11.0 * hy + 1.9 * (breath - 0.32) - 5.6 * pat + (options.peek ? 4.5 : 0),
      AngleZ: -3.9 * hx + 1.18 * sway + 4.4 * nudge + (options.peek ? 2.5 : -1.5),
      BodyAngleX: 5.4 * bx,
      BodyAngleY: 2.4 * by + 1.1 * pat,
      BodyAngleZ: -1.5 * bx + 0.45 * sway,
      Weight: 0.27 * bx + 0.095 * sway,
      Hunch: 0.14 * pat,
      EyeBallX: 0.86 * gx - 0.28 * hx,
      EyeBallY: 0.68 * gy - 0.16 * hy + (options.peek ? 0.18 : 0),
      Focus: 0.16 * gx,
      Shine: 0.42 + 0.16 * pat,
      IrisSize: 0.06 + 0.06 * pat,
      MouthForm: 0.25 + 0.55 * pat + 0.075 * sway,
      Smirk: 0.08 + 0.08 * hx,
      Cheek: 0.08 + 0.49 * pat,
    };

    for (const side of ["R", "L"] as const) {
      const k = side === "L" ? 1 : -1;
      p[`Eye${side}Open`] = (1 - blink) * (1 - smooth((pat - 0.07) / 0.7));
      p[`Eye${side}Smile`] = 0.06 + 0.88 * pat;
      p[`Brow${side}Y`] = 0.1 * hx * k + 0.06 * gy - 0.11 * pat;
      p[`Brow${side}Angle`] = 0.08 * gy - 0.16 * pat;
      p[`Shoulder${side}`] = 0.29 * (breath - 0.32) + 0.13 * bx * k - 0.09 * pat;
      p[`Knee${side}`] = -0.36 * p.Weight * k;
      p[`Reach${side}`] = 0.13 * bx * k + 0.015 * sway;
      p[`Wrist${side}`] = -0.11 * bx * k;
    }

    expressionBlend = Math.min(1, expressionBlend + dt / 0.45);
    const expW = smooth(expressionBlend);
    if (expW < 1) applyExpression(p, prevExpression, 1 - expW);
    applyExpression(p, expression, expW);

    if (activeGesture) {
      const { name, at, side, base } = activeGesture;
      const age = time - at;
      const length = GESTURE_LENGTHS[name];
      if (age >= length) {
        activeGesture = null;
      } else {
        const delta = evaluateGesture(name, age, side);
        const power = reducedMotion ? 0.5 : 0.94;
        for (const k of keys) {
          const lid = k === "EyeLOpen" || k === "EyeROpen";
          const instant = lid && name === "wink";
          p[k] = mix(base[k], p[k] + (lid ? 1 : power) * (delta[k] || 0), smooth(age / (instant ? 0.068 : 0.23)));
        }
      }
    } else if (activeClip) {
      const { name, at, base } = activeClip;
      const clip = clips[name];
      const age = time - at;
      if (!clip || age >= clip.duration) {
        activeClip = null;
      } else {
        const input = smooth(age / 0.16);
        const leave = smooth((clip.duration - age) / 0.32);
        const acted = { ...p };
        acted.EyeROpen = acted.EyeLOpen = 1 - blink;
        for (const [k, s] of clip.curves) {
          if (k === "EyeLOpen" || k === "EyeROpen") {
            acted[k] = Math.min(acted[k], sampleLinear(s, age));
          } else {
            acted[k] = sampleLinear(s, age);
          }
        }
        for (const k of keys) {
          p[k] = mix(p[k], mix(base[k], acted[k], input), leave);
        }
      }
    } else if (recover) {
      const w = smooth((time - recover.at) / 0.33);
      for (const k of keys) p[k] = mix(recover.base[k], p[k], w);
      if (w >= 1) recover = null;
    }

    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      p[k] = Math.max(minimumValues[i], Math.min(maximumValues[i], p[k]));
    }
    previous = p;
    return p;
  }

  return {
    advance,
    look,
    pet,
    release,
    playClip,
    playGesture,
    playPreset,
    setExpression,
    end,
    leave() {
      followUntil = -1;
    },
  };
}
