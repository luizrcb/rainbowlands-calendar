/**
 * Custom 3DS:ATLAS theme definitions for the Rainbowlands module.
 * Themes are generated from the SDM Chromatype palette and WTF/Rainbowlands colors.
 */

const CHROMATYPE_COLORS = {
  aqua: { hex: "#07CFCF", label: "Aqua" },
  red: { hex: "#E25C65", label: "Red" },
  orange: { hex: "#EC843D", label: "Orange" },
  yellow: { hex: "#D5CC63", label: "Yellow" },
  green: { hex: "#688B75", label: "Green" },
  blue: { hex: "#497DAD", label: "Blue" },
  purple: { hex: "#785DAA", label: "Purple" },
  violet: { hex: "#B10FD4", label: "Violet" },
  pink: { hex: "#CF6188", label: "Pink" },
  ultraviolet: { hex: "#7A00FF", label: "Ultraviolet" },
  teal: { hex: "#00817F", label: "Teal" },
  brown: { hex: "#8B4513", label: "Brown" },
  black: { hex: "#000000", label: "Black" },
  white: { hex: "#FFFFFF", label: "White" },
  gold: { hex: "#AD8C3F", label: "Gold" },
  silver: { hex: "#6E6E6E", label: "Silver" },
  crimson: { hex: "#660000", label: "Crimson" },
  emerald: { hex: "#1E7D43", label: "Emerald" },
  olive: { hex: "#4A4A00", label: "Olive" },
  lime: { hex: "#39FF14", label: "Lime" },
  neonPurple: { hex: "#FF02FF", label: "Neon Purple" },
  neonYellow: { hex: "#FFFF33", label: "Neon Yellow" },
  neonRose: { hex: "#FF007F", label: "Neon Rose" },
  mint: { hex: "#3FFFBF", label: "Mint" },
  electricBlue: { hex: "#00BFFF", label: "Electric Blue" },
  tangerine: { hex: "#FF7E00", label: "Tangerine" },
  ice: { hex: "#AFFFFF", label: "Ice" },
  sky: { hex: "#87CEFA", label: "Sky" },
  roseGold: { hex: "#B76E79", label: "Rose Gold" },
};

function hexToRgb(hex) {
  let value = String(hex).replace("#", "");
  if (value.length === 3) value = [...value].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
}

