import { spawn, spawnSync } from "child_process";
import {
  promptText,
  promptSecret,
  promptConfirm,
  promptSelect,
} from "./prompts.js";

function hasBinary(bin) {
  try {
    const res = spawnSync(bin, ["--version"], {
      stdio: "ignore",
      shell: process.platform === "win32",
    });
    return res.status === 0;
  } catch {
    return false;
  }
}

function runGit(projectDir, args) {
  return spawnSync("git", args, {
    cwd: projectDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function runInteractive(cmd, args, cwd) {
  return new Promise((res) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.on("error", () => res(false));
    child.on("close", (code) => res(code === 0));
  });
}

function sanitizeRepoName(input, fallback) {
  const cleaned = String(input || "")
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

function getGhAuthenticatedUser() {
  try {
    const res = spawnSync("gh", ["api", "user", "--jq", ".login"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      shell: process.platform === "win32",
    });
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim();
    }
  } catch {}
  return "";
}

export async function initLocalGitRepo(
  projectDir,
  { interactive = false, silent = false } = {}
) {
  if (!hasBinary("git")) {
    if (!silent) {
      console.log(
        "  \x1b[33m▲\x1b[0m  Git is not installed on this machine — skipped Git setup"
      );
    }
    return false;
  }

  const initRes = runGit(projectDir, ["init", "-b", "main"]);
  if (initRes.status !== 0) {
    const fallbackInit = runGit(projectDir, ["init"]);
    if (fallbackInit.status !== 0) {
      if (!silent) {
        console.log("  \x1b[33m▲\x1b[0m  Could not initialize Git repository");
      }
      return false;
    }
    runGit(projectDir, ["symbolic-ref", "HEAD", "refs/heads/main"]);
  }

  let userName = runGit(projectDir, ["config", "user.name"]).stdout?.trim();
  let userEmail = runGit(projectDir, ["config", "user.email"]).stdout?.trim();

  if (!userName || !userEmail) {
    if (interactive && process.stdin.isTTY && process.stdout.isTTY) {
      if (!userName) {
        console.log("  │");
        userName = await promptText("Git author name", "Developer");
        runGit(projectDir, ["config", "user.name", userName]);
      }
      if (!userEmail) {
        console.log("  │");
        userEmail = await promptText(
          "Git author email",
          "developer@users.noreply.github.com"
        );
        runGit(projectDir, ["config", "user.email", userEmail]);
      }
    } else {
      if (!userName) {
        runGit(projectDir, ["config", "user.name", "LaunchKit Developer"]);
      }
      if (!userEmail) {
        runGit(projectDir, [
          "config",
          "user.email",
          "launchkit@users.noreply.github.com",
        ]);
      }
    }
  }

  runGit(projectDir, ["add", "-A"]);
  const commitRes = runGit(projectDir, [
    "commit",
    "-m",
    "Initial project scaffold",
  ]);

  if (!silent) {
    if (commitRes.status === 0) {
      console.log(
        "  \x1b[32m◇\x1b[0m  Initialized local Git repository (branch: main)"
      );
    } else {
      console.log("  \x1b[32m◇\x1b[0m  Initialized local Git repository");
    }
  }

  return true;
}

async function createRepoViaGhCli(projectDir, packageSlug) {
  let ghUser = getGhAuthenticatedUser();

  if (ghUser) {
    console.log("  │");
    const accountChoice = await promptSelect({
      message: "GitHub account",
      options: [
        {
          value: "keep",
          label: `Use connected account @${ghUser}`,
          summary: `@${ghUser}`,
        },
        {
          value: "switch",
          label: "Connect or switch to another GitHub account",
          summary: "Switching account",
        },
      ],
    });

    if (accountChoice === "switch") {
      console.log("  │");
      await runInteractive("gh", ["auth", "login", "-h", "github.com"], projectDir);
      ghUser = getGhAuthenticatedUser();
    }
  } else {
    console.log("  │  \x1b[2mSign in to link your GitHub account...\x1b[0m");
    await runInteractive("gh", ["auth", "login", "-h", "github.com"], projectDir);
    ghUser = getGhAuthenticatedUser();
    if (ghUser) {
      console.log(
        `  \x1b[32m◇\x1b[0m  Connected GitHub account: \x1b[2m@${ghUser}\x1b[0m`
      );
    }
  }

  if (!ghUser) {
    console.log(
      "  \x1b[33m▲\x1b[0m  GitHub authentication was not completed — kept local Git repository"
    );
    return;
  }

  spawnSync("gh", ["auth", "setup-git"], {
    cwd: projectDir,
    stdio: "ignore",
    shell: process.platform === "win32",
  });

  console.log("  │");
  const visibility = await promptSelect({
    message: "Repository visibility",
    options: [
      { value: "public", label: "Public", hint: "Visible to everyone" },
      { value: "private", label: "Private", hint: "Only visible to you" },
    ],
  });

  console.log("  │");
  const rawRepo = await promptText("GitHub repository name", packageSlug);
  const repoName = sanitizeRepoName(rawRepo, packageSlug);

  const createRes = spawnSync(
    "gh",
    [
      "repo",
      "create",
      repoName,
      `--${visibility}`,
      "--source=.",
      "--remote=origin",
      "--push",
    ],
    {
      cwd: projectDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    }
  );

  if (createRes.status === 0) {
    const repoUrl = `https://github.com/${ghUser}/${repoName}`;
    console.log(
      `  \x1b[32m◇\x1b[0m  Published to GitHub: \x1b[36m${repoUrl}\x1b[0m`
    );
  } else {
    const errText = (createRes.stderr || createRes.stdout || "")
      .trim()
      .split("\n")[0];
    console.log(
      `  \x1b[33m▲\x1b[0m  Could not create GitHub repository${errText ? `: ${errText}` : ""}`
    );
  }
}

async function createRepoViaToken(projectDir, packageSlug) {
  console.log("  │");
  console.log(
    "  │  \x1b[2mCreate a GitHub Personal Access Token (with \"repo\" scope) at:\x1b[0m"
  );
  console.log(
    "  │  \x1b[36mhttps://github.com/settings/tokens/new?scopes=repo\x1b[0m"
  );
  const token = await promptSecret("GitHub Personal Access Token");

  if (!token) {
    console.log(
      "  \x1b[33m▲\x1b[0m  No token entered — kept local Git repository"
    );
    return;
  }

  let ghUser;
  try {
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "LaunchKit-CLI",
      },
    });
    if (!userRes.ok) {
      console.log(
        "  \x1b[33m▲\x1b[0m  Invalid GitHub token — kept local Git repository"
      );
      return;
    }
    const data = await userRes.json();
    ghUser = data.login;
  } catch {
    console.log(
      "  \x1b[33m▲\x1b[0m  Could not reach api.github.com — kept local Git repository"
    );
    return;
  }

  console.log(
    `  \x1b[32m◇\x1b[0m  Connected GitHub account: \x1b[2m@${ghUser}\x1b[0m`
  );

  console.log("  │");
  const visibility = await promptSelect({
    message: "Repository visibility",
    options: [
      { value: "public", label: "Public", hint: "Visible to everyone" },
      { value: "private", label: "Private", hint: "Only visible to you" },
    ],
  });

  console.log("  │");
  const rawRepo = await promptText("GitHub repository name", packageSlug);
  const repoName = sanitizeRepoName(rawRepo, packageSlug);

  let cloneUrl;
  let htmlUrl;
  try {
    const createRes = await fetch("https://api.github.com/user/repos", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "LaunchKit-CLI",
      },
      body: JSON.stringify({
        name: repoName,
        private: visibility === "private",
      }),
    });

    const repoData = await createRes.json();
    if (!createRes.ok) {
      const msg = repoData?.errors?.[0]?.message || repoData?.message || "Failed";
      console.log(`  \x1b[33m▲\x1b[0m  GitHub error: ${msg}`);
      return;
    }
    cloneUrl = repoData.clone_url;
    htmlUrl = repoData.html_url;
  } catch {
    console.log("  \x1b[33m▲\x1b[0m  Failed to create GitHub repository");
    return;
  }

  const addOrigin = runGit(projectDir, ["remote", "add", "origin", cloneUrl]);
  if (addOrigin.status !== 0) {
    runGit(projectDir, ["remote", "set-url", "origin", cloneUrl]);
  }

  const basicAuth = Buffer.from(`x-access-token:${token}`, "utf8").toString(
    "base64"
  );
  const pushRes = runGit(projectDir, [
    "-c",
    `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basicAuth}`,
    "push",
    "-u",
    "origin",
    "main",
  ]);

  if (pushRes.status === 0) {
    console.log(
      `  \x1b[32m◇\x1b[0m  Published to GitHub: \x1b[36m${htmlUrl}\x1b[0m`
    );
  } else {
    console.log(
      `  \x1b[33m▲\x1b[0m  Created ${htmlUrl} (run "git push -u origin main" to push)`
    );
  }
}

