# Stack & Convenciones (AnimeHaus v2)

Resumen consolidado y operativo del estado *fullstack* descrito. Úsalo como referencia rápida para desarrollo, debugging y despliegue.

## 🔧 Stack Principal
- **Framework**: Next.js (App Router) + TypeScript
- **UI**: Tailwind CSS (tema oscuro + acentos dorados)
- **Runtime**: Node.js (rutas server dentro de `app/api/*` con `export const runtime = 'nodejs'` implícito por defecto)
- **Persistencia**: PostgreSQL vía Prisma
  - Fallback DEV si no hay `DATABASE_URL`: archivo JSON `.data/progress.json`
- **Auth**: Sesiones HTTP (cookie `sid`, httpOnly, `sameSite=lax`, `secure` autodetectado por `x-forwarded-proto`)
- **Otros**: html2canvas (export cartel Tap One), bcryptjs, lucide-react (íconos)

## 📂 Estructura Relevante
```
app/
  layout.tsx           # Layout global (navegación, LevelBadge, AuthNav)
  page.tsx             # Home / Leaderboard principal / Tabs HS
  home-page.tsx        # Vista juegos
  games/*              # Juegos (tapone, grid, connections, etc.)
  api/*                # Endpoints REST (Node.js runtime)
components/
  TapOneGame.tsx, ConnectionsGame.tsx, LevelBadge.tsx, AuthNav.tsx, ...
lib/
  progress.ts          # Cliente progreso (LocalStorage + sync server)
  useAuth.ts           # Store global auth (cliente)
  anime-data.ts        # Helpers catálogo personajes
server/
  prisma.ts            # Prisma singleton
  auth-store.ts        # User/session helpers
  progress-store.ts    # Persistencia progreso + leaderboards
  xp-service.ts        # Curva XP y otorgamiento
  awards.ts            # Definición tarjetas (CARD_DEFS)
  card-rules.ts        # Lógica de awarding idempotente
  rate-limit.ts        # Rate limiter en memoria
  characters.json      # Catálogo avatares
```

## 🗄 Modelo de Datos (Prisma)
Entidades: `User`, `Session`, `Progress`, `Card`, `UserCard`, `XpEvent`, `RewardGrant`.
- XP y niveles en `User` (`xpTotal`, `level`, `lastLevelUpAt`).
- `Progress.data` almacena JSON `UserProgress` completo.
- `UserCard` asegura unicidad por combinación `[userId, cardId]`.
- Índices agregados para consultas por usuario y tiempo.

## 📘 Contrato `UserProgress` (cliente)
```ts
interface UserProgress {
  version: number
  calendar: string[]                // YYYY-MM-DD (en-CA)
  stats: { gamesPlayedTotal: number; gamesPlayedById: Record<string, number> }
  highScores: { tapone?; higherlower?; connections?; tictactoe?; impostor?; grid?; onepiecedle?; wordle?; [k:string]: any }
  stickers: string[]
  cards?: string[]                  // Informativo (realidad = DB UserCard)
  meta?: Record<string, any>
  user?: { username?: string; avatarId?: string }
}
```
Operaciones clave en `progress.ts`:
- `recordGameSession` / específicas por juego (actualizan contadores + HS)
- `ensureDaily` (inyecta día actual)
- `pushProgressMerge` (PUT `/api/progress`) merge server-authoritative
- `fetchServerProgress` (GET)
- Eventos DOM: `xp:updated`, `auth:changed`

## 🧪 Criterios de Merge (server `progress-store.ts`)
- `calendar`: unión de días
- `stats.gamesPlayedTotal`: server puede recomputar
- `highScores`: conserva el “mejor” según métrica del juego
- Re-evaluación idempotente de tarjetas (`evaluateAndAwardAll`)
- Hidratación final: tarjetas desde DB + metadatos `meta['cardAwardedAt:<id>']`

## 🏆 Leaderboards
IDs considerados (TOTAL 9 GAMES):
```
['tapone','higherlower','connections','tictactoe','impostor','crewquiz','grid','onepiecedle','wordle']
```
Endpoints:
- `GET /api/leaderboard` (Total Games Top 10)
- `GET /api/leaderboards?type=streak|connections|tictactoe|impostor|higherlower`
- Respuestas “suaves”: errores => arrays vacíos.

