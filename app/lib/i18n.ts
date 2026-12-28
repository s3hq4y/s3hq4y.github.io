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
  showcaseTagline: "Bridge logged-in AI web chats into local OpenAI and Anthropic compatible APIs.",
  showcaseBody:
    "Powered by FastAPI, DrissionPage, and a managed tab pool. Supports SSE streaming, tool-call translation, multimodal attachments, and hot-reloaded site rules across ChatGPT, DeepSeek, Gemini, Claude, Kimi, Qwen, Grok, and more.",
  showcaseVisualAlt:
    "Interactive bridge diagram connecting a local API client through port 8199 to AI web chat sites",
  showcaseCapOpenai: "OpenAI /v1",
  showcaseCapAnthropic: "Anthropic /v1",
  showcaseCapSse: "SSE Stream",
  showcaseCapPool: "Tab Pool",
  showcaseLocalLabel: "Local Bridge",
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
    showcaseTagline: "将浏览器中已登录的 AI 网页对话桥接为本地 OpenAI / Anthropic 兼容接口。",
    showcaseBody:
      "基于 FastAPI、DrissionPage 与标签页池调度，支持流式 SSE、工具调用转译、多模态回传与站点规则热更新，已适配 ChatGPT、DeepSeek、Gemini、Claude、Kimi、通义千问、Grok、豆包等平台。",
    showcaseVisualAlt: "通过本地 8199 端口桥接客户端与各大 AI 网页站点的动态架构图",
    showcaseCapOpenai: "OpenAI 兼容",
    showcaseCapAnthropic: "Anthropic 兼容",
    showcaseCapSse: "流式 SSE",
    showcaseCapPool: "标签页池",
    showcaseLocalLabel: "本地桥接",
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
    showcaseTagline: "將瀏覽器中已登入的 AI 網頁對話橋接為本地 OpenAI / Anthropic 相容介面。",
    showcaseBody:
      "基於 FastAPI、DrissionPage 與分頁池排程，支援串流 SSE、工具呼叫轉譯、多模態回傳與站點規則熱更新，已適配 ChatGPT、DeepSeek、Gemini、Claude、Kimi、通義千問、Grok、豆包等平台。",
    showcaseVisualAlt: "透過本地 8199 連接埠橋接用戶端與各大 AI 網頁站點的動態架構圖",
    showcaseCapOpenai: "OpenAI 相容",
    showcaseCapAnthropic: "Anthropic 相容",
    showcaseCapSse: "串流 SSE",
    showcaseCapPool: "分頁池",
    showcaseLocalLabel: "本地橋接",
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
    showcaseTagline: "ログイン済みの AI Web チャットをローカルの OpenAI / Anthropic 互換 API に変換。",
    showcaseBody:
      "FastAPI、DrissionPage、タブプール管理で構成され、SSE ストリーミングやツール呼び出し変換、マルチモーダル対応を実現。ChatGPT、DeepSeek、Gemini、Claude、Kimi、Qwen、Grok などに対応します。",
    showcaseVisualAlt: "ローカルの 8199 ポートを介してクライアントと各 AI Web サイトを結ぶブリッジ図",
    showcaseCapOpenai: "OpenAI 互換",
    showcaseCapAnthropic: "Anthropic 互換",
    showcaseCapSse: "SSE ストリーム",
    showcaseCapPool: "タブプール",
    showcaseLocalLabel: "ローカルブリッジ",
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
    showcaseTagline:
      "Transforme les chats AI web connectés en API locales compatibles OpenAI et Anthropic.",
    showcaseBody:
      "Basé sur FastAPI, DrissionPage et un pool d'onglets, avec streaming SSE, appels d'outils, multimodal et règles à chaud pour ChatGPT, DeepSeek, Gemini, Claude, Kimi, Qwen et Grok.",
    showcaseVisualAlt: "Schéma interactif reliant un client API local via le port 8199 aux sites AI",
    showcaseCapOpenai: "OpenAI /v1",
    showcaseCapAnthropic: "Anthropic /v1",
    showcaseCapSse: "Flux SSE",
    showcaseCapPool: "Pool d'onglets",
    showcaseLocalLabel: "Pont local",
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
    showcaseTagline:
      "Verbindet eingeloggte AI-Web-Chats mit lokalen OpenAI- und Anthropic-kompatiblen APIs.",
    showcaseBody:
      "Auf Basis von FastAPI, DrissionPage und Tab-Pool-Routing mit SSE-Streaming, Tool-Calls, Multimodal-Support und Hot-Reload-Regeln für ChatGPT, DeepSeek, Gemini, Claude, Kimi, Qwen und Grok.",
    showcaseVisualAlt: "Brückendiagramm zwischen lokalem API-Client über Port 8199 und AI-Websites",
    showcaseCapOpenai: "OpenAI /v1",
    showcaseCapAnthropic: "Anthropic /v1",
    showcaseCapSse: "SSE-Stream",
    showcaseCapPool: "Tab-Pool",
    showcaseLocalLabel: "Lokale Brücke",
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
