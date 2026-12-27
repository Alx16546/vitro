use crate::util::{now_unix_ms, Game, GameMedia};
use crate::vdf::{parse_vdf, Vdf};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

fn detect_steam_root(path_override: Option<String>) -> Option<PathBuf> {
    if let Some(ov) = path_override {
        let trimmed = ov.trim();
        if !trimmed.is_empty() {
            let p = PathBuf::from(trimmed);
            if p.exists() {
                return Some(p);
            }
        }
    }

    #[cfg(windows)]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        if let Ok(key) = hkcu.open_subkey(r"Software\Valve\Steam") {
            if let Ok(steam_path) = key.get_value::<String, _>("SteamPath") {
                let normalized = steam_path.replace('/', "\\");
                let p = PathBuf::from(normalized);
                if p.exists() {
                    return Some(p);
                }
            }
        }
    }

    let fallback = PathBuf::from(r"C:\Program Files (x86)\Steam");
    if fallback.exists() {
        Some(fallback)
    } else {
        None
    }
}

fn collect_library_paths(steam_root: &Path) -> Vec<PathBuf> {
    let mut libs = Vec::new();
    let mut seen = HashSet::new();

    let mut push_unique = |p: PathBuf| {
        let key = if cfg!(windows) {
            p.to_string_lossy().to_lowercase().replace('/', "\\")
        } else {
            p.to_string_lossy().to_lowercase()
        };
        if seen.insert(key) && p.exists() {
            libs.push(p);
        }
    };

    push_unique(steam_root.to_path_buf());

    let vdf_path = steam_root.join("steamapps").join("libraryfolders.vdf");
    if let Ok(content) = fs::read_to_string(&vdf_path) {
        if let Ok(vdf) = parse_vdf(&content) {
            if let Some(root_obj) = vdf.get("libraryfolders").and_then(|v| v.as_obj()) {
                for (key, val) in root_obj {
                    if !key.is_empty() && key.chars().all(|c| c.is_ascii_digit()) {
                        match val {
                            Vdf::Str(path_str) => {
                                let normalized = if cfg!(windows) {
                                    path_str.replace('/', "\\")
                                } else {
                                    path_str.to_string()
                                };
                                push_unique(PathBuf::from(normalized));
                            }
                            Vdf::Obj(_) => {
                                if let Some(path_str) = val.get("path").and_then(|p| p.as_str()) {
                                    let normalized = if cfg!(windows) {
                                        path_str.replace('/', "\\")
                                    } else {
                                        path_str.to_string()
                                    };
                                    push_unique(PathBuf::from(normalized));
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    libs
}

fn find_local_cover(steam_root: &Path, appid: &str) -> Option<String> {
    let cache_dir = steam_root.join("appcache").join("librarycache");
    let direct = cache_dir.join(format!("{}_library_600x900.jpg", appid));
    if direct.is_file() {
        return Some(direct.to_string_lossy().to_string());
    }

    let sub_dir = cache_dir.join(appid);
    if sub_dir.is_dir() {
        for entry in WalkDir::new(&sub_dir).into_iter().filter_map(Result::ok) {
            if entry.file_type().is_file() {
                let name = entry.file_name().to_string_lossy().to_lowercase();
                if name.starts_with("library_600x900") && name.ends_with(".jpg") {
                    return Some(entry.path().to_string_lossy().to_string());
                }
            }
        }
    }

    None
}

fn should_exclude(appid: &str, name: &str) -> bool {
    if appid == "228980" {
        return true;
    }
    name.starts_with("Proton")
        || name.starts_with("Steam Linux Runtime")
        || name.starts_with("Steamworks")
}

pub fn scan_steam_internal(path_override: Option<String>) -> Result<Vec<Game>, String> {
    let Some(steam_root) = detect_steam_root(path_override) else {
        return Ok(Vec::new());
    };

    let libs = collect_library_paths(&steam_root);
    let mut games = Vec::new();
    let mut seen_ids = HashSet::new();
    let now = now_unix_ms();

    for lib in libs {
        let steamapps = lib.join("steamapps");
        let Ok(entries) = fs::read_dir(&steamapps) else {
            continue;
        };

        for entry in entries.filter_map(Result::ok) {
            let file_name = entry.file_name().to_string_lossy().to_string();
            if !file_name.starts_with("appmanifest_") || !file_name.ends_with(".acf") {
                continue;
            }
            let Ok(content) = fs::read_to_string(entry.path()) else {
                continue;
            };
            let Ok(vdf) = parse_vdf(&content) else {
                continue;
            };
            let Some(app_state) = vdf.get("AppState") else {
                continue;
            };
            let Some(appid) = app_state.get("appid").and_then(|v| v.as_str()) else {
                continue;
            };
            let Some(name) = app_state.get("name").and_then(|v| v.as_str()) else {
                continue;
            };
            let flags: u64 = app_state
                .get("StateFlags")
                .and_then(|v| v.as_str())
                .and_then(|s| s.parse().ok())
                .unwrap_or(0);

            if (flags & 4) == 0 || should_exclude(appid, name) {
                continue;
            }
            if !seen_ids.insert(appid.to_string()) {
                continue;
            }

            let cover_path = find_local_cover(&steam_root, appid);
            let cover_url = if cover_path.is_none() {
                Some(format!(
                    "https://shared.steamstatic.com/store_item_assets/steam/apps/{}/library_600x900_2x.jpg",
                    appid
                ))
            } else {
                None
            };

            let install_dir = app_state
                .get("installdir")
                .and_then(|v| v.as_str())
                .map(|dir| steamapps.join("common").join(dir).to_string_lossy().to_string());

            games.push(Game {
                id: format!("steam:{}", appid),
                title: name.to_string(),
                raw_name: name.to_string(),
                platform_id: "steam".to_string(),
                source: "steam".to_string(),
                path: install_dir,
                steam_app_id: Some(appid.to_string()),
                cover_path,
                cover_url,
                favorite: false,
                last_played: None,
                playtime_sec: 0,
                added_at: now,
                collections: Vec::new(),
                media: GameMedia::default(),
            });
        }
    }

    games.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));
    Ok(games)
}

#[tauri::command]
pub fn scan_steam(path_override: Option<String>) -> Result<Vec<Game>, String> {
    scan_steam_internal(path_override)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore]
    fn scan_steam_live() {
        let games = scan_steam_internal(None).expect("scan_steam failed");
        println!("scan_steam_live found {} games", games.len());
        for g in games.iter().take(10) {
            println!(" - {} ({})", g.title, g.id);
        }
        assert!(!games.is_empty(), "Expected at least one installed Steam game");
    }
}
