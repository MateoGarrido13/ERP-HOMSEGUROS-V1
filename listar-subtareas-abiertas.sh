#!/usr/bin/env bash
# Lista subtareas abiertas del proyecto ERP (Jira).
# Requisitos: curl, jq.
# Credenciales: copia .env.example a .env y completa JIRA_EMAIL y JIRA_API_TOKEN.
set -euo pipefail

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Carga variables de entorno desde .env si existe
if [[ -f "$BASE_DIR/.env" ]]; then
  set -a
  source "$BASE_DIR/.env"
  set +a
fi

BASE_URL="${JIRA_BASE_URL:-https://garridomateosys.atlassian.net}"
EMAIL="${JIRA_EMAIL:?Falta JIRA_EMAIL en .env}"
TOKEN="${JIRA_API_TOKEN:?Falta JIRA_API_TOKEN en .env}"
AUTH=$(printf '%s:%s' "$EMAIL" "$TOKEN" | base64)

# Subtareas abiertas = no están en "Finalizado" (flujo: Por hacer → En curso → En revisión → Finalizado)
JQL='project = ERP AND issuetype = Subtask AND status != "Finalizado" ORDER BY parent ASC, key ASC'

# Codifica espacios de la JQL para la URL
JQL_ENCODED=$(printf '%s' "$JQL" | sed 's/ /%20/g')

curl -s -H "Authorization: Basic $AUTH" \
     -H "Accept: application/json" \
     "$BASE_URL/rest/api/3/search?jql=$JQL_ENCODED&fields=key,summary,status,parent&maxResults=100" | \
     jq -r '.issues[] | [
       .key,
       (.fields.parent.key // "—"),
       .fields.summary,
       .fields.status.name
     ] | @tsv'
