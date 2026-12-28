export type KurisuGestureName =
  | "hello"
  | "wink"
  | "boop"
  | "cheek"
  | "hand"
  | "hem"
  | "smile"
  | "notice"
  | "thought";

export const sat = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const t = sat(x);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, q: number) => a + q * (b - a);
export const arc = (x: number, a: number, b: number, c: number, d: number) =>
  smooth((x - a) / (b - a)) * (1 - smooth((x - c) / (d - c)));

export const GESTURE_LENGTHS: Record<KurisuGestureName, number> = {
  notice: 2.48,
  boop: 1.93,
  cheek: 2.38,
  hand: 2.47,
  hem: 1.94,
  smile: 2.86,
  hello: 3.1,
  wink: 1.85,
  thought: 3.9,
};

export function evaluateGesture(name: KurisuGestureName, t: number, side = 1): Record<string, number> {
  const n = GESTURE_LENGTHS[name];
  if (t <= 0 || t >= n) return {};
  const p: Record<string, number> = {};
  const add = (q: Record<string, number>) => {
    for (const k in q) p[k] = (p[k] || 0) + q[k];
  };
  const a = (u: number, b: number, c: number, d: number) => arc(t, u, b, c, d);
  const h = (u: number, b: number, c: number) => a(u - b, u, u + 0.01, u + c);
  const s = side;
  const eye = s > 0 ? "L" : "R";
  const other = s > 0 ? "R" : "L";

  const close = (k: number, late = 0) => {
    p.EyeROpen = -k;
    p.EyeLOpen = -Math.max(0, k - late);
  };
  const pose = (x: number, y: number, z: number, m = 0) => {
    add({
      AngleX: x,
      AngleY: y,
      AngleZ: z,
      BodyAngleX: x * 0.19,
      BodyAngleY: y * 0.21,
      BodyAngleZ: -z * 0.21,
      Weight: -z * 0.023 + m,
      ShoulderR: z * 0.022,
      ShoulderL: -z * 0.021,
      ReachR: x * 0.016,
      ReachL: -x * 0.013,
    });
  };

  if (name === "hello") {
    const spot = a(0.02, 0.17, 0.45, 0.87);
    const turn = a(0.12, 0.63, 0.85, 1.65);
    const nod = h(1.05, 0.25, 0.4);
    const soft = a(0.6, 1.21, 1.97, 3.05);
    pose(s * (11 * turn - 2 * soft), 4 * turn - 8 * nod + 1.8 * soft, s * (-4 * turn + 8 * soft), -0.13 * s * soft);
    close(a(0.7, 0.81, 0.91, 1.13));
    add({
      EyeBallX: s * (0.72 * spot - 0.12 * soft),
      EyeBallY: 0.24 * spot,
      Shine: 0.63 * soft,
      BrowLY: 0.58 * spot + 0.23 * soft,
      BrowRY: 0.74 * spot,
      IrisSize: -0.13 * spot,
      Focus: 0.54 * spot,
      MouthForm: 0.64 * soft,
      EyeLSmile: 0.69 * soft,
      EyeRSmile: 0.67 * soft,
      Cheek: 0.39 * soft,
      Round: 0.65 * spot,
      MouthOpenY: 0.2 * spot,
    });
    p[`Shoulder${eye}`] = 0.44 * turn;
    p[`Reach${eye}`] = 0.68 * soft;
    p[`Wrist${eye}`] = 0.57 * soft - 0.4 * nod;
  } else if (name === "thought") {
    const seek = a(0.01, 0.22, 1.22, 1.58);
    const think = a(0.21, 0.87, 1.4, 2.44);
    const answer = a(1.74, 2.53, 3.02, n);
    pose(s * (8 * think - 2 * answer), 3 * think - 4 * answer, s * (-6 * think + 7 * answer));
    close(a(1.46, 1.55, 1.61, 1.78));
    add({
      EyeBallX: s * 0.64 * seek,
      EyeBallY: 0.42 * seek,
      Focus: 0.32 * answer,
      BrowLY: 0.53 * think,
      BrowRY: -0.29 * think,
      BrowRAngle: 0.37 * think,
      MouthForm: -0.48 * think + 0.36 * answer,
      Smirk: 0.43 * answer,
      Shine: 0.45 * answer,
      Cheek: 0.26 * answer,
    });
  } else if (name === "wink") {
    const lean = a(0, 0.23, 0.85, 1.72);
    const squint = a(0, 0.086, 0.46, 0.69);
    pose(-4 * s * lean, 2 * lean, 10 * s * lean, 0.12 * s * lean);
    p[`Eye${eye}Open`] = -1.12 * squint;
    p[`Brow${other}Y`] = 0.38 * lean;
    add({
      MouthForm: 0.66 * lean,
      Smirk: 0.5 * s * lean,
      EyeLSmile: 0.77 * squint,
      EyeRSmile: 0.77 * squint,
      Shine: 0.62 * lean,
      Cheek: 0.34 * lean,
      IrisSize: 0.1 * lean,
      Hunch: 0.13 * lean,
      ShoulderL: 0.26 * lean,
    });
  } else if (name === "notice") {
    const snap = a(0.05, 0.34, 0.45, 0.8);
    const turn = a(0.33, 0.87, 1.2, n - 0.31);
    const last = h(n - 0.42, 0.43, 0.41);
    pose(s * (12 * snap + 18 * turn - 3 * last), 5 * snap + 8 * turn - 3 * last, s * (-4 * snap - 14 * turn + 3 * last));
    close(a(0.41, 0.48, 0.53, 0.71));
    add({
      EyeBallX: s * (0.94 * a(0, 0.095, 0.32, 0.49) + 0.66 * a(0.53, 0.64, 1.17, n - 0.85) - 0.15 * last),
      EyeBallY: 0.28 * a(0.012, 0.15, n - 1.19, n - 0.82),
      BrowLY: 0.76 * snap + 0.52 * turn,
      BrowRY: 0.84 * snap + 0.2 * turn,
      BrowLAngle: -0.45 * turn,
      IrisSize: -0.26 * snap,
      Focus: 0.94 * snap + 0.45 * turn,
      Shine: 0.65 * snap + 0.74 * last,
      MouthOpenY: 0.34 * h(0.39, 0.26, 0.25) + 0.18 * h(0.95, 0.29, 0.49),
      Round: 0.87 * snap,
      MouthForm: -0.41 * turn + 0.6 * last,
      Smirk: 0.5 * last,
      Hunch: 0.29 * turn,
      ShoulderR: 0.33 * snap,
      ShoulderL: 0.52 * snap,
      HeelL: 0.41 * turn,
      WristR: 0.37 * turn,
      CurlL: 0.34 * last,
    });
  } else if (name === "cheek" || name === "boop") {
    const push = a(0, 0.23, 0.32, 0.78);
    const soft = a(0.18, 0.62, 0.78, n - 0.12);
    const look = a(0.01, 0.13, 0.46, 1.1);
    const recover = h(n - 0.55, 0.48, 0.54);
    const nose = name === "boop";
    const flinch = h(0.19, 0.19, 0.38);
    pose(-s * (7 * push + 5 * soft), 5 * flinch - 6 * soft, s * (-8 * push + 6 * recover));
    p[`Eye${eye}Open`] = -a(0.04, 0.15, 0.46, 0.78);
    p[`Eye${other}Open`] = nose ? -a(0.055, 0.16, 0.23, 0.44) : -0.27 * push;
    p[`Brow${eye}Y`] = -0.48 * push;
    p[`Brow${other}Y`] = 0.76 * soft;
    add({
      EyeBallX: s * (nose ? 0.05 : 0.62) * look,
      EyeBallY: -0.26 * recover,
      EyeRSmile: 0.58 * soft,
      EyeLSmile: 0.7 * soft,
      MouthForm: -0.55 * push + 0.76 * recover,
      Cheek: 0.67 * a(0.04, 0.58, 0.81, n),
      Shine: 0.75 * recover,
      Smirk: s * 0.68 * recover,
      Round: 0.64 * push,
      MouthOpenY: 0.36 * push + 0.22 * recover,
      ShoulderL: 0.64 * push,
      ShoulderR: 0.52 * push,
      Weight: 0.22 * s * soft,
    });
  } else if (name === "hem") {
    const push = a(0, 0.23, 0.32, 0.78);
    const soft = a(0.18, 0.62, 0.78, n - 0.12);
    const look = a(0.01, 0.13, 0.46, 1.1);
    const recover = h(n - 0.55, 0.48, 0.54);
    pose(s * (7 * push - 4 * recover), -13 * soft + 3 * recover, 8 * s * soft);
    add({
      EyeBallX: s * 0.5 * look,
      EyeBallY: -0.82 * look,
      MouthOpenY: 0.13 * soft,
      MouthForm: 0.49 * recover,
      BrowRY: 0.6 * soft,
      BrowLY: 0.28 * soft,
      BrowRAngle: 0.61 * soft,
      Hunch: 0.33 * soft,
      ShoulderR: 0.52 * push,
      Weight: s * 0.38 * soft,
    });
    p[`Wrist${eye}`] = 0.82 * soft;
    p[`Knee${eye}`] = 0.45 * soft;
    p[`Reach${eye}`] = -0.36 * push;
  } else if (name === "hand" || name === "smile") {
    const ask = a(0, 0.69, 1.25, n);
    const relax = a(0.33, 0.9, 1.43, n);
    const peek = a(0, 0.135, 0.49, 0.73);
    const happy = name === "smile";
    pose(s * (4 * ask - 6 * relax), -7 * ask + 4 * relax, s * (11 * relax - 3 * peek));
    const shut = happy ? a(0.28, 0.52, 1.28, 1.7) : a(0.52, 0.61, 0.66, 0.84);
    close(shut);
    add({
      MouthForm: (happy ? 0.98 : 0.69) * relax,
      MouthOpenY: (happy ? 0.42 : 0.18) * h(1.14, 0.39, 0.54),
      Shine: 0.88 * relax,
      Smirk: 0.48 * ask,
      EyeBallX: s * 0.55 * peek,
      EyeBallY: -0.55 * peek,
      EyeLSmile: 0.82 * relax,
      EyeRSmile: 0.86 * relax,
      Cheek: 0.64 * relax,
      BrowLY: 0.41 * ask,
      ShoulderL: 0.37 * ask,
      Hunch: 0.19 * ask,
      HeelL: 0.45 * relax,
    });
    p[`Reach${eye}`] = 0.71 * ask;
    p[`Wrist${eye}`] = 0.48 * relax;
    p[`Curl${eye}`] = -0.61 * relax;
  }

  return p;
}
