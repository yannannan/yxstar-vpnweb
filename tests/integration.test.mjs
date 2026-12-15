import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url),mall=process.env.YXSHOP_SOURCE_PATH?pathToFileURL(process.env.YXSHOP_SOURCE_PATH.replace(/[\\/]?$/, '/')):new URL('../../yxshop/yxshopdev/',import.meta.url);
const hasMall=existsSync(new URL('lib/points-service.ts',mall));
function load(url,mocks={},env={},globals={}){
  const exports={};
  vm.runInNewContext(ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,Buffer,URL,URLSearchParams,AbortSignal,Request,Response,console,process:{env},...globals,require:name=>name in mocks?mocks[name]:require(name)});
  return exports;
}
const local=name=>new URL('../'+name,import.meta.url),mallFile=name=>new URL(name,mall);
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
  const mallPoints=hasMall?load(mallFile('lib/points-service.ts'),{'@/db/mysql-runtime':runtime,'@/db/setup':{},'./points':load(mallFile('lib/points.ts'))}):null;
  const auth={requireUser:async()=>({id:1,phone:'13800000000'})};
  const pointsRoute=load(local('app/api/points/route.ts'),{'@/lib/auth':auth,'@/lib/db':db,'@/lib/mall-points':points,'@/lib/http':http},{MALL_ORIGIN:'https://mall.example.com'});
  return {sql,query,execute,db,http,rules,points,orders,mallPoints,runtime,pointsRoute};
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

test('独立域名单点登录校验回调白名单、PKCE、有效期和一次性消费',{skip:!hasMall},async()=>{
  const f=fixture(),crypto=await import(new URL('lib/sso-crypto.mjs',mall));
  const env={SSO_VPN_CLIENT_ID:'yxstar-vpn',SSO_VPN_CLIENT_SECRET:'test-secret-'.repeat(4),SSO_VPN_REDIRECT_URI:'https://vpn.example.com/api/auth/sso/callback'};
  const service=load(mallFile('lib/sso-service.ts'),{'@/db/mysql-runtime':f.runtime,'@/db/setup':{getVerifiedSessionPhone:()=> '13800000000'},'./sso-crypto.mjs':crypto},env);
  const verifier=crypto.randomToken(),state=crypto.randomToken(),params=new URLSearchParams({client_id:'yxstar-vpn',redirect_uri:env.SSO_VPN_REDIRECT_URI,state,code_challenge:crypto.challenge(verifier),code_challenge_method:'S256'});
  const target=new URL(await service.authorizeVpn(new Request('https://mall.example.com/sso/authorize?'+params)));assert.equal(target.origin,'https://vpn.example.com');assert.equal(target.searchParams.get('state'),state);
  const exchange=(v=verifier)=>service.exchangeVpn(new Request('https://mall.example.com/api/sso/token',{method:'POST',headers:{'Content-Type':'application/json','x-sso-client-secret':env.SSO_VPN_CLIENT_SECRET},body:JSON.stringify({client_id:'yxstar-vpn',redirect_uri:env.SSO_VPN_REDIRECT_URI,code:target.searchParams.get('code'),code_verifier:v})}));
  assert.equal((await exchange(crypto.randomToken())).status,400);assert.equal((await exchange()).status,200);assert.equal((await exchange()).status,400);
  params.set('redirect_uri','https://attacker.example.com/callback');await assert.rejects(service.authorizeVpn(new Request('https://mall.example.com/sso/authorize?'+params)));
});

test('VPN会话拒绝旧裸用户ID和损坏Cookie，权限读取商城当前状态',async()=>{
  let reads=0;
  const auth=load(local('lib/shared-auth.ts'),{'./db':{rows:async sql=>{reads++;assert.match(sql,/JOIN users/);assert.match(sql,/u.status='active'/);return []; }},'./http':load(local('lib/http.ts'))});
  for(const cookie of ['yx_vpn_session=13800000000','yx_vpn_session=%ZZ'])assert.equal(await auth.sessionUser(new Request('http://vpn',{headers:{cookie}})),null);
  assert.equal(reads,0);
  assert.equal(await auth.sessionUser(new Request('http://vpn',{headers:{cookie:'yx_vpn_session='+'a'.repeat(43)}})),null);
  assert.equal(reads,1);
});