function toHex(rgb) {
  return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function isLight(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
}

function solveColor(start, target, predicate) {
  if (predicate(start)) return start;
  for (let i = 1; i <= 100; i++) {
    const candidate = mix(start, target, i / 100);
    if (predicate(candidate)) return candidate;
  }
  return target;
}

function ensureContrast(color, background, ratio, prefer = "#FFFFFF") {
  return solveColor(color, prefer, (candidate) => contrast(candidate, background) >= ratio);
}

function buildDarkTheme(accent, options = {}) {
  const bg = options.bg ?? mix("#111017", accent, options.tint ?? 0.075);
  const bgLighter = options.bgLighter ?? mix("#1e1c26", accent, options.tint2 ?? 0.10);
  const bgHover = mix(bgLighter, accent, 0.14);
  const inputBg = mix("#0a090f", accent, 0.05);
  const border = mix("#39343f", accent, 0.2);
  const borderLight = mix("#28252f", accent, 0.16);
  const divider = mix("#2b2832", accent, 0.16);
  const text = ensureContrast(options.text ?? mix("#eee8df", accent, 0.04), bgLighter, 5.5);
  const textDim = ensureContrast(options.textDim ?? mix("#a49b99", accent, 0.12), bgLighter, 4.5, "#FFFFFF");
  const textHeading = ensureContrast(options.textHeading ?? mix("#ffffff", accent, 0.06), bg, 5.5, "#FFFFFF");
  const textSecondary = ensureContrast(options.textSecondary ?? mix("#d0c6bf", accent, 0.08), bg, 4.5, "#FFFFFF");
  const titleText = ensureContrast(options.titleText ?? accent, bg, 4.5, "#FFFFFF");
  const buttonBg = mix("#201d27", accent, 0.18);
  const buttonText = ensureContrast(options.buttonText ?? mix("#ece6dd", accent, 0.06), buttonBg, 4.5, "#FFFFFF");
  const buttonBorder = mix(border, accent, 0.3);
  const primary = solveColor(options.primary ?? accent, isLight(accent) ? "#000000" : "#FFFFFF", (candidate) => {
    const onPrimary = isLight(candidate) ? "#000000" : "#FFFFFF";
    return contrast(candidate, bgLighter) >= 3 && contrast(candidate, onPrimary) >= 4.6;
  });
  const today = ensureContrast(options.today ?? mix(accent, "#FFFFFF", isLight(accent) ? 0 : 0.1), bg, 3.2, "#FFFFFF");
  const accentColor = ensureContrast(options.accent ?? accent, bgLighter, 3.2, "#FFFFFF");
  const calloutBorder = ensureContrast(options.calloutBorder ?? accent, bg, 3.2, "#FFFFFF");
  const calloutText = ensureContrast(options.calloutText ?? mix(accent, "#FFFFFF", 0.35), bg, 4.5, "#FFFFFF");
  const restDay = ensureContrast(options.restDay ?? mix("#9a9398", accent, 0.1), bgLighter, 4.5, "#FFFFFF");
  const weekdayHeader = ensureContrast(options.weekdayHeader ?? mix("#d0c6bf", accent, 0.08), bg, 4.5, "#FFFFFF");
  const error = ensureContrast(options.error ?? "#e5534b", bg, 3, "#FFFFFF");
  const warning = ensureContrast(options.warning ?? "#e8c24a", bg, 3, "#FFFFFF");
  const success = ensureContrast(options.success ?? "#6fbf73", bg, 3, "#FFFFFF");

  return {
    bg,
    bgLighter,
    bgHover,
    border,
    borderLight,
    divider,
    inputBg,
    text,
    textDim,
    textHeading,
    textSecondary,
    titleText,
    buttonBg,
    buttonText,
    buttonBorder,
    primary,
    today,
    accent: accentColor,
    error,
    warning,
    success,
    shadow: "#000000",
    overlay: "#000000",
    calloutBorder,
    calloutText,
    restDay,
    weekdayHeader,
  };
}

function buildLightTheme(accent, options = {}) {
  const bg = options.bg ?? "#F2F0EC";
  const bgLighter = options.bgLighter ?? "#FFFFFF";
  const bgHover = options.bgHover ?? "#E2DED8";
  const border = options.border ?? "#A8A096";
  const borderLight = "#D5CFC7";
  const divider = "#C5BEB6";
  const inputBg = "#FAF8F5";
  const text = ensureContrast(options.text ?? "#272320", bg, 7, "#000000");
  const textHeading = ensureContrast("#171310", bg, 7, "#000000");
  const textSecondary = ensureContrast("#554D45", bg, 4.5, "#000000");
  const textDim = ensureContrast("#645C55", bg, 4.5, "#000000");
  const titleText = ensureContrast(options.titleText ?? accent, bg, 4.5, "#000000");
  const buttonBg = "#E7E1D9";
  const buttonText = ensureContrast("#28231F", buttonBg, 4.5, "#000000");
  const buttonBorder = "#A8A096";
  const primary = solveColor(accent, "#000000", (candidate) => {
    const onPrimary = isLight(candidate) ? "#000000" : "#FFFFFF";
    return contrast(candidate, bgLighter) >= 3 && contrast(candidate, onPrimary) >= 4.6;
  });
  const today = ensureContrast(accent, bg, 3.2, "#000000");
  const accentColor = ensureContrast(accent, bgLighter, 3.2, "#000000");
  const calloutBorder = ensureContrast(accent, bg, 3.2, "#000000");
  const calloutText = ensureContrast(accent, bg, 4.5, "#000000");
  const restDay = ensureContrast("#5B5550", bgLighter, 4.5, "#000000");
  const weekdayHeader = ensureContrast("#3A3430", bg, 4.5, "#000000");

  return {
    bg,
    bgLighter,
    bgHover,
    border,
    borderLight,
    divider,
    inputBg,
    text,
    textDim,
    textHeading,
    textSecondary,
    titleText,
    buttonBg,
    buttonText,
    buttonBorder,
    primary,
    today,
    accent: accentColor,
    error: ensureContrast("#B5322B", bg, 4.5, "#000000"),
    warning: ensureContrast("#8A5A10", bg, 4.5, "#000000"),
    success: ensureContrast("#2D6F36", bg, 4.5, "#000000"),
    shadow: "#000000",
    overlay: "#000000",
    calloutBorder,
    calloutText,
    restDay,
    weekdayHeader,
  };
}

/** Build all custom themes as [key, theme] entries. */
export function buildAtlasThemes() {
  const themes = {};
  for (const [key, entry] of Object.entries(CHROMATYPE_COLORS)) {
    const normalizedKey = key.toLowerCase();
    let colors;
    if (key === "black") {
      colors = buildLightTheme("#111111", {
        bg: "#ECECEC",
        bgLighter: "#FAFAFA",
        bgHover: "#DCDCDC",
        border: "#9A9A9A",
        titleText: "#111111",
      });
    } else if (key === "white") {
      colors = buildDarkTheme(entry.hex, {
        primary: "#E8E8E8",
        today: "#FFFFFF",
        accent: "#C9C9C9",
        calloutBorder: "#BDBDBD",
        calloutText: "#F0F0F0",
        titleText: "#F4F4F4",
      });
    } else {
      colors = buildDarkTheme(entry.hex);
    }
    themes[`custom_wtf_chromatype_${normalizedKey}`] = {
      name: `WTF Chromatype — ${entry.label}`,
      basePreset: key === "black" ? "light" : "dark",
      colors,
    };
  }

  const thematic = {
    custom_wtf_rainbowlands: {
      name: "WTF: Rainbowlands",
      basePreset: "dark",
      colors: buildDarkTheme("#6FD6C4", {
        bg: "#15131F",
        bgLighter: "#201C2D",
        tint: 0.05,
        tint2: 0.07,
        primary: "#74D9C8",
        today: "#F58FB4",
        accent: "#B99CFF",
        titleText: "#FFE08A",
        calloutBorder: "#FFB86C",
        calloutText: "#FFE29A",
      }),
    },
    custom_wtf_uvg: {
      name: "WTF: Ultraviolet Grasslands",
      basePreset: "dark",
      colors: buildDarkTheme("#B47CFF", {
        bg: "#140D20",
        bgLighter: "#1F1531",
        tint: 0.06,
        tint2: 0.08,
        primary: "#B985FF",
        today: "#F08CFF",
        accent: "#9B6BFF",
        titleText: "#E7C9FF",
        calloutBorder: "#C77DFF",
        calloutText: "#E8CCFF",
      }),
    },
    custom_wtf_oga: {
      name: "WTF: Our Golden Age",
      basePreset: "dark",
      colors: buildDarkTheme("#D8A73A", {
        bg: "#1A1510",
        bgLighter: "#272019",
        tint: 0.05,
        tint2: 0.08,
        primary: "#E2B24E",
        today: "#F2C14E",
        accent: "#C99B37",
        titleText: "#F7D68A",
        calloutBorder: "#D9A441",
        calloutText: "#FFE0A0",
        success: "#7FBF6A",
        warning: "#F0B84A",
      }),
    },
    custom_wtf_when_time_fades: {
      name: "WTF: When Time Fades",
      basePreset: "dark",
      colors: buildDarkTheme("#5FC8B0", {
        bg: "#111819",
        bgLighter: "#1A2526",
        tint: 0.06,
        tint2: 0.09,
        primary: "#63D6BE",
        today: "#E8C170",
        accent: "#7FC8D8",
        titleText: "#C8F0E6",
        calloutBorder: "#5FC8B0",
        calloutText: "#B5E8DD",
      }),
    },
  };

  return { ...themes, ...thematic };
}
