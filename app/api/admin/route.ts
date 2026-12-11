import { NextResponse } from "next/server";
import { rows, execute } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { approveOrder, rejectOrder } from "@/lib/orders";
import { ApiError,input,sameOrigin,str,respondError,privateHeaders } from "@/lib/http";
export const runtime="nodejs";
export async function GET(req:Request){
  try{
    await requireAdmin(req);
    const [orders,plans,nodes,summary]=await Promise.all([
      rows("SELECT o.id,o.amount_cents,o.status,o.created_at,o.receipt_reference,p.name AS plan_name,u.email,u.phone FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 100"),
      rows("SELECT id,slug,name,price_cents,points_price,duration_days,traffic_bytes,device_limit,can_carry,active,is_trial,description FROM vpn_plans ORDER BY sort_order,id"),
      rows("SELECT id,name,country,server,port,protocol,enabled FROM vpn_nodes ORDER BY sort_order,id"),
      rows<{users:string;paid:string;pending:string}>("SELECT (SELECT COUNT(*) FROM vpn_user_profiles) AS users,(SELECT COUNT(*) FROM vpn_orders WHERE status='paid') AS paid,(SELECT COUNT(*) FROM vpn_orders WHERE status='pending') AS pending")
    ]);
    return NextResponse.json({orders,plans,nodes,summary:summary[0],trial:{serviceEnabled:process.env.ENABLE_FREE_TRIAL==="true"}},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
export async function POST(req:Request){
  try{
    sameOrigin(req);
    const admin=await requireAdmin(req);
    const b=await input(req), action=str(b.action,60);
    if(action==="approve-order"){
      const id=str(b.orderId,36), reference=str(b.reference,100);
      if(!/^[a-f0-9-]{36}$/.test(id)||!reference)throw new ApiError(400,"必须填写订单ID与核验凭据");
      await approveOrder(admin.id,id,reference);
    }else if(action==="reject-order"){
      const id=str(b.orderId,36);
      if(!/^[a-f0-9-]{36}$/.test(id))throw new ApiError(400,"订单格式错误");
      await rejectOrder(admin.id,id);
    }else if(action==="toggle-trial"){
      if(typeof b.enabled!=="boolean")throw new ApiError(400,"试用开关参数无效");
      const plans=await rows("SELECT id FROM vpn_plans WHERE slug='trial' AND is_trial=1");
      if(!plans[0])throw new ApiError(503,"请先执行试用套餐升级SQL");
      await execute("UPDATE vpn_plans SET active=? WHERE slug='trial' AND is_trial=1",[b.enabled?1:0]);
    }else if(action==="create-plan"){
      const name=str(b.name,120),slug=str(b.slug,64);
      const points=Number(b.pointsPrice||0),price=Number(b.priceCents),days=Number(b.durationDays),gib=Number(b.trafficGiB),devices=Number(b.deviceLimit);
      if(!Number.isSafeInteger(points)||points<0||points>1000000||!name||!/^[a-z0-9-]{2,64}$/.test(slug)||!Number.isSafeInteger(price)||price<0||price>1e9||
         !Number.isInteger(days)||days<1||days>1095||!Number.isInteger(gib)||gib<1||gib>100000||
         !Number.isInteger(devices)||devices<1||devices>50)throw new ApiError(400,"套餐参数无效");
      await execute("INSERT INTO vpn_plans(slug,name,price_cents,points_price,duration_days,traffic_bytes,device_limit,can_carry,description) VALUES(?,?,?,?,?,?,?,?,?)",
        [slug,name,price,points,days,gib*1073741824,devices,b.canCarry?1:0,"后台创建套餐"]);
    }else if(action==="set-plan-points"){
      const id=Number(b.planId),points=Number(b.pointsPrice);
      if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(points)||points<0||points>1000000)throw new ApiError(400,"套餐积分价格无效");
      const plan=await rows("SELECT id FROM vpn_plans WHERE id=? AND is_trial=0",[id]);
      if(!plan[0])throw new ApiError(404,"套餐不存在");
      await execute("UPDATE vpn_plans SET points_price=? WHERE id=? AND is_trial=0",[points,id]);
    }else if(action==="create-node"){
      const name=str(b.name,100),country=str(b.country,80),server=str(b.server,255),port=Number(b.port),protocol=str(b.protocol,10);
      if(!name||!country||!/^[a-zA-Z0-9.-]{1,253}$/.test(server)||!Number.isInteger(port)||port<1||port>65535||
         !["http","socks5"].includes(protocol))throw new ApiError(400,"节点参数错误");
      // Only permit authorized, credential-free upstream proxies in MVP. No plaintext proxy secrets stored.
      await execute("INSERT INTO vpn_nodes(name,country,server,port,protocol,enabled) VALUES(?,?,?,?,?,0)",[name,country,server,port,protocol]);
    }else if(action==="toggle-node"){
      const id=Number(b.nodeId),enabled=b.enabled===true?1:0;
      if(!Number.isSafeInteger(id)||id<1)throw new ApiError(400,"节点编号错误");
      await execute("UPDATE vpn_nodes SET enabled=? WHERE id=?",[enabled,id]);
    }else throw new ApiError(400,"不支持的管理操作");
    await execute("INSERT INTO vpn_audit(actor_id,action,target_type,target_id) VALUES(?,?,?,?)",[admin.id,action,"admin",str(b.orderId||b.nodeId||b.planId||b.slug||(action==="toggle-trial"?"trial":""),120)]);
    return NextResponse.json({ok:true},{headers:privateHeaders});
  }catch(e){
    if((e as {code?:string})?.code==="ER_DUP_ENTRY")return NextResponse.json({error:"编号或名称重复"},{status:409});
    return respondError(e);
  }
}
