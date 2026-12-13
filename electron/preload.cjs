const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vitroElectron", {
  readJson: (name) => ipcRenderer.invoke("read_json", name),
  writeJson: (name, value) => ipcRenderer.invoke("write_json", name, value),
  scanSteam: (pathOverride) => ipcRenderer.invoke("scan_steam", pathOverride),
  scanRoms: (dirs) => ipcRenderer.invoke("scan_roms", dirs),
  launchGame: (game, emulator, restore) =>
    ipcRenderer.invoke("launch_game", game, emulator, restore),
  listMedia: (dirs, kind) => ipcRenderer.invoke("list_media", dirs, kind),
  httpGet: (url) => ipcRenderer.invoke("http_get", url),
  cacheArt: (url, key) => ipcRenderer.invoke("cache_art", url, key),
  openExternalUrl: (url) => ipcRenderer.invoke("open_url", url),
  pickFolder: () => ipcRenderer.invoke("pick_folder"),
  pickFile: (filters) => ipcRenderer.invoke("pick_file", filters),
  winMinimize: () => ipcRenderer.invoke("win:minimize"),
  winToggleMaximize: () => ipcRenderer.invoke("win:toggle-maximize"),
  winClose: () => ipcRenderer.invoke("win:close"),
  winToggleFullscreen: () => ipcRenderer.invoke("win:toggle-fullscreen"),
  winSetFullscreen: (enabled) => ipcRenderer.invoke("win:set-fullscreen", enabled),
  revealInFolder: (targetPath) => ipcRenderer.invoke("reveal_in_folder", targetPath),
  setAutoLaunch: (enabled) => ipcRenderer.invoke("set_auto_launch", enabled),
  getAutoLaunch: () => ipcRenderer.invoke("get_auto_launch"),
  onGameExited: (cb) => {
    const listener = (_ev, payload) => cb(payload);
    ipcRenderer.on("game-exited", listener);
    return () => ipcRenderer.removeListener("game-exited", listener);
  },
  onQuickChat: (cb) => {
    const listener = () => cb();
    ipcRenderer.on("open-quick-chat", listener);
    return () => ipcRenderer.removeListener("open-quick-chat", listener);
  },
});
