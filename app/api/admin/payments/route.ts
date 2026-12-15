import { NextResponse } from 'next/server';
import { rows,execute,transaction,type DbConnection } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { sameOrigin,input,respondError,privateHeaders } from '@/lib/http';
import { CashError,readPaymentConfig,savePaymentConfig,type CashStore } from '@/lib/vpn-cash-config';
const store=(c?:DbConnection):CashStore=>({all:<T>(s:string,a:unknown[]=[])=>rows<T>(s,a,c),run:(s,a=[])=>execute(s,a,c)});
function failure(e:unknown){return e instanceof CashError?NextResponse.json({error:e.message},{status:e.status,headers:privateHeaders}):respondError(e);}
export async function GET(req:Request){try{await requireAdmin(req);return NextResponse.json(await readPaymentConfig(store(),Number(new URL(req.url).searchParams.get('planId'))),{headers:privateHeaders});}catch(e){return failure(e);}}
export async function POST(req:Request){try{sameOrigin(req);const admin=await requireAdmin(req),body=await input(req,3*1024*1024);const id=await transaction(c=>savePaymentConfig(store(c),admin.phone,body));return NextResponse.json({ok:true,id},{headers:privateHeaders});}catch(e){return failure(e);}}
