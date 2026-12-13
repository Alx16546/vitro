use crate::util::{clean_title, fnv1a64_hex, now_unix_ms, Game, GameMedia};
use serde::Deserialize;
use std::collections::HashSet;
use std::path::Path;
use walkdir::WalkDir;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RomDirInput {
    pub path: String,
    pub platform_id: String,
    pub extensions: Vec<String>,
}

pub fn scan_roms_internal(dirs: Vec<RomDirInput>) -> Result<Vec<Game>, String> {
    let mut games = Vec::new();
    let mut seen_ids = HashSet::new();
    let now = now_unix_ms();

    for dir in dirs {
        let root = Path::new(&dir.path);
        if !root.exists() {
            continue;
        }
        let exts: HashSet<String> = dir
            .extensions
            .iter()
            .map(|e| e.trim_start_matches('.').to_lowercase())
            .collect();

        for entry in WalkDir::new(root).into_iter().filter_map(Result::ok) {
            if !entry.file_type().is_file() {
                continue;
            }
            let path = entry.path();
            let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
                continue;
            };
            if !exts.contains(&ext.to_lowercase()) {
                continue;
            }
            let raw_name = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("Unknown")
                .to_string();
            let title = clean_title(&raw_name);
            let full_path = path.to_string_lossy().to_string();
            let id = format!("rom:{}", fnv1a64_hex(&full_path.to_lowercase()));
            if !seen_ids.insert(id.clone()) {
                continue;
            }

            games.push(Game {
                id,
                title,
                raw_name,
                platform_id: dir.platform_id.clone(),
                source: "rom".to_string(),
                path: Some(full_path),
                steam_app_id: None,
                cover_path: None,
                cover_url: None,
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
pub fn scan_roms(dirs: Vec<RomDirInput>) -> Result<Vec<Game>, String> {
    scan_roms_internal(dirs)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn scans_roms_recursively_and_cleans_titles() {
        let unique = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let temp_dir = std::env::temp_dir().join(format!("vitro_roms_test_{}", unique));
        let sub_dir = temp_dir.join("USA");
        fs::create_dir_all(&sub_dir).unwrap();

        fs::write(sub_dir.join("Super Mario World (USA) [!].sfc"), b"rom").unwrap();
        fs::write(sub_dir.join("readme.txt"), b"ignore").unwrap();

        let games = scan_roms_internal(vec![RomDirInput {
            path: temp_dir.to_string_lossy().to_string(),
            platform_id: "snes".to_string(),
            extensions: vec!["sfc".to_string(), "smc".to_string()],
        }])
        .unwrap();

        let _ = fs::remove_dir_all(&temp_dir);

        assert_eq!(games.len(), 1);
        assert_eq!(games[0].title, "Super Mario World");
        assert_eq!(games[0].raw_name, "Super Mario World (USA) [!]");
        assert_eq!(games[0].platform_id, "snes");
        assert!(games[0].id.starts_with("rom:"));
    }
}
