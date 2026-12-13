use crate::util::MediaFile;
use std::collections::HashSet;
use std::path::Path;
use std::time::UNIX_EPOCH;
use walkdir::WalkDir;

#[tauri::command]
pub fn list_media(dirs: Vec<String>, kind: String) -> Result<Vec<MediaFile>, String> {
    let allowed_exts: HashSet<&str> = match kind.as_str() {
        "audio" => ["mp3", "wav", "ogg"].into_iter().collect(),
        "image" => ["png", "jpg", "jpeg", "gif", "webp"].into_iter().collect(),
        "video" => ["mp4", "webm"].into_iter().collect(),
        other => return Err(format!("Unknown media kind: {}", other)),
    };

    let mut results = Vec::new();
    let mut seen = HashSet::new();

    for dir in dirs {
        let root = Path::new(&dir);
        if !root.exists() {
            continue;
        }
        for entry in WalkDir::new(root).into_iter().filter_map(Result::ok) {
            if !entry.file_type().is_file() {
                continue;
            }
            let path = entry.path();
            let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
                continue;
            };
            if !allowed_exts.contains(ext.to_lowercase().as_str()) {
                continue;
            }
            let path_str = path.to_string_lossy().to_string();
            if !seen.insert(path_str.to_lowercase()) {
                continue;
            }
            let name = path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("file")
                .to_string();
            let modified = entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);

            results.push(MediaFile {
                path: path_str,
                name,
                modified,
            });
        }
    }

    results.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(results)
}
