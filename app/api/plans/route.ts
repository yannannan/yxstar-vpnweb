import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { respondError } from "@/lib/http";
import { publicPlan } from "@/lib/plans";
export const runtime = "nodejs";
export async function GET(){
  try{
    const plans=await rows<Record<string,unknown>>("SELECT * FROM vpn_plans WHERE active=1 AND is_trial=0 ORDER BY sort_order,id");
    return NextResponse.json({plans:plans.map(publicPlan)},{headers:{"Cache-Control":"no-store"}});
  }catch(e){return respondError(e);}
}
