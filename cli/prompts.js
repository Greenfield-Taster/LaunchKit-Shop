import { createInterface, emitKeypressEvents } from "readline";
import { spawn } from "child_process";

export function formatStartCommand(packageSlug, pm, installed) {
  const runDev = pm === "npm" ? "npm run dev" : `${pm} dev`;
  const isLegacyWinPs =
    process.platform === "win32" &&
    Boolean(process.env.PSModulePath) &&
    !process.env.POWERSHELL_DISTRIBUTION_CHANNEL &&
    !process.env.PROMPT &&
    !process.env.SHELL;

  const sep = isLegacyWinPs ? "; " : " && ";
  const parts = [`cd ${packageSlug}`];
  if (!installed) {
    parts.push(`${pm} install`);
  }
  parts.push(runDev);
  return parts.join(sep);
}

function runClipboardProcess(cmd, args, text) {
  return new Promise((res) => {
    try {
      const child = spawn(cmd, args, {
        stdio: ["pipe", "ignore", "ignore"],
        windowsHide: true,
      });
      child.on("error", () => res(false));
      child.on("close", (code) => res(code === 0));
      child.stdin.write(text, "utf8");
      child.stdin.end();
    } catch {
      res(false);
    }
  });
}

export async function copyToClipboard(text) {
  if (process.stdout.isTTY) {
    const encoded = Buffer.from(text, "utf8").toString("base64");
    process.stdout.write(`\x1b]52;c;${encoded}\x07`);
  }

  if (process.platform === "win32") {
    return runClipboardProcess("clip", [], text);
  }

  if (process.platform === "darwin") {
    return runClipboardProcess("pbcopy", [], text);
  }

  if (await runClipboardProcess("wl-copy", [], text)) return true;
  if (await runClipboardProcess("xclip", ["-selection", "clipboard"], text)) {
    return true;
  }
  if (await runClipboardProcess("xsel", ["--clipboard", "--input"], text)) {
    return true;
  }

  return Boolean(process.stdout.isTTY);
}

export function promptText(question, defaultVal = "") {
  return new Promise((res) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    let answered = false;
    const suffix = defaultVal ? ` \x1b[2m(${defaultVal})\x1b[0m` : "";

    rl.on("SIGINT", () => {
      rl.close();
      console.log("\n  │");
      console.log("  \x1b[31m└  Setup cancelled.\x1b[0m\n");
      process.exit(130);
    });

    rl.question(`  \x1b[36m◆\x1b[0m  ${question}${suffix}: `, (answer) => {
      answered = true;
      const value = answer.trim() || defaultVal;
      rl.close();
      if (process.stdout.isTTY && process.stdin.isTTY && value) {
        process.stdout.write(
          `\x1b[1A\r\x1b[2K  \x1b[32m◇\x1b[0m  ${question}: \x1b[2m${value}\x1b[0m\n`
        );
      }
      res(value);
    });

    rl.on("close", () => {
      if (!answered) {
        res(defaultVal);
      }
    });
  });
}

export function promptSelect({ message, options, initialIndex = 0 }) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.resolve(options[initialIndex]?.value);
  }

  return new Promise((res) => {
    let cursor = Math.max(0, Math.min(initialIndex, options.length - 1));
    let renderedLines = 0;

    const clearRendered = () => {
      if (renderedLines > 0) {
        if (renderedLines > 1) {
          process.stdout.write(`\x1b[${renderedLines - 1}A`);
        }
        process.stdout.write("\r\x1b[J");
      }
    };

    const render = () => {
      clearRendered();
      const lines = [
        `  \x1b[36m◆\x1b[0m  ${message}  \x1b[2m(↑/↓ move, Enter confirm)\x1b[0m`,
      ];

      options.forEach((opt, idx) => {
        const active = idx === cursor;
        const radio = active ? "\x1b[36m●\x1b[0m" : "\x1b[2m○\x1b[0m";
        const label = active ? `\x1b[1m${opt.label}\x1b[0m` : opt.label;
        const hint = opt.hint ? ` \x1b[2m— ${opt.hint}\x1b[0m` : "";
        lines.push(`  │  ${radio} ${label}${hint}`);
      });

      renderedLines = lines.length;
      process.stdout.write(lines.join("\n"));
    };

    const cleanup = () => {
      process.stdin.removeListener("keypress", onKeypress);
      if (process.stdin.isTTY) {
        process.stdin.setRawMode(false);
      }
      process.stdin.pause();
      process.stdout.write("\x1b[?25h");
    };

    const onKeypress = (_, key = {}) => {
      if (key.ctrl && key.name === "c") {
        clearRendered();
        cleanup();
        console.log("  \x1b[31m└  Setup cancelled.\x1b[0m\n");
        process.exit(130);
      }

      if (key.name === "up" || key.name === "k") {
        cursor = (cursor - 1 + options.length) % options.length;
        render();
      } else if (key.name === "down" || key.name === "j") {
        cursor = (cursor + 1) % options.length;
        render();
      } else if (key.name === "return" || key.name === "enter") {
        const chosen = options[cursor];
        clearRendered();
        cleanup();
        process.stdout.write(
          `  \x1b[32m◇\x1b[0m  ${message}: \x1b[2m${chosen.summary || chosen.label}\x1b[0m\n`
        );
        res(chosen.value);
      }
    };

    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdout.write("\x1b[?25l");
    process.stdin.on("keypress", onKeypress);
    render();
  });
}

