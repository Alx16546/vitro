import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

// Minimal browser globals for testing stores/RSS in Node
const storageMap = new Map();
globalThis.localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(String(k), String(v)),
  removeItem: (k) => storageMap.delete(String(k)),
  clear: () => storageMap.clear(),
};

const winListeners = new Map();
globalThis.window = {
  addEventListener: (ev, cb) => {
    const arr = winListeners.get(ev) ?? [];
    arr.push(cb);
    winListeners.set(ev, arr);
  },
  removeEventListener: (ev, cb) => {
    const arr = winListeners.get(ev) ?? [];
    winListeners.set(ev, arr.filter((x) => x !== cb));
  },
  dispatchEvent: (ev) => {
    for (const cb of winListeners.get(ev.type) ?? []) cb(ev);
    return !ev.defaultPrevented;
  },
  open: () => null,
};

let lastAudio = null;
class FakeAudio {
  constructor() {
    this.src = "";
    this.volume = 1;
    this.muted = false;
    this.paused = true;
    this.listeners = new Map();
    lastAudio = this;
  }
  addEventListener(ev, cb) {
    const arr = this.listeners.get(ev) ?? [];
    arr.push(cb);
    this.listeners.set(ev, arr);
  }
  emit(ev) {
    for (const cb of this.listeners.get(ev) ?? []) cb();
  }
  removeAttribute(attr) {
    if (attr === "src") this.src = "";
  }
  load() {}
  pause() {
    this.paused = true;
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
}
globalThis.Audio = FakeAudio;

// Lightweight DOMParser shim for testing parseRssOrAtom
function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
function parseAttrs(attrStr) {
  const map = {};
  for (const m of attrStr.matchAll(/([a-zA-Z0-9_:-]+)\s*=\s*["']([^"']*)["']/g)) {
    map[m[1]] = decodeEntities(m[2]);
  }
  return map;
}
function makeNode(tag, attrs, inner) {
  return {
    tagName: tag,
    attrs,
    inner,
    textContent: decodeEntities(inner.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "")),
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
    },
    getElementsByTagName(targetTag) {
      const escaped = targetTag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`<${escaped}(?:\\s+([^>]*?))?(?:/>|>([\\s\\S]*?)</${escaped}>)`, "gi");
      const out = [];
      for (const m of this.inner.matchAll(re)) {
        out.push(makeNode(targetTag, parseAttrs(m[1] ?? ""), m[2] ?? ""));
      }
      return out;
    },
    querySelector(sel) {
      if (sel === "link[rel='alternate']") {
        return this.getElementsByTagName("link").find((n) => n.getAttribute("rel") === "alternate") ?? null;
      }
      if (sel === "enclosure[type^='image']") {
        return this.getElementsByTagName("enclosure").find((n) => (n.getAttribute("type") ?? "").startsWith("image")) ?? null;
      }
      return this.getElementsByTagName(sel)[0] ?? null;
    },
  };
}
globalThis.DOMParser = class {
  parseFromString(str, type) {
    if (type === "text/html") {
      return { body: { textContent: decodeEntities(str.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() } };
    }
    const isInvalid = /<parsererror>|INVALID_XML/i.test(str) || !/<[a-zA-Z]/.test(str);
    return makeNode("#doc", {}, isInvalid ? "<parsererror>bad</parsererror>" : str);
  }
};

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vitro-fe-tests-"));
after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function bundleAndImport(entryFile, outName) {
  const outfile = path.join(tmpDir, `${outName}.mjs`);
  await esbuild.build({
    entryPoints: [entryFile],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    banner: {
      js: `import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);`,
    },
    alias: {
      "@tauri-apps/api/core": path.join(tmpDir, "noop-tauri.mjs"),
      "@tauri-apps/api/window": path.join(tmpDir, "noop-tauri.mjs"),
      "@tauri-apps/plugin-dialog": path.join(tmpDir, "noop-tauri.mjs"),
      "@tauri-apps/plugin-opener": path.join(tmpDir, "noop-tauri.mjs"),
    },
    loader: { ".jpg": "text", ".svg": "text", ".png": "text" },
  });
  return import(pathToFileURL(outfile).href);
}

fs.writeFileSync(
  path.join(tmpDir, "noop-tauri.mjs"),
  `export const convertFileSrc = (x) => x;
export const invoke = async () => null;
export const getCurrentWindow = () => ({});
export const open = async () => null;
export const openUrl = async () => {};
`,
);

const { fnv1a64Hex: electronHash } = require("../electron/helpers.cjs");
const versionMod = await bundleAndImport("src/version.ts", "version");
const changelogMod = await bundleAndImport("src/data/changelog.ts", "changelog");
const franchiseMod = await bundleAndImport("src/utils/franchise.ts", "franchise");
const rssMod = await bundleAndImport("src/utils/rss.ts", "rss");
const configStoreMod = await bundleAndImport("src/stores/configStore.ts", "configStore");
const libraryStoreMod = await bundleAndImport("src/stores/libraryStore.ts", "libraryStore");
const playerStoreMod = await bundleAndImport("src/stores/playerStore.ts", "playerStore");
const uiStoreMod = await bundleAndImport("src/stores/uiStore.ts", "uiStore");
const sfxMod = await bundleAndImport("src/audio/sfx.ts", "sfx");
const backendMod = await bundleAndImport("src/api/backend.ts", "backend");

test("version consistency across package.json, Cargo.toml, tauri.conf.json, version.ts, and changelog.ts", () => {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  const tauriConf = JSON.parse(fs.readFileSync("src-tauri/tauri.conf.json", "utf8"));
  const cargo = fs.readFileSync("src-tauri/Cargo.toml", "utf8");
  const cargoVersion = cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1];

  assert.equal(versionMod.APP_VERSION, "1.1.0");
  assert.equal(pkg.version, versionMod.APP_VERSION);
  assert.equal(tauriConf.version, versionMod.APP_VERSION);
  assert.equal(cargoVersion, versionMod.APP_VERSION);
  assert.equal(changelogMod.CHANGELOG[0].version, versionMod.APP_VERSION);
});

