#!/usr/bin/env node

import { createInterface } from "readline";
import {
  isValidHex,
  normalizeHex,
  generatePalette,
  renderTerminalPalettePreview,
  detectPackageManager,
  parseCliArgs,
} from "./palette.js";
import { scaffoldShop, DEFAULT_COLOR } from "./scaffold.js";

function createPrompter() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (question, defaultVal = "") =>
    new Promise((res) => {
      const suffix = defaultVal ? ` \x1b[2m(${defaultVal})\x1b[0m` : "";
      rl.question(`  \x1b[36m◆\x1b[0m  ${question}${suffix}: `, (answer) => {
        res(answer.trim() || defaultVal);
      });
    });
  return { rl, ask };
}

async function main() {
  const cliArgs = parseCliArgs(process.argv.slice(2));
  const pm = detectPackageManager(cliArgs.pm);

  console.log("");
  console.log("  \x1b[1m┌  LaunchKit Shop\x1b[0m");
  console.log("  │");

  let rawName = cliArgs.name;
  let brandName = cliArgs.brand;
  let colorInput = cliArgs.color;

  if (!cliArgs.yes && (!rawName || !colorInput)) {
    const { rl, ask } = createPrompter();
    try {
      if (!rawName) {
        rawName = await ask("Project name");
      }
      if (!rawName) {
        console.log("  │");
        console.log("  \x1b[31m└  Project name is required.\x1b[0m\n");
        process.exit(1);
      }

      console.log("  │");
      if (!colorInput) {
        colorInput = await ask("Brand hex color", DEFAULT_COLOR);
      }
    } finally {
      rl.close();
    }
  } else {
    rawName = rawName || "my-shop";
    colorInput = colorInput || DEFAULT_COLOR;
    console.log(`  \x1b[32m◇\x1b[0m  Project name: ${rawName}`);
    console.log(`  \x1b[32m◇\x1b[0m  Brand hex color: ${colorInput}`);
  }

  if (!isValidHex(colorInput)) {
    console.log("  │");
    console.log(`  \x1b[31m└  Invalid hex color: ${colorInput}\x1b[0m\n`);
    process.exit(1);
  }

  const normalizedColor = normalizeHex(colorInput);
  const previewPalette = generatePalette(normalizedColor);

  console.log("  │");
  console.log("  \x1b[32m◇\x1b[0m  Generated palette");
  console.log(renderTerminalPalettePreview(previewPalette));
  console.log("  │");

  try {
    const { packageSlug, displayBrand, installed } = await scaffoldShop({
      rawName,
      brandName,
      brandColor: normalizedColor,
      pm,
      install: cliArgs.install,
      git: cliArgs.git,
    });

    const runCmd = pm === "npm" ? "npm run" : pm;
    console.log("  │");
    console.log(
      `  \x1b[1m└  Storefront "${displayBrand}" is ready!\x1b[0m`
    );
    console.log("");
    console.log(`     cd ${packageSlug}`);
    if (!cliArgs.install || !installed) {
      console.log(`     ${pm} install`);
    }
    console.log(`     ${runCmd} dev`);
    console.log("");
  } catch (err) {
    console.log("  │");
    console.error(`  \x1b[31m└  Error: ${err.message}\x1b[0m\n`);
    process.exit(1);
  }
}

main();
