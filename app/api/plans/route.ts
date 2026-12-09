import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { respondError } from "@/lib/http";
export const runtime = "nodejs";
export async function GET(){
  try{
    const plans=await rows("SELECT id,slug,name,price_cents,points_price,duration_days,traffic_bytes,device_limit,can_carry,description FROM vpn_plans WHERE active=1 AND is_trial=0 ORDER BY sort_order,id");
    return NextResponse.json({plans},{headers:{"Cache-Control":"public, max-age=30"}});
  }catch(e){return respondError(e);}
}
