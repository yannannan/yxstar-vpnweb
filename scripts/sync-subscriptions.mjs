import mysql from "mysql2/promise";
import { nextCarryBytes } from "../lib/rules.ts";
const {MYSQL_HOST,MYSQL_USER,MYSQL_PASSWORD,MYSQL_DATABASE}=process.env;
if(!MYSQL_HOST||!MYSQL_USER||!MYSQL_PASSWORD||!MYSQL_DATABASE)throw new Error("缺少数据库配置");
const pool=mysql.createPool({host:MYSQL_HOST,user:MYSQL_USER,password:MYSQL_PASSWORD,database:MYSQL_DATABASE,port:Number(process.env.MYSQL_PORT||3306),timezone:"Z",dateStrings:true,connectionLimit:3});
const fmt=d=>d.toISOString().slice(0,23).replace("T"," ");
let activated=0,expired=0;
try{
  const [users]=await pool.execute("SELECT DISTINCT user_id FROM vpn_subscriptions WHERE status IN ('queued','active')");
  for(const record of users){
    const c=await pool.getConnection();
    try{
      await c.beginTransaction();
      await c.execute("SELECT id FROM vpn_users WHERE id=? FOR UPDATE",[record.user_id]);
      const [list]=await c.execute("SELECT * FROM vpn_subscriptions WHERE user_id=? AND status IN ('active','queued') ORDER BY id FOR UPDATE",[record.user_id]);
      const active=list.find(x=>x.status==="active");
      let previous=null;
      const now=new Date();
      if(active){
        const end=new Date(active.expires_at.replace(" ","T")+"Z");
        if(end>now && Number(active.used_bytes)<Number(active.base_bytes)+Number(active.inherited_bytes)){
          await c.commit();continue;
        }
        await c.execute("UPDATE vpn_subscriptions SET status='expired' WHERE id=?",[active.id]);
        previous=active;expired++;
      }
      const next=list.find(x=>x.status==="queued");
      if(next){
        const carry=previous?nextCarryBytes({
          base_bytes:Number(previous.base_bytes),inherited_bytes:Number(previous.inherited_bytes),
          used_bytes:Number(previous.used_bytes),can_carry:Number(previous.can_carry)
        },{base_bytes:Number(next.base_bytes),can_carry:Number(next.can_carry)}):0;
        const ends=new Date(now.getTime()+Number(next.duration_days)*86400000);
        await c.execute("UPDATE vpn_subscriptions SET status='active',inherited_bytes=?,starts_at=?,expires_at=? WHERE id=? AND status='queued'",
          [carry,fmt(now),fmt(ends),next.id]);activated++;
      }
      await c.commit();
    }catch(e){await c.rollback();throw e;}finally{c.release();}
  }
  console.log("权益同步完成，过期/用尽："+expired+"，启用："+activated);
}finally{await pool.end();}
