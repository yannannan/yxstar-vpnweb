import { NextResponse } from "next/server";
import { dropSession } from "@/lib/auth";
import { sameOrigin,respondError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(req:Request){
  try{
    sameOrigin(req);
    const res=NextResponse.json({ok:true});
    await dropSession(res,req);
    return res;
  }catch(e){return respondError(e);}
}
