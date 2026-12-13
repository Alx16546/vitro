use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameMedia {
    #[serde(default)]
    pub screenshots: Vec<String>,
    #[serde(default)]
    pub art: Vec<String>,
    #[serde(default)]
    pub youtube: Vec<String>,
}

impl Default for GameMedia {
    fn default() -> Self {
        Self {
            screenshots: Vec::new(),
            art: Vec::new(),
            youtube: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Game {
    pub id: String,
    pub title: String,
    pub raw_name: String,
    pub platform_id: String,
    pub source: String,
    pub path: Option<String>,
    pub steam_app_id: Option<String>,
    pub cover_path: Option<String>,
    pub cover_url: Option<String>,
    #[serde(default)]
    pub favorite: bool,
    pub last_played: Option<u64>,
    #[serde(default)]
    pub playtime_sec: u64,
    #[serde(default)]
    pub added_at: u64,
    #[serde(default)]
    pub collections: Vec<String>,
    #[serde(default)]
    pub media: GameMedia,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EmulatorConfig {
    pub exe_path: String,
    pub args: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaFile {
    pub path: String,
    pub name: String,
    pub modified: u64,
}

pub fn now_unix_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Stable 64-bit FNV-1a hash returned as 16 lowercase hex chars.
pub fn fnv1a64_hex(input: &str) -> String {
    const FNV_OFFSET: u64 = 0xcbf29ce484222325;
    const FNV_PRIME: u64 = 0x100000001b3;
    let mut hash = FNV_OFFSET;
    for byte in input.as_bytes() {
        hash ^= u64::from(*byte);
        hash = hash.wrapping_mul(FNV_PRIME);
    }
    format!("{:016x}", hash)
}

/// Strip `(...)` and `[...]` tags from a ROM filename stem and collapse whitespace.
pub fn clean_title(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut paren_depth: usize = 0;
    let mut bracket_depth: usize = 0;

    for ch in raw.chars() {
        match ch {
            '(' => paren_depth += 1,
            ')' => {
                if paren_depth > 0 {
                    paren_depth -= 1;
                }
            }
            '[' => bracket_depth += 1,
            ']' => {
                if bracket_depth > 0 {
                    bracket_depth -= 1;
                }
            }
            _ => {
                if paren_depth == 0 && bracket_depth == 0 {
                    out.push(ch);
                }
            }
        }
    }

    let collapsed = out.split_whitespace().collect::<Vec<_>>().join(" ");
    if collapsed.is_empty() {
        raw.trim().to_string()
    } else {
        collapsed
    }
}

/// Split command-line arguments on whitespace outside double quotes.
/// Strips outer quotes and keeps backslashes literal.
pub fn tokenize_args(input: &str) -> Vec<String> {
    let mut tokens = Vec::new();
    let mut current = String::new();
    let mut in_quotes = false;
    let mut has_token = false;

    for ch in input.chars() {
        match ch {
            '"' => {
                in_quotes = !in_quotes;
                has_token = true;
            }
            c if c.is_whitespace() && !in_quotes => {
                if has_token {
                    tokens.push(std::mem::take(&mut current));
                    has_token = false;
                }
            }
            c => {
                current.push(c);
                has_token = true;
            }
        }
    }

    if has_token {
        tokens.push(current);
    }
    tokens
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fnv1a_is_stable() {
        let a = fnv1a64_hex("c:\\roms\\zelda.nes");
        let b = fnv1a64_hex("c:\\roms\\zelda.nes");
        assert_eq!(a, b);
        assert_eq!(a.len(), 16);
        assert_ne!(a, fnv1a64_hex("c:\\roms\\mario.nes"));
        // Known FNV-1a 64-bit test vector for "foobar"
        assert_eq!(fnv1a64_hex("foobar"), "85944171f73967e8");
    }

    #[test]
    fn title_cleaning_strips_tags() {
        assert_eq!(
            clean_title("Super Metroid (Japan, USA) (En,Ja) [!]"),
            "Super Metroid"
        );
        assert_eq!(
            clean_title("Chrono Trigger (USA) (Rev 1)"),
            "Chrono Trigger"
        );
        assert_eq!(clean_title("(Demo) Cave Story [v1.2]"), "Cave Story");
    }

    #[test]
    fn tokenizer_handles_quotes_and_backslashes() {
        let tokens = tokenize_args(r#"-L "cores\snes9x_libretro.dll" "{rom}""#);
        assert_eq!(
            tokens,
            vec![
                "-L".to_string(),
                r"cores\snes9x_libretro.dll".to_string(),
                "{rom}".to_string()
            ]
        );
    }
}
