CREATE TABLE IF NOT EXISTS alta_marca (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  fecha TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS alta_avisos (
  clave TEXT PRIMARY KEY NOT NULL,
  fecha TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('PENDIENTE','ENVIANDO','ACEPTADO','INCIERTO')),
  intentos INTEGER NOT NULL DEFAULT 0,
  message_id TEXT,
  error TEXT,
  actualizado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS alta_avisos_estado_fecha ON alta_avisos(estado,fecha);
