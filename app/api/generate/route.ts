import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return NextResponse.json({ error: "Máy chủ chưa cấu hình REPLICATE_API_TOKEN." }, { status: 503 });
    const body = await req.json();
    const { images, prompt } = body as { images?: string[]; prompt?: string };
    if (!Array.isArray(images) || images.length < 1 || images.length > 10 || images.some((image) => typeof image !== "string" || !image.startsWith("data:image/"))) {
      return NextResponse.json({ error: "Vui lòng chọn từ 1 đến 10 ảnh hợp lệ." }, { status: 400 });
    }
    if (images.some((image) => image.length > 280_000) || images.reduce((sum, image) => sum + image.length, 0) > 2_800_000) {
      return NextResponse.json({ error: "Tổng dung lượng ảnh sau nén quá lớn. Hãy chọn ít ảnh hơn." }, { status: 413 });
    }
    if (!prompt?.trim()) return NextResponse.json({ error: "Hãy nhập mô tả chuyển động." }, { status: 400 });
    const input: Record<string, unknown> = {
      prompt: prompt.trim().slice(0, 2000),
      first_frame_image: images[0],
      prompt_optimizer: true
    };
    if (images.length > 1) input.last_frame_image = images[images.length - 1];
    if (images.length > 2) input.reference_image_urls = images.slice(1, -1);
    const response = await fetch("https://api.replicate.com/v1/models/minimax/h3/predictions", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input })
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.detail || data?.error || "Không thể bắt đầu tạo video." }, { status: response.status });
    return NextResponse.json({ id: data.id, status: data.status });
  } catch { return NextResponse.json({ error: "Lỗi máy chủ. Vui lòng thử lại." }, { status: 500 }); }
}