export function promptMultiSelect({
  message,
  options,
  minSelected = 1,
  formatSummary,
}) {
  const defaultValues = options.filter((o) => o.checked).map((o) => o.value);

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.resolve(defaultValues);
  }

  return new Promise((res) => {
    let cursor = 0;
    const selected = new Set(defaultValues);
    let warning = "";
    let renderedLines = 0;

    const clearRendered = () => {
      if (renderedLines > 0) {
        if (renderedLines > 1) {
          process.stdout.write(`\x1b[${renderedLines - 1}A`);
        }
        process.stdout.write("\r\x1b[J");
      }
    };

    const render = () => {
      clearRendered();
      const lines = [
        `  \x1b[36m◆\x1b[0m  ${message}  \x1b[2m(Space toggle, A all, Enter confirm)\x1b[0m`,
      ];

      options.forEach((opt, idx) => {
        const active = idx === cursor;
        const checked = selected.has(opt.value);
        const pointer = active ? "\x1b[36m❯\x1b[0m" : " ";
        const box = checked ? "\x1b[32m◼\x1b[0m" : "\x1b[2m◻\x1b[0m";
        const label = active
          ? `\x1b[1m${opt.label}\x1b[0m`
          : checked
            ? opt.label
            : `\x1b[2m${opt.label}\x1b[0m`;
        const hint = opt.hint ? ` \x1b[2m— ${opt.hint}\x1b[0m` : "";
        lines.push(`  │ ${pointer} ${box} ${label}${hint}`);
      });

      if (warning) {
        lines.push(`  │   \x1b[33m▲ ${warning}\x1b[0m`);
      }

      renderedLines = lines.length;
      process.stdout.write(lines.join("\n"));
    };

    const cleanup = () => {
      process.stdin.removeListener("keypress", onKeypress);
      if (process.stdin.isTTY) {
        process.stdin.setRawMode(false);
      }
      process.stdin.pause();
      process.stdout.write("\x1b[?25h");
    };

    const onKeypress = (_, key = {}) => {
      if (key.ctrl && key.name === "c") {
        clearRendered();
        cleanup();
        console.log("  \x1b[31m└  Setup cancelled.\x1b[0m\n");
        process.exit(130);
      }

      if (key.name === "up" || key.name === "k") {
        cursor = (cursor - 1 + options.length) % options.length;
        warning = "";
        render();
      } else if (key.name === "down" || key.name === "j") {
        cursor = (cursor + 1) % options.length;
        warning = "";
        render();
      } else if (key.name === "space") {
        const val = options[cursor].value;
        if (selected.has(val)) {
          selected.delete(val);
        } else {
          selected.add(val);
        }
        warning = "";
        render();
      } else if (key.name === "a") {
        if (selected.size === options.length) {
          selected.clear();
        } else {
          options.forEach((o) => selected.add(o.value));
        }
        warning = "";
        render();
      } else if (key.name === "return" || key.name === "enter") {
        if (selected.size < minSelected) {
          warning = `Select at least ${minSelected} option${minSelected > 1 ? "s" : ""}`;
          render();
          return;
        }

        const pickedOptions = options.filter((o) => selected.has(o.value));
        const values = pickedOptions.map((o) => o.value);
        const summaryText = formatSummary
          ? formatSummary(values, pickedOptions)
          : pickedOptions.map((o) => o.label).join(", ");

        clearRendered();
        cleanup();
        process.stdout.write(
          `  \x1b[32m◇\x1b[0m  ${message}: \x1b[2m${summaryText || "None"}\x1b[0m\n`
        );
        res(values);
      }
    };

    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdout.write("\x1b[?25l");
    process.stdin.on("keypress", onKeypress);
    render();
  });
}
