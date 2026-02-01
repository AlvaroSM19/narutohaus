# 📸 Ubicaciones de Imágenes - NarutoHaus

Este documento detalla todas las imágenes que necesitas reemplazar o crear para completar la adaptación de NarutoHaus.

---

## 🎴 Tarjetas de Juegos (Homepage)
**Ubicación:** `/public/images/games/`

| Archivo | Descripción | Tamaño recomendado |
|---------|-------------|-------------------|
| `tapone.webp` | Tarjeta del juego TapOne | 1200x740px |
| `connections.webp` | Tarjeta del juego Connections | 1200x740px |
| `grid.webp` | Tarjeta del juego Memory Cards | 1200x740px |
| `wordle.webp` | Tarjeta del juego Shinobi Wordle | 1200x740px |
| `higher-lower.webp` | Tarjeta del juego Higher/Lower | 1200x740px |
| `impostor.webp` | Tarjeta del juego Impostor | 1200x740px |

> **Nota:** Los archivos `anime-grid.webp`, `crew-quiz.webp` y `onepiecedle.webp` ya no se usan (juegos eliminados).

---

## 🖼️ Wallpapers (Fondos personalizables)
**Ubicación:** `/public/images/wallpapers/`

Cada wallpaper necesita 2 archivos:
- `naruto-{id}.webp` → Imagen full resolution (1920x1080 o más)
- `naruto-{id}-thumb.webp` → Miniatura para selector (300x200)

| ID | Nombre | Archivos necesarios |
|----|--------|---------------------|
| `konoha` | Konoha Village | `naruto-konoha.webp`, `naruto-konoha-thumb.webp` |
| `characters` | Personajes | `naruto-characters.webp`, `naruto-characters-thumb.webp` |
| `naruto1` | Naruto 1 | `naruto-naruto1.webp`, `naruto-naruto1-thumb.webp` |
| `naruto2` | Naruto 2 | `naruto-naruto2.webp`, `naruto-naruto2-thumb.webp` |
| `sasuke` | Sasuke | `naruto-sasuke.webp`, `naruto-sasuke-thumb.webp` |
| `akatsuki` | Akatsuki | `naruto-akatsuki.webp`, `naruto-akatsuki-thumb.webp` |
| `team7` | Team 7 | `naruto-team7.webp`, `naruto-team7-thumb.webp` |
| `hokages` | Hokages | `naruto-hokages.webp`, `naruto-hokages-thumb.webp` |

> **Puedes añadir más wallpapers** editando `src/components/WallpaperSelector.tsx`

---

## 🃏 TapOne Game - Imágenes de Transición
**Ubicación:** `/public/images/tapone/`

El juego TapOne ahora usa las imágenes de los 30 personajes más famosos de la base de datos durante el "spin". Las imágenes se cargan automáticamente desde la URL de cada personaje.

**Archivo de fallback:**
| Archivo | Descripción |
|---------|-------------|
| `default-transition.webp` | Imagen de respaldo si no carga la del personaje |
| `card-cover.svg` | Reverso de carta durante animación |

---

## 🎮 Memory Cards (Grid Game)
**Ubicación:** `/public/memory-cards/back/`

| Archivo | Descripción |
|---------|-------------|
| `card-back.webp` | Reverso de las cartas de memoria |
| `card-back1.webp` | Variante alternativa |

> **Sugerencia:** Usa el símbolo de Konoha o el remolino de Uzumaki

---

## 🎉 Pantallas de Victoria
**Ubicación:** `/public/congratulations/`

| Archivo | Descripción |
|---------|-------------|
| `congratulations.webp` | Imagen de celebración al ganar |
| `congratulations2.webp` | Variante alternativa |

> **Sugerencia:** Puedes usar a Naruto celebrando o con pose victoriosa

---

## 📈 Higher/Lower - Rangos
**Ubicación:** `/public/assets/higher-lower/ranks/`

Las imágenes de rango se usan para mostrar el resultado final del jugador.
Cada imagen debe tener el nombre del rango (revisa los nombres en `TapOneGame.tsx` en la constante `RANKS`).

---

## 🔷 Símbolo de Konoha (Background)
**Ubicación:** `/public/images/`

| Archivo | Descripción |
|---------|-------------|
| `konoha-symbol.svg` | Símbolo/logo de Konoha para fondo de homepage |

> Este archivo se usa como fondo decorativo en la página principal.

---

## 📱 Favicon y OG Image
**Ubicación:** `/public/`

| Archivo | Descripción |
|---------|-------------|
| `favicon.svg` | Icono de la página (usa símbolo Naruto) |
| `og-image.png` | Imagen para compartir en redes (1200x630px) |
| `apple-touch-icon.png` | Icono para iOS (180x180px) |

---

## 📁 Imágenes de Personajes
**Ubicación:** Ya configurado en base de datos

Las imágenes de personajes se cargan desde las URLs en `dattebayo_dump/characters.json`.
Si quieres usar imágenes locales:
1. Colócalas en `/public/images/characters/`
2. Actualiza las URLs en el JSON a rutas relativas como `/images/characters/naruto.webp`

---

## 🎨 Resumen de Colores Naruto
El tema de colores ya está configurado en `globals.css`:

| Color | Hex | Uso |
|-------|-----|-----|
| Primary Orange | `#ff6030` | Color principal |
| Secondary Red | `#dc2626` | Sharingan/Acentos |
| Accent Gold | `#ffb020` | Kurama/Detalles |
| Dark Background | `#0a0604` | Fondos oscuros |

---

## ✅ Checklist de Imágenes

- [ ] Crear `konoha-symbol.svg` para fondo de homepage
- [ ] Reemplazar tarjetas de juegos en `/images/games/`
- [ ] Crear wallpapers en `/images/wallpapers/naruto-*.webp`
- [ ] Actualizar `card-back.webp` en `/memory-cards/back/`
- [ ] Crear imágenes de celebración en `/congratulations/`
- [ ] Actualizar `favicon.svg` con símbolo de Naruto
- [ ] Crear `og-image.png` para redes sociales
