import { describe, it, expect, afterEach } from "vitest";
import { mkdtemp, rm, readFile } from "fs/promises";
import { existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import {
  COLOR_PRESETS,
  getColorPreset,
  renderInlineSwatches,
  isValidHex,
  normalizeHex,
  generatePalette,
  toPackageSlug,
  parseCliArgs,
} from "../cli/palette.js";
import { scaffoldShop } from "../cli/scaffold.js";
import { formatStartCommand } from "../cli/prompts.js";
import { PROMO_CODES, buildCartKey } from "../src/contexts/cart/CartProvider.jsx";

describe("LaunchKit-Shop palette & CLI helpers", () => {
  it("validates and normalizes 3-digit and 6-digit hex colors", () => {
    expect(isValidHex("#a66e4a")).toBe(true);
    expect(isValidHex("f60")).toBe(true);
    expect(isValidHex("#12345")).toBe(false);
    expect(normalizeHex("F60")).toBe("#ff6600");
    expect(normalizeHex("#2563EB")).toBe("#2563eb");
  });

  it("generates full scales and WCAG-compliant text contrast", () => {
    const darkPalette = generatePalette("#2563eb");
    expect(darkPalette.primary[500]).toBe("#2563eb");
    expect(darkPalette.onPrimary).toBe("#ffffff");

    const brightPalette = generatePalette("#facc15");
    expect(brightPalette.primary[500]).toBe("#facc15");
    expect(brightPalette.onPrimary).not.toBe("#ffffff");
  });

  it("exposes 8 curated color presets with custom secondary pairings and 5-swatch previews", () => {
    expect(COLOR_PRESETS).toHaveLength(8);
    for (const preset of COLOR_PRESETS) {
      expect(isValidHex(preset.primaryHex)).toBe(true);
      expect(isValidHex(preset.secondaryHex)).toBe(true);
      const pal = generatePalette(preset.primaryHex, {
        secondaryHex: preset.secondaryHex,
      });
      expect(pal.primary[500]).toBe(preset.primaryHex);
      expect(pal.secondary[500]).toBe(preset.secondaryHex);
      const swatches = renderInlineSwatches(pal);
      expect((swatches.match(/██/g) || []).length).toBe(5);
    }
    expect(getColorPreset("tokyo-night")?.primaryHex).toBe("#5b7cfa");
    expect(getColorPreset("colorblind")?.secondaryHex).toBe("#e69f00");
  });

  it("normalizes brand names with spaces and punctuation into valid npm package slugs", () => {
    expect(toPackageSlug("Coffee House")).toBe("coffee-house");
    expect(toPackageSlug("My Cool Shop!")).toBe("my-cool-shop");
  });

  it("parses CLI flags accurately", () => {
    const parsed = parseCliArgs([
      "demo-shop",
      "--brand",
      "Demo Store",
      "--preset",
      "tokyo-night",
      "--color",
      "#10b981",
      "--no-install",
      "--git",
      "-y",
    ]);
    expect(parsed).toMatchObject({
      name: "demo-shop",
      brand: "Demo Store",
      preset: "tokyo-night",
      color: "#10b981",
      install: false,
      git: true,
      yes: true,
    });
    expect(formatStartCommand("demo-shop", "npm", true)).toContain("cd demo-shop");
    expect(formatStartCommand("demo-shop", "npm", true)).toContain("npm run dev");
  });

  it("exposes WELCOME, SALE10, SAVE50 promo codes and variant cart keys", () => {
    expect(PROMO_CODES.WELCOME).toEqual({ discount: 15, type: "percentage" });
    expect(PROMO_CODES.SALE10).toEqual({ discount: 10, type: "percentage" });
    expect(PROMO_CODES.SAVE50).toEqual({ discount: 50, type: "fixed" });
    expect(buildCartKey(1, "Color: Graphite")).toBe("1::Color: Graphite");
    expect(buildCartKey(1)).toBe("1");
  });
});

describe("LaunchKit-Shop scaffoldShop smoke test", () => {
  let tempRoot = "";

  afterEach(async () => {
    if (tempRoot && existsSync(tempRoot)) {
      await rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("scaffolds a clean, branded storefront project without template artifacts", async () => {
    tempRoot = await mkdtemp(join(tmpdir(), "lk-shop-test-"));

    const result = await scaffoldShop({
      rawName: "Coffee House",
      preset: "tokyo-night",
      cwd: tempRoot,
      install: false,
      git: true,
      silent: true,
    });

    expect(result.packageSlug).toBe("coffee-house");
    expect(existsSync(join(result.projectDir, ".git"))).toBe(true);
    expect(existsSync(join(result.projectDir, ".gitignore"))).toBe(true);
    expect(existsSync(join(result.projectDir, ".github"))).toBe(false);
    expect(existsSync(join(result.projectDir, "cli"))).toBe(false);
    expect(existsSync(join(result.projectDir, "tests"))).toBe(false);
    expect(existsSync(join(result.projectDir, "package-lock.json"))).toBe(false);

    const pkg = JSON.parse(
      await readFile(join(result.projectDir, "package.json"), "utf-8"),
    );
    expect(pkg.name).toBe("coffee-house");
    expect(pkg.dependencies.react).toBeDefined();
    expect(pkg.dependencies["react-router-dom"]).toBeDefined();
    expect(pkg.dependencies["@mui/material"]).toBeUndefined();
    expect(pkg.devDependencies.vite).toBeDefined();
    expect(pkg.devDependencies.eslint).toBeDefined();
    expect(pkg.devDependencies.vitest).toBeUndefined();

    const storeInfo = await readFile(
      join(result.projectDir, "src/utils/storeInfo.js"),
      "utf-8",
    );
    expect(storeInfo).toContain('name: "Coffee House"');

    const seoData = await readFile(
      join(result.projectDir, "src/utils/seoData.js"),
      "utf-8",
    );
    expect(seoData).toContain('export const SITE_NAME = "Coffee House";');

    const vars = await readFile(
      join(result.projectDir, "src/styles/_variables.scss"),
      "utf-8",
    );
    expect(vars).toContain("$brand-primary-500: #5b7cfa;");
    expect(vars).toContain("$brand-secondary-500: #2ac3de;");

    const favicon = await readFile(
      join(result.projectDir, "public/favicon.svg"),
      "utf-8",
    );
    expect(favicon).toContain('fill="#5b7cfa"');
  });
});
