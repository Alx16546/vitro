use crate::util::{tokenize_args, EmulatorConfig, Game};
use serde::Serialize;
use std::path::Path;
use std::process::Command;
use std::time::Instant;
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct GameExitedPayload {
    game_id: String,
    seconds: u64,
}

#[tauri::command]
pub fn launch_game(
    app: AppHandle,
    game: Game,
    emulator: Option<EmulatorConfig>,
    restore: Option<bool>,
) -> Result<(), String> {
    let should_restore = restore.unwrap_or(true);

    match game.source.as_str() {
        "steam" => {
            let appid = game
                .steam_app_id
                .as_deref()
                .ok_or_else(|| "Missing Steam AppID".to_string())?;
            if appid.is_empty() || !appid.chars().all(|c| c.is_ascii_digit()) {
                return Err(format!("Invalid Steam AppID: {}", appid));
            }
            let url = format!("steam://rungameid/{}", appid);
            open::that(url).map_err(|e| format!("Failed to launch Steam game: {}", e))?;
            Ok(())
        }
        "exe" => {
            let exe_str = game
                .path
                .as_deref()
                .ok_or_else(|| "Missing executable path".to_string())?;
            let exe_path = Path::new(exe_str);
            if !exe_path.exists() {
                return Err(format!("Executable not found: {}", exe_str));
            }
            let mut cmd = Command::new(exe_path);
            if let Some(parent) = exe_path.parent() {
                cmd.current_dir(parent);
            }
            let mut child = cmd
                .spawn()
                .map_err(|e| format!("Failed to launch executable: {}", e))?;

            let game_id = game.id.clone();
            std::thread::spawn(move || {
                let started = Instant::now();
                let _ = child.wait();
                let seconds = started.elapsed().as_secs();
                let _ = app.emit("game-exited", GameExitedPayload { game_id, seconds });
                if should_restore {
                    if let Some(win) = app.get_webview_window("main") {
                        let _ = win.unminimize();
                        let _ = win.show();
                        let _ = win.set_focus();
                    }
                }
            });
            Ok(())
        }
        "rom" => {
            let rom_str = game
                .path
                .as_deref()
                .ok_or_else(|| "Missing ROM path".to_string())?;
            let rom_path = Path::new(rom_str);
            if !rom_path.exists() {
                return Err(format!("ROM file not found: {}", rom_str));
            }
            let emu = emulator
                .ok_or_else(|| format!("No emulator configured for {}", game.platform_id))?;
            if emu.exe_path.trim().is_empty() {
                return Err(format!("No emulator executable set for {}", game.platform_id));
            }
            let emu_path = Path::new(&emu.exe_path);
            if !emu_path.exists() {
                return Err(format!("Emulator not found: {}", emu.exe_path));
            }

            let rom_dir = rom_path
                .parent()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();
            let rom_name = rom_path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or(&game.raw_name)
                .to_string();

            let raw_args = if emu.args.trim().is_empty() {
                "\"{rom}\"".to_string()
            } else {
                emu.args.clone()
            };

            let tokens = tokenize_args(&raw_args);
            let final_args: Vec<String> = tokens
                .into_iter()
                .map(|tok| {
                    tok.replace("{rom}", rom_str)
                        .replace("{romDir}", &rom_dir)
                        .replace("{romName}", &rom_name)
                })
                .collect();

            let mut cmd = Command::new(emu_path);
            if let Some(parent) = emu_path.parent() {
                cmd.current_dir(parent);
            }
            cmd.args(&final_args);

            let mut child = cmd
                .spawn()
                .map_err(|e| format!("Failed to launch emulator: {}", e))?;

            let game_id = game.id.clone();
            std::thread::spawn(move || {
                let started = Instant::now();
                let _ = child.wait();
                let seconds = started.elapsed().as_secs();
                let _ = app.emit("game-exited", GameExitedPayload { game_id, seconds });
                if should_restore {
                    if let Some(win) = app.get_webview_window("main") {
                        let _ = win.unminimize();
                        let _ = win.show();
                        let _ = win.set_focus();
                    }
                }
            });
            Ok(())
        }
        other => Err(format!("Unsupported game source: {}", other)),
    }
}

#[tauri::command]
pub fn reveal_in_folder(target_path: String) -> Result<(), String> {
    let trimmed = target_path.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    let path = Path::new(trimmed);
    if path.exists() {
        #[cfg(windows)]
        {
            Command::new("explorer")
                .arg(format!("/select,{}", trimmed))
                .spawn()
                .map_err(|e| format!("Failed to open Explorer: {}", e))?;
            return Ok(());
        }
        #[cfg(not(windows))]
        {
            let target = if path.is_dir() {
                path
            } else {
                path.parent().unwrap_or(path)
            };
            open::that(target).map_err(|e| format!("Failed to reveal path: {}", e))?;
            return Ok(());
        }
    }
    if let Some(parent) = path.parent() {
        if parent.exists() {
            open::that(parent).map_err(|e| format!("Failed to open parent folder: {}", e))?;
        }
    }
    Ok(())
}