test('VPN回调状态不匹配时不交换授权码、不建立登录态，并清除临时Cookie',async()=>{
  const next=require('next/server');let fetched=0;
  const route=load(local('app/api/auth/sso/callback/route.ts'),{'@/lib/sso':{ssoConfig:()=>({app:'https://vpn.example.com'}),equal:(a,b)=>a===b},'@/lib/auth':{issueSession:()=>{throw Error('must not issue session');}},'@/lib/db':{}},{},{fetch:()=>{fetched++;throw Error('must not exchange');}});
  const request=new next.NextRequest('https://vpn.example.com/api/auth/sso/callback?code='+'a'.repeat(43)+'&state=wrong',{headers:{cookie:'vpn_sso_flow='+encodeURIComponent(JSON.stringify({state:'right',verifier:'a'.repeat(43)}))}});
  const response=await route.GET(request);assert.match(response.headers.get('location'),/\/login\?error=sso$/);assert.equal(fetched,0);assert.match(response.headers.get('set-cookie'),/Max-Age=0/);
});

test('SSO过期授权码、错误客户端密钥和已停用用户均不发放身份',{skip:!hasMall},async()=>{
  const f=fixture(),crypto=await import(new URL('lib/sso-crypto.mjs',mall));
  const env={SSO_VPN_CLIENT_ID:'yxstar-vpn',SSO_VPN_CLIENT_SECRET:'test-secret-'.repeat(4),SSO_VPN_REDIRECT_URI:'https://vpn.example.com/api/auth/sso/callback'};
  const service=load(mallFile('lib/sso-service.ts'),{'@/db/mysql-runtime':f.runtime,'@/db/setup':{getVerifiedSessionPhone:()=> '13800000000'},'./sso-crypto.mjs':crypto},env);
  const code=crypto.randomToken(),verifier=crypto.randomToken();
  f.execute('INSERT INTO yxshop_sso_codes VALUES(?,?,?,?,?,?,?,NULL)',[crypto.digest(code),1,'yxstar-vpn',env.SSO_VPN_REDIRECT_URI,crypto.challenge(verifier),'2000-01-01T00:00:00Z','now']);
  const req=secret=>new Request('https://mall/api/sso/token',{method:'POST',headers:{'content-type':'application/json','x-sso-client-secret':secret},body:JSON.stringify({client_id:'yxstar-vpn',redirect_uri:env.SSO_VPN_REDIRECT_URI,code,code_verifier:verifier})});
  assert.equal((await service.exchangeVpn(req('wrong'))).status,401);
  assert.equal((await service.exchangeVpn(req(env.SSO_VPN_CLIENT_SECRET))).status,400);
  f.execute('UPDATE yxshop_sso_codes SET expires_at=?',[new Date(Date.now()+90000).toISOString()]);f.execute("UPDATE users SET status='disabled' WHERE id=1");
  assert.equal((await service.exchangeVpn(req(env.SSO_VPN_CLIENT_SECRET))).status,400);
});

