// Minimal Valve KeyValues (VDF/ACF) parser matching src-tauri/src/vdf.rs

function tokenize(input) {
  const tokens = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const c = input[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "/" && i + 1 < len && input[i + 1] === "/") {
      while (i < len && input[i] !== "\n") i++;
      continue;
    }
    if (c === "{") {
      tokens.push({ type: "LBRACE" });
      i++;
      continue;
    }
    if (c === "}") {
      tokens.push({ type: "RBRACE" });
      i++;
      continue;
    }
    if (c === '"') {
      i++;
      let s = "";
      let closed = false;
      while (i < len) {
        const ch = input[i];
        if (ch === "\\" && i + 1 < len) {
          const next = input[i + 1];
          if (next === "\\") s += "\\";
          else if (next === '"') s += '"';
          else if (next === "n") s += "\n";
          else if (next === "t") s += "\t";
          else s += "\\" + next;
          i += 2;
          continue;
        }
        if (ch === '"') {
          closed = true;
          i++;
          break;
        }
        s += ch;
        i++;
      }
      if (!closed) throw new Error("Unterminated VDF string");
      tokens.push({ type: "STR", value: s });
      continue;
    }
    let s = "";
    while (
      i < len &&
      !/\s/.test(input[i]) &&
      input[i] !== "{" &&
      input[i] !== "}" &&
      input[i] !== '"'
    ) {
      s += input[i];
      i++;
    }
    tokens.push({ type: "STR", value: s });
  }
  return tokens;
}

function parseObj(tokens, state, stopAtRBrace) {
  const entries = [];
  while (state.pos < tokens.length) {
    const tok = tokens[state.pos];
    if (tok.type === "RBRACE") {
      if (stopAtRBrace) {
        state.pos++;
        return entries;
      }
      throw new Error("Unexpected '}' in VDF");
    }
    if (tok.type === "STR") {
      const key = tok.value;
      state.pos++;
      if (state.pos >= tokens.length) {
        throw new Error(`Missing value for key '${key}'`);
      }
      const next = tokens[state.pos];
      if (next.type === "STR") {
        entries.push([key, next.value]);
        state.pos++;
      } else if (next.type === "LBRACE") {
        state.pos++;
        const nested = parseObj(tokens, state, true);
        entries.push([key, nested]);
      } else {
        throw new Error(`Unexpected '}' after key '${key}'`);
      }
    } else {
      throw new Error("Unexpected '{' without key in VDF");
    }
  }
  if (stopAtRBrace) throw new Error("Unclosed '{' in VDF");
  return entries;
}

function getVdf(node, key) {
  if (!Array.isArray(node)) return undefined;
  const lower = key.toLowerCase();
  const hit = node.find(([k]) => k.toLowerCase() === lower);
  return hit ? hit[1] : undefined;
}

function parseVdf(input) {
  const trimmed = input.replace(/^\uFEFF/, "");
  const tokens = tokenize(trimmed);
  return parseObj(tokens, { pos: 0 }, false);
}

module.exports = { parseVdf, getVdf };
