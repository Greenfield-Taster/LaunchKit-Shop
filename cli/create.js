#!/usr/bin/env node

import {
  COLOR_PRESETS,
  getColorPreset,
  isValidHex,
  normalizeHex,
  generatePalette,
  renderInlineSwatches,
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
  promptColorScheme,
  promptFinalLaunch,
} from "./prompts.js";
import { initLocalGitRepo, runInteractiveGitFlow } from "./gitSetup.js";

function resolveExplicitColorChoice(cliArgs) {
  if (cliArgs.preset) {
    const preset = getColorPreset(cliArgs.preset);
    if (!preset) {
      const validIds = COLOR_PRESETS.map((p) => p.id).join(", ");
      console.log("  │");
      console.log(
        `  \x1b[31m└  Unknown color preset "${cliArgs.preset}". Available: ${validIds}\x1b[0m\n`
      );
      process.exit(1);
    }
    const palette = generatePalette(preset.primaryHex, {
      secondaryHex: preset.secondaryHex,
    });
    return {
      label: preset.label,
      primaryHex: preset.primaryHex,
      secondaryHex: preset.secondaryHex,
      palette,
    };
  }

  if (cliArgs.color) {
    if (!isValidHex(cliArgs.color)) {
      console.log("  │");
      console.log(`  \x1b[31m└  Invalid hex color: ${cliArgs.color}\x1b[0m\n`);
      process.exit(1);
    }
    const normalized = normalizeHex(cliArgs.color);
    const palette = generatePalette(normalized);
    return {
      label: normalized,
      primaryHex: normalized,
      secondaryHex: "",
      palette,
    };
  }

  return null;
}

async function main() {
  const rawArgv = process.argv.slice(2);
  const cliArgs = parseCliArgs(rawArgv);
  const pm = detectPackageManager(cliArgs.pm);

  console.log("");
  console.log("  \x1b[1m┌  LaunchKit Shop\x1b[0m");
  console.log("  │");

  let rawName = cliArgs.name;
  const brandName = cliArgs.brand;
  let colorChoice = resolveExplicitColorChoice(cliArgs);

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
    if (!colorChoice) {
      colorChoice = await promptColorScheme({
        defaultPresetId: "terracotta",
        defaultHex: DEFAULT_COLOR,
      });
    } else {
      console.log(
        `  \x1b[32m◇\x1b[0m  Color scheme: \x1b[2m${colorChoice.label}\x1b[0m  ${renderInlineSwatches(colorChoice.palette)}`
      );
    }
  } else {
    rawName = rawName || "my-shop";
    if (!colorChoice) {
      const defPreset = getColorPreset("terracotta");
      const palette = generatePalette(defPreset.primaryHex, {
        secondaryHex: defPreset.secondaryHex,
      });
      colorChoice = {
        label: defPreset.label,
        primaryHex: defPreset.primaryHex,
        secondaryHex: defPreset.secondaryHex,
        palette,
      };
    }
    console.log(`  \x1b[32m◇\x1b[0m  Project name: \x1b[2m${rawName}\x1b[0m`);
    console.log(
      `  \x1b[32m◇\x1b[0m  Color scheme: \x1b[2m${colorChoice.label}\x1b[0m  ${renderInlineSwatches(colorChoice.palette)}`
    );
  }

  console.log("  │");
  console.log("  \x1b[32m◇\x1b[0m  Generated palette");
  console.log(renderTerminalPalettePreview(colorChoice.palette));
  console.log("  │");

  try {
    if (cliArgs.yes) {
      const { projectDir, packageSlug, displayBrand, installed } =
        await scaffoldShop({
          rawName,
          brandName,
          brandColor: colorChoice.primaryHex,
          secondaryColor: colorChoice.secondaryHex,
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
      brandColor: colorChoice.primaryHex,
      secondaryColor: colorChoice.secondaryHex,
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