test("i18n es.json and en.json have identical keys and cover every t() call in src/", () => {
  const es = JSON.parse(fs.readFileSync("src/i18n/es.json", "utf8"));
  const en = JSON.parse(fs.readFileSync("src/i18n/en.json", "utf8"));
  const flatten = (obj, prefix = "") =>
    Object.entries(obj).flatMap(([k, v]) =>
      v && typeof v === "object"
        ? flatten(v, prefix ? `${prefix}.${k}` : k)
        : [prefix ? `${prefix}.${k}` : k],
    );
  const esKeys = new Set(flatten(es));
  const enKeys = new Set(flatten(en));
  assert.deepEqual([...esKeys].filter((k) => !enKeys.has(k)), []);
  assert.deepEqual([...enKeys].filter((k) => !esKeys.has(k)), []);

  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
    );
  const missing = [];
  for (const file of walk("src").filter((f) => /\.(ts|tsx)$/.test(f))) {
    const content = fs.readFileSync(file, "utf8");
    for (const m of content.matchAll(/\bt\(\s*["']([a-zA-Z0-9_.]+)["']/g)) {
      if (!esKeys.has(m[1])) missing.push(`${file}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("fnv1a64HexJs matches Electron fnv1a64Hex byte-for-byte on ASCII and UTF-8 paths", () => {
  const samples = [
    "foobar",
    "C:\\ROMs\\Super Mario World.sfc",
    "C:\\Juegos\\Pokémon Edición Esmeralda (España).gba",
    "/home/user/ゲーム/マリオ.nes",
  ];
  for (const s of samples) {
    assert.equal(libraryStoreMod.fnv1a64HexJs(s), electronHash(s.toLowerCase()));
  }
  assert.equal(libraryStoreMod.cleanRomTitle("Metroid Fusion (USA) [!]"), "Metroid Fusion");
});

test("detectFranchises keeps hyphenated titles intact and groups properly", () => {
  const games = [
    { id: "1", title: "F-Zero GX" },
    { id: "2", title: "F-Zero X" },
    { id: "3", title: "Half-Life 2" },
    { id: "4", title: "Half-Life" },
    { id: "5", title: "Portal 2" },
    { id: "6", title: "Celeste" },
    { id: "7", title: "Hollow Knight" },
    { id: "8", title: "Mario - Kart" },
    { id: "9", title: "Mario - Party" },
    { id: "10", title: "The Legend of Zelda: A Link to the Past" },
    { id: "11", title: "The Legend of Zelda: Ocarina of Time" },
  ];
  const groups = franchiseMod.detectFranchises(games);
  const names = groups.map((g) => g.franchise);
  assert.ok(names.includes("F-Zero"), `Expected F-Zero in ${names}`);
  assert.ok(names.includes("Half-Life"), `Expected Half-Life in ${names}`);
  assert.ok(names.includes("Mario"), `Expected Mario in ${names}`);
  assert.ok(
    names.includes("The Legend of Zelda"),
    `Expected The Legend of Zelda in ${names}`,
  );
  assert.ok(!names.includes("The Legend"), `Did not expect truncated 'The Legend' in ${names}`);
});

test("parseRssOrAtom parses RSS/Atom, handles namespaces, filters unsafe URLs, and throws on invalid XML", () => {
  const rssXml = `<?xml version="1.0"?>
  <rss><channel>
    <item>
      <title>Good Article</title>
      <link>https://example.com/post</link>
      <dc:date>2026-12-20T10:00:00Z</dc:date>
      <description><![CDATA[<p>Hello <b>World</b></p>]]></description>
      <media:content url="https://example.com/img.png" type="image/png" />
    </item>
    <item>
      <title>Unsafe Article</title>
      <link>javascript:alert(1)</link>
      <media:thumbnail url="javascript:alert(2)" />
    </item>
  </channel></rss>`;

  const articles = rssMod.parseRssOrAtom(rssXml, "f1", "Feed One");
  assert.equal(articles.length, 2);
  assert.equal(articles[0].link, "https://example.com/post");
  assert.equal(articles[0].thumbnail, "https://example.com/img.png");
  assert.equal(articles[0].summary, "Hello World");
  assert.ok(articles[0].pubDateMs > 0);
  assert.equal(articles[1].link, "");
  assert.equal(articles[1].thumbnail, undefined);

  const atomXml = `<feed><entry>
    <title>Atom Entry</title>
    <link rel="alternate" href="https://example.com/atom"/>
    <updated>2026-12-21T00:00:00Z</updated>
    <summary>Atom summary</summary>
  </entry></feed>`;
  const entries = rssMod.parseRssOrAtom(atomXml, "f2", "Feed Two");
  assert.equal(entries.length, 1);
  assert.equal(entries[0].link, "https://example.com/atom");

  assert.throws(() => rssMod.parseRssOrAtom("INVALID_XML", "bad", "Bad"), /Invalid XML/);
});

test("backend isAllowedExternalUrl rejects unsafe schemes", () => {
  assert.equal(backendMod.isAllowedExternalUrl("https://example.com"), true);
  assert.equal(backendMod.isAllowedExternalUrl("steam://rungameid/620"), true);
  assert.equal(backendMod.isAllowedExternalUrl("javascript:alert(1)"), false);
  assert.equal(backendMod.isAllowedExternalUrl("file:///etc/passwd"), false);
});

test("configStore sanitizes invalid importConfig values and deduplicates ROM dirs", () => {
  const store = configStoreMod.useConfigStore;
  store.getState().importConfig({
    language: "fr",
    uiStyle: "neon",
    themeId: "nonexistent",
    sfxVolume: 9,
    musicVolume: -5,
    mediaDirs: { music: "not-array", photos: [123, "ok"], videos: null, screenshots: 42 },
    home: { panels: [] },
    installedThemes: ["bad-theme", "sakura-glass"],
    romDirs: [],
  });
  const cfg = store.getState().config;
  assert.ok(["es", "en"].includes(cfg.language));
  assert.equal(cfg.uiStyle, "glass");
  assert.equal(cfg.themeId, "aero-sky");
  assert.equal(cfg.sfxVolume, 1);
  assert.equal(cfg.musicVolume, 0);
  assert.deepEqual(cfg.mediaDirs.music, []);
  assert.deepEqual(cfg.mediaDirs.photos, ["ok"]);
  assert.equal(cfg.home.panels.length, 5);
  assert.ok(cfg.installedThemes.includes("sakura-glass"));
  assert.ok(!cfg.installedThemes.includes("bad-theme"));

  store.getState().addRomDir({ path: "C:\\ROMs\\SNES", platformId: "snes" });
  store.getState().addRomDir({ path: "c:\\roms\\snes", platformId: "snes" });
  assert.equal(store.getState().config.romDirs.length, 1);
});

test("libraryStore preserves notes/customTitle on rescan, returns updated games, and purges removed collections", async () => {
  const lib = libraryStoreMod.useLibraryStore;
  const cfg = configStoreMod.createDefaultConfig();
  const exe1 = lib.getState().addExeGame("C:\\Games\\Foo.exe", "Foo");
  const exe2 = lib.getState().addExeGame("C:\\Games\\Foo.exe", "Foo Renamed");
  assert.equal(exe2.id, exe1.id);
  assert.equal(exe2.title, "Foo Renamed");

  lib.getState().updateGame(exe1.id, { notes: "Boss code: 1234", customTitle: true });
  lib.getState().toggleGameInCollection(exe1.id, "col-test");
  assert.ok(lib.getState().games.find((g) => g.id === exe1.id)?.collections.includes("col-test"));

  await lib.getState().rescan(cfg);
  const afterRescan = lib.getState().games.find((g) => g.id === exe1.id);
  assert.equal(afterRescan?.notes, "Boss code: 1234");
  assert.equal(afterRescan?.customTitle, true);
  assert.equal(afterRescan?.title, "Foo Renamed");

  lib.getState().removeCollectionFromGames("col-test");
  assert.ok(!lib.getState().games.find((g) => g.id === exe1.id)?.collections.includes("col-test"));
});

test("playerStore remaps tracks, avoids repeat shuffle, wraps prev, and clears empty list", () => {
  const player = playerStoreMod.usePlayerStore;
  const tracks = [
    { path: "/m/a.mp3", name: "a.mp3", modified: 1 },
    { path: "/m/b.mp3", name: "b.mp3", modified: 2 },
    { path: "/m/c.mp3", name: "c.mp3", modified: 3 },
  ];
  player.getState().setTracks(tracks);
  player.getState().playTrack(0);
  assert.equal(player.getState().currentIndex, 0);
  assert.equal(player.getState().playing, true);

  // prev from 0 wraps to last track
  player.getState().prev();
  assert.equal(player.getState().currentIndex, 2);

  // reorder tracks -> currentIndex follows "/m/c.mp3"
  player.getState().setTracks([tracks[2], tracks[0], tracks[1]]);
  assert.equal(player.getState().currentIndex, 0);

  // shuffle never repeats when tracks.length > 1
  player.getState().toggleShuffle();
  for (let i = 0; i < 15; i++) {
    const prevIdx = player.getState().currentIndex;
    player.getState().next();
    assert.notEqual(player.getState().currentIndex, prevIdx);
  }

  // audio error flips playing to false
  lastAudio.emit("error");
  assert.equal(player.getState().playing, false);

  // empty tracks pauses and clears src
  player.getState().setTracks([]);
  assert.equal(player.getState().currentIndex, -1);
  assert.equal(player.getState().playing, false);
  assert.equal(lastAudio.src, "");
});

test("uiStore caps toasts, enforces modal exclusivity, tracks pendingCollectionId, and keeps mute independent", () => {
  const ui = uiStoreMod.useUiStore;
  ui.getState().setPauseOpen(true);
  assert.equal(ui.getState().pauseOpen, true);
  ui.getState().setQuickSearchOpen(true);
  assert.equal(ui.getState().pauseOpen, false);
  assert.equal(ui.getState().quickSearchOpen, true);

  ui.getState().openLibraryCollection("col-99");
  assert.equal(ui.getState().section, "library");
  assert.equal(ui.getState().pendingCollectionId, "col-99");
  ui.getState().clearPendingCollection();
  assert.equal(ui.getState().pendingCollectionId, null);

  // Push 6 toasts -> capped to 4
  for (let i = 0; i < 6; i++) ui.getState().pushToast({ title: `T${i}` });
  assert.equal(ui.getState().toasts.length, 4);
  for (const t of ui.getState().toasts) ui.getState().dismissToast(t.id);
  assert.equal(ui.getState().toasts.length, 0);

  // Toggle mute stays muted after setSfxSettings
  ui.getState().setAudioMuted(true);
  sfxMod.setSfxSettings(true, 0.8);
  assert.equal(ui.getState().audioMuted, true);
  ui.getState().setAudioMuted(false);
});
