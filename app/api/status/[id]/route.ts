import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return NextResponse.json({ error: "Server chưa cấu hình API token." }, { status: 503 });
  const { id } = await params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: "Mã tác vụ không hợp lệ." }, { status: 400 });
  try {
    const response = await fetch(`https://api.replicate.com/v1/predictions/${id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.detail || "Không đọc được trạng thái." }, { status: response.status });
    const output = Array.isArray(data.output) ? data.output[0] : data.output;
    return NextResponse.json({ status: data.status, video: typeof output === "string" ? output : null, error: data.error || null });
  } catch { return NextResponse.json({ error: "Không thể kiểm tra tiến trình." }, { status: 500 }); }
}
