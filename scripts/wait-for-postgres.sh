#!/bin/sh
set -e
host="$1"
shift
until pg_isready -h "$host" -q; do
  >&2 echo "Postgres no está listo aún - esperando"
  sleep 1
done
>&2 echo "Postgres listo"
exec "$@"
