import { cp, readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { spawn } from "child_process";
import { initLocalGitRepo } from "./gitSetup.js";
import {
  isValidHex,
  normalizeHex,
  generatePalette,
  buildColorBlock,
  toPackageSlug,
  getColorPreset,
} from "./palette.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = resolve(__dirname, "..");
export const DEFAULT_COLOR = "#a66e4a";

function escapeJsString(str) {
  return String(str).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

async function applyColors(projectDir, hex, secondaryHex = "") {
  const varsFile = resolve(projectDir, "src/styles/_variables.scss");
  let content = await readFile(varsFile, "utf-8");

  const palette = generatePalette(hex, { secondaryHex });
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
  const appDevOnlyDeps = [
    "@eslint/js",
    "@vitejs/plugin-react",
    "eslint",
    "eslint-plugin-react-hooks",
    "eslint-plugin-react-refresh",
    "globals",
    "sass",
    "vite",
  ];

  const allDeps = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {}),
  };

  const dependencies = {};
  const devDependencies = {};

  for (const [name, version] of Object.entries(allDeps)) {
    if (templateOnlyDeps.includes(name)) continue;
    if (appDevOnlyDeps.includes(name)) {
      devDependencies[name] = version;
    } else {
      dependencies[name] = version;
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
    dependencies,
    devDependencies,
  };

  await writeFile(pkgFile, JSON.stringify(newPkg, null, 2) + "\n", "utf-8");
}

async function updateProjectBranding(projectDir, brandName) {
  const safeBrand = escapeJsString(brandName);

  const seoFile = resolve(projectDir, "src/utils/seoData.js");
  if (existsSync(seoFile)) {
    let seo = await readFile(seoFile, "utf-8");
    seo = seo.replace(
      /export const SITE_NAME = ".*?";/,
      `export const SITE_NAME = "${safeBrand}";`
    );
    await writeFile(seoFile, seo, "utf-8");
  }

  const storeFile = resolve(projectDir, "src/utils/storeInfo.js");
  if (existsSync(storeFile)) {
    let store = await readFile(storeFile, "utf-8");
    store = store.replace(/name:\s*".*?"/, `name: "${safeBrand}"`);
    await writeFile(storeFile, store, "utf-8");
  }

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
${pm} install && ${runCmd} dev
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

function runInstallQuietly(pm, projectDir, silent) {
  return new Promise((res) => {
    const installArgs =
      pm === "npm" ? ["install", "--no-fund", "--no-audit"] : ["install"];
    const frames = ["◐", "◓", "◑", "◒"];
    let frameIdx = 0;
    let timer = null;

    const isTTY = !silent && Boolean(process.stdout.isTTY);
    if (isTTY) {
      process.stdout.write(
        `  \x1b[36m${frames[0]}\x1b[0m  Installing dependencies with ${pm}...`
      );
      timer = setInterval(() => {
        frameIdx = (frameIdx + 1) % frames.length;
        process.stdout.write(
          `\r  \x1b[36m${frames[frameIdx]}\x1b[0m  Installing dependencies with ${pm}...`
        );
      }, 120);
    } else if (!silent) {
      console.log(`  ◇  Installing dependencies with ${pm}...`);
    }

    const child = spawn(pm, installArgs, {
      cwd: projectDir,
      stdio: "pipe",
      shell: true,
    });

    child.on("close", (code) => {
      if (timer) clearInterval(timer);
      if (code === 0) {
        if (isTTY) {
          process.stdout.write(
            `\r\x1b[2K  \x1b[32m◇\x1b[0m  Dependencies installed with ${pm}\n`
          );
        }
        res(true);
      } else {
        if (isTTY) {
          process.stdout.write(
            `\r\x1b[2K  \x1b[33m▲\x1b[0m  Automatic install failed — run "${pm} install" inside the project folder\n`
          );
        } else if (!silent) {
          console.log(
            `  ▲  Automatic install failed — run "${pm} install" inside the project folder`
          );
        }
        res(false);
      }
    });

    child.on("error", () => {
      if (timer) clearInterval(timer);
      if (isTTY) {
        process.stdout.write(
          `\r\x1b[2K  \x1b[33m▲\x1b[0m  Automatic install failed — run "${pm} install" inside the project folder\n`
        );
      }
      res(false);
    });
  });
}

export function installDependencies(pm, projectDir, silent = false) {
  return runInstallQuietly(pm, projectDir, silent);
}

export async function scaffoldShop({
  rawName,
  brandName,
  brandColor,
  secondaryColor = "",
  preset = "",
  cwd = process.cwd(),
  pm = "npm",
  install = true,
  git = false,
  silent = false,
}) {
  const matchedPreset = preset ? getColorPreset(preset) : null;
  if (preset && !matchedPreset) {
    throw new Error(`Unknown color preset "${preset}".`);
  }

  const resolvedPrimary = brandColor || matchedPreset?.primaryHex || DEFAULT_COLOR;
  const resolvedSecondary = secondaryColor || matchedPreset?.secondaryHex || "";

  const packageSlug = toPackageSlug(rawName);
  const displayBrand = brandName || rawName.trim();
  const normalizedColor = normalizeHex(resolvedPrimary);
  const normalizedSecondary = resolvedSecondary
    ? normalizeHex(resolvedSecondary)
    : "";
  const projectDir = resolve(cwd, packageSlug);

  if (existsSync(projectDir)) {
    throw new Error(`Directory "${packageSlug}" already exists.`);
  }

  if (!isValidHex(normalizedColor)) {
    throw new Error(`Invalid hex color: ${brandColor}`);
  }

  if (!silent) {
    console.log(`  \x1b[32m◇\x1b[0m  Scaffolding project in ./${packageSlug}`);
  }

  await mkdir(projectDir, { recursive: true });

  const SKIP = [
    "node_modules",
    ".git",
    ".github",
    ".gitattributes",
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
  const palette = await applyColors(projectDir, normalizedColor, normalizedSecondary);
  await writeGeneratedReadme(projectDir, displayBrand, packageSlug, normalizedColor, pm);

  if (git) {
    await initLocalGitRepo(projectDir, { interactive: false, silent });
  }

  let installed = false;
  if (install) {
    installed = await runInstallQuietly(pm, projectDir, silent);
  }

  return {
    projectDir,
    packageSlug,
    displayBrand,
    palette,
    normalizedColor,
    installed,
  };
}
