import mysql from "mysql2/promise";
import {readFileSync} from "node:fs";
const {MYSQL_HOST,MYSQL_USER,MYSQL_PASSWORD,MYSQL_DATABASE}=process.env;
if(!MYSQL_HOST||!MYSQL_USER||!MYSQL_PASSWORD||!MYSQL_DATABASE)throw Error("请配置商城现有数据库连接，不要创建新的独立用户库");
const c=await mysql.createConnection({host:MYSQL_HOST,user:MYSQL_USER,password:MYSQL_PASSWORD,database:MYSQL_DATABASE,port:Number(process.env.MYSQL_PORT||3306),multipleStatements:true});
try {
 const [legacy]=await c.execute("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='vpn_users'");
 if(legacy.length)throw Error("目标库存在旧版 vpn_users；必须先显式映射旧账号，不能直接套用共享用户 ID。请阅读 docs/YXSHOP_INTEGRATION.md");
 await c.execute("SELECT id,phone,email,status,permission_type FROM users LIMIT 0");
 await c.execute("SELECT user_id,balance FROM points_wallets LIMIT 0");
 await c.execute("SELECT operation_id,user_id,kind,delta,balance_after,product_id,order_id FROM points_ledger LIMIT 0");
 await c.query(readFileSync(new URL('../sql/002_yxshop_integration.sql',import.meta.url),'utf8'));
 await c.query(readFileSync(new URL('../sql/004_seven_day_trial.sql',import.meta.url),'utf8'));
 await c.query(readFileSync(new URL('../sql/005_plan_display_fields.sql',import.meta.url),'utf8'));
 await c.query(readFileSync(new URL('../sql/007_cash_checkout.sql',import.meta.url),'utf8'));
 await c.query(readFileSync(new URL('../sql/008_local_auth_downloads.sql',import.meta.url),'utf8'));
 console.log("共享用户与只读积分显示、VPN现金业务表已就绪；未重置已有用户或积分余额。");
} finally {await c.end();}
