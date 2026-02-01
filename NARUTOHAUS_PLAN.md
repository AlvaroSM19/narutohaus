# 🍥 NarutoHaus - Plan de Desarrollo

## Estado Actual
Proyecto clonado desde la rama `fullstack` de animehausv2 (One Piece).

## Estructura del Proyecto Original (One Piece)

### Backend/DB (Prisma)
- **User**: Sistema de usuarios con XP, niveles, cartas
- **Session**: Manejo de sesiones
- **Progress**: Progreso de juegos (JSON)
- **Card**: Cartas coleccionables
- **UserCard**: Relación usuario-carta
- **XpEvent**: Historial de XP
- **RewardGrant**: Sistema de recompensas

### Frontend
- **Juegos**: tapone, connections, grid, anime-grid, wordle, higher-lower, impostor, onepiecedle, crew-quiz
- **Componentes**: TapOneGame, ConnectionsGame, WallpaperSelector
- **Auth**: Login/registro con sesiones

---

## 🎯 Plan de Adaptación para Naruto

### FASE 1: Adaptación de Datos ✅ EN PROGRESO
1. [x] Clonar desde rama fullstack
2. [ ] Crear `characters.json` con formato Naruto
3. [ ] Crear tipos TypeScript para Naruto
4. [ ] Adaptar `anime-data.ts` 

### FASE 2: Temática Visual
1. [ ] Cambiar colores (naranja/negro tema Naruto)
2. [ ] Crear SVGs placeholder (hoja de Konoha, banda ninja)
3. [ ] Adaptar estilos CSS globales
4. [ ] Modificar metadata y SEO

### FASE 3: Adaptación de Juegos
| Juego OP | → Juego Naruto | Cambios |
|----------|----------------|---------|
| TAP ONE | TAP ONE | Categorías: Chakra Nature, Kekkei Genkai, Clan, Bijuu, Village |
| CONNECTIONS | CONNECTIONS | Grupos: equipo, aldea, clan, kekkei genkai |
| ANIME GRID | NARUTO TIC TAC TOE | Condiciones: Aldea × Rango, Clan × Elemento |
| WORDLE | NARUTORDLE | Atributos: aldea, clan, rango, chakra, kekkei genkai |
| HIGHER OR LOWER | HIGHER OR LOWER | Comparar: poder, rango |
| CREW QUIZ | TEAM QUIZ | Adivinar equipo/organización |
| IMPOSTOR | IMPOSTOR | Encontrar ninja que no encaja |
| ONEPIECEDLE | NARUTORDLE | Fusionar con wordle |

### FASE 4: Sistema de Usuarios Compartido (UNIVERSO)
**Estrategia**: Base de datos compartida con namespace por anime

```
DATABASE_URL = misma para todos los animes

Modificaciones al schema:
- User.preferences: { activeAnime: 'naruto' | 'onepiece' }
- Progress: Separar por anime en el JSON
- Card: Añadir campo `anime` para cartas específicas
- XpEvent.kind: Incluir prefijo de anime 'naruto:game:tapone'
```

### FASE 5: Imágenes y Assets
Estructura de carpetas:
```
public/images/
├── characters/          # Personajes principales (200+)
│   └── nr-{id}.webp
├── tapone/
│   ├── chakra-nature/   # Fire, Wind, Lightning, Earth, Water
│   ├── kekkei-genkai/   # Sharingan, Byakugan, Rinnegan
│   ├── clan/            # Uchiha, Hyuga, Uzumaki, etc.
│   ├── bijuu/           # 1-tails a 9-tails + 10 tails
│   ├── village/         # Konoha, Suna, Kiri, Kumo, Iwa
│   ├── rank/            # Genin, Chunin, Jonin, Kage
│   ├── team/            # Team 7, Akatsuki, etc.
│   └── summon/          # Gamabunta, Katsuyu, Manda
├── wallpapers/          # Fondos temáticos
└── ui/                  # Iconos y elementos UI
```

---

## 📋 Mapeo de Atributos: One Piece → Naruto

| One Piece | Naruto | Descripción |
|-----------|--------|-------------|
| `crew` | `team` | Equipo/organización |
| `bounty` | `powerLevel` | Nivel de poder estimado |
| `haki` | `hasKekkeiGenkai` | ¿Tiene habilidad especial? |
| `hakiTypes` | `kekkeiGenkai` | Lista de kekkei genkai |
| `devilFruit` | `classification` | Jinchuuriki, Sage, etc. |
| `origin` | `village` | Aldea ninja |
| - | `clan` | Clan (nuevo) |
| - | `chakraNatures` | Elementos de chakra |
| - | `rank` | Rango ninja |

---

## 🔧 Archivos Clave a Modificar

### Configuración
- `package.json` - Nombre: narutohaus
- `next.config.js` - Sin cambios
- `.env.example` - DATABASE_URL compartida
- `prisma/schema.prisma` - Añadir campo anime (opcional)

### Datos
- `src/lib/anime-data.ts` - Datos de personajes Naruto
- `src/types/character.ts` - Tipos adaptados
- `src/lib/tapone-assets.ts` - Assets del juego TapOne

### UI/Tema
- `src/app/globals.css` - Colores y tema Naruto
- `src/app/layout.tsx` - Metadata, título
- `src/app/page.tsx` - Homepage adaptada

### Componentes de Juegos
- `src/components/TapOneGame.tsx` - Categorías Naruto
- `src/components/ConnectionsGame.tsx` - Reglas Naruto
- Juegos individuales en `src/app/games/`

---

## 📦 Dependencias Nuevas
Ninguna requerida - el stack es el mismo.

---

## 🚀 Siguiente Paso
Ejecutar script de generación de personajes y crear la estructura de datos Naruto.
