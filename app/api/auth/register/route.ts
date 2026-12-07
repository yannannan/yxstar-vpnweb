import { NextResponse } from "next/server";
import { execute, rows } from "@/lib/db";
import { hashPassword, makeReferral, issueSession } from "@/lib/auth";
import { ApiError, input, sameOrigin, str, respondError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request);
    const email = str(body.email,190).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const referral = str(body.referral,24).toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400,"邮箱格式不正确");
    if (password.length < 10 || password.length > 128) throw new ApiError(400,"密码长度为10-128字符");
    const invited = referral ? await rows<{id:number}>("SELECT id FROM vpn_users WHERE referral_code=? AND status='active'",[referral]) : [];
    if(referral && !invited[0]) throw new ApiError(400,"邀请码不存在");
    const result=await execute("INSERT INTO vpn_users(email,password_hash,referral_code,referred_by) VALUES(?,?,?,?)",
      [email,hashPassword(password),makeReferral(),invited[0]?.id||null]) as {insertId:number};
    const response=NextResponse.json({ok:true,redirect:"/dashboard"},{status:201});
    await issueSession(result.insertId,response);
    return response;
  } catch(error) {
    if((error as {code?:string})?.code==="ER_DUP_ENTRY") return NextResponse.json({error:"该邮箱已注册，请登录"},{status:409});
    return respondError(error);
  }
}
