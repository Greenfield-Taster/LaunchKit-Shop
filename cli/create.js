#!/usr/bin/env node

import { createInterface } from "readline";
import { cp, readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import {
  isValidHex,
  normalizeHex,
  generatePalette,
  buildColorBlock,
  renderTerminalPalettePreview,
  toPackageSlug,
  detectPackageManager,
  parseCliArgs,
} from "./palette.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = resolve(__dirname, "..");
const DEFAULT_COLOR = "#a66e4a";

function createPrompter() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (question, defaultVal = "") =>
    new Promise((res) => {
      const suffix = defaultVal ? ` (${defaultVal})` : "";
      rl.question(`${question}${suffix}: `, (answer) => {
        res(answer.trim() || defaultVal);
      });
    });
  return { rl, ask };
}

function escapeJsString(str) {
  return String(str).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

async function applyColors(projectDir, hex) {
  const varsFile = resolve(projectDir, "src/styles/_variables.scss");
  let content = await readFile(varsFile, "utf-8");

  const palette = generatePalette(hex);
  const newColors = buildColorBlock(palette);

  content = content.replace(
    /\$brand-primary-50:[\s\S]*?\$neutral-900:[^;]*;/,
    newColors
  );

  content = content.replace(
    /\$color-text-on-primary:[^;]*;/,
    `$color-text-on-primary: ${palette.onPrimary};`
  );

  await writeFile(varsFile, content, "utf-8");

  const faviconFile = resolve(projectDir, "public/favicon.svg");
  if (existsSync(faviconFile)) {
    let svg = await readFile(faviconFile, "utf-8");
    svg = svg
      .replace(/fill="#[0-9a-fA-F]{6}"/, `fill="${palette.primary[500]}"`)
      .replace(/stroke="#[0-9a-fA-F]{6}"/g, `stroke="${palette.onPrimary}"`);
    await writeFile(faviconFile, svg, "utf-8");
  }

  return palette;
}

async function updatePackageJson(projectDir, packageSlug) {
  const pkgFile = resolve(projectDir, "package.json");
  const pkg = JSON.parse(await readFile(pkgFile, "utf-8"));

  const templateOnlyDeps = ["vitest"];
  const devDependencies = {};
  for (const [name, version] of Object.entries(pkg.devDependencies || {})) {
    if (!templateOnlyDeps.includes(name)) {
      devDependencies[name] = version;
    }
  }

  const newPkg = {
    name: packageSlug,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: {
      dev: "vite",
      build: "vite build",
      lint: "eslint .",
      preview: "vite preview",
    },
    dependencies: pkg.dependencies || {},
    devDependencies,
  };

  await writeFile(pkgFile, JSON.stringify(newPkg, null, 2) + "\n", "utf-8");
}

async function updateProjectBranding(projectDir, brandName) {
  const safeBrand = escapeJsString(brandName);

  // 1. seoData.js
  const seoFile = resolve(projectDir, "src/utils/seoData.js");
  if (existsSync(seoFile)) {
    let seo = await readFile(seoFile, "utf-8");
    seo = seo.replace(
      /export const SITE_NAME = ".*?";/,
      `export const SITE_NAME = "${safeBrand}";`
    );
    await writeFile(seoFile, seo, "utf-8");
  }

  // 2. storeInfo.js
  const storeFile = resolve(projectDir, "src/utils/storeInfo.js");
  if (existsSync(storeFile)) {
    let store = await readFile(storeFile, "utf-8");
    store = store.replace(/name:\s*".*?"/, `name: "${safeBrand}"`);
    await writeFile(storeFile, store, "utf-8");
  }

  // 3. index.html
  const htmlFile = resolve(projectDir, "index.html");
  if (existsSync(htmlFile)) {
    let html = await readFile(htmlFile, "utf-8");
    html = html.replace(/<title>.*?<\/title>/, `<title>${brandName}</title>`);
    await writeFile(htmlFile, html, "utf-8");
  }
}

async function writeGeneratedReadme(projectDir, brandName, packageSlug, brandColor, pm) {
  const runCmd = pm === "npm" ? "npm run" : pm;
  const content = `# ${brandName}

E-commerce storefront scaffolded with [\`@greenfield-taster/launchkit-shop\`](https://www.npmjs.com/package/@greenfield-taster/launchkit-shop).

- **Brand primary color:** \`${brandColor}\`
- **Package name:** \`${packageSlug}\`

## Getting started

\`\`\`bash
${pm} install
${runCmd} dev
\`\`\`

## Scripts

- \`${runCmd} dev\` — start the Vite development server
- \`${runCmd} build\` — build the production bundle into \`dist/\`
- \`${runCmd} preview\` — preview the production build locally
- \`${runCmd} lint\` — run ESLint checks

## Customization guide

- **Store contact details & brand name:** \`src/utils/storeInfo.js\`
- **SEO titles & metadata:** \`src/utils/seoData.js\`
- **Mock catalog & categories:** \`src/data/products.json\`, \`src/data/categories.json\`
- **External REST API integration:** set \`VITE_API_URL\` in \`.env\` (see \`.env.example\`)
- **Design tokens & color scales:** \`src/styles/_variables.scss\`
`;
  await writeFile(resolve(projectDir, "README.md"), content, "utf-8");
}

export async function scaffoldShop({
  rawName,
  brandName,
  brandColor,
  cwd = process.cwd(),
  pm = "npm",
  install = true,
  git = false,
  silent = false,
}) {
  const packageSlug = toPackageSlug(rawName);
  const displayBrand = brandName || rawName.trim();
  const normalizedColor = normalizeHex(brandColor || DEFAULT_COLOR);
  const projectDir = resolve(cwd, packageSlug);

  if (existsSync(projectDir)) {
    throw new Error(`Папка "${packageSlug}" вже існує.`);
  }

  if (!isValidHex(normalizedColor)) {
    throw new Error(`Невірний hex колір: ${brandColor}`);
  }

  await mkdir(projectDir, { recursive: true });

  const SKIP = [
    "node_modules",
    ".git",
    ".github",
    "dist",
    "dist-ssr",
    "coverage",
    "docs",
    "cli",
    "tests",
    ".claude",
    ".env",
    ".npmignore",
    ".gitignore",
    "gitignore.template",
    "package-lock.json",
    "LICENSE",
    "README.md",
  ];

  await cp(TEMPLATE_DIR, projectDir, {
    recursive: true,
    filter: (src) => {
      if (src === TEMPLATE_DIR) return true;
      const rel = src.slice(TEMPLATE_DIR.length).replace(/\\/g, "/");
      const topSegment = rel.split("/").filter(Boolean)[0];
      return !SKIP.includes(topSegment);
    },
  });

  const gitignoreTemplate = resolve(TEMPLATE_DIR, "gitignore.template");
  if (existsSync(gitignoreTemplate)) {
    await cp(gitignoreTemplate, resolve(projectDir, ".gitignore"));
  }

  await updatePackageJson(projectDir, packageSlug);
  await updateProjectBranding(projectDir, displayBrand);
  const palette = await applyColors(projectDir, normalizedColor);
  await writeGeneratedReadme(projectDir, displayBrand, packageSlug, normalizedColor, pm);

  if (git) {
    try {
      execSync("git init", { cwd: projectDir, stdio: "ignore" });
    } catch {}
  }

  if (install) {
    if (!silent) console.log(`Встановлюю залежності через ${pm}...`);
    try {
      execSync(`${pm} install`, { cwd: projectDir, stdio: silent ? "ignore" : "inherit" });
    } catch {
      if (!silent) {
        console.log(`${pm} install не вдалось. Запустіть вручну:`);
        console.log(`  cd ${packageSlug} && ${pm} install`);
      }
    }
  }

  return { projectDir, packageSlug, displayBrand, palette, normalizedColor };
}

async function main() {
  const cliArgs = parseCliArgs(process.argv.slice(2));
  const pm = detectPackageManager(cliArgs.pm);

  console.log("");
  console.log("  LaunchKit Shop — створення нового магазину");
  console.log("  ==========================================");
  console.log("");

  let rawName = cliArgs.name;
  let brandName = cliArgs.brand;
  let colorInput = cliArgs.color;

  if (!cliArgs.yes && (!rawName || !colorInput)) {
    const { rl, ask } = createPrompter();
    try {
      if (!rawName) {
        rawName = await ask("Назва проекту / бренду");
      }
      if (!rawName) {
        console.log("Назва проекту обов'язкова.");
        process.exit(1);
      }

      console.log("");
      console.log("  Основний колір бренду — кнопки, акценти, футер.");
      console.log("  Вся палітра та контраст тексту згенеруються автоматично.");
      if (!colorInput) {
        colorInput = await ask("Hex колір", DEFAULT_COLOR);
      }
    } finally {
      rl.close();
    }
  } else {
    rawName = rawName || "my-shop";
    colorInput = colorInput || DEFAULT_COLOR;
  }

  if (!isValidHex(colorInput)) {
    console.log(`Невірний hex колір: ${colorInput}`);
    process.exit(1);
  }

  const normalizedColor = normalizeHex(colorInput);
  const previewPalette = generatePalette(normalizedColor);
  console.log("");
  console.log("  Прев'ю згенерованої палітри:");
  console.log(renderTerminalPalettePreview(previewPalette));
  console.log("");

  try {
    const { packageSlug, displayBrand } = await scaffoldShop({
      rawName,
      brandName,
      brandColor: normalizedColor,
      pm,
      install: cliArgs.install,
      git: cliArgs.git,
    });

    const runCmd = pm === "npm" ? "npm run" : pm;
    console.log("");
    console.log(`  Готово! Магазин "${displayBrand}" створено в папці "${packageSlug}".`);
    console.log("  Запускайте:");
    console.log(`    cd ${packageSlug}`);
    if (!cliArgs.install) {
      console.log(`    ${pm} install`);
    }
    console.log(`    ${runCmd} dev`);
    console.log("");
  } catch (err) {
    console.error(`Помилка: ${err.message}`);
    process.exit(1);
  }
}

const isDirectRun =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main();
}
