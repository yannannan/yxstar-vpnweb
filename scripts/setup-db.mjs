import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
const {MYSQL_HOST,MYSQL_USER,MYSQL_PASSWORD,MYSQL_DATABASE}=process.env;
if(!MYSQL_HOST||!MYSQL_USER||!MYSQL_PASSWORD||!MYSQL_DATABASE)throw new Error("请先创建 .env.local 并设置 MYSQL_* 变量");
if(MYSQL_DATABASE==="yxshop")throw new Error("禁止误用现有 yxshop 生产数据库。请使用独立数据库 yxstar_vpn。");
const connection=await mysql.createConnection({
  host:MYSQL_HOST,port:Number(process.env.MYSQL_PORT||3306),
  user:MYSQL_USER,password:MYSQL_PASSWORD,database:MYSQL_DATABASE,
  multipleStatements:true,timezone:"Z",charset:"utf8mb4"
});
try{
  await connection.query(readFileSync(new URL("../sql/001_init.sql",import.meta.url),"utf8"));
  console.log("数据库结构初始化完成；演示套餐、限流表及默认关闭的试用计划已写入。");
}finally{await connection.end();}
