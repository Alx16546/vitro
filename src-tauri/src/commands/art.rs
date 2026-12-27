use crate::util::fnv1a64_hex;
use std::fs;
use std::path::PathBuf;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

fn infer_ext(url: &str) -> &'static str {
    let lower = url.split('?').next().unwrap_or(url).to_lowercase();
    if lower.ends_with(".png") {
        "png"
    } else if lower.ends_with(".webp") {
        "webp"
    } else if lower.ends_with(".jpeg") {
        "jpeg"
    } else {
        "jpg"
    }
}

fn sanitize_key(key: &str, fallback_input: &str) -> String {
    let cleaned: String = key
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        fnv1a64_hex(fallback_input)
    } else {
        cleaned
    }
}

#[tauri::command]
pub async fn cache_art(app: AppHandle, url: String, key: String) -> Result<String, String> {
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("Only http:// and https:// URLs are allowed".to_string());
    }

    let cache_dir: PathBuf = app
        .path()
        .app_cache_dir()
        .map_err(|e| format!("Failed to resolve app_cache_dir: {}", e))?
        .join("art");

    fs::create_dir_all(&cache_dir).map_err(|e| format!("Failed to create art cache dir: {}", e))?;

    let ext = infer_ext(&url);
    let safe_key = sanitize_key(&key, &url);
    let target = cache_dir.join(format!("{}.{}", safe_key, ext));

    if target.is_file() && fs::metadata(&target).map(|m| m.len() > 0).unwrap_or(false) {
        return Ok(target.to_string_lossy().to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("Vitro/1.1.0")
        .timeout(Duration::from_secs(15))
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Art download failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Art HTTP status {}", resp.status().as_u16()));
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Failed to read art bytes: {}", e))?;

    if bytes.is_empty() {
        return Err("Downloaded art is empty".to_string());
    }

    let unique = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = cache_dir.join(format!("{}.{}.{}.tmp", safe_key, std::process::id(), unique));
    fs::write(&tmp, &bytes).map_err(|e| format!("Failed to write temp art: {}", e))?;
    if let Err(err) = fs::rename(&tmp, &target) {
        #[cfg(windows)]
        {
            if target.exists() {
                let _ = fs::remove_file(&target);
            }
            if let Err(err2) = fs::rename(&tmp, &target) {
                let _ = fs::remove_file(&tmp);
                return Err(format!("Failed to move cached art: {}", err2));
            }
        }
        #[cfg(not(windows))]
        {
            let _ = fs::remove_file(&tmp);
            return Err(format!("Failed to move cached art: {}", err));
        }
    }
    Ok(target.to_string_lossy().to_string())
}