async function connectExistingRemote(projectDir) {
  console.log("  │");
  const remoteUrl = await promptText(
    "Remote Git URL (https://github.com/user/repo.git)"
  );

  if (!remoteUrl) {
    console.log(
      "  \x1b[33m▲\x1b[0m  No URL entered — kept local Git repository"
    );
    return;
  }

  const addRes = runGit(projectDir, ["remote", "add", "origin", remoteUrl]);
  if (addRes.status !== 0) {
    runGit(projectDir, ["remote", "set-url", "origin", remoteUrl]);
  }
  console.log(`  \x1b[32m◇\x1b[0m  Linked remote origin: \x1b[2m${remoteUrl}\x1b[0m`);

  console.log("  │");
  const shouldPush = await promptConfirm({
    message: "Push initial commit to origin/main now?",
    defaultValue: true,
  });

  if (shouldPush) {
    const pushed = await runInteractive(
      "git",
      ["push", "-u", "origin", "main"],
      projectDir
    );
    if (pushed) {
      console.log(`  \x1b[32m◇\x1b[0m  Pushed main branch to origin`);
    } else {
      console.log(
        '  \x1b[33m▲\x1b[0m  Push did not complete — run "git push -u origin main" inside the project'
      );
    }
  }
}

export async function runInteractiveGitFlow({ projectDir, packageSlug }) {
  console.log("  │");
  const wantGit = await promptConfirm({
    message: "Initialize a Git repository?",
    defaultValue: true,
  });

  if (!wantGit) return;

  const initialized = await initLocalGitRepo(projectDir, {
    interactive: true,
    silent: false,
  });

  if (!initialized) return;

  console.log("  │");
  const ghMode = await promptSelect({
    message: "Connect to GitHub?",
    options: [
      {
        value: "create",
        label: "Create a new GitHub repository & push",
        hint: "Link account, create repo & push main",
      },
      {
        value: "remote",
        label: "Connect an existing GitHub remote URL",
        hint: "Link origin & push main",
      },
      {
        value: "skip",
        label: "Keep local Git repository only",
        hint: "Skip GitHub for now",
      },
    ],
  });

  if (ghMode === "skip") return;

  if (ghMode === "remote") {
    await connectExistingRemote(projectDir);
    return;
  }

  if (hasBinary("gh")) {
    await createRepoViaGhCli(projectDir, packageSlug);
  } else {
    await createRepoViaToken(projectDir, packageSlug);
  }
}
