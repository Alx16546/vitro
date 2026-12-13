const {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  net,
  protocol,
  shell,
} = require("electron");
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { getVdf, parseVdf } = require("./vdf.cjs");

protocol.registerSchemesAsPrivileged([
  {
    scheme: "vitro-file",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

let mainWindow = null;

function fnv1a64Hex(input) {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const buf = Buffer.from(input, "utf8");
  for (const byte of buf) {
    hash ^= BigInt(byte);
    hash = (hash * prime) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

function cleanTitle(raw) {
  let out = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  for (const ch of raw) {
    if (ch === "(") parenDepth++;
    else if (ch === ")") {
      if (parenDepth > 0) parenDepth--;
    } else if (ch === "[") bracketDepth++;
    else if (ch === "]") {
      if (bracketDepth > 0) bracketDepth--;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      out += ch;
    }
  }
  const collapsed = out.trim().replace(/\s+/g, " ");
  return collapsed || raw.trim();
}

function tokenizeArgs(input) {
  const tokens = [];
  let current = "";
  let inQuotes = false;
  let hasToken = false;
  for (const ch of input) {
    if (ch === '"') {
      inQuotes = !inQuotes;
      hasToken = true;
    } else if (/\s/.test(ch) && !inQuotes) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
    } else {
      current += ch;
      hasToken = true;
    }
  }
  if (hasToken) tokens.push(current);
  return tokens;
}

function walkFiles(dir, onFile) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, onFile);
    } else if (entry.isFile()) {
      onFile(full, entry.name);
    }
  }
}

