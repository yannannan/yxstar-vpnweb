import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
function load(url,mocks={},env={},globals={}){
  const exports={};
  vm.runInNewContext(ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,Buffer,URL,URLSearchParams,AbortSignal,Request,Response,console,process:{env},...globals,require:name=>name in mocks?mocks[name]:require(name)});
  return exports;
}
const local=name=>new URL('../'+name,import.meta.url);
function fixture(balance=100){
  const sql=new DatabaseSync(':memory:');
  sql.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,phone TEXT,email TEXT,status TEXT,permission_type TEXT);INSERT INTO users VALUES(1,'13800000000','a@example.com','active','10001'),(2,'13900000000','b@example.com','active','10002');
    CREATE TABLE points_wallets(user_id INTEGER PRIMARY KEY,balance INTEGER,created_at TEXT,updated_at TEXT);
    CREATE TABLE points_ledger(operation_id TEXT PRIMARY KEY,user_id INTEGER,kind TEXT,delta INTEGER,balance_after INTEGER,product_id INTEGER,order_id TEXT,created_at TEXT);
    CREATE TABLE vpn_user_profiles(user_id INTEGER PRIMARY KEY,referral_code TEXT,referred_by INTEGER,trial_claimed INTEGER DEFAULT 0);INSERT INTO vpn_user_profiles VALUES(1,'1234567890ABCDEF',NULL,0);
    CREATE TABLE vpn_sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER,expires_at TEXT);
    CREATE TABLE vpn_plans(id INTEGER PRIMARY KEY,price_cents INTEGER,points_price INTEGER,duration_days INTEGER,traffic_bytes INTEGER,can_carry INTEGER,active INTEGER,is_trial INTEGER,name TEXT DEFAULT '测试套餐');INSERT INTO vpn_plans VALUES(1,1900,60,31,1024,0,1,0,'测试套餐');
    CREATE TABLE vpn_orders(id TEXT PRIMARY KEY,user_id INTEGER,plan_id INTEGER,amount_cents INTEGER,status TEXT DEFAULT 'pending',payment_method TEXT DEFAULT 'manual',points_spent INTEGER DEFAULT 0,paid_at TEXT,reviewed_by INTEGER,receipt_reference TEXT,created_at TEXT);
    CREATE TABLE vpn_subscriptions(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER,plan_id INTEGER,order_id TEXT UNIQUE,duration_days INTEGER,base_bytes INTEGER,can_carry INTEGER,status TEXT DEFAULT 'queued',inherited_bytes INTEGER DEFAULT 0,used_bytes INTEGER DEFAULT 0,starts_at TEXT,expires_at TEXT);
    CREATE TABLE vpn_plan_payment_qrs(id INTEGER PRIMARY KEY,plan_id INTEGER,amount_cents INTEGER,type TEXT,image_url TEXT,enabled INTEGER,UNIQUE(plan_id,amount_cents,type));
    INSERT INTO vpn_plan_payment_qrs VALUES(1,1,1900,'wechat','data:image/png;base64,OLD',1);
    CREATE TABLE vpn_cash_order_details(order_id TEXT PRIMARY KEY,plan_name TEXT,duration_days INTEGER,traffic_bytes INTEGER,can_carry INTEGER,wechat_image TEXT,alipay_image TEXT);
    CREATE TABLE IF NOT EXISTS vpn_audit(actor_id INTEGER,action TEXT,target_type TEXT,target_id TEXT);
    CREATE TABLE products(id INTEGER PRIMARY KEY,name TEXT,price REAL,points_amount INTEGER,product_type TEXT,status TEXT,points_channel TEXT,description TEXT,sort_order INTEGER DEFAULT 0);INSERT INTO products VALUES(10,'VPN充值',20,200,'points','active','vpn','',0),(11,'商城充值',50,600,'points','active','mall','',0);
    CREATE TABLE payment_qrs(id INTEGER PRIMARY KEY,product_id INTEGER,amount REAL,type TEXT,status TEXT,image_url TEXT);INSERT INTO payment_qrs VALUES(1,10,20,'wechat','active','data:image/png;base64,aA==');
    CREATE TABLE orders(id TEXT PRIMARY KEY,user_id INTEGER,product_id INTEGER,amount REAL,points_amount INTEGER,status TEXT,points_channel TEXT DEFAULT 'mall',delivery_content TEXT,recharge_json TEXT,created_at TEXT,updated_at TEXT,delivered_at TEXT);
    INSERT INTO orders(id,user_id,product_id,amount,points_amount,status,points_channel) VALUES('VPN-TOPUP',1,10,20,200,'pending','vpn'),('MALL-TOPUP',1,11,50,600,'pending','mall');
    CREATE TABLE yxshop_sso_codes(code_hash TEXT PRIMARY KEY,user_id INTEGER,client_id TEXT,redirect_uri TEXT,code_challenge TEXT,expires_at TEXT,created_at TEXT,consumed_at TEXT);`);
  if(balance!==null)sql.prepare('INSERT INTO points_wallets VALUES(?,?,?,?)').run(1,balance,'now','now');
  const clean=s=>s.replace(/ FOR UPDATE/g,'').replace(/INSERT IGNORE/g,'INSERT OR IGNORE');
  function query(s,a=[]){return sql.prepare(clean(s)).all(...a);}
  function execute(s,a=[]){const result=sql.prepare(clean(s)).run(...a);return {affectedRows:Number(result.changes),insertId:Number(result.lastInsertRowid)};}
  function prepare(s){let a=[],expected;const statement={bind(...values){a=values;return this;},expectChanges(n){expected=n;return this;},async first(){return query(s,a)[0]||null;},async all(){return {results:query(s,a)};},async run(){const r=execute(s,a);if(expected!==undefined&&r.affectedRows!==expected)throw Error('changed');return {meta:{changes:r.affectedRows,last_row_id:r.insertId}};}};return statement;}
  let queue=Promise.resolve();
  async function tx(work){const prev=queue;let release;queue=new Promise(r=>release=r);await prev;sql.exec('BEGIN');try{const r=await work({prepare});sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}finally{release();}}
  const db={rows:async(s,a)=>query(s,a),execute:async(s,a)=>execute(s,a),transaction:tx,utc:d=>d.toISOString().slice(0,23).replace('T',' '),plusDays:(d,n)=>new Date(d.getTime()+n*86400000),sqlDate:v=>v?new Date(v.replace(' ','T')+'Z'):null};
  const http=load(local('lib/http.ts')),rules=load(local('lib/rules.ts'));
  const points=load(local('lib/mall-points.ts'),{'./db':db,'./http':http});
  const subscriptions=load(local('lib/subscriptions.ts'),{'./db':db,'./rules':rules});
  const orders=load(local('lib/orders.ts'),{'./db':db,'./http':http,'./rules':rules,'./subscriptions':subscriptions,'./mall-points':points});
  const runtime={env:{DB:{prepare,transaction:tx}}};
  const auth={requireUser:async()=>({id:1,phone:'13800000000'})};
  const pointsRoute=load(local('app/api/points/route.ts'),{'@/lib/auth':auth,'@/lib/db':db,'@/lib/mall-points':points,'@/lib/http':http},{MALL_ORIGIN:'https://mall.example.com'});
  return {sql,query,execute,db,http,rules,points,orders,runtime,pointsRoute};
}
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
test('VPN显示与商城相同积分，但查询不创建钱包、不赠送或扣减积分',async()=>{
  const f=fixture(250);assert.equal(await f.points.pointsBalance(1),250);assert.equal(f.query('SELECT * FROM points_ledger').length,0);
  const empty=fixture(null);assert.equal(await empty.points.pointsBalance(1),100);assert.equal(empty.query('SELECT * FROM points_wallets').length,0);assert.equal(empty.query('SELECT * FROM points_ledger').length,0);
});
test('旧VPN积分充值POST明确停止，任何请求都不会写积分或商城充值订单',async()=>{
  const f=fixture(),route=load(local('app/api/points/route.ts'),{'@/lib/db':f.db,'@/lib/auth':{requireUser:async()=>({id:1})},'@/lib/mall-points':f.points,'@/lib/http':f.http});
  const response=await route.POST(new Request('https://vpn.example.com/api/points',{method:'POST',headers:{origin:'https://vpn.example.com'},body:'{}'}));assert.equal(response.status,410);assert.equal(await f.points.pointsBalance(1),100);assert.equal(f.query('SELECT * FROM points_ledger').length,0);assert.equal(f.query('SELECT * FROM orders').length,2);
});

test('VPN会话拒绝旧裸用户ID和损坏Cookie，权限读取商城当前状态',async()=>{
  let reads=0;
  const auth=load(local('lib/shared-auth.ts'),{'./db':{rows:async sql=>{reads++;assert.match(sql,/JOIN users/);assert.match(sql,/u.status='active'/);return []; }},'./http':load(local('lib/http.ts'))});
  for(const cookie of ['yx_vpn_session=13800000000','yx_vpn_session=%ZZ'])assert.equal(await auth.sessionUser(new Request('http://vpn',{headers:{cookie}})),null);
  assert.equal(reads,0);
  assert.equal(await auth.sessionUser(new Request('http://vpn',{headers:{cookie:'yx_vpn_session='+'a'.repeat(43)}})),null);
  assert.equal(reads,1);
});


function trialFixture(enabled='true') {
  const f=fixture();
  f.sql.exec("ALTER TABLE vpn_plans ADD COLUMN slug TEXT; INSERT INTO vpn_plans(id,price_cents,points_price,duration_days,traffic_bytes,can_carry,active,is_trial,slug) VALUES(2,0,0,1,1073741824,0,1,1,'trial')");
  const auth={requireUser:async()=>({id:1})};
  const trial=load(local('lib/trial.ts'));
  const route=load(local('app/api/trial/route.ts'),{'@/lib/db':f.db,'@/lib/auth':auth,'@/lib/http':f.http,'@/lib/trial':trial},{ENABLE_FREE_TRIAL:enabled});
  const request=()=>new Request('https://vpn.example.com/api/trial',{method:'POST',headers:{origin:'https://vpn.example.com'}});
  return {...f,auth,route,trial,request};
}
test('7天试用保留服务端总开关，关闭时不验证用户或访问数据库',async()=>{
  const f=trialFixture('false');f.auth.requireUser=async()=>{throw Error('must not read session');};
  assert.equal((await f.route.POST(f.request())).status,503);
  const response=await f.route.GET();assert.equal((await response.json()).enabled,false);
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.equal(f.query('SELECT trial_claimed FROM vpn_user_profiles')[0].trial_claimed,0);
});
test('试用领取从现在起精确7天，记录7天时长并使用配置流量，不扣余额',async()=>{
  const f=trialFixture();f.execute('UPDATE vpn_plans SET traffic_bytes=? WHERE id=2',[2*1073741824]);
  const before=Date.now();assert.equal((await f.route.POST(f.request())).status,200);
  const sub=f.query('SELECT * FROM vpn_subscriptions')[0];
  assert.equal(sub.duration_days,7);assert.equal(sub.base_bytes,2*1073741824);
  assert.equal(new Date(sub.expires_at+'Z')-new Date(sub.starts_at+'Z'),7*86400000);
  assert.ok(new Date(sub.starts_at+'Z').getTime()>=before);
  assert.equal(f.query('SELECT trial_claimed FROM vpn_user_profiles')[0].trial_claimed,1);
  assert.equal(await f.points.pointsBalance(1),100);assert.equal(f.query('SELECT * FROM points_ledger').length,0);
});
test('并发和重复领取7天试用只开通一次',async()=>{
  const f=trialFixture();const r=await Promise.all([f.route.POST(f.request()),f.route.POST(f.request())]);
  assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);assert.equal(f.query('SELECT * FROM vpn_subscriptions').length,1);
});
test('后台关闭试用时GET状态和领取一致，已有订阅不受开关影响',async()=>{
  const f=trialFixture();await f.route.POST(f.request());
  const original=f.query('SELECT * FROM vpn_subscriptions')[0];
  f.execute('UPDATE vpn_plans SET active=0 WHERE id=2');
  assert.equal((await (await f.route.GET()).json()).enabled,false);
  assert.deepEqual(f.query('SELECT * FROM vpn_subscriptions')[0],original);
  const other=trialFixture();other.execute('UPDATE vpn_plans SET active=0 WHERE id=2');
  assert.equal((await other.route.POST(other.request())).status,503);
  assert.equal(other.query('SELECT trial_claimed FROM vpn_user_profiles')[0].trial_claimed,0);
});
test('试用拒绝跨站、未登录和已有订阅，权益写入失败时回滚领取标记',async()=>{
  const f=trialFixture();assert.equal((await f.route.POST(new Request('https://vpn.example.com/api/trial',{method:'POST',headers:{origin:'https://evil.example'}}))).status,403);
  f.auth.requireUser=async()=>{throw new f.http.ApiError(401,'未登录');};assert.equal((await f.route.POST(f.request())).status,401);
  f.auth.requireUser=async()=>({id:1});
  f.sql.exec("INSERT INTO vpn_subscriptions(user_id,plan_id,status,duration_days,base_bytes,can_carry) VALUES(1,1,'queued',31,100,0)");
  assert.equal((await f.route.POST(f.request())).status,409);
  assert.equal(f.query('SELECT trial_claimed FROM vpn_user_profiles')[0].trial_claimed,0);
  const broken=trialFixture();broken.sql.exec("CREATE TRIGGER fail_trial BEFORE INSERT ON vpn_subscriptions BEGIN SELECT RAISE(ABORT,'write failed');END");
  assert.equal((await broken.route.POST(broken.request())).status,500);
  assert.equal(broken.query('SELECT trial_claimed FROM vpn_user_profiles')[0].trial_claimed,0);
  assert.equal(broken.query('SELECT * FROM vpn_subscriptions').length,0);
});
test('试用后台开关只允许管理员并写审计日志，参数不合法不得更新',async()=>{
  const f=trialFixture();f.sql.exec('CREATE TABLE IF NOT EXISTS vpn_audit(actor_id INTEGER,action TEXT,target_type TEXT,target_id TEXT)');
  const auth={requireAdmin:async()=>{throw new f.http.ApiError(403,'需要管理员');}};
  const admin=load(local('app/api/admin/route.ts'),{'@/lib/db':f.db,'@/lib/auth':auth,'@/lib/orders':f.orders,'@/lib/http':f.http});
  const req=enabled=>new Request('https://vpn.example.com/api/admin',{method:'POST',headers:{origin:'https://vpn.example.com','content-type':'application/json'},body:JSON.stringify({action:'toggle-trial',enabled})});
  assert.equal((await admin.POST(req(false))).status,403);assert.equal(f.query('SELECT active FROM vpn_plans WHERE id=2')[0].active,1);
  auth.requireAdmin=async()=>({id:2});assert.equal((await admin.POST(req('false'))).status,400);
  assert.equal((await admin.POST(req(false))).status,200);assert.equal(f.query('SELECT active FROM vpn_plans WHERE id=2')[0].active,0);
  assert.equal(f.query('SELECT * FROM vpn_audit')[0].action,'toggle-trial');
  assert.equal((await admin.POST(req(true))).status,200);assert.equal(f.query('SELECT active FROM vpn_plans WHERE id=2')[0].active,1);
});

const requestId='12345678-1234-4234-8234-123456789abc';
function planManagementFixture() {
 const f=fixture();f.sql.exec("ALTER TABLE vpn_plans ADD COLUMN slug TEXT DEFAULT 'starter';ALTER TABLE vpn_plans ADD COLUMN device_limit INTEGER DEFAULT 2;ALTER TABLE vpn_plans ADD COLUMN description TEXT DEFAULT '';ALTER TABLE vpn_plans ADD COLUMN sort_order INTEGER DEFAULT 0;ALTER TABLE vpn_plans ADD COLUMN original_price_cents INTEGER DEFAULT 0;ALTER TABLE vpn_plans ADD COLUMN is_recommended INTEGER DEFAULT 0;");
 const rules=load(local('lib/vpn-plans.ts'));const route=load(local('app/api/admin/vpn-plans/route.ts'),{'@/lib/db':f.db,'@/lib/auth':{requireAdmin:async()=>({id:2,phone:'13900000000'})},'@/lib/http':f.http,'@/lib/vpn-plans':rules});
 const body={action:'save',id:1,name:'现金周付',slug:'starter',priceCents:198,originalPriceCents:0,durationDays:7,trafficGiB:15,deviceLimit:0,sortOrder:1,description:'现金套餐',canCarry:true,active:true,recommended:false};
 const post=b=>route.POST(new Request('https://vpn/api/admin/vpn-plans',{method:'POST',headers:{origin:'https://vpn'},body:JSON.stringify(b)}));
 const adminPlans=async()=> (await (await route.GET(new Request('https://vpn/api/admin/vpn-plans'))).json()).plans;
 const publicRoute=load(local('app/api/plans/route.ts'),{'@/lib/db':f.db,'@/lib/http':f.http,'@/lib/plans':load(local('lib/plans.ts'))});
 const publicPlans=async()=> (await (await publicRoute.GET()).json()).plans;
 return {...f,post,body,adminPlans,publicPlans};
}
test('VPN自身后台可以独立编辑现金套餐，拒绝积分价且不改商城积分',async()=>{
 const f=planManagementFixture(), {post,body}=f;
 assert.equal((await f.adminPlans())[0].payment_methods,1);
 assert.equal((await post({...body,pointsPrice:60})).status,400);assert.equal((await post(body)).status,200);assert.equal(f.query('SELECT price_cents FROM vpn_plans')[0].price_cents,198);assert.equal(f.query('SELECT device_limit FROM vpn_plans')[0].device_limit,0);assert.equal(await f.points.pointsBalance(1),100);assert.equal(f.query('SELECT * FROM points_ledger').length,0);
 assert.equal((await f.adminPlans())[0].payment_methods,0);
 f.execute("INSERT INTO vpn_plan_payment_qrs VALUES(2,1,198,'wechat','test-image',1),(3,1,198,'alipay','test-image',0)");
 assert.equal((await f.adminPlans())[0].payment_methods,1);
});

test('后台新增套餐后可调整展示顺序，前台只按该顺序展示已上架正式套餐', async () => {
  const f = planManagementFixture();
  const created = await f.post({ ...f.body, id: 0, slug: 'monthly', name: '新月付', active: false, sortOrder: 10 });
  assert.equal(created.status, 200);
  const { id } = await created.json();
  f.execute("INSERT INTO vpn_plans(id,slug,name,active,is_trial,sort_order) VALUES(99,'trial','试用',1,1,-1)");
  assert.deepEqual((await f.publicPlans()).map(plan => plan.id), [1]);
  assert.equal((await f.post({ action: 'reorder', before: [1, id], after: [id, 99] })).status, 400);
  assert.equal((await f.post({ action: 'reorder', before: [1, id], after: [id, id] })).status, 400);
  assert.equal((await f.post({ action: 'reorder', before: [1, id], after: [id, 1] })).status, 200);
  assert.equal((await f.post({ action: 'reorder', before: [1, id], after: [id, 1] })).status, 409);
  assert.deepEqual((await f.adminPlans()).map(plan => plan.id), [id, 1]);
  assert.deepEqual((await f.publicPlans()).map(plan => plan.id), [1]);
  assert.equal((await f.post({ action: 'status', id, active: true })).status, 200);
  assert.deepEqual((await f.publicPlans()).map(plan => plan.id), [id, 1]);
  assert.equal(f.query('SELECT sort_order FROM vpn_plans WHERE id=99')[0].sort_order, -1);
});

test('无历史的套餐连同收款码一起删除，已有订单或权益时只能下架，审计失败回滚', async () => {
  const f = planManagementFixture();
  f.execute("INSERT INTO vpn_plans(id,slug,name,active,is_trial) VALUES(2,'old-plan','旧套餐',1,0),(3,'used-plan','已有权益',1,0),(99,'trial','试用',1,1)");
  f.execute("INSERT INTO vpn_orders(id,user_id,plan_id,amount_cents,status) VALUES('historical',1,2,100,'rejected')");
  f.execute("INSERT INTO vpn_subscriptions(user_id,plan_id,status) VALUES(1,3,'active')");
  const deletePlan = id => f.post({ action: 'delete', id });
  assert.deepEqual((await f.adminPlans()).map(plan => plan.has_history), [0, 1, 1]);
  assert.equal((await deletePlan(2)).status, 409);
  assert.equal((await deletePlan(3)).status, 409);
  assert.equal((await deletePlan(99)).status, 404);
  assert.equal((await f.post({ action: 'status', id: 2, active: false })).status, 200);
  assert.equal(f.query('SELECT plan_id FROM vpn_orders WHERE id=?', ['historical'])[0].plan_id, 2);
  f.sql.exec("CREATE TRIGGER fail_plan_audit BEFORE INSERT ON vpn_audit WHEN NEW.action='vpn.plan.delete' BEGIN SELECT RAISE(ABORT,'audit failed'); END");
  assert.equal((await deletePlan(1)).status, 503);
  assert.equal(f.query('SELECT * FROM vpn_plan_payment_qrs WHERE plan_id=1').length, 1);
  assert.equal(f.query('SELECT * FROM vpn_plans WHERE id=1').length, 1);
  f.sql.exec('DROP TRIGGER fail_plan_audit');
  assert.equal((await deletePlan(1)).status, 200);
  assert.equal(f.query('SELECT * FROM vpn_plan_payment_qrs WHERE plan_id=1').length, 0);
  assert.equal(f.query('SELECT COUNT(*) AS n FROM vpn_audit WHERE action=?', ['vpn.plan.delete'])[0].n, 1);
  assert.deepEqual((await f.publicPlans()).map(plan => plan.id), [3]);
});
test('现金订单按用户与任务幂等，保存价格权益收款码快照；价格变更不影响原订单',async()=>{
 const f=fixture(321);const [id,again]=await Promise.all([f.orders.createOrder(1,1,requestId,1900),f.orders.createOrder(1,1,requestId,1900)]);assert.equal(id,again);assert.equal(f.query('SELECT * FROM vpn_orders').length,1);
 f.execute('UPDATE vpn_plans SET price_cents=8800,duration_days=999,traffic_bytes=99999,can_carry=1');f.execute("UPDATE vpn_plan_payment_qrs SET image_url='NEW',enabled=0");
 assert.equal(await f.orders.createOrder(1,1,requestId,1900),id);
 const detail=f.query('SELECT * FROM vpn_cash_order_details')[0];assert.equal(detail.duration_days,31);assert.equal(detail.wechat_image,'data:image/png;base64,OLD');
 await f.orders.approveOrder(2,id,'RECEIPT-1');const sub=f.query('SELECT * FROM vpn_subscriptions')[0];assert.equal(sub.duration_days,31);assert.equal(sub.base_bytes,1024);assert.equal(sub.can_carry,0);
 assert.equal(await f.points.pointsBalance(1),321);assert.equal(f.query('SELECT * FROM points_ledger').length,0);assert.equal(f.query('SELECT * FROM orders').length,2);
 await assert.rejects(f.orders.approveOrder(2,id,'RECEIPT-1'));assert.equal(f.query('SELECT * FROM vpn_subscriptions').length,1);
});
test('未配置收款、过期价格、跨用户任务及开通失败均不造成错误订单或积分变化',async()=>{
 const f=fixture();await assert.rejects(f.orders.createOrder(1,1,requestId,1));f.execute('UPDATE vpn_plan_payment_qrs SET enabled=0');await assert.rejects(f.orders.createOrder(1,1,requestId,1900));assert.equal(f.query('SELECT * FROM vpn_orders').length,0);
 f.execute('UPDATE vpn_plan_payment_qrs SET enabled=1');await f.orders.createOrder(1,1,requestId,1900);
 f.sql.exec("INSERT INTO vpn_user_profiles VALUES(2,'OTHER',NULL,0)");await assert.rejects(f.orders.createOrder(2,1,requestId,1900));
 f.sql.exec("CREATE TRIGGER fail_cash_sub BEFORE INSERT ON vpn_subscriptions BEGIN SELECT RAISE(ABORT,'snapshot write failed');END");await assert.rejects(f.orders.approveOrder(2,requestId,'REF'));assert.equal(f.query('SELECT status FROM vpn_orders')[0].status,'pending');assert.equal(f.query('SELECT * FROM vpn_audit').length,0);assert.equal(await f.points.pointsBalance(1),100);
});
test('现金收银台仅允许订单本人读取，积分购买即使遗留价格非零也拒绝',async()=>{
 const f=fixture();await f.orders.createOrder(1,1,requestId,1900);const auth={requireUser:async()=>({id:1})};const route=load(local('app/api/orders/route.ts'),{'@/lib/db':f.db,'@/lib/auth':auth,'@/lib/orders':f.orders,'@/lib/http':f.http});
 const response=await route.GET(new Request('https://vpn/api/orders?orderId='+requestId)),data=await response.json();assert.equal(response.status,200);assert.equal(data.order.amount_cents,1900);assert.equal(data.qrs[0].image_url,'data:image/png;base64,OLD');assert.ok(!('wechat_image' in data.order));
 auth.requireUser=async()=>({id:2});assert.equal((await route.GET(new Request('https://vpn/api/orders?orderId='+requestId))).status,404);
 const declined=await route.POST(new Request('https://vpn/api/orders',{method:'POST',headers:{origin:'https://vpn','content-type':'application/json'},body:JSON.stringify({planId:1,paymentMethod:'points',expectedPoints:60,requestId})}));assert.equal(declined.status,410);assert.equal(await f.points.pointsBalance(1),100);
});
