interface LanguageInfo {
  name: string;
  tag: string;
  script?: "TC" | "JP";
}

export const languages = {
  en: { name: "English", tag: "en" },
  zh: { name: "简体中文", tag: "zh-CN" },
  "zh-TW": { name: "繁體中文", tag: "zh-TW", script: "TC" },
  ja: { name: "日本語", tag: "ja", script: "JP" },
  fr: { name: "Français", tag: "fr" },
  de: { name: "Deutsch", tag: "de" },
} as const satisfies Record<string, LanguageInfo>;

export type Language = keyof typeof languages;
export const defaultLanguage: Language = "en";
export const languageCookie = "lang";

export function fontsHref(script: "SC" | "TC" | "JP") {
  return `https://fonts.googleapis.com/css2?family=Noto+Sans+${script}:wght@400;500&family=Noto+Serif+${script}:wght@500&display=swap`;
}

function isLanguage(value: string | undefined): value is Language {
  return value !== undefined && Object.hasOwn(languages, value);
}

function matchLanguage(tag: string): Language | undefined {
  if (/^zh-(hant|tw|hk|mo)\b/i.test(tag)) return "zh-TW";
  const base = tag.split("-")[0].toLowerCase();
  return isLanguage(base) ? base : undefined;
}

export function detectClientLanguage(): Language {
  if (typeof document === "undefined") return defaultLanguage;
  const chosen = document.cookie
    .split(";")
    .map((part) => part.trim().split("="))
    .find(([name]) => name === languageCookie)?.[1];
  if (isLanguage(chosen)) return chosen;
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const entry of langs) {
    if (!entry) continue;
    const matched = matchLanguage(entry.trim());
    if (matched) return matched;
  }
  return defaultLanguage;
}

const en = {
  heroName: "s3hq4y",
  heroReading: "@s3hq4y",
  heroTitle: "Developer",
  heroBio: "Exploring systems, web engineering, and interactive graphics.",
  heroImageAlt: "Interactive Live2D figure of Makise Kurisu reacting gently to your cursor",
  motionPleased: "Pleased",
  motionCalm: "Calm",
  motionThinking: "Thinking",
  motionHello: "Greet",
  motionWink: "Wink",
  motionLabel: "Kurisu pose",
  showcaseTagline: "Ordered dither telemetry and generative number fields rendered in WebGL2.",
  showcaseBody:
    "Every frame samples stochastic distributions into Bayer-dithered contours while surrounding cells stream raw numerical sequences in real time, balancing visual quietness around focal typography.",
  showcaseFavorite: "Peak",
  showcasePrintAlt: "A fingerprint in dithered pixels shaped by stochastic number preferences",
  projectsTitle: "Projects",
  projectArchived: "Archived",
  contactTitle: "Contact",
  contactImageAlt: "Makise Kurisu peeking over the bottom edge of the page",
  madeWith: "Built with ❤ · Kurisu 04 Live2D by @linaqruf_ × Astra",
  language: "Language",
  theme: "Theme",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
};

export type TranslationKey = keyof typeof en;

