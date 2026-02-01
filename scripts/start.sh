#!/bin/sh
set -e
echo "[start] Ejecutando migraciones Prisma..."
npx prisma migrate deploy
echo "[start] Iniciando servidor Next.js"
exec node .next/standalone/server.js
