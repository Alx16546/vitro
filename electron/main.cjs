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
const {
  fnv1a64Hex,
  cleanTitle,
  expandEmulatorArgs,
  isAllowedExternalUrl,
  isValidSteamAppId,
  shouldExcludeSteam,
  sanitizeCacheKey,
  writeFileAtomic,
} = require("./helpers.cjs");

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
    const norm = process.platform === "win32" ? p.replace(/\//g, "\\") : p;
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
  let showTimeout = null;
  const showWindow = () => {
    if (showTimeout) {
      clearTimeout(showTimeout);
      showTimeout = null;
    }
    if (!shown && mainWindow && !mainWindow.isDestroyed()) {
      shown = true;
      mainWindow.show();
    }
  };
  mainWindow.once("ready-to-show", showWindow);
  showTimeout = setTimeout(showWindow, 1500);
  mainWindow.on("closed", () => {
    if (showTimeout) {
      clearTimeout(showTimeout);
      showTimeout = null;
    }
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    protocol.handle("vitro-file", async (request) => {
      try {
        const url = new URL(request.url);
        const filePath = url.searchParams.get("path");
        if (!filePath) return new Response("Missing path", { status: 400 });
        if (!fs.existsSync(filePath)) return new Response("File not found", { status: 404 });
        return await net.fetch(pathToFileURL(filePath).href);
      } catch {
        return new Response("Invalid or unreadable file URL", { status: 404 });
      }
    });

    createWindow();

    globalShortcut.register("CommandOrControl+Shift+V", () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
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
      try {
        const raw = fs.readFileSync(target, "utf8");
        if (!raw.trim()) return null;
        return JSON.parse(raw);
      } catch {
        return null;
      }
    });

    ipcMain.handle("write_json", (_ev, name, value) => {
      if (name !== "config" && name !== "library") {
        throw new Error(`Storage name '${name}' not allowed`);
      }
      const dir = app.getPath("userData");
      fs.mkdirSync(dir, { recursive: true });
      writeFileAtomic(
        path.join(dir, `${name}.json`),
        JSON.stringify(value, null, 2),
      );
    });

    ipcMain.handle("scan_steam", (_ev, pathOverride) => scanSteamGames(pathOverride));
    ipcMain.handle("scan_roms", (_ev, dirs) => scanRomDirs(dirs));

    ipcMain.handle("launch_game", async (_ev, game, emulator, restore = true) => {
      if (game.source === "steam") {
        if (!isValidSteamAppId(game.steamAppId)) {
          throw new Error(`Invalid Steam AppID: ${game.steamAppId}`);
        }
        await shell.openExternal(`steam://rungameid/${game.steamAppId}`);
        return;
      }

      const startMs = Date.now();
      let cmdPath;
      let args = [];
      if (game.source === "exe") {
        if (!game.path || !fs.existsSync(game.path)) {
          throw new Error(`Executable not found: ${game.path}`);
        }
        cmdPath = game.path;
      } else if (game.source === "rom") {
        if (!game.path || !fs.existsSync(game.path)) {
          throw new Error(`ROM not found: ${game.path}`);
        }
        if (!emulator || !emulator.exePath || !fs.existsSync(emulator.exePath)) {
          throw new Error(`No emulator configured for ${game.platformId}`);
        }
        const romDir = path.dirname(game.path);
        const romName = path.basename(game.path, path.extname(game.path));
        cmdPath = emulator.exePath;
        args = expandEmulatorArgs(emulator.args, game.path, romDir, romName);
      } else {
        throw new Error(`Unsupported game source: ${game.source}`);
      }

      const child = spawn(cmdPath, args, {
        cwd: path.dirname(cmdPath),
        detached: false,
        stdio: "ignore",
      });

      await new Promise((resolve, reject) => {
        let settled = false;
        const onSpawn = () => {
          if (settled) return;
          settled = true;
          child.removeListener("error", onInitError);
          resolve();
        };
        const onInitError = (err) => {
          if (settled) return;
          settled = true;
          child.removeListener("spawn", onSpawn);
          reject(err);
        };
        child.once("spawn", onSpawn);
        child.once("error", onInitError);
      });

      // Keep a persistent error listener so runtime child errors never crash main
      child.on("error", () => {});

      let exited = false;
      child.on("exit", () => {
        if (exited) return;
        exited = true;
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
      if (typeof url !== "string" || (!url.startsWith("http://") && !url.startsWith("https://"))) {
        throw new Error("Only http:// and https:// URLs are allowed");
      }
      const resp = await fetch(url, {
        headers: { "User-Agent": `Vitro/${app.getVersion()}` },
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
      return resp.text();
    });

    ipcMain.handle("cache_art", async (_ev, url, key) => {
      if (typeof url !== "string" || (!url.startsWith("http://") && !url.startsWith("https://"))) {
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
      const safeKey = sanitizeCacheKey(key, url);
      const target = path.join(cacheDir, `${safeKey}.${ext}`);
      try {
        if (fs.existsSync(target) && fs.statSync(target).size > 0) return target;
      } catch {
        // Re-download if stat fails
      }

      const resp = await fetch(url, {
        headers: { "User-Agent": `Vitro/${app.getVersion()}` },
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) throw new Error(`Art HTTP status ${resp.status}`);
      const arr = Buffer.from(await resp.arrayBuffer());
      if (arr.length === 0) throw new Error("Downloaded art is empty");
      writeFileAtomic(target, arr);
      return target;
    });

    ipcMain.handle("open_url", async (_ev, url) => {
      if (!isAllowedExternalUrl(url)) {
        throw new Error(`Disallowed external URL: ${url}`);
      }
      await shell.openExternal(url);
    });

    ipcMain.handle("pick_folder", async () => {
      const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const res = await dialog.showOpenDialog(parent, {
        properties: ["openDirectory"],
      });
      return res.canceled ? null : res.filePaths[0] ?? null;
    });

    ipcMain.handle("pick_file", async (_ev, filters) => {
      const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
      const res = await dialog.showOpenDialog(parent, {
        properties: ["openFile"],
        filters: filters || undefined,
      });
      return res.canceled ? null : res.filePaths[0] ?? null;
    });

    ipcMain.handle("win:minimize", () => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
    });
    ipcMain.handle("win:toggle-maximize", () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    });
    ipcMain.handle("win:close", () => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    });
    ipcMain.handle("win:toggle-fullscreen", () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    });
    ipcMain.handle("win:set-fullscreen", (_ev, enabled) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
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
}

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