export const translations: Record<Language, Record<TranslationKey, string>> = {
  en,
  zh: {
    heroName: "s3hq4y",
    heroReading: "@s3hq4y",
    heroTitle: "开发者",
    heroBio: "热爱系统开发、Web 工程与交互式图形实验。",
    heroImageAlt: "牧濑红莉栖 Live2D 互动角色，会随鼠标注视、呼吸与点击作出自然反应",
    motionPleased: "微笑",
    motionCalm: "沉静",
    motionThinking: "思考",
    motionHello: "致意",
    motionWink: "眨眼",
    motionLabel: "角色动作",
    showcaseTagline: "基于 WebGL2 的有序抖动纹理与随机数字场实验。",
    showcaseBody:
      "每一帧将随机分布采样为 Bayer 抖动轮廓，背景网格同步流式写入数字序列，并在焦点排版周围自动留白退让。",
    showcaseFavorite: "高频数",
    showcasePrintAlt: "由抖动像素画成的分布指纹，形状来自样本数字的统计偏好",
    projectsTitle: "项目",
    projectArchived: "已归档",
    contactTitle: "联系我",
    contactImageAlt: "牧濑红莉栖从页面底边探出半个脑袋",
    madeWith: "用 ❤ 构建 · Kurisu 04 Live2D by @linaqruf_ × Astra",
    language: "语言",
    theme: "主题",
    themeSystem: "跟随系统",
    themeLight: "浅色",
    themeDark: "深色",
  },
  "zh-TW": {
    heroName: "s3hq4y",
    heroReading: "@s3hq4y",
    heroTitle: "開發者",
    heroBio: "熱愛系統開發、Web 工程與互動式圖形實驗。",
    heroImageAlt: "牧瀨紅莉栖 Live2D 互動角色，會隨游標注視、呼吸與點擊作出自然反應",
    motionPleased: "微笑",
    motionCalm: "沉靜",
    motionThinking: "思考",
    motionHello: "致意",
    motionWink: "眨眼",
    motionLabel: "角色動作",
    showcaseTagline: "基於 WebGL2 的有序遞色紋理與隨機數字場實驗。",
    showcaseBody:
      "每一幀將隨機分布取樣為 Bayer 遞色輪廓，背景網格同步串流寫入數字序列，並在焦點排版周圍自動留白退讓。",
    showcaseFavorite: "高頻數",
    showcasePrintAlt: "由遞色像素畫成的分布指紋，形狀來自樣本數字的統計偏好",
    projectsTitle: "專案",
    projectArchived: "已封存",
    contactTitle: "聯絡我",
    contactImageAlt: "牧瀨紅莉栖從頁面底部探出半顆頭",
    madeWith: "用 ❤ 打造 · Kurisu 04 Live2D by @linaqruf_ × Astra",
    language: "語言",
    theme: "主題",
    themeSystem: "跟隨系統",
    themeLight: "淺色",
    themeDark: "深色",
  },
  ja: {
    heroName: "s3hq4y",
    heroReading: "@s3hq4y",
    heroTitle: "Developer",
    heroBio: "システム開発、Web エンジニアリング、インタラクティブなグラフィックスを探求しています。",
    heroImageAlt: "カーソルに反応して自然に動く牧瀬紅莉栖の Live2D モデル",
    motionPleased: "微笑",
    motionCalm: "落ち着き",
    motionThinking: "思案",
    motionHello: "挨拶",
    motionWink: "ウィンク",
    motionLabel: "モーション",
    showcaseTagline: "WebGL2 で描画するディザ指紋とナンバーフィールドの実験。",
    showcaseBody:
      "各フレームで確率分布を Bayer ディザの輪郭へと変換し、周囲のセルには数値列をリアルタイムで流しながらタイポグラフィの余白を保ちます。",
    showcaseFavorite: "最頻値",
    showcasePrintAlt: "統計的な偏りから形作られるディザピクセルの指紋",
    projectsTitle: "プロジェクト",
    projectArchived: "アーカイブ済み",
    contactTitle: "連絡先",
    contactImageAlt: "ページの下端から顔をのぞかせる牧瀬紅莉栖",
    madeWith: "❤ を込めて制作 · Kurisu 04 Live2D by @linaqruf_ × Astra",
    language: "言語",
    theme: "テーマ",
    themeSystem: "システム",
    themeLight: "ライト",
    themeDark: "ダーク",
  },
  fr: {
    heroName: "s3hq4y",
    heroReading: "@s3hq4y",
    heroTitle: "Développeur",
    heroBio: "Exploration des systèmes, du développement web et du graphisme interactif.",
    heroImageAlt: "Modèle Live2D interactif de Makise Kurisu réagissant au curseur",
    motionPleased: "Sourire",
    motionCalm: "Calme",
    motionThinking: "Réflexion",
    motionHello: "Saluer",
    motionWink: "Clin d'oeil",
    motionLabel: "Posture",
    showcaseTagline: "Télémétrie par tramage ordonné et champs numériques en WebGL2.",
    showcaseBody:
      "Chaque image échantillonne des distributions stochastiques en contours tramés Bayer pendant que les cellules alentour affichent des suites numériques en direct.",
    showcaseFavorite: "Pic",
    showcasePrintAlt: "Une empreinte en pixels tramés façonnée par des distributions numériques",
    projectsTitle: "Projets",
    projectArchived: "Archivé",
    contactTitle: "Contact",
    contactImageAlt: "Makise Kurisu qui pointe la tête au bas de la page",
    madeWith: "Fait avec ❤ · Kurisu 04 Live2D by @linaqruf_ × Astra",
    language: "Langue",
    theme: "Thème",
    themeSystem: "Système",
    themeLight: "Clair",
    themeDark: "Sombre",
  },
  de: {
    heroName: "s3hq4y",
    heroReading: "@s3hq4y",
    heroTitle: "Entwickler",
    heroBio: "Fokus auf Systementwicklung, Web-Engineering und interaktive Grafik.",
    heroImageAlt: "Interaktives Live2D-Modell von Makise Kurisu",
    motionPleased: "Freundlich",
    motionCalm: "Ruhig",
    motionThinking: "Nachdenklich",
    motionHello: "Grüßen",
    motionWink: "Zwinkern",
    motionLabel: "Pose",
    showcaseTagline: "Geordnete Dither-Telemetrie und generative Zahlenfelder in WebGL2.",
    showcaseBody:
      "Jeder Frame wandelt stochastische Verteilungen in Bayer-gerasterte Konturen um, während umgebende Zellen Zahlenfolgen in Echtzeit zeichnen.",
    showcaseFavorite: "Spitze",
    showcasePrintAlt: "Ein Fingerabdruck aus gerasterten Pixeln",
    projectsTitle: "Projekte",
    projectArchived: "Archiviert",
    contactTitle: "Kontakt",
    contactImageAlt: "Makise Kurisu lugt über den unteren Rand der Seite",
    madeWith: "Mit ❤ gebaut · Kurisu 04 Live2D by @linaqruf_ × Astra",
    language: "Sprache",
    theme: "Farbschema",
    themeSystem: "System",
    themeLight: "Hell",
    themeDark: "Dunkel",
  },
};