function detectSteamRoot(pathOverride) {
  if (pathOverride && pathOverride.trim()) {
    if (fs.existsSync(pathOverride.trim())) return pathOverride.trim();
  }
  if (process.platform === "win32") {
    try {
      const out = execFileSync(
        "reg",
        ["query", "HKCU\\Software\\Valve\\Steam", "/v", "SteamPath"],
        { encoding: "utf8" },
      );
      const match = out.match(/SteamPath\s+REG_SZ\s+(.+)/i);
      if (match && match[1]) {
        const candidate = match[1].trim().replace(/\//g, "\\");
        if (fs.existsSync(candidate)) return candidate;
      }
    } catch {
      // Fallback below
    }
  }
  const fallback = "C:\\Program Files (x86)\\Steam";
  return fs.existsSync(fallback) ? fallback : null;
}

function collectSteamLibraries(steamRoot) {
  const libs = [];
  const seen = new Set();
  const pushUnique = (p) => {
    const norm = p.replace(/\//g, "\\");
    const key = norm.toLowerCase();
    if (!seen.has(key) && fs.existsSync(norm)) {
      seen.add(key);
      libs.push(norm);
    }
  };
  pushUnique(steamRoot);

  const vdfPath = path.join(steamRoot, "steamapps", "libraryfolders.vdf");
  try {
    const content = fs.readFileSync(vdfPath, "utf8");
    const vdf = parseVdf(content);
    const rootObj = getVdf(vdf, "libraryfolders");
    if (Array.isArray(rootObj)) {
      for (const [k, val] of rootObj) {
        if (/^\d+$/.test(k)) {
          if (typeof val === "string") {
            pushUnique(val);
          } else if (Array.isArray(val)) {
            const p = getVdf(val, "path");
            if (typeof p === "string") pushUnique(p);
          }
        }
      }
    }
  } catch {
    // Ignore missing/invalid libraryfolders.vdf
  }
  return libs;
}

function findLocalSteamCover(steamRoot, appid) {
  const cacheDir = path.join(steamRoot, "appcache", "librarycache");
  const direct = path.join(cacheDir, `${appid}_library_600x900.jpg`);
  if (fs.existsSync(direct)) return direct;

  const subDir = path.join(cacheDir, appid);
  let hit = null;
  if (fs.existsSync(subDir)) {
    walkFiles(subDir, (full, name) => {
      if (hit) return;
      const lower = name.toLowerCase();
      if (lower.startsWith("library_600x900") && lower.endsWith(".jpg")) {
        hit = full;
      }
    });
  }
  return hit;
}

function shouldExcludeSteam(appid, name) {
  if (appid === "228980") return true;
  return (
    name.startsWith("Proton") ||
    name.startsWith("Steam Linux Runtime") ||
    name.startsWith("Steamworks")
  );
}

function scanSteamGames(pathOverride) {
  const steamRoot = detectSteamRoot(pathOverride);
  if (!steamRoot) return [];
  const libs = collectSteamLibraries(steamRoot);
  const games = [];
  const seenIds = new Set();
  const now = Date.now();

  for (const lib of libs) {
    const steamapps = path.join(lib, "steamapps");
    let files;
    try {
      files = fs.readdirSync(steamapps);
    } catch {
      continue;
    }
    for (const file of files) {
      if (!file.startsWith("appmanifest_") || !file.endsWith(".acf")) continue;
      try {
        const content = fs.readFileSync(path.join(steamapps, file), "utf8");
        const vdf = parseVdf(content);
        const appState = getVdf(vdf, "AppState");
        if (!Array.isArray(appState)) continue;
        const appid = getVdf(appState, "appid");
        const name = getVdf(appState, "name");
        const flags = parseInt(getVdf(appState, "StateFlags") || "0", 10);
        if (!appid || !name || (flags & 4) === 0 || shouldExcludeSteam(appid, name)) {
          continue;
        }
        if (seenIds.has(appid)) continue;
        seenIds.add(appid);

        const coverPath = findLocalSteamCover(steamRoot, appid);
        const coverUrl = coverPath
          ? undefined
          : `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900_2x.jpg`;
        const installDir = getVdf(appState, "installdir");

        games.push({
          id: `steam:${appid}`,
          title: name,
          rawName: name,
          platformId: "steam",
          source: "steam",
          path: installDir ? path.join(steamapps, "common", installDir) : undefined,
          steamAppId: appid,
          coverPath: coverPath ?? undefined,
          coverUrl,
          favorite: false,
          lastPlayed: undefined,
          playtimeSec: 0,
          addedAt: now,
          collections: [],
          media: { screenshots: [], art: [], youtube: [] },
        });
      } catch {
        // Skip malformed manifest
      }
    }
  }
  games.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
  return games;
}

function scanRomDirs(dirs) {
  const games = [];
  const seen = new Set();
  const now = Date.now();

  for (const dir of dirs || []) {
    if (!dir.path || !fs.existsSync(dir.path)) continue;
    const exts = new Set(
      (dir.extensions || []).map((e) => e.replace(/^\./, "").toLowerCase()),
    );
    walkFiles(dir.path, (full, fileName) => {
      const ext = path.extname(fileName).slice(1).toLowerCase();
      if (!exts.has(ext)) return;
      const rawName = path.basename(fileName, path.extname(fileName));
      const title = cleanTitle(rawName);
      const id = `rom:${fnv1a64Hex(full.toLowerCase())}`;
      if (seen.has(id)) return;
      seen.add(id);

      games.push({
        id,
        title,
        rawName,
        platformId: dir.platformId,
        source: "rom",
        path: full,
        favorite: false,
        playtimeSec: 0,
        addedAt: now,
        collections: [],
        media: { screenshots: [], art: [], youtube: [] },
      });
    });
  }
  games.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
  return games;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    frame: false,
    show: false,
    center: true,
    backgroundColor: "#0c5ba8",
    icon: path.join(__dirname, "../src-tauri/icons/icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  let shown = false;
  const showWindow = () => {
    if (!shown && mainWindow && !mainWindow.isDestroyed()) {
      shown = true;
      mainWindow.show();
    }
  };
  mainWindow.once("ready-to-show", showWindow);
  setTimeout(showWindow, 1500);

  mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(() => {
  protocol.handle("vitro-file", (request) => {
    try {
      const url = new URL(request.url);
      const filePath = url.searchParams.get("path");
      if (!filePath) return new Response("Missing path", { status: 400 });
      return net.fetch(pathToFileURL(filePath).href);
    } catch {
      return new Response("Invalid file URL", { status: 400 });
    }
  });

  createWindow();

  globalShortcut.register("CommandOrControl+Shift+V", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    mainWindow.webContents.send("open-quick-chat");
  });

  ipcMain.handle("read_json", (_ev, name) => {
    if (name !== "config" && name !== "library") {
      throw new Error(`Storage name '${name}' not allowed`);
    }
    const target = path.join(app.getPath("userData"), `${name}.json`);
    if (!fs.existsSync(target)) return null;
    return JSON.parse(fs.readFileSync(target, "utf8"));
  });

  ipcMain.handle("write_json", (_ev, name, value) => {
    if (name !== "config" && name !== "library") {
      throw new Error(`Storage name '${name}' not allowed`);
    }
    const dir = app.getPath("userData");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(value, null, 2), "utf8");
  });

  ipcMain.handle("scan_steam", (_ev, pathOverride) => scanSteamGames(pathOverride));
  ipcMain.handle("scan_roms", (_ev, dirs) => scanRomDirs(dirs));

  ipcMain.handle("launch_game", async (_ev, game, emulator, restore = true) => {
    if (game.source === "steam") {
      if (!game.steamAppId) throw new Error("Missing Steam AppID");
      await shell.openExternal(`steam://rungameid/${game.steamAppId}`);
      return;
    }

    const startMs = Date.now();
    let child;
    if (game.source === "exe") {
      if (!game.path || !fs.existsSync(game.path)) {
        throw new Error(`Executable not found: ${game.path}`);
      }
      child = spawn(game.path, [], {
        cwd: path.dirname(game.path),
        detached: false,
        stdio: "ignore",
      });
    } else if (game.source === "rom") {
      if (!game.path || !fs.existsSync(game.path)) {
        throw new Error(`ROM not found: ${game.path}`);
      }
      if (!emulator || !emulator.exePath || !fs.existsSync(emulator.exePath)) {
        throw new Error(`No emulator configured for ${game.platformId}`);
      }
      const romDir = path.dirname(game.path);
      const romName = path.basename(game.path, path.extname(game.path));
      const rawArgs = emulator.args && emulator.args.trim() ? emulator.args : '"{rom}"';
      const finalArgs = tokenizeArgs(rawArgs).map((tok) =>
        tok
          .replace(/\{rom\}/g, game.path)
          .replace(/\{romDir\}/g, romDir)
          .replace(/\{romName\}/g, romName),
      );
      child = spawn(emulator.exePath, finalArgs, {
        cwd: path.dirname(emulator.exePath),
        detached: false,
        stdio: "ignore",
      });
    } else {
      throw new Error(`Unsupported game source: ${game.source}`);
    }

    child.on("exit", () => {
      const seconds = Math.floor((Date.now() - startMs) / 1000);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("game-exited", { gameId: game.id, seconds });
        if (restore) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      }
    });
  });

  ipcMain.handle("list_media", (_ev, dirs, kind) => {
    const extMap = {
      audio: new Set(["mp3", "wav", "ogg"]),
      image: new Set(["png", "jpg", "jpeg", "gif", "webp"]),
      video: new Set(["mp4", "webm"]),
    };
    const allowed = extMap[kind];
    if (!allowed) throw new Error(`Unknown media kind: ${kind}`);

    const results = [];
    const seen = new Set();
    for (const dir of dirs || []) {
      if (!dir || !fs.existsSync(dir)) continue;
      walkFiles(dir, (full, name) => {
        const ext = path.extname(name).slice(1).toLowerCase();
        if (!allowed.has(ext)) return;
        const lower = full.toLowerCase();
        if (seen.has(lower)) return;
        seen.add(lower);
        let modified = 0;
        try {
          modified = Math.floor(fs.statSync(full).mtimeMs / 1000);
        } catch {
          modified = 0;
        }
        results.push({ path: full, name, modified });
      });
    }
    results.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    return results;
  });

  ipcMain.handle("http_get", async (_ev, url) => {
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      throw new Error("Only http:// and https:// URLs are allowed");
    }
    const resp = await fetch(url, {
      headers: { "User-Agent": "Vitro/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
    return resp.text();
  });

  ipcMain.handle("cache_art", async (_ev, url, key) => {
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      throw new Error("Only http:// and https:// URLs are allowed");
    }
    const cacheDir = path.join(app.getPath("userData"), "cache", "art");
    fs.mkdirSync(cacheDir, { recursive: true });
    const cleanUrl = url.split("?")[0].toLowerCase();
    const ext = cleanUrl.endsWith(".png")
      ? "png"
      : cleanUrl.endsWith(".webp")
        ? "webp"
        : cleanUrl.endsWith(".jpeg")
          ? "jpeg"
          : "jpg";
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_");
    const target = path.join(cacheDir, `${safeKey}.${ext}`);
    if (fs.existsSync(target)) return target;

    const resp = await fetch(url, {
      headers: { "User-Agent": "Vitro/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`Art HTTP status ${resp.status}`);
    const arr = Buffer.from(await resp.arrayBuffer());
    if (arr.length === 0) throw new Error("Downloaded art is empty");
    fs.writeFileSync(target, arr);
    return target;
  });

  ipcMain.handle("open_url", async (_ev, url) => {
    await shell.openExternal(url);
  });

  ipcMain.handle("pick_folder", async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ["openDirectory"],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });

  ipcMain.handle("pick_file", async (_ev, filters) => {
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ["openFile"],
      filters: filters || undefined,
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });

  ipcMain.handle("win:minimize", () => mainWindow?.minimize());
  ipcMain.handle("win:toggle-maximize", () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.handle("win:close", () => mainWindow?.close());
  ipcMain.handle("win:toggle-fullscreen", () => {
    if (!mainWindow) return;
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
  });
  ipcMain.handle("win:set-fullscreen", (_ev, enabled) => {
    if (!mainWindow) return;
    mainWindow.setFullScreen(Boolean(enabled));
  });

  ipcMain.handle("reveal_in_folder", async (_ev, targetPath) => {
    if (!targetPath || typeof targetPath !== "string") return;
    if (fs.existsSync(targetPath)) {
      shell.showItemInFolder(targetPath);
      return;
    }
    const dir = path.dirname(targetPath);
    if (fs.existsSync(dir)) {
      await shell.openPath(dir);
    }
  });

  ipcMain.handle("set_auto_launch", (_ev, enabled) => {
    try {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("get_auto_launch", () => {
    try {
      return Boolean(app.getLoginItemSettings().openAtLogin);
    } catch {
      return false;
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
