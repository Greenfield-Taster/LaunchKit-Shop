#!/usr/bin/env node

import {
  isValidHex,
  normalizeHex,
  generatePalette,
  renderTerminalPalettePreview,
  detectPackageManager,
  parseCliArgs,
} from "./palette.js";
import {
  scaffoldShop,
  installDependencies,
  DEFAULT_COLOR,
} from "./scaffold.js";
import {
  promptText,
  promptConfirm,
  promptFinalLaunch,
} from "./prompts.js";
import { initLocalGitRepo, runInteractiveGitFlow } from "./gitSetup.js";

async function main() {
  const rawArgv = process.argv.slice(2);
  const cliArgs = parseCliArgs(rawArgv);
  const pm = detectPackageManager(cliArgs.pm);

  console.log("");
  console.log("  \x1b[1m┌  LaunchKit Shop\x1b[0m");
  console.log("  │");

  let rawName = cliArgs.name;
  const brandName = cliArgs.brand;
  let colorInput = cliArgs.color;

  if (!cliArgs.yes) {
    if (!rawName) {
      rawName = await promptText("Project name");
    } else {
      console.log(`  \x1b[32m◇\x1b[0m  Project name: \x1b[2m${rawName}\x1b[0m`);
    }

    if (!rawName) {
      console.log("  │");
      console.log("  \x1b[31m└  Project name is required.\x1b[0m\n");
      process.exit(1);
    }

    console.log("  │");
    if (!colorInput) {
      colorInput = await promptText("Brand hex color", DEFAULT_COLOR);
    } else {
      console.log(`  \x1b[32m◇\x1b[0m  Brand hex color: \x1b[2m${colorInput}\x1b[0m`);
    }
  } else {
    rawName = rawName || "my-shop";
    colorInput = colorInput || DEFAULT_COLOR;
    console.log(`  \x1b[32m◇\x1b[0m  Project name: \x1b[2m${rawName}\x1b[0m`);
    console.log(`  \x1b[32m◇\x1b[0m  Brand hex color: \x1b[2m${colorInput}\x1b[0m`);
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
    if (cliArgs.yes) {
      const { projectDir, packageSlug, displayBrand, installed } =
        await scaffoldShop({
          rawName,
          brandName,
          brandColor: normalizedColor,
          pm,
          install: cliArgs.install,
          git: cliArgs.git,
        });

      await promptFinalLaunch({
        projectDir,
        packageSlug,
        displayBrand,
        projectLabel: "Storefront",
        pm,
        installed: Boolean(cliArgs.install && installed),
      });
      return;
    }

    const { projectDir, packageSlug, displayBrand } = await scaffoldShop({
      rawName,
      brandName,
      brandColor: normalizedColor,
      pm,
      install: false,
      git: false,
    });

    let installed = false;
    if (rawArgv.includes("--no-install")) {
      console.log("  \x1b[32m◇\x1b[0m  Skipped dependency installation (--no-install)");
    } else {
      console.log("  │");
      const wantInstall = await promptConfirm({
        message: `Install dependencies now with ${pm}?`,
        defaultValue: true,
      });
      if (wantInstall) {
        installed = await installDependencies(pm, projectDir, false);
      }
    }

    if (rawArgv.includes("--git")) {
      await initLocalGitRepo(projectDir, { interactive: true, silent: false });
    } else {
      await runInteractiveGitFlow({ projectDir, packageSlug });
    }

    await promptFinalLaunch({
      projectDir,
      packageSlug,
      displayBrand,
      projectLabel: "Storefront",
      pm,
      installed,
    });
  } catch (err) {
    console.log("  │");
    console.error(`  \x1b[31m└  Error: ${err.message}\x1b[0m\n`);
    process.exit(1);
  }
}

main();
