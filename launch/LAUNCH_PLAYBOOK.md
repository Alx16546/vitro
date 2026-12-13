# Vitro — Playbook de Lanzamiento y Campañas

Guía práctica con **12 ideas de lanzamiento**, **calendario de 7 días**, **textos listos para publicar (ES/EN)**, **checklist técnico** y guía para grabar tu trailer desde [`launch/trailer.html`](trailer.html).

---

## 1. Posicionamiento Central

- **Qué hace único a Vitro:** es el único launcher/frontend de emulación y juegos de PC para Windows construido desde cero con estética **Frutiger Aero / Vitro Glass** (y modo **Flat UI** de alto rendimiento), inspiración **PSP XMB + Nintendo 3DS Home Menu**, **RetroAchievements en vivo** y **cero funciones de pago**.
- **Frase gancho (ES):** *"El futuro cristalino que recordabas, ahora para todos tus juegos."*
- **Hook (EN):** *"The crystal-clear Frutiger Aero future you remembered — built for Steam, ROMs, and PC games."*

---

## 2. 12 Ideas de Lanzamiento para Vitro

### 1. Campaña Nostalgia "El Futuro que Nos Prometieron" (2006–2011)
Apela directamente a la comunidad que extraña la época dorada de Wii, PSP XMB, 3DS Home Menu y Windows Aero. Crea comparativas visuales *"Así se verían tus juegos hoy si la estética Frutiger Aero hubiera evolucionado"*.

### 2. Oleada Estratégica en Reddit (con enfoque por comunidad)
No publiques el mismo post en todos lados; adapta el ángulo a cada subreddit:
- **`r/FrutigerAero`**: enfócate en el shader/CSS Vitro Glass, cáusticas en canvas, burbujas 60fps, iconos líquidos y temas (`Aero Sky`, `Eco Leaf`, `Sakura Glass`, `Aurora Night`).
- **`r/emulation` & `r/RetroAchievements`**: destaca el escaneo recursivo de ROMs, carátulas automáticas de Libretro, presets (RetroArch, Dolphin, PCSX2, PPSSPP, melonDS, Ryujinx) y el borde dorado real para maestría **Hardcore**.
- **`r/pcgaming` & `r/Playnite`**: destaca la detección automática de Steam (`VDF/ACF`), ejecutables `.exe`, peso portable y el interruptor instantáneo a **Flat UI** sin blur.
- **`r/WindowsHandhelds` / `r/SteamDeck` (Windows)**: presume el control completo con mando XInput (`LB/RB`, `LT/RT`, `Start`) pensado para pantalla completa desde el sofá.

### 3. Serie de 5 Shorts / Reels / TikToks (15–25 segundos)
Graba clips verticales rápidos con música ambient tipo Wii Shop / PS3 XMB:
1. *"Convertí mi PC en una consola Frutiger Aero de 2008."* (BootSplash → Home 4×3 → Lanzar juego).
2. *"Un clic para pasar de Liquid Glass a Flat UI."* (Toggle en Menú Rápido `Start/Esc`).
3. *"Así se ve completar un juego en RetroAchievements dentro de Vitro."* (Borde dorado Hardcore + campana).
4. *"Todos mis juegos de Steam + PS2 + PSP + 3DS en un mismo lugar."*
5. *"Todo esto es 100% gratis, sin suscripción ni temas bloqueados."*

### 4. Manifiesto "100% Gratis · 0 Paywalls"
En un ecosistema donde varios launchers cobran por temas, música de fondo o widgets, haz una tabla comparativa clara mostrando que en Vitro **todo está desbloqueado desde el día 1**:
- 5 paneles editables 4×3 ✅
- Reproductor de música local en segundo plano ✅
- Temas + fondos + modo Flat UI ✅
- RetroAchievements + Media Stack por juego ✅

### 5. "Vitro Theme Jam" (Concurso Comunitario de Lanzamiento)
Durante la semana de lanzamiento, invita a diseñadores y fans del Frutiger Aero a crear paletas de colores, wallpapers y mockups de paneles Home. Los mejores 5 pasan a ser destacados en el futuro **Hub Comunitario** con insignia de creador.

