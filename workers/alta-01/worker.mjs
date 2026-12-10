import {CRON,obtenerToken,contarPendientes,ejecutarRevision} from "./core.mjs";
export function crearStore(db){
  const sql=(q,...args)=>{const stmt=db.prepare(q);return args.length?stmt.bind(...args):stmt;};
  const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
  return {
    async estado(clave){return (await sql("SELECT estado FROM alta_avisos WHERE clave=?",clave).first())?.estado;},
    async encolar({clave,fecha}){await sql("INSERT INTO alta_avisos(clave,fecha,estado) VALUES(?,?,'PENDIENTE') ON CONFLICT(clave) DO NOTHING",clave,fecha).run();},
    async reservar(clave){return (await sql("UPDATE alta_avisos SET estado='ENVIANDO',intentos=intentos+1,error=NULL,actualizado="+now+" WHERE clave=? AND estado='PENDIENTE'",clave).run()).meta.changes===1;},
    async confirmar(clave,id){const r=await sql("UPDATE alta_avisos SET estado='ACEPTADO',message_id=?,actualizado="+now+" WHERE clave=? AND estado='ENVIANDO'",id,clave).run();if(r.meta.changes!==1)throw Error("Confirmación D1 no aplicada");},
    async fallar(clave,estado,code){const r=await sql("UPDATE alta_avisos SET estado=?,error=?,actualizado="+now+" WHERE clave=? AND estado='ENVIANDO'",estado,code,clave).run();if(r.meta.changes!==1)throw Error("Estado D1 no aplicado");}
  };
}
export default {
  async scheduled(controller,env){
    const modo=env.ALTA_MODE;
    if(!["produccion","prueba"].includes(modo)||controller.cron!==(modo==="produccion"?CRON:"* * * * *"))throw Error("Cron no autorizado");
    if(!env.GOOGLE_SERVICE_ACCOUNT||!env.DB||!env.EMAIL)throw Error("Configuración ALTA incompleta");
    try{
      const contar=async()=>contarPendientes(await obtenerToken(env.GOOGLE_SERVICE_ACCOUNT));
      const resumen=await ejecutarRevision({store:crearStore(env.DB),email:env.EMAIL,contar,modo});
      console.log("ALTA-02",JSON.stringify(resumen));
      if(resumen.inciertos||resumen.reintentos||["INCIERTO","ENVIANDO"].includes(resumen.estado))throw Error("Revisar estados de envío");
    }catch(error){console.error("ALTA-02: ejecución no completada; revisar configuración y D1");throw Error("ALTA-02: ejecución no completada");}
  },
  fetch(){return new Response("No disponible",{status:404});}
};
