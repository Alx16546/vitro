use std::fs;
use std::path::PathBuf;
use std::time::Duration;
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

fn sanitize_key(key: &str) -> String {
    key.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect()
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
    let safe_key = sanitize_key(&key);
    let target = cache_dir.join(format!("{}.{}", safe_key, ext));

    if target.is_file() {
        return Ok(target.to_string_lossy().to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("Vitro/0.1")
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

    fs::write(&target, &bytes).map_err(|e| format!("Failed to write cached art: {}", e))?;
    Ok(target.to_string_lossy().to_string())
}