### 6. Lanzamiento Multi-Plataforma Simultáneo
Publica el mismo día en:
- **GitHub Releases** (`Vitro.exe` portable + `Vitro.zip` + notas bilingües + `SHA256SUMS.txt`).
- **itch.io** (categoría *Tools / Utilities*, ideal para recibir feedback y donaciones voluntarias).
- **Product Hunt** (enfocado en diseño UI/UX Frutiger Aero + Electron/React).
- **AlternativeTo** (como alternativa ligera y estética a Playnite, LaunchBox y RetroBat).

### 7. Pack para Creadores y YouTubers de Emulación / Handhelds
Prepara un `.zip` ligero de prensa para enviarlo por DM/correo a canales medianos (10k–150k subs) de emulación, SteamOS/Windows handhelds y estética Y2K/Aero:
- Incluye `Vitro.exe`, el trailer en video grabado, 5 capturas 16:9 en 1440p/1080p sin compresión, el logo SVG/PNG transparente y un documento de 1 página con puntos clave.

### 8. Discord Launch Party + Canal `#showcase-tu-home`
Abre un servidor de Discord sencillo con 4 canales (`#anuncios`, `#descargas`, `#showcase-tu-home`, `#bugs-y-sugerencias`). Da un rol exclusivo **"Glass Founder"** a quienes suban una captura de su panel Home personalizado durante la primera semana.

### 9. "Starter Packs" de Paneles Home
Comparte capturas e ideas de configuración para los 5 paneles (por ejemplo: *Panel 1: Favoritos y Recientes*, *Panel 2: Clásicos PSP/PS2*, *Panel 3: Retos RetroAchievements*, *Panel 4: Backlog sin tocar*, *Panel 5: Decoración Aero + Colecciones*).

### 10. Reto Semanal de RetroAchievements ("Hardcore Gold")
Elige un juego retro popular (ej. *Super Mario 64*, *Castlevania: Aria of Sorrow*, *Tekken 3* o *Gran Turismo*) y reta a la comunidad a conseguir su tarjeta con borde dorado Hardcore en Vitro durante el fin de semana de lanzamiento.

### 11. Mini Landing Page de Descarga
Usa una página estática en GitHub Pages / Cloudflare Pages con:
- El trailer embebido en autoplay silencioso.
- Comparador interactivo **Vitro Glass vs Flat UI**.
- Botón directo a la última release (`Vitro.exe` / `Vitro.zip`) y nota transparente sobre qué funciones son reales hoy y cuáles están en vista previa (`Vitro Network` y `Hub`).

### 12. Roadmap Transparente Post-Lanzamiento
Publica el roadmap desde el día 1 para generar confianza:
- **v1.0 (Lanzamiento):** Shell completo local, Steam, ROMs, Libretro, RetroAchievements, Multimedia y RSS.
- **v1.1:** Importar/exportar packs de temas y layouts de Home en JSON.
- **v1.2:** Servidor real para **Hub Comunitario** (descarga real de temas/fondos de la comunidad).
- **v1.3:** **Vitro Network** en vivo (estado de amigos, chat y Netplay).

---

## 3. Calendario de Lanzamiento (7 Días)

| Día | Objetivo | Acciones clave |
|---|---|---|
| **D-5** | Preparar activos | Grabar `launch/trailer.html` a 1080p60, tomar 6 capturas limpias (con los 4 temas + Flat UI + RetroAchievements). |
| **D-3** | Teaser visual | Subir clip de 12s del BootSplash + transición Glass/Flat en `r/FrutigerAero` y X/TikTok (*"Algo cristalino llega este viernes"*). |
| **D-1** | Pre-empaquetado | Subir versión a `1.0.0`, compilar `npm run electron:build`, generar `SHA256SUMS.txt` y preparar borrador en GitHub Releases e itch.io. |
| **D-0 (Lanzamiento)** | Salida pública | Publicar GitHub Release + itch.io + Trailer completo en YouTube + Posts en Reddit (`r/FrutigerAero`, `r/emulation`) + Hilo en X. |
| **D+1** | Comunidad y creadores | Responder cada comentario, publicar primer Short vertical de controles con mando, enviar Press Kit a 10 creadores de emulación/handhelds. |
| **D+2** | Primer hotfix / Feedback | Recopilar bugs reportados, lanzar `v1.0.1` si hace falta y destacar las mejores capturas de `#showcase-tu-home`. |

