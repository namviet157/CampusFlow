#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --dbname postgres \
  -v app_password="$APP_PASSWORD" -v n8n_password="$N8N_PASSWORD" <<'SQL'
CREATE ROLE campus LOGIN PASSWORD :'app_password';
CREATE ROLE n8n LOGIN PASSWORD :'n8n_password';
CREATE DATABASE campusflow OWNER campus;
CREATE DATABASE n8n OWNER n8n;
REVOKE CONNECT ON DATABASE campusflow FROM PUBLIC;
REVOKE CONNECT ON DATABASE n8n FROM PUBLIC;
GRANT CONNECT ON DATABASE campusflow TO campus;
GRANT CONNECT ON DATABASE n8n TO n8n;
SQL
