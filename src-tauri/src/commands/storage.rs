use serde_json::Value;
use std::fs;
use std::path::PathBuf;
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
    serde_json::from_str(&content).map_err(|e| format!("Invalid JSON in {}: {}", name, e))
}

#[tauri::command]
pub fn write_json(app: AppHandle, name: String, value: Value) -> Result<(), String> {
    let path = resolve_json_path(&app, &name)?;
    let serialized = serde_json::to_string_pretty(&value)
        .map_err(|e| format!("Failed to serialize {}: {}", name, e))?;
    fs::write(&path, serialized).map_err(|e| format!("Failed to write {}: {}", name, e))
}
