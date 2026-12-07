import mysql from "mysql2/promise";
import { scryptSync, randomBytes } from "node:crypto";
const {MYSQL_HOST,MYSQL_USER,MYSQL_PASSWORD,MYSQL_DATABASE,VPN_ADMIN_EMAIL,VPN_ADMIN_PASSWORD}=process.env;
const email=(VPN_ADMIN_EMAIL||"").trim().toLowerCase(),password=VPN_ADMIN_PASSWORD||"";
if(!MYSQL_HOST||!MYSQL_USER||!MYSQL_PASSWORD||!MYSQL_DATABASE)throw new Error("数据库环境变量未配置");
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<14||password.length>128)throw new Error("需传入 VPN_ADMIN_EMAIL 与至少14位管理员密码");
const salt=randomBytes(16).toString("hex");
const hash="scrypt:"+salt+":"+scryptSync(password,salt,64).toString("hex");
const code=randomBytes(8).toString("hex").toUpperCase();
const connection=await mysql.createConnection({host:MYSQL_HOST,user:MYSQL_USER,password:MYSQL_PASSWORD,database:MYSQL_DATABASE,port:Number(process.env.MYSQL_PORT||3306)});
try{
  await connection.execute("INSERT INTO vpn_users(email,password_hash,referral_code,role) VALUES(?,?,?,'admin')",[email,hash,code]);
  console.log("管理员创建成功："+email+"。请清除终端中的临时环境变量。");
}catch(error){
  if(error.code==="ER_DUP_ENTRY")throw new Error("该邮箱已存在；不会自动提升已有账号权限或重置密码");
  throw error;
}finally{await connection.end();}
