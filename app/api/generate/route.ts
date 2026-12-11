import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return NextResponse.json({ error: "Máy chủ chưa cấu hình REPLICATE_API_TOKEN." }, { status: 503 });
    const body = await req.json();
    const { image, prompt } = body as { image?: string; prompt?: string };
    if (!image || !image.startsWith("data:image/")) return NextResponse.json({ error: "Vui lòng tải lên một ảnh hợp lệ." }, { status: 400 });
    if (image.length > 360_000) return NextResponse.json({ error: "Ảnh sau nén vẫn quá lớn. Hãy chọn ảnh khác." }, { status: 413 });
    if (!prompt?.trim()) return NextResponse.json({ error: "Hãy nhập mô tả chuyển động." }, { status: 400 });
    const response = await fetch("https://api.replicate.com/v1/models/minimax/video-01/predictions", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input: { prompt: prompt.trim().slice(0, 2000), first_frame_image: image, prompt_optimizer: true } })
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.detail || data?.error || "Không thể bắt đầu tạo video." }, { status: response.status });
    return NextResponse.json({ id: data.id, status: data.status });
  } catch { return NextResponse.json({ error: "Lỗi máy chủ. Vui lòng thử lại." }, { status: 500 }); }
}
