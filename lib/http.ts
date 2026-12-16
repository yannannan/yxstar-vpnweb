import { NextResponse } from "next/server";
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  const configured = process.env.APP_ORIGIN;
  const expected = configured || new URL(request.url).origin;
  if (!origin || origin !== expected || site === "cross-site") throw new ApiError(403, "请求来源无效");
}
export async function input(request: Request, maxBytes = 16384): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) throw new ApiError(415, "请提交JSON");
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) throw new ApiError(413, "请求过大");
  let obj: unknown;
  try { obj = JSON.parse(text); } catch { throw new ApiError(400, "JSON格式错误"); }
  if (!obj || Array.isArray(obj) || typeof obj !== "object") throw new ApiError(400, "请求内容错误");
  return obj as Record<string, unknown>;
}
export function str(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}
export function respondError(error: unknown): NextResponse {
  if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
  const code = (error as {code?:string})?.code || "INTERNAL_ERROR";
  if(code==="ER_NO_SUCH_TABLE"||code==="ER_BAD_FIELD_ERROR")return NextResponse.json({error:"数据库结构未更新：请按 README 执行增量 SQL（现金收款007、本站登录与下载008）。"},{status:503});
  console.error("api failure", code);
  return NextResponse.json({ error: "服务器暂不可用，请稍后重试" }, { status: 500 });
}
export const privateHeaders = { "Cache-Control": "private, no-store" };
