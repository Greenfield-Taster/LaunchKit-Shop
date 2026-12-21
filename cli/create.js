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
      const suffix = defaultVal ? ` (${defaultVal})` : "";
      rl.question(`${question}${suffix}: `, (answer) => {
        res(answer.trim() || defaultVal);
      });
    });
  return { rl, ask };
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

main();
