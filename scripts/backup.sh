#!/bin/bash
set -euo pipefail

BACKUP_DIR="/data/nova/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

echo "=== Nova Stack Backup — $DATE ==="

# PostgreSQL
echo "Backing up PostgreSQL..."
docker exec nova-stack-postgres-1 pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" \
  | gzip > "$BACKUP_DIR/postgres_$DATE.sql.gz"
echo "  -> $BACKUP_DIR/postgres_$DATE.sql.gz"

# MinIO (via mc)
if command -v mc &>/dev/null; then
  echo "Backing up MinIO..."
  mc mirror "local/nova" "$BACKUP_DIR/minio_$DATE/"
  echo "  -> $BACKUP_DIR/minio_$DATE/"
fi

# Cleanup backups older than 30 days
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
echo "Backup complete."
