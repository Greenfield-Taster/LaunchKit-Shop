#!/usr/bin/env node

import { spawn } from "child_process";
import {
  isValidHex,
  normalizeHex,
  generatePalette,
  renderTerminalPalettePreview,
  detectPackageManager,
  parseCliArgs,
} from "./palette.js";
import { scaffoldShop, DEFAULT_COLOR } from "./scaffold.js";
import {
  promptText,
  promptSelect,
  promptMultiSelect,
  formatStartCommand,
  copyToClipboard,
} from "./prompts.js";

async function main() {
  const cliArgs = parseCliArgs(process.argv.slice(2));
  const pm = detectPackageManager(cliArgs.pm);

  console.log("");
  console.log("  \x1b[1m┌  LaunchKit Shop\x1b[0m");
  console.log("  │");

  let rawName = cliArgs.name;
  const brandName = cliArgs.brand;
  let colorInput = cliArgs.color;
  let shouldInstall = cliArgs.install;
  let shouldGit = cliArgs.git;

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

    if (!isValidHex(colorInput)) {
      console.log("  │");
      console.log(`  \x1b[31m└  Invalid hex color: ${colorInput}\x1b[0m\n`);
      process.exit(1);
    }

    const explicitSetupFlags =
      process.argv.includes("--no-install") || process.argv.includes("--git");
    if (!explicitSetupFlags) {
      console.log("  │");
      const pickedSetup = await promptMultiSelect({
        message: "Workspace options",
        minSelected: 0,
        options: [
          {
            value: "install",
            label: `Install dependencies (${pm})`,
            hint: "Ready to run immediately",
            checked: true,
          },
          {
            value: "git",
            label: "Initialize Git repository",
            hint: "Run git init",
            checked: false,
          },
        ],
      });
      shouldInstall = pickedSetup.includes("install");
      shouldGit = pickedSetup.includes("git");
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
    const { projectDir, packageSlug, displayBrand, installed } = await scaffoldShop({
      rawName,
      brandName,
      brandColor: normalizedColor,
      pm,
      install: shouldInstall,
      git: shouldGit,
    });

    const startCmd = formatStartCommand(
      packageSlug,
      pm,
      Boolean(shouldInstall && installed)
    );

    console.log("  │");
    console.log(`  │  Run command:  \x1b[36m${startCmd}\x1b[0m`);

    if (!cliArgs.yes && process.stdin.isTTY && process.stdout.isTTY) {
      console.log("  │");
      const action = await promptSelect({
        message: "Quick launch",
        options: [
          {
            value: "copy",
            label: `Copy "${startCmd}" to clipboard`,
            summary: "Copied command to clipboard",
          },
          ...(shouldInstall && installed
            ? [
                {
                  value: "run",
                  label: "Copy command & start dev server now",
                  summary: "Starting dev server",
                },
              ]
            : []),
          {
            value: "exit",
            label: "Finish",
            summary: "Done",
          },
        ],
      });

      if (action === "copy" || action === "run") {
        const copied = await copyToClipboard(startCmd);
        console.log("  │");
        if (copied) {
          console.log(
            `  \x1b[1m└  Ready! Paste (${process.platform === "darwin" ? "Cmd+V" : "Ctrl+V"}) to run "${displayBrand}".\x1b[0m\n`
          );
        } else {
          console.log(`  \x1b[1m└  Storefront "${displayBrand}" is ready!\x1b[0m\n`);
        }

        if (action === "run") {
          const runArgs = pm === "npm" ? ["run", "dev"] : ["dev"];
          const devProc = spawn(pm, runArgs, {
            cwd: projectDir,
            stdio: "inherit",
            shell: true,
          });
          devProc.on("exit", (code) => process.exit(code ?? 0));
          return;
        }
      } else {
        console.log("  │");
        console.log(`  \x1b[1m└  Storefront "${displayBrand}" is ready!\x1b[0m\n`);
      }
    } else {
      console.log("  │");
      console.log(`  \x1b[1m└  Storefront "${displayBrand}" is ready!\x1b[0m\n`);
    }
  } catch (err) {
    console.log("  │");
    console.error(`  \x1b[31m└  Error: ${err.message}\x1b[0m\n`);
    process.exit(1);
  }
}

main();
