#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
umask 077
CFG=".wrangler.local.json"
w() { npx --yes wrangler@latest "$@"; }
generar_config() {
  python3 - "$1" "$2" "$3" <<'PY'
import json, re, sys
from pathlib import Path
mode, account, database = sys.argv[1:]
if not re.fullmatch(r"[a-fA-F0-9]{32}", account):
    raise SystemExit("Account ID de Cloudflare inválido.")
if not re.fullmatch(r"[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}", database):
    raise SystemExit("UUID de D1 inválido.")
p = Path("wrangler.example.json")
c = json.loads(p.read_text())
c["account_id"] = account
c["d1_databases"][0]["database_id"] = database
c["vars"]["ALTA_MODE"] = "prueba" if mode != "produccion" else "produccion"
c["triggers"]["crons"] = {"preparar": [], "prueba": ["* * * * *"], "produccion": ["0 11 * * *"], "pausa": []}[mode]
Path(".wrangler.local.json").write_text(json.dumps(c, indent=2) + "\n")
PY
}
case "${1:-}" in
  prueba)
    KEY="${2:-}"
    [ -f "$KEY" ] || { echo 'Indicá la ruta del JSON privado de ALTA-01.' >&2; exit 1; }
    python3 - "$KEY" <<'PY'
import json,sys
from pathlib import Path
p=Path(sys.argv[1]).resolve()
repo=Path.cwd().parent.parent
if repo==p or repo in p.parents:
    raise SystemExit("La clave debe estar FUERA del repositorio.")
c=json.loads(p.read_text())
assert c.get("type")=="service_account" and c.get("project_id")=="portal-institucional-eet-fa5c7"
assert c.get("client_email")=="alta-01-notificador@portal-institucional-eet-fa5c7.iam.gserviceaccount.com"
assert c.get("private_key","").startswith("-----BEGIN PRIVATE KEY-----")
print("Cuenta de servicio exclusiva validada; clave no mostrada.")
PY
    node --test alta-01.test.mjs store.test.mjs
    w whoami
    if [ -e "$CFG" ]; then
      MODE=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["vars"]["ALTA_MODE"])')
      [ "$MODE" = prueba ] || { echo "La configuración está en producción. No se modificará."; exit 1; }
      ACCOUNT=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["account_id"])')
      DATABASE=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["d1_databases"][0]["database_id"])')
    else
      read -r -p "Account ID de la cuenta institucional Cloudflare: " ACCOUNT
      read -r -p "UUID D1 de eetp495-alta-01: " DATABASE
    fi
    read -r -p "Confirmá cuenta institucional, plan Free y destinatario verificado (SI): " OK
    [ "$OK" = SI ] || exit 1
    generar_config preparar "$ACCOUNT" "$DATABASE"
    w d1 execute eetp495-alta-01 --remote --config "$CFG" --file schema.sql
    w deploy --config "$CFG"
    w secret put GOOGLE_SERVICE_ACCOUNT --config "$CFG" < "$KEY"
    generar_config prueba "$ACCOUNT" "$DATABASE"
    w deploy --config "$CFG"
    echo "Prueba temporal: un solo correo técnico. Revisá Gmail y ejecutá activar al recibirlo."
    ;;

  actualizar)
    [ -f "$CFG" ] || { echo "Falta configuración local." >&2; exit 1; }
    KEY="${2:-}"
    [ -f "$KEY" ] || { echo 'Indicá la ruta del JSON privado de ALTA-01.' >&2; exit 1; }
    python3 - "$KEY" <<'PY'
import json, sys
from pathlib import Path
p=Path(sys.argv[1]).resolve()
assert Path.cwd().parent.parent not in p.parents, "La clave debe estar fuera del repositorio"
c=json.load(open(".wrangler.local.json"))
assert c["name"]=="eetp495-alta-01" and c["vars"]["ALTA_MODE"]=="produccion"
assert c["triggers"]["crons"]==["0 11 * * *"] and not c["workers_dev"] and not c["preview_urls"]
assert c["d1_databases"][0]["database_name"]=="eetp495-alta-01"
print("Configuración actual de producción validada.")
PY
    node --test alta-01.test.mjs store.test.mjs
    w whoami
    node --input-type=module - "$KEY" <<'JS'
import {readFileSync} from "node:fs";
import {obtenerToken,contarPendientes} from "./core.mjs";
const token=await obtenerToken(readFileSync(process.argv[2],"utf8"));
console.log("Firestore: solicitudes PENDIENTES =",await contarPendientes(token));
JS
    ACCOUNT=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["account_id"])')
    DATABASE=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["d1_databases"][0]["database_id"])')
    generar_config produccion "$ACCOUNT" "$DATABASE"
    w deploy --config "$CFG"
    echo "ALTA-02: recordatorio diario consolidado desplegado. No se reenviaron secretos."
    ;;
  activar|pausa|estado)
    [ -f "$CFG" ] || { echo "Falta configuración local." >&2; exit 1; }
    if [ "$1" = estado ]; then
      w d1 execute eetp495-alta-01 --remote --config "$CFG" --json --command "SELECT clave,estado,error,actualizado FROM alta_avisos WHERE clave='test-alta-01-v1' OR clave LIKE 'diario:%' ORDER BY fecha DESC LIMIT 15;"
      exit
    fi
    ACCOUNT=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["account_id"])')
    DATABASE=$(python3 -c 'import json;print(json.load(open(".wrangler.local.json"))["d1_databases"][0]["database_id"])')
    if [ "$1" = activar ]; then
      RESULTADO=$(w d1 execute eetp495-alta-01 --remote --config "$CFG" --command "SELECT estado FROM alta_avisos WHERE clave='test-alta-01-v1';" --json)
      printf '%s\n' "$RESULTADO" | python3 -c 'import json,sys; data=json.load(sys.stdin); assert any(row.get("estado")=="ACEPTADO" for result in data for row in result.get("results",[])), "No hay prueba aceptada por Cloudflare"; print("Prueba aceptada por Cloudflare.")'
      read -r -p "Si estado ACEPTADO y recibiste el correo técnico, escribí RECIBIDO: " OK
      [ "$OK" = RECIBIDO ] || exit 1
      generar_config produccion "$ACCOUNT" "$DATABASE"
    else
      generar_config pausa "$ACCOUNT" "$DATABASE"
    fi
    w deploy --config "$CFG"
    ;;
  *) echo 'Uso: bash configurar.sh prueba /ruta/privada/clave.json | actualizar /ruta/privada/clave.json | activar | estado | pausa'; exit 1;;
esac
