import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parseVdf, getVdf } = require("../electron/vdf.cjs");
const {
  fnv1a64Hex,
  cleanTitle,
  tokenizeArgs,
  expandEmulatorArgs,
  isAllowedExternalUrl,
  isValidSteamAppId,
  shouldExcludeSteam,
  sanitizeCacheKey,
  writeFileAtomic,
} = require("../electron/helpers.cjs");

test("vdf parser handles BOM, comments, escapes, new & old libraryfolders", () => {
  const modern = `\uFEFF// comment line
"libraryfolders"
{
  "0"
  {
    "path" "C:\\\\Program Files (x86)\\\\Steam"
    "label" ""
  }
  "1"
  {
    "path" "D:\\\\Games\\\\\\"Steam\\""
  }
}`;
  const parsedModern = parseVdf(modern);
  const lf = getVdf(parsedModern, "LIBRARYFOLDERS");
  assert.equal(getVdf(getVdf(lf, "0"), "path"), "C:\\Program Files (x86)\\Steam");
  assert.equal(getVdf(getVdf(lf, "1"), "path"), 'D:\\Games\\"Steam"');

  const legacy = `"LibraryFolders" { "TimeNextStatsReport" "123" "1" "E:\\\\SteamLib" }`;
  const parsedLegacy = parseVdf(legacy);
  assert.equal(getVdf(getVdf(parsedLegacy, "libraryfolders"), "1"), "E:\\SteamLib");
});

test("vdf parser handles appmanifest ACF and rejects malformed input", () => {
  const acf = `"AppState" { "appid" "620" "name" "Portal 2" "StateFlags" "4" }`;
  const appState = getVdf(parseVdf(acf), "AppState");
  assert.equal(getVdf(appState, "appid"), "620");
  assert.equal(getVdf(appState, "name"), "Portal 2");
  assert.equal(getVdf(appState, "StateFlags"), "4");
  assert.equal(getVdf("not-array", "appid"), undefined);

  assert.throws(() => parseVdf('"unterminated'), /Unterminated/);
  assert.throws(() => parseVdf('}'), /Unexpected '}'/);
  assert.throws(() => parseVdf('"key" { "a" "b"'), /Unclosed/);
  assert.throws(() => parseVdf('"key"'), /Missing value/);
});

test("fnv1a64Hex matches known vector and hashes UTF-8 bytes", () => {
  assert.equal(fnv1a64Hex("foobar"), "85944171f73967e8");
  assert.equal(fnv1a64Hex("pokémon"), fnv1a64Hex("pokémon"));
  assert.notEqual(fnv1a64Hex("pokémon"), fnv1a64Hex("pokemon"));
  assert.equal(fnv1a64Hex("c:\\juegos\\super mario.sfc").length, 16);
});

test("cleanTitle strips parenthetical and bracket tags safely", () => {
  assert.equal(cleanTitle("Super Metroid (Japan, USA) (En,Ja) [!]"), "Super Metroid");
  assert.equal(cleanTitle("(Demo) Cave Story [v1.2]"), "Cave Story");
  assert.equal(cleanTitle("(Only Tags)"), "(Only Tags)");
  assert.equal(cleanTitle("Chrono Trigger (USA) ) ]"), "Chrono Trigger");
});

test("tokenizeArgs and expandEmulatorArgs preserve special $ tokens and quotes", () => {
  assert.deepEqual(tokenizeArgs('-L "cores\\snes9x_libretro.dll" "{rom}"'), [
    "-L",
    "cores\\snes9x_libretro.dll",
    "{rom}",
  ]);
  const romPath = "C:\\ROMs\\Cash $$ $& $1\\Game.sfc";
  const romDir = "C:\\ROMs\\Cash $$ $& $1";
  const romName = "Game";
  assert.deepEqual(
    expandEmulatorArgs('-b -e "{rom}" --dir="{romDir}" --name={romName}', romPath, romDir, romName),
    ["-b", "-e", romPath, `--dir=${romDir}`, `--name=${romName}`],
  );
  assert.deepEqual(expandEmulatorArgs("", romPath, romDir, romName), [romPath]);
});

test("isAllowedExternalUrl allows only http, https, and steam schemes", () => {
  assert.equal(isAllowedExternalUrl("https://retroachievements.org"), true);
  assert.equal(isAllowedExternalUrl("http://example.com/feed"), true);
  assert.equal(isAllowedExternalUrl("steam://rungameid/620"), true);
  assert.equal(isAllowedExternalUrl("javascript:alert(1)"), false);
  assert.equal(isAllowedExternalUrl("file:///C:/Windows/System32/cmd.exe"), false);
  assert.equal(isAllowedExternalUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isAllowedExternalUrl(""), false);
  assert.equal(isAllowedExternalUrl(null), false);
});

test("isValidSteamAppId and shouldExcludeSteam validate properly", () => {
  assert.equal(isValidSteamAppId("620"), true);
  assert.equal(isValidSteamAppId("413150"), true);
  assert.equal(isValidSteamAppId(""), false);
  assert.equal(isValidSteamAppId("620&evil=1"), false);
  assert.equal(isValidSteamAppId(null), false);

  assert.equal(shouldExcludeSteam("228980", "Steamworks Common"), true);
  assert.equal(shouldExcludeSteam("100", "Proton 9.0"), true);
  assert.equal(shouldExcludeSteam("101", "Steam Linux Runtime 3.0"), true);
  assert.equal(shouldExcludeSteam("620", "Portal 2"), false);
});

test("sanitizeCacheKey falls back to hash when sanitized key is empty", () => {
  assert.equal(sanitizeCacheKey("rom:abc-123_4", "https://x/a.png"), "rom_abc-123_4");
  const fallback = sanitizeCacheKey("", "https://example.com/cover.png");
  assert.equal(fallback, fnv1a64Hex("https://example.com/cover.png"));
});

test("writeFileAtomic writes and replaces files cleanly without leftover tmp files", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vitro-atomic-"));
  const target = path.join(dir, "config.json");
  try {
    writeFileAtomic(target, JSON.stringify({ v: 1 }));
    assert.deepEqual(JSON.parse(fs.readFileSync(target, "utf8")), { v: 1 });
    writeFileAtomic(target, JSON.stringify({ v: 2 }));
    assert.deepEqual(JSON.parse(fs.readFileSync(target, "utf8")), { v: 2 });
    const entries = fs.readdirSync(dir);
    assert.deepEqual(entries, ["config.json"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
