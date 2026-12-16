// Compatibility alias: this script only checks an existing mall administrator.
import mysql from "mysql2/promise";
const phone=process.env.VPN_ADMIN_PHONE||'';
if(!/^1\d{10}$/.test(phone))throw Error("请提供已有商城超级管理员手机号 VPN_ADMIN_PHONE；本脚本不创建或提权账号");
const c=await mysql.createConnection({host:process.env.MYSQL_HOST,user:process.env.MYSQL_USER,password:process.env.MYSQL_PASSWORD,database:process.env.MYSQL_DATABASE,port:Number(process.env.MYSQL_PORT||3306)});
try{const [users]=await c.execute("SELECT id FROM users WHERE phone=? AND status='active' AND permission_type='10002'",[phone]);if(!users.length)throw Error('该账户不是商城超级管理员，请在商城维护权限');console.log('商城管理员已就绪，可在VPN本站使用短信登录进入后台。');}finally{await c.end();}