## ⚙️ XP Flow
1. Cliente (p.ej. Tap One) decide cantidad base y POST `/api/xp` `{amount, kind, meta}`
2. Servidor normaliza + caps diarios → crea `XpEvent` → actualiza `User`
3. Si sube de nivel: `card-rules` evalúa awarding (milestones nivel)
4. Cliente dispara `xp:updated` para UI reactiva (`LevelBadge`)

## 🃏 Tarjetas (Cards)
- Definidas en `awards.ts` (`CARD_DEFS`)
- Reglas en `card-rules.ts` (Founder/Admin placeholders, milestones >=2, >=5, >=10)
- Awarding idempotente (usa upsert y `UserCard` unicidad)

## 🔐 Seguridad & Robustez
- Rate limit login: 10 intentos / 15 min / IP
- Cookies seguras autodetectando protocolo
- Parseo de JSON tolerante (no revienta si inválido)
- Endpoints críticos con try/catch (fallo => respuesta consistente)
- Select mínimo en lecturas de usuario para tolerar migraciones parciales
- Endpoints debug (`/api/debug/bootstrap`, `/api/debug/migrate-xp`) protegidos por `SESSION_SECRET`

## 🌐 Variables de Entorno
| Variable | Descripción | Obligatoria |
|----------|-------------|-------------|
| `DATABASE_URL` | Cadena conexión Postgres | Prod (sí) / Dev (no si file-mode) |
| `FORCE_DB` | Si `true` obliga uso DB (sin `DATABASE_URL` => error) | Opcional |
| `SESSION_SECRET` | Protege endpoints debug/migración | Requerida para debug |

## 🚀 Flujo de Despliegue (DB vacía)
1. Definir `DATABASE_URL` y `SESSION_SECRET`
2. `POST /api/debug/bootstrap` (crea tablas base)
3. `POST /api/debug/migrate-xp` (añade columnas XP + tablas XP/Reward)
4. Listo: resto endpoints son idempotentes

## 🧩 Juegos Implementados
- Tap One (XP awarding + export Wanted poster estable con html2canvas)
- Connections
- TicTacToe (single-player timed)
- Impostor
- Higher-Lower
- Crew Quiz
- Memory Grid (`/games/grid`) – score + tiempo + movimientos
- One Piecedle
- Wordle (variante interna)

## 🎨 Estilos / UI
- Tailwind + tema oscuro
- Acentos: ámbar/dorado (`amber` / `yellow` gradientes)
- Consistencia: componentes reutilizan clases utilitarias; sin CSS-in-JS.

## 🛠 Convenciones de Código
- TypeScript estricto (inferido por uso de interfaces y tipado manual)
- Hooks de estado minimalistas; server separation en `server/` (no mezclado con cliente)
- Respuestas API JSON: `{ ok: boolean, data?/error? }`
- No lanzar errores sin capturar en rutas; fallback seguro
- Identificadores de tarjetas/XP/kinds en kebab-case

## 🤝 Commits / Branching (Sugerido)
(No definido explícitamente en repo; recomendación opcional)
- `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `perf:`
- Branches largas: `feature/<slug>` / `fix/<slug>` → PR a `fullstack`/`master`

## 🧪 Próximos Pasos / Ideas
- Tests ligeros para awarding y merge de highScores
- Endpoint para síntesis de perfil (level + últimas tarjetas) para SSR rápido
- Cache en memoria de CARD_DEFS y XP curve (actual ya es ligero)
- Métricas opcionales (tiempos de respuesta en endpoints críticos)

## 📝 Desarrollo Local Rápido
```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Levantar Postgres y exportar DATABASE_URL
#    O dejar sin DB para file-mode

# 3. Ejecutar dev server
npm run dev

# 4. (Con DB) Bootstrap + migraciones XP
curl -X POST http://localhost:3000/api/debug/bootstrap -H "x-session-secret: $SESSION_SECRET"
curl -X POST http://localhost:3000/api/debug/migrate-xp -H "x-session-secret: $SESSION_SECRET"
```
(En Windows PowerShell ajustar export de variables con `$env:DATABASE_URL = 'postgres://...'` etc.)

## ✅ Checklist de Salud al Contribuir
- [ ] No romper contrato `UserProgress`
- [ ] Mantener IDs de juego dentro de `KNOWN_GAME_IDS`
- [ ] Respuestas API preservan `{ ok }`
- [ ] Awarding idempotente tras cambios en reglas
- [ ] Sin exponer password hashes / info sensible

---
Actualiza este archivo cuando añadas un juego, métrica o tarjeta nueva.
