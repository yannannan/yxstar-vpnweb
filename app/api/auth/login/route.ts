import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { checkPassword, issueSession } from "@/lib/auth";
import { ApiError, input, sameOrigin, str, respondError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body=await input(request);
    const email=str(body.email,190).toLowerCase(), password=typeof body.password==="string"?body.password:"";
    if(!email || !password || password.length>128) throw new ApiError(400,"邮箱或密码错误");
    const users=await rows<{id:number;password_hash:string;status:string}>("SELECT id,password_hash,status FROM vpn_users WHERE email=? LIMIT 1",[email]);
    if(!users[0] || !checkPassword(password,users[0].password_hash) || users[0].status!=="active") throw new ApiError(401,"邮箱或密码错误");
    const response=NextResponse.json({ok:true,redirect:"/dashboard"});
    await issueSession(users[0].id,response);
    return response;
  } catch(e) {return respondError(e);}
}