---

## 4. Textos Listos para Publicar (Copy ES / EN)

### A. Post para Reddit (`r/FrutigerAero` / `r/emulation`)

**Título (EN):**
> I built **Vitro**, a 100% free Frutiger Aero game launcher for Windows (Steam + Retro ROMs + RetroAchievements + XMB/3DS vibes)

**Cuerpo (EN):**
> Hey everyone! After missing the glossy, crystal-clear UI era of the PSP XMB, Nintendo 3DS, and Windows Aero, I built **Vitro** — a desktop & couch-friendly game launcher for Windows.
>
> **What actually works right now (100% free, zero paywalls):**
> - **Vitro Glass & Flat UI:** Liquid glass translucency, caustics, and 60fps bubbles — or switch to zero-blur Flat UI in one click for max performance.
> - **Unified Library:** Auto-detects installed **Steam** games (`VDF/ACF`), scans **ROM** folders with cached **Libretro** boxart, and launches standalone `.exe` games with playtime tracking.
> - **Console-First Navigation:** Full XInput gamepad (`LB/RB`, `LT/RT`, `Start`) and keyboard support, plus 5 customizable 4×3 Home panels.
> - **Live RetroAchievements:** 2×2 cards, Hardcore filters, real-time bell notifications, and a gold mastery border when you master a game.
> - **Local Media & RSS:** Background MP3/WAV/OGG mini-player (auto-pauses when launching a game), photo/video viewer, and live RSS reader.
> - *(Note: Vitro Network & Community Hub are currently local preview tabs while server infrastructure is planned for future updates.)*
>
> Would love your feedback on the animations, themes, and emulator presets!

---

**Título (ES):**
> Creé **Vitro**, un launcher de juegos y emuladores con estética Frutiger Aero para Windows (100% gratis, Steam + ROMs + RetroAchievements)

**Cuerpo (ES):**
> ¡Hola a todos! Inspirado en la época de PSP XMB, Nintendo 3DS y el cristal líquido de Frutiger Aero, he preparado **Vitro** para organizar y lanzar todos tus juegos desde escritorio o con mando.
>
> **Funciones reales incluidas desde el día 1 (100% gratis, sin paywalls):**
> - **Vitro Glass y Flat UI:** acabado translúcido con ondas XMB y burbujas a 60fps, o modo Flat UI sin blur en 1 clic.
> - **Biblioteca unificada:** detección automática de **Steam**, escaneo de **ROMs** con carátulas de Libretro en caché, presets para RetroArch/Dolphin/PCSX2/PPSSPP/Ryujinx y juegos `.exe`.
> - **5 paneles Home 4×3** personalizables + control completo con mando XInput o teclado (`Q/E`, `Z/C`, `Ctrl+K`, `F1`).
> - **RetroAchievements en vivo** con borde dorado Hardcore al completar maestrías.
> - **Reproductor local** (música en segundo plano que se pausa al jugar, fotos, vídeos) y lector RSS real.

---

### B. Guion para TikTok / Short / Reel (30 segundos)

- **0:00–0:04:** *(Clip del BootSplash + transición al Home)* — **"¿Y si los launchers de PC siguieran teniendo el alma de 2008?"**
- **0:04–0:11:** *(Cambiar entre Vitro Glass y Flat UI + temas Eco Leaf / Sakura Glass)* — **"Esto es Vitro: cristal líquido a 60fps, temas en vivo y modo Flat en un clic."**
- **0:11–0:19:** *(Biblioteca Steam + ROMs con carátulas + lanzar juego)* — **"Detecta tus juegos de Steam, escanea tus ROMs con carátulas automáticas y registra tus horas."**
- **0:19–0:25:** *(Tarjeta dorada de RetroAchievements + mini-reproductor)* — **"Tiene RetroAchievements en vivo, música de fondo y control total con mando."**
- **0:25–0:30:** *(Logo Vitro + texto en pantalla)* — **"100% gratis, sin funciones bloqueadas. Link de descarga en la bio / comentarios."**

