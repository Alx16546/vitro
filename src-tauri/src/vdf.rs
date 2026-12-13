#[derive(Debug, Clone, PartialEq)]
pub enum Vdf {
    Str(String),
    Obj(Vec<(String, Vdf)>),
}

impl Vdf {
    pub fn get(&self, key: &str) -> Option<&Vdf> {
        match self {
            Vdf::Obj(entries) => entries
                .iter()
                .find(|(k, _)| k.eq_ignore_ascii_case(key))
                .map(|(_, v)| v),
            Vdf::Str(_) => None,
        }
    }

    pub fn as_str(&self) -> Option<&str> {
        match self {
            Vdf::Str(s) => Some(s.as_str()),
            Vdf::Obj(_) => None,
        }
    }

    pub fn as_obj(&self) -> Option<&[(String, Vdf)]> {
        match self {
            Vdf::Obj(entries) => Some(entries.as_slice()),
            Vdf::Str(_) => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
enum Token {
    Str(String),
    LBrace,
    RBrace,
}

fn tokenize(input: &str) -> Result<Vec<Token>, String> {
    let mut tokens = Vec::new();
    let chars: Vec<char> = input.chars().collect();
    let mut i = 0;

    while i < chars.len() {
        let c = chars[i];
        if c.is_whitespace() {
            i += 1;
            continue;
        }
        // Line comment //
        if c == '/' && i + 1 < chars.len() && chars[i + 1] == '/' {
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            continue;
        }
        if c == '{' {
            tokens.push(Token::LBrace);
            i += 1;
            continue;
        }
        if c == '}' {
            tokens.push(Token::RBrace);
            i += 1;
            continue;
        }
        if c == '"' {
            i += 1;
            let mut s = String::new();
            let mut closed = false;
            while i < chars.len() {
                let ch = chars[i];
                if ch == '\\' && i + 1 < chars.len() {
                    let next = chars[i + 1];
                    match next {
                        '\\' => s.push('\\'),
                        '"' => s.push('"'),
                        'n' => s.push('\n'),
                        't' => s.push('\t'),
                        other => {
                            s.push('\\');
                            s.push(other);
                        }
                    }
                    i += 2;
                    continue;
                }
                if ch == '"' {
                    closed = true;
                    i += 1;
                    break;
                }
                s.push(ch);
                i += 1;
            }
            if !closed {
                return Err("Unterminated VDF string".to_string());
            }
            tokens.push(Token::Str(s));
            continue;
        }
        // Unquoted bareword fallback
        let mut s = String::new();
        while i < chars.len()
            && !chars[i].is_whitespace()
            && chars[i] != '{'
            && chars[i] != '}'
            && chars[i] != '"'
        {
            s.push(chars[i]);
            i += 1;
        }
        tokens.push(Token::Str(s));
    }

    Ok(tokens)
}

fn parse_obj(tokens: &[Token], pos: &mut usize, stop_at_rbrace: bool) -> Result<Vec<(String, Vdf)>, String> {
    let mut entries = Vec::new();
    while *pos < tokens.len() {
        match &tokens[*pos] {
            Token::RBrace => {
                if stop_at_rbrace {
                    *pos += 1;
                    return Ok(entries);
                } else {
                    return Err("Unexpected '}' in VDF".to_string());
                }
            }
            Token::Str(key) => {
                let key = key.clone();
                *pos += 1;
                if *pos >= tokens.len() {
                    return Err(format!("Missing value for key '{}'", key));
                }
                match &tokens[*pos] {
                    Token::Str(val) => {
                        entries.push((key, Vdf::Str(val.clone())));
                        *pos += 1;
                    }
                    Token::LBrace => {
                        *pos += 1;
                        let nested = parse_obj(tokens, pos, true)?;
                        entries.push((key, Vdf::Obj(nested)));
                    }
                    Token::RBrace => {
                        return Err(format!("Unexpected '}}' after key '{}'", key));
                    }
                }
            }
            Token::LBrace => {
                return Err("Unexpected '{' without key in VDF".to_string());
            }
        }
    }
    if stop_at_rbrace {
        return Err("Unclosed '{' in VDF".to_string());
    }
    Ok(entries)
}

pub fn parse_vdf(input: &str) -> Result<Vdf, String> {
    let trimmed = input.trim_start_matches('\u{feff}');
    let tokens = tokenize(trimmed)?;
    let mut pos = 0;
    let entries = parse_obj(&tokens, &mut pos, false)?;
    Ok(Vdf::Obj(entries))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_new_libraryfolders_format() {
        let src = r#"
        // comment
        "libraryfolders"
        {
            "0"
            {
                "path"      "C:\\Program Files (x86)\\Steam"
                "label"     ""
            }
            "1"
            {
                "path"      "D:\\SteamLibrary"
            }
        }
        "#;
        let vdf = parse_vdf(src).unwrap();
        let libs = vdf.get("libraryfolders").unwrap();
        assert_eq!(
            libs.get("0").unwrap().get("path").unwrap().as_str(),
            Some(r"C:\Program Files (x86)\Steam")
        );
        assert_eq!(
            libs.get("1").unwrap().get("path").unwrap().as_str(),
            Some(r"D:\SteamLibrary")
        );
    }

    #[test]
    fn parses_old_libraryfolders_format() {
        let src = r#"
        "LibraryFolders"
        {
            "TimeNextStatsReport"   "1600000000"
            "1"     "D:\\Games\\Steam"
        }
        "#;
        let vdf = parse_vdf(src).unwrap();
        let libs = vdf.get("libraryfolders").unwrap();
        assert_eq!(libs.get("1").unwrap().as_str(), Some(r"D:\Games\Steam"));
    }

    #[test]
    fn parses_acf_sample() {
        let src = r#"
        "AppState"
        {
            "appid"         "620"
            "name"          "Portal 2"
            "StateFlags"    "4"
        }
        "#;
        let vdf = parse_vdf(src).unwrap();
        let state = vdf.get("AppState").unwrap();
        assert_eq!(state.get("appid").unwrap().as_str(), Some("620"));
        assert_eq!(state.get("name").unwrap().as_str(), Some("Portal 2"));
        assert_eq!(state.get("StateFlags").unwrap().as_str(), Some("4"));
    }
}
