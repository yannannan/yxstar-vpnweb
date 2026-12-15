import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
const require=createRequire(import.meta.url),file=new URL('../lib/vpn-cash-config.ts',import.meta.url);
const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Buffer,require});
const {parsePaymentDrafts,readPaymentConfig,savePaymentConfig}=exports;
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aexoAAAAASUVORK5CYII=';
const draft=[{type:'wechat',enabled:true,imageUrl:image},{type:'alipay',enabled:false,imageUrl:''}];
function fixture(){const db=new DatabaseSync(':memory:');db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,phone TEXT,status TEXT,permission_type TEXT);INSERT INTO users VALUES(1,'admin','active','10002');
 CREATE TABLE vpn_plans(id INTEGER PRIMARY KEY,name TEXT,price_cents INTEGER,is_trial INTEGER);INSERT INTO vpn_plans VALUES(1,'周付',198,0),(2,'试用',0,1);
 CREATE TABLE vpn_plan_payment_qrs(id INTEGER PRIMARY KEY,plan_id INTEGER,amount_cents INTEGER,type TEXT,image_url TEXT,enabled INTEGER,UNIQUE(plan_id,amount_cents,type));
 CREATE TABLE vpn_audit(actor_id INTEGER,action TEXT,target_type TEXT,target_id TEXT);
 CREATE TABLE points_wallets(user_id INTEGER,balance INTEGER);INSERT INTO points_wallets VALUES(1,777);
 CREATE TABLE points_ledger(operation_id TEXT);`);
 const store={all:async(s,a=[])=>db.prepare(s.replaceAll(' FOR UPDATE','')).all(...a),run:async(s,a=[])=>db.prepare(s).run(...a)};
 const save=async(body,phone='admin')=>{db.exec('BEGIN');try{const id=await savePaymentConfig(store,phone,body);db.exec('COMMIT');return id;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {db,store,save};}
test('人民币收款码校验格式、图片内容及启用条件，拒绝伪造或重复支付方式',()=>{
 assert.equal(parsePaymentDrafts(draft).length,2);
 for(const value of [[],[draft[0],draft[0]],[{...draft[0],imageUrl:'https://example.com/a.png'},draft[1]],[{...draft[0],imageUrl:'data:image/png;base64,aA=='},draft[1]],[{...draft[0],imageUrl:'',enabled:true},draft[1]],[{...draft[0],enabled:'true'},draft[1]]])assert.throws(()=>parsePaymentDrafts(value));
});
test('收款配置按套餐当前金额保存并审计，改价保留旧金额配置，全程不写积分',async()=>{
 const f=fixture();try{const body={planId:1,amountCents:198,paymentQrs:draft};assert.equal(await f.save(body),1);
 const read=await readPaymentConfig(f.store,1);assert.equal(read.qrs.length,2);assert.equal(read.qrs.find(q=>q.type==='wechat').image_url,image);
 await assert.rejects(f.save({...body,amountCents:298}),{status:409});await assert.rejects(f.save(body,'other'),{status:403});await assert.rejects(f.save({...body,planId:2}),{status:404});
 f.db.exec('UPDATE vpn_plans SET price_cents=298 WHERE id=1');assert.equal((await readPaymentConfig(f.store,1)).qrs.length,0);await f.save({...body,amountCents:298});assert.equal(f.db.prepare('SELECT COUNT(*) n FROM vpn_plan_payment_qrs').get().n,4);
 assert.equal(f.db.prepare('SELECT balance FROM points_wallets').get().balance,777);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM points_ledger').get().n,0);
 }finally{f.db.close();}
});
test('收款配置或审计失败整体回滚；两项目采用相同收款校验',async()=>{
 const f=fixture();try{f.db.exec("CREATE TRIGGER no_audit BEFORE INSERT ON vpn_audit BEGIN SELECT RAISE(ABORT,'audit unavailable');END");await assert.rejects(f.save({planId:1,amountCents:198,paymentQrs:draft}));assert.equal(f.db.prepare('SELECT COUNT(*) n FROM vpn_plan_payment_qrs').get().n,0);
 const copy=new URL('../../yxshop/yxshopdev/lib/vpn-cash-config.ts',import.meta.url);if(existsSync(copy))assert.equal(readFileSync(copy,'utf8').replaceAll('\r\n','\n'),readFileSync(file,'utf8').replaceAll('\r\n','\n'));
 }finally{f.db.close();}
});
