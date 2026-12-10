import { CRON,TEST_ID,obtenerToken,consultarSolicitudes,ejecutarRevision } from "./core.mjs";
export function crearStore(db) {
  const sql = (q,...args)=>{const stmt=db.prepare(q);return args.length?stmt.bind(...args):stmt;};
  const now = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
  return {
    async marca(){return (await sql("SELECT fecha FROM alta_marca WHERE id=1").first())?.fecha;},
    async estado(clave){return (await sql("SELECT estado FROM alta_avisos WHERE clave=?",clave).first())?.estado;},
    async encolarPrueba(evento){await sql("INSERT OR IGNORE INTO alta_avisos(clave,fecha,estado) VALUES(?,?,'PENDIENTE')",evento.clave,evento.fecha).run();},
    async encolarYAvanzar(eventos,hasta){
      // JSON1 evita un statement o un parámetro SQL por estudiante.
      const resultados = await db.batch([
        sql("INSERT INTO alta_avisos(clave,fecha,estado) SELECT json_extract(value,'$.clave'),json_extract(value,'$.fecha'),'PENDIENTE' FROM json_each(?) WHERE 1 ON CONFLICT(clave) DO NOTHING",JSON.stringify(eventos)),
        sql("INSERT INTO alta_marca(id,fecha) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET fecha=excluded.fecha WHERE excluded.fecha>alta_marca.fecha",hasta)
      ]);
      if (!resultados.every(r=>r.success)) throw Error("No se confirmó la cola D1");
    },
    async pendientes(limite){return (await sql("SELECT clave,fecha FROM alta_avisos WHERE estado='PENDIENTE' AND clave<>? ORDER BY fecha,clave LIMIT ?",TEST_ID,limite).all()).results;},
    async reservar(clave){return (await sql("UPDATE alta_avisos SET estado='ENVIANDO',intentos=intentos+1,error=NULL,actualizado="+now+" WHERE clave=? AND estado='PENDIENTE'",clave).run()).meta.changes===1;},
    async confirmar(clave,id){const r=await sql("UPDATE alta_avisos SET estado='ACEPTADO',message_id=?,actualizado="+now+" WHERE clave=? AND estado='ENVIANDO'",id,clave).run();if(r.meta.changes!==1)throw Error("Confirmación D1 no aplicada");},
    async fallar(clave,estado,code){const r=await sql("UPDATE alta_avisos SET estado=?,error=?,actualizado="+now+" WHERE clave=? AND estado='ENVIANDO'",estado,code,clave).run();if(r.meta.changes!==1)throw Error("Estado D1 no aplicado");},
    async resumen(){
      const {results}=await sql("SELECT estado,count(*) AS cantidad FROM alta_avisos WHERE clave<>? GROUP BY estado",TEST_ID).all();
      return {cola:Object.fromEntries(results.map(x=>[x.estado,x.cantidad]))};
    }
  };
}
export default {
  async scheduled(controller,env) {
    const modo=env.ALTA_MODE;
    if ((modo==="produccion"&&controller.cron!==CRON)||(modo==="prueba"&&controller.cron!=="* * * * *")) throw Error("Cron no autorizado");
    if (!env.ALTA_DESDE || !env.GOOGLE_SERVICE_ACCOUNT || !env.DB || !env.EMAIL) throw Error("Configuración ALTA-01 incompleta");
    const hasta=new Date().toISOString();
    let token;
    const consultar=async(desde,fin,limit)=>{
      token ||= await obtenerToken(env.GOOGLE_SERVICE_ACCOUNT);
      return consultarSolicitudes(token,desde,fin,{limit});
    };
    try {
      const resumen=await ejecutarRevision({store:crearStore(env.DB),email:env.EMAIL,consultar,desde:env.ALTA_DESDE,hasta,modo});
      console.log("ALTA-01",JSON.stringify(resumen));
      if(resumen.inciertos||resumen.reintentos||["INCIERTO","ENVIANDO"].includes(resumen.estado)||resumen.cola?.INCIERTO||resumen.cola?.ENVIANDO) throw Error("ALTA-01 requiere revisar estados de envío");
    } catch(error) {
      // No registrar respuestas HTTP, credenciales, tokens ni datos de estudiantes.
      console.error("ALTA-01: ejecución no completada; revisar configuración y D1");
      throw Error("ALTA-01: ejecución no completada");
    }
  },
  fetch(){return new Response("No disponible",{status:404});}
};
