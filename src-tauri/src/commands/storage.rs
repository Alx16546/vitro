use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

fn resolve_json_path(app: &AppHandle, name: &str) -> Result<PathBuf, String> {
    if name != "config" && name != "library" {
        return Err(format!("Storage name '{}' is not allowed", name));
    }
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Failed to resolve app_config_dir: {}", e))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create config dir: {}", e))?;
    Ok(dir.join(format!("{}.json", name)))
}

#[tauri::command]
pub fn read_json(app: AppHandle, name: String) -> Result<Value, String> {
    let path = resolve_json_path(&app, &name)?;
    if !path.exists() {
        return Ok(Value::Null);
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("Failed to read {}: {}", name, e))?;
    if content.trim().is_empty() {
        return Ok(Value::Null);
    }
    serde_json::from_str(&content).map_err(|e| format!("Invalid JSON in {}: {}", name, e))
}

#[tauri::command]
pub fn write_json(app: AppHandle, name: String, value: Value) -> Result<(), String> {
    let path = resolve_json_path(&app, &name)?;
    let serialized = serde_json::to_string_pretty(&value)
        .map_err(|e| format!("Failed to serialize {}: {}", name, e))?;
    let unique = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = path.with_extension(format!("json.{}.{}.tmp", std::process::id(), unique));
    fs::write(&tmp, serialized).map_err(|e| format!("Failed to write temp {}: {}", name, e))?;
    if let Err(err) = fs::rename(&tmp, &path) {
        #[cfg(windows)]
        {
            if path.exists() {
                let _ = fs::remove_file(&path);
            }
            if let Err(err2) = fs::rename(&tmp, &path) {
                let _ = fs::remove_file(&tmp);
                return Err(format!("Failed to write {}: {}", name, err2));
            }
            return Ok(());
        }
        #[cfg(not(windows))]
        {
            let _ = fs::remove_file(&tmp);
            return Err(format!("Failed to write {}: {}", name, err));
        }
    }
    Ok(())
}
