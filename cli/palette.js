const CYRILLIC_MAP = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye",
  ж: "zh", з: "z", и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "",
  ю: "yu", я: "ya", ы: "y", э: "e", ё: "yo", ъ: "",
};

export function isValidHex(hex) {
  if (typeof hex !== "string") return false;
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function normalizeHex(hex) {
  let clean = String(hex).trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  return `#${clean.toLowerCase()}`;
}

export function hexToRGB(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.substring(0, 2), 16),
    g: parseInt(clean.substring(2, 4), 16),
    b: parseInt(clean.substring(4, 6), 16),
  };
}

export function hexToHSL(hex) {
  const { r: r255, g: g255, b: b255 } = hexToRGB(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToHex(h, s, l) {
  const normH = ((h % 360) + 360) % 360;
  const normS = Math.max(0, Math.min(100, s)) / 100;
  const normL = Math.max(0, Math.min(100, l)) / 100;

  const a = normS * Math.min(normL, 1 - normL);
  const f = (n) => {
    const k = (n + normH / 30) % 12;
    const color = normL - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRGB(hex);
  const toLinear = (c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1, hex2) {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastTextColor(bgHex, darkFallback = "#1a1919") {
  const whiteContrast = getContrastRatio(bgHex, "#ffffff");
  const darkContrast = getContrastRatio(bgHex, darkFallback);
  return whiteContrast >= 3.2 || whiteContrast >= darkContrast
    ? "#ffffff"
    : darkFallback;
}

export function generatePalette(hex) {
  const normalized = normalizeHex(hex);
  const base = hexToHSL(normalized);

  const primary = {
    50: hslToHex(base.h, Math.min(base.s * 0.3, 30), 96),
    100: hslToHex(base.h, Math.min(base.s * 0.4, 35), 91),
    200: hslToHex(base.h, Math.min(base.s * 0.5, 40), 82),
    300: hslToHex(base.h, base.s * 0.7, 68),
    400: hslToHex(base.h, base.s * 0.85, 55),
    500: normalized,
    600: hslToHex(base.h, base.s * 1.05, Math.max(12, base.l * 0.82)),
    700: hslToHex(base.h, base.s * 1.1, Math.max(10, base.l * 0.65)),
    800: hslToHex(base.h, base.s * 1.1, Math.max(8, base.l * 0.45)),
    900: hslToHex(base.h, base.s * 1.1, Math.max(6, base.l * 0.28)),
  };

  const secH = (base.h + 180) % 360;
  const secondary = {
    50: hslToHex(secH, Math.min(base.s * 0.3, 30), 96),
    100: hslToHex(secH, Math.min(base.s * 0.4, 35), 91),
    200: hslToHex(secH, Math.min(base.s * 0.5, 40), 82),
    300: hslToHex(secH, base.s * 0.7, 68),
    400: hslToHex(secH, base.s * 0.85, 55),
    500: hslToHex(secH, base.s * 0.9, base.l),
    600: hslToHex(secH, base.s * 0.95, Math.max(12, base.l * 0.82)),
    700: hslToHex(secH, base.s, Math.max(10, base.l * 0.65)),
    800: hslToHex(secH, base.s, Math.max(8, base.l * 0.45)),
    900: hslToHex(secH, base.s, Math.max(6, base.l * 0.28)),
  };

  const neutralSat = Math.min(base.s * 0.15, 8);
  const neutrals = {
    0: "#ffffff",
    50: hslToHex(base.h, neutralSat, 98),
    100: hslToHex(base.h, neutralSat, 96),
    200: hslToHex(base.h, neutralSat * 0.9, 91),
    300: hslToHex(base.h, neutralSat * 0.8, 86),
    400: hslToHex(base.h, neutralSat * 0.7, 68),
    500: hslToHex(base.h, neutralSat * 0.6, 52),
    600: hslToHex(base.h, neutralSat * 0.5, 38),
    700: hslToHex(base.h, neutralSat * 0.4, 28),
    800: hslToHex(base.h, neutralSat * 0.4, 18),
    900: hslToHex(base.h, neutralSat * 0.3, 10),
  };

  const onPrimary = getContrastTextColor(primary[500], neutrals[900]);

  return { primary, secondary, neutrals, onPrimary };
}

export function buildColorBlock(palette) {
  const lines = [];
  const addGroup = (prefix, obj) => {
    Object.entries(obj).forEach(([k, v]) => {
      lines.push(`$${prefix}-${k}: ${v};`);
    });
  };

  addGroup("brand-primary", palette.primary);
  lines.push("");
  addGroup("brand-secondary", palette.secondary);
  lines.push("");
  addGroup("neutral", palette.neutrals);

  return lines.join("\n");
}

export function renderTerminalPalettePreview(palette) {
  const swatch = (hex) => {
    const { r, g, b } = hexToRGB(hex);
    return `\x1b[48;2;${r};${g};${b}m  \x1b[0m`;
  };

  const primaryRow = Object.values(palette.primary).map(swatch).join("");
  const secondaryRow = Object.values(palette.secondary).map(swatch).join("");
  const neutralRow = Object.values(palette.neutrals).map(swatch).join("");

  return [
    `  Primary:   ${primaryRow}  (${palette.primary[500]})`,
    `  Secondary: ${secondaryRow}  (${palette.secondary[500]})`,
    `  Neutrals:  ${neutralRow}`,
  ].join("\n");
}

export function toPackageSlug(input, fallback = "my-shop") {
  const transliterated = String(input || "")
    .trim()
    .toLowerCase()
    .split("")
    .map((ch) => (ch in CYRILLIC_MAP ? CYRILLIC_MAP[ch] : ch))
    .join("");

  const slug = transliterated
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug || fallback;
}

export function detectPackageManager(overridePm) {
  const valid = ["npm", "pnpm", "yarn", "bun"];
  if (overridePm && valid.includes(overridePm)) return overridePm;

  const ua = process.env.npm_config_user_agent || "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("yarn")) return "yarn";
  if (ua.startsWith("bun")) return "bun";
  return "npm";
}

export function parseCliArgs(argv) {
  const args = {
    name: "",
    brand: "",
    color: "",
    pm: "",
    install: true,
    git: false,
    yes: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--no-install") {
      args.install = false;
    } else if (token === "--git") {
      args.git = true;
    } else if (token === "-y" || token === "--yes") {
      args.yes = true;
    } else if (token === "--name" && argv[i + 1]) {
      args.name = argv[++i];
    } else if (token === "--brand" && argv[i + 1]) {
      args.brand = argv[++i];
    } else if ((token === "--color" || token === "-c") && argv[i + 1]) {
      args.color = argv[++i];
    } else if (token === "--pm" && argv[i + 1]) {
      args.pm = argv[++i];
    } else if (!token.startsWith("-") && !args.name) {
      args.name = token;
    }
  }

  return args;
}