---

### C. Plantilla de Release Notes (GitHub Releases)

```markdown
## Vitro v1.0.0 — Frutiger Aero Edition

**100% Free · Zero Paywalls · Windows (x64)**

### Highlights
- **Vitro Glass & Flat UI:** Switch instantly between liquid glass caustics/waves and high-contrast zero-blur Flat UI.
- **Unified Library:** Automatic Steam library detection, recursive ROM scanning with local Libretro boxart cache, and standalone PC `.exe` support.
- **Console Navigation:** Full XInput gamepad + keyboard spatial navigation (`L/R`, `Z/C`, `Ctrl+K`, `F1`, `Start/Esc`).
- **5 Customizable Home Panels:** 4×3 widget grid with shortcuts, recent games, random favorite, untouched backlog, pinned collections, and decorations.
- **Live RetroAchievements:** Progress cards, Hardcore mastery gold borders, and 5-minute unlock polling.
- **Local Media & RSS:** Background MP3/WAV/OGG music player (auto-pauses in-game), image/video gallery, and RSS feed reader.

### Note on Preview Tabs
`Vitro Network` and `Community Hub` currently run in local preview mode while backend services are under development.
```

---

## 5. Checklist Técnico Pre-Lanzamiento

1. **Actualizar versión de `0.1.0` a `1.0.0` antes de compilar la release final:**
   - `package.json` (`"version": "1.0.0"`)
   - `src/data/changelog.ts` (añadir entrada `1.0.0`)
   - `src/sections/SettingsSection.tsx` (etiqueta de versión en *Acerca de*)
   - `src/stores/uiStore.ts` (notificación inicial de bienvenida)
2. **Compilar build de producción limpio:**
   ```powershell
   npm run electron:build
   ```
   El ejecutable portable saldrá en `release/Vitro.exe` (ahora con `electronLanguages` filtrado a `en-US`, `es`, `es-419` para reducir tamaño).
3. **Generar checksum SHA-256 para dar confianza al descargar:**
   ```powershell
   Get-FileHash .\release\Vitro.exe -Algorithm SHA256 | Format-List
   ```
   Guarda el hash en un `SHA256SUMS.txt` junto a tu GitHub Release.
4. **Advertencia de Windows SmartScreen:** si `Vitro.exe` no tiene certificado EV de firma de código, avisa en el README y Release Notes (*"Windows SmartScreen puede mostrar aviso la primera vez; pulsa Más información → Ejecutar de todas formas"*).
5. **Capturas recomendadas (1920×1080 sin barra de tareas):**
   - Home en **Aero Sky (Vitro Glass)** con widgets poblados.
   - Biblioteca mostrando **Steam + ROMs con carátulas**.
   - Comparativa de tema **Sakura Glass** o **Eco Leaf** + **Flat UI**.
   - Sección **RetroAchievements** mostrando una tarjeta con **borde dorado Hardcore**.
   - **Menú Rápido** (`Esc` / `Start`) abierto sobre el fondo difuminado.

---

## 6. Cómo Grabar el Trailer desde `launch/trailer.html`

1. Abre `launch/trailer.html` en Chrome o Edge.
2. Pulsa **🔊 Audio OFF → Audio ON** si quieres incluir los acordes y campanillas cristalinas sintetizadas.
3. Elige idioma **🌐 ES** o **🌐 EN**.
4. Para grabar en máxima calidad **1080p / 60fps**:
   - **Opción A (Recomendada — OBS Studio / Game Bar):** pulsa **🎬 Modo Cine / OBS (F)** para ocultar la barra de controles en pantalla completa, pulsa `R` para reiniciar desde el segundo `00:00` y graba los 34 segundos.
   - **Opción B (Directo desde el navegador):** pulsa **⏺ Grabar WebM**, selecciona la pestaña actual con audio activado y se descargará `vitro-launch-trailer.webm` automáticamente al detener la grabación.
