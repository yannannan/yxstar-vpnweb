import { NextResponse } from "next/server";
import { rows, execute } from "@/lib/db";
import { checkPassword, issueSession, tokenHash } from "@/lib/auth";
import { ApiError, input, sameOrigin, str, respondError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body=await input(request);
    const email=str(body.email,190).toLowerCase(), password=typeof body.password==="string"?body.password:"";
    if(!email || !password || password.length>128) throw new ApiError(400,"邮箱或密码错误");
    const ip=(request.headers.get("x-real-ip")||"unknown").slice(0,80);
    const subject=tokenHash("login:"+email+":"+ip);
    await execute("INSERT INTO vpn_login_attempts(subject_hash,attempt_count,reset_at) VALUES(?,1,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 15 MINUTE)) ON DUPLICATE KEY UPDATE attempt_count=IF(reset_at<UTC_TIMESTAMP(3),1,attempt_count+1),reset_at=IF(reset_at<UTC_TIMESTAMP(3),DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 15 MINUTE),reset_at)",[subject]);
    const attempts=await rows<{attempt_count:number}>("SELECT attempt_count FROM vpn_login_attempts WHERE subject_hash=?",[subject]);
    if(Number(attempts[0]?.attempt_count)>8) throw new ApiError(429,"尝试次数过多，请稍后再试");
    const users=await rows<{id:number;password_hash:string;status:string}>("SELECT id,password_hash,status FROM vpn_users WHERE email=? LIMIT 1",[email]);
    if(!users[0] || !checkPassword(password,users[0].password_hash) || users[0].status!=="active") throw new ApiError(401,"邮箱或密码错误");
    await execute("DELETE FROM vpn_login_attempts WHERE subject_hash=?",[subject]);
    const response=NextResponse.json({ok:true,redirect:"/dashboard"});
    await issueSession(users[0].id,response);
    return response;
  } catch(e) {return respondError(e);}
}
