import { NextResponse } from "next/server";
export async function POST(){return NextResponse.json({error:"请通过宇星商城单点登录",authUrl:"/api/auth/sso/start"},{status:410});}
