# Vitro

**Vitro** es un frontend y launcher de emulación y juegos de PC para Windows con estética **Frutiger Aero**, acabado **Vitro Glass** (y modo alternativo **Flat UI**), e inspiración en **PSP XMB** y **Nintendo 3DS Home Menu**.

> **100% Gratis:** todas las funciones, personalización, temas, wallpapers y música están desbloqueadas sin costo. Vitro no incluye juegos ni ROMs.

---

## Requisitos en Windows

1. **Node.js** (v20+ recomendado) y **npm**.
2. **Rust** (`rustup` con toolchain `x86_64-pc-windows-msvc`).
3. **Microsoft Visual Studio C++ Build Tools** (carga *"Desarrollo de escritorio con C++"*, necesaria para `link.exe`).
   ```powershell
   winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --accept-package-agreements --accept-source-agreements --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
   ```
4. **Microsoft Edge WebView2 Runtime** (incluido por defecto en Windows 10/11).

---

## Instalación y ejecución

```powershell
# Instalar dependencias del frontend
npm install

# Ejecutar en modo desarrollo (Tauri + Vite)
npm run tauri dev

# Compilar el ejecutable e instalador de producción
npm run tauri build
```

> Para probar únicamente la interfaz web en el navegador (con datos de ejemplo): `npm run dev` en `http://localhost:5173`.

---

## Controles (Mando y Teclado)

| Acción | Mando (XInput / Estándar) | Teclado |
|---|---|---|
| Mover foco | D-Pad / Stick izquierdo | Flechas (`↑ ↓ ← →`) |
| Confirmar / Lanzar | `A` | `Enter` |
| Volver / Cerrar panel | `B` | `Backspace` |
| Barra Universal (cambiar sección) | `LB` / `RB` (gatillos L/R) | `Q` / `E` |
| Cambiar panel de Inicio / Sub-pestaña | `LT` / `RT` | `Z` / `C` o `RePág` / `AvPág` |
| Panel contextual de Detalles | `Y` | `I` o `Tab` |
| Marcar / quitar Favorito | `X` | `F` |
| Notificaciones (campana) | `Select` | `N` |
| Menú de Pausa | `Start` | `Esc` |
| Pantalla completa | — | `F11` |
| Chat rápido global (en juego) | — | `Ctrl + Shift + V` |

---

## Configuración de emuladores y placeholders

En **Ajustes → Biblioteca**, añade tus carpetas de ROMs por plataforma y configura el ejecutable (`.exe`) del emulador junto con sus argumentos. Puedes usar los presets incluidos o personalizar los parámetros con los siguientes placeholders:

- `{rom}`: ruta completa al archivo de la ROM.
- `{romDir}`: carpeta contenedora de la ROM.
- `{romName}`: nombre del archivo sin extensión.

Ejemplos incluidos como preset:
- **RetroArch:** `-L "cores\<core>_libretro.dll" "{rom}"` (Vitro ejecuta RetroArch con su propia carpeta como directorio de trabajo para resolver rutas relativas de cores).
- **Dolphin:** `-b -e "{rom}"`
- **PCSX2 / DuckStation:** `-batch "{rom}"`
- **PPSSPP / melonDS / Azahar / Ryujinx / Flycast:** `"{rom}"`

---

## Cómo obtener tu Web API Key de RetroAchievements

1. Inicia sesión en [retroachievements.org](https://retroachievements.org/).
2. Abre tu perfil y entra en **Settings** (Ajustes).
3. En la sección **Keys**, copia tu **Web API Key**.
4. En Vitro, ve a **Ajustes → RetroAchievements**, introduce tu usuario y tu Web API Key, y pulsa **Probar conexión**.

> **Nota sobre Maestría:** el borde dorado en las tarjetas de logros solo se muestra cuando un juego alcanza el estado **Mastered** (modo Hardcore). Los juegos completados en Softcore se muestran sin borde dorado.

---

## Funciones reales vs. Vista previa

### Funciones reales en este MVP
- **Inicio:** 5 paneles editables en cuadrícula 4×3 con widgets (accesos directos, decoraciones locales/emoji, recientes, aleatorio de favoritos, juegos sin tocar y colecciones fijadas).
- **Biblioteca:** detección automática de juegos de **Steam** instalados (`libraryfolders.vdf` y `appmanifest_*.acf`), escaneo recursivo de **ROMs** con carátulas de Libretro en caché local, añadido manual de `.exe`, lanzamiento real con transición y seguimiento de tiempo jugado.
- **Logros:** integración real con la API de RetroAchievements (tarjetas 2×2, lista, filtros y sondeo de logros recientes en la campana).
- **Multimedia local:** reproductor de música en segundo plano (MP3/WAV/OGG) con mini-reproductor en la barra superior, galería de fotos, reproductor de vídeos y *Media Stack* por juego (capturas, arte y enlaces de YouTube).
- **Noticias:** registro de actualizaciones de Vitro y lector real de feeds **RSS / Atom**.
- **Idiomas y estilos:** Español e Inglés (`i18n`), **Vitro Glass** y **Flat UI**, temas y fondos personalizados.

### Funciones en vista previa (sin servidor propio)
- **Vitro Network:** lista de amigos, chat con respuestas automáticas, bloc de dibujos estilo Pictoverse, invitaciones a Netplay y chat rápido (`Ctrl+Shift+V`) funcionan con datos locales de ejemplo (*"Vista previa – requiere servidor Vitro Network"*).
- **Hub Comunitario:** temas, assets, música, me gusta, marcadores, reseñas locales e insignias de verificación (azul = Equipo Vitro, rojo = creadores) funcionan en modo vista previa local. Descargar un tema del Hub lo instala en **Ajustes → General**.