test('从VPN发起、商城授权、回调到VPN后识别同一用户，退出后会话失效',{skip:!hasMall},async()=>{
  const f=fixture(),next=require('next/server'),crypto=await import(new URL('lib/sso-crypto.mjs',mall));
  f.sql.function('UTC_TIMESTAMP',_precision=>new Date().toISOString().slice(0,23).replace('T',' '));
  const secret='local-integration-'.repeat(3),env={APP_ORIGIN:'https://vpn.example.com',MALL_ORIGIN:'https://mall.example.com',MALL_SSO_CLIENT_SECRET:secret};
  const service=load(mallFile('lib/sso-service.ts'),{'@/db/mysql-runtime':f.runtime,'@/db/setup':{getVerifiedSessionPhone:()=> '13800000000'},'./sso-crypto.mjs':crypto},{SSO_VPN_CLIENT_SECRET:secret,SSO_VPN_REDIRECT_URI:env.APP_ORIGIN+'/api/auth/sso/callback'});
  const sso=load(local('lib/sso.ts'),{},env),auth=load(local('lib/shared-auth.ts'),{'./db':f.db,'./http':f.http},env);
  const start=load(local('app/api/auth/sso/start/route.ts'),{'@/lib/sso':sso},env);
  const started=await start.GET(new Request(env.APP_ORIGIN+'/api/auth/sso/start'));
  const callbackUrl=await service.authorizeVpn(new Request(started.headers.get('location')));
  const callback=load(local('app/api/auth/sso/callback/route.ts'),{'@/lib/sso':sso,'@/lib/auth':auth,'@/lib/db':f.db},env,{fetch:async(url,options)=>{assert.equal(url,env.MALL_ORIGIN+'/api/sso/token');return service.exchangeVpn(new Request(url,options));}});
  const returned=await callback.GET(new next.NextRequest(callbackUrl,{headers:{cookie:'vpn_sso_flow='+encodeURIComponent(started.cookies.get('vpn_sso_flow').value)}}));
  assert.equal(returned.headers.get('location'),env.APP_ORIGIN+'/dashboard');
  const token=returned.cookies.get('yx_vpn_session').value,request=new Request(env.APP_ORIGIN+'/dashboard',{headers:{cookie:'yx_vpn_session='+token}});
  assert.equal((await auth.requireUser(request)).id,1);
  await auth.dropSession(new next.NextResponse(),request);await assert.rejects(auth.requireUser(request));
});

test('商城生产短信失败不得回退演示码供单点登录使用',{skip:!hasMall},async()=>{
  let saved=false;
  const route=load(mallFile('app/api/auth/send-code/route.ts'),{'@/db/mysql-runtime':{env:{DB:{prepare(){return{bind(){return this;},async first(){return null;},async run(){saved=true;}};}}}},'../../../../db/setup':{ensureDatabase:async()=>{}}},{NODE_ENV:'production'},{fetch:async()=>{throw Error('offline SMS');},console:{error(){},warn(){}}});
  const response=await route.POST(new Request('https://mall/api/auth/send-code',{method:'POST',body:JSON.stringify({phone:'13800000000'})}));
  assert.equal(response.status,503);assert.equal(saved,false);assert.equal((await response.json()).demoCode,undefined);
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
test('VPN自身后台可以独立编辑现金套餐，拒绝积分价且不改商城积分',async()=>{
 const f=fixture();f.sql.exec("ALTER TABLE vpn_plans ADD COLUMN slug TEXT DEFAULT 'starter';ALTER TABLE vpn_plans ADD COLUMN device_limit INTEGER DEFAULT 2;ALTER TABLE vpn_plans ADD COLUMN description TEXT DEFAULT '';ALTER TABLE vpn_plans ADD COLUMN sort_order INTEGER DEFAULT 0;ALTER TABLE vpn_plans ADD COLUMN original_price_cents INTEGER DEFAULT 0;ALTER TABLE vpn_plans ADD COLUMN is_recommended INTEGER DEFAULT 0;");
 const rules=load(local('lib/vpn-plans.ts'));const route=load(local('app/api/admin/vpn-plans/route.ts'),{'@/lib/db':f.db,'@/lib/auth':{requireAdmin:async()=>({id:2,phone:'13900000000'})},'@/lib/http':f.http,'@/lib/vpn-plans':rules});
 const body={action:'save',id:1,name:'现金周付',slug:'starter',priceCents:198,originalPriceCents:0,durationDays:7,trafficGiB:15,deviceLimit:0,sortOrder:1,description:'现金套餐',canCarry:true,active:true,recommended:false};
 const post=b=>route.POST(new Request('https://vpn/api/admin/vpn-plans',{method:'POST',headers:{origin:'https://vpn'},body:JSON.stringify(b)}));
 assert.equal((await post({...body,pointsPrice:60})).status,400);assert.equal((await post(body)).status,200);assert.equal(f.query('SELECT price_cents FROM vpn_plans')[0].price_cents,198);assert.equal(f.query('SELECT device_limit FROM vpn_plans')[0].device_limit,0);assert.equal(await f.points.pointsBalance(1),100);assert.equal(f.query('SELECT * FROM points_ledger').length,0);
 assert.equal((await route.GET(new Request('https://vpn/api/admin/vpn-plans'))).status,200);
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
