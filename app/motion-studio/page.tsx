"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Film, ImagePlus, LoaderCircle, Play, Sparkles, X } from "lucide-react";
import styles from "./page.module.css";

type Ratio = "portrait" | "landscape" | "square";
const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 15 * 1024 * 1024;

function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number, zoom: number, pan: number) {
  const scale = Math.max(width / image.width, height / image.height) * zoom;
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.drawImage(image, (width - w) / 2 + pan * width * 0.035, (height - h) / 2, w, h);
}

function drawFrame(canvas: HTMLCanvasElement, images: HTMLImageElement[], progress: number, title: string, ratio: Ratio) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  ctx.fillStyle = "#101018";
  ctx.fillRect(0, 0, width, height);
  if (!images.length) return;
  const position = Math.min(0.9999, Math.max(0, progress)) * images.length;
  const index = Math.min(images.length - 1, Math.floor(position));
  const local = position - index;
  const pan = Math.sin((index + 1) * 1.7) * (local - 0.5);
  drawCover(ctx, images[index], width, height, 1.035 + local * 0.105, pan);
  if (index < images.length - 1 && local > 0.78) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (local - 0.78) / 0.22);
    drawCover(ctx, images[index + 1], width, height, 1.04, -pan);
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "rgba(5,7,15,.52)");
  shade.addColorStop(0.4, "rgba(5,7,15,0)");
  shade.addColorStop(1, "rgba(5,7,15,.86)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  const pad = width * 0.075;
  ctx.fillStyle = "rgba(255,255,255,.82)";
  ctx.font = "600 " + Math.max(13, width * 0.018) + "px Arial, sans-serif";
  ctx.fillText("MOTIONLAB  /  MOTION STUDIO", pad, height * 0.075);
  ctx.fillStyle = "#fff";
  ctx.font = "700 " + Math.max(27, width * (ratio === "landscape" ? 0.052 : 0.061)) + "px Arial, sans-serif";
  const words = title.trim().split(/\\s+/).slice(0, 14);
  const lines: string[] = [];
  let line = "";
  const maxWidth = width - pad * 2;
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  const shownLines = lines.slice(0, 2);
  const lineHeight = Math.max(32, width * 0.068);
  const titleY = height * 0.84 - (shownLines.length - 1) * lineHeight;
  shownLines.forEach((text, i) => ctx.fillText(text, pad, titleY + i * lineHeight, maxWidth));
  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "500 " + Math.max(11, width * 0.016) + "px Arial, sans-serif";
  ctx.fillText("FRAME " + String(index + 1).padStart(2, "0") + " / " + String(images.length).padStart(2, "0"), pad, height * 0.94);
  ctx.fillStyle = "#d7a96a";
  ctx.fillRect(pad, height * 0.955, width - pad * 2, Math.max(2, height * 0.002));
  ctx.fillStyle = "rgba(215,169,106,.85)";
  ctx.fillRect(pad, height * 0.955, (width - pad * 2) * progress, Math.max(2, height * 0.002));
}

export default function MotionStudioPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [title, setTitle] = useState("Every moment tells a story.");
  const [ratio, setRatio] = useState<Ratio>("portrait");
  const [duration, setDuration] = useState(10);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoType, setVideoType] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef<number | null>(null);
  const urlsRef = useRef<string[]>([]);
  const videoUrlRef = useRef("");

  useEffect(() => {
    let active = true;
    Promise.all(urls.map((url) => {
      const img = new Image();
      img.src = url;
      return img.decode().then(() => img);
    })).then((loaded) => { if (active) setImages(loaded); })
      .catch(() => setError("Không thể đọc một hoặc nhiều ảnh."));
    return () => { active = false; };
  }, [urls]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = ratio === "portrait" ? [360, 640] : ratio === "landscape" ? [640, 360] : [480, 480];
    canvas.width = dims[0];
    canvas.height = dims[1];
    if (images.length) drawFrame(canvas, images, 0.18, title, ratio);
    else {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#11111b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#d7a96a";
        ctx.font = "600 18px Arial";
        ctx.textAlign = "center";
        ctx.fillText("MOTIONLAB", canvas.width / 2, canvas.height / 2 - 10);
        ctx.fillStyle = "#a5a5b4";
        ctx.font = "12px Arial";
        ctx.fillText("Your cinematic story starts here", canvas.width / 2, canvas.height / 2 + 18);
        ctx.textAlign = "start";
      }
    }
  }, [images, ratio, title]);

  useEffect(() => { urlsRef.current = urls; }, [urls]);
  useEffect(() => { videoUrlRef.current = videoUrl; }, [videoUrl]);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
  }, []);

  function selectImages(list?: FileList | File[]) {
    if (!list || !list.length) return;
    setError("");
    const incoming = Array.from(list);
    const valid = incoming.filter((file) => file.type.startsWith("image/") && file.size <= MAX_FILE_SIZE);
    if (valid.length !== incoming.length) setError("Chỉ nhận ảnh JPG, PNG, WEBP; tối đa 15 MB mỗi ảnh.");
    const additions = valid.slice(0, MAX_IMAGES - files.length);
    if (valid.length > additions.length) setError("Tối đa 10 ảnh cho mỗi video.");
    if (additions.length) {
      setFiles((current) => [...current, ...additions]);
      setUrls((current) => [...current, ...additions.map((file) => URL.createObjectURL(file))]);
      setVideoUrl("");
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeImage(index: number) {
    URL.revokeObjectURL(urls[index]);
    setFiles((current) => current.filter((_, i) => i !== index));
    setUrls((current) => current.filter((_, i) => i !== index));
    setImages((current) => current.filter((_, i) => i !== index));
    setVideoUrl("");
  }

  async function exportVideo() {
    const canvas = canvasRef.current;
    if (!canvas || !images.length || busy) return;
    if (!("MediaRecorder" in window) || !("captureStream" in canvas)) {
      setError("Trình duyệt này chưa hỗ trợ xuất video trực tiếp. Hãy thử Safari hoặc Chrome bản mới.");
      return;
    }
    setError("");
    setVideoUrl("");
    setProgress(0);
    setBusy(true);
    const output = ratio === "portrait" ? [720, 1280] : ratio === "landscape" ? [1280, 720] : [900, 900];
    canvas.width = output[0];
    canvas.height = output[1];
    const stream = canvas.captureStream(30);
    const candidates = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type));
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5000000 }) : new MediaRecorder(stream, { videoBitsPerSecond: 5000000 });
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      setBusy(false);
      setError("Không thể khởi tạo bộ mã hóa video trên trình duyệt này.");
      return;
    }
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => {
      stream.getTracks().forEach((track) => track.stop());
      setBusy(false);
      setError("Xuất video bị gián đoạn. Hãy thử giảm thời lượng hoặc số ảnh.");
    };
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || "video/webm";
      const blob = new Blob(chunks, { type });
      setVideoType(type.includes("mp4") ? "MP4" : "WEBM");
      setVideoUrl(URL.createObjectURL(blob));
      stream.getTracks().forEach((track) => track.stop());
      setBusy(false);
      setProgress(100);
    };
    recorder.start(250);
    const start = performance.now();
    const durationMs = duration * 1000;
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      drawFrame(canvas, images, p, title, ratio);
      setProgress(Math.floor(p * 100));
      if (p >= 1) {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        recorder.stop();
      } else rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
  }

  return (
    <main className={styles.page}>
      <header className={styles.nav}>
        <Link className={styles.brand} href="/"><span className={styles.brandIcon}><Sparkles size={18}/></span><span>MOTIONLAB<small>MOTION STUDIO</small></span></Link>
        <Link className={styles.back} href="/"><ArrowLeft size={14}/> Quay lại AI Studio</Link>
      </header>
      <section className={styles.hero}>
        <div className={styles.kicker}>SHOTCRAFT-STYLE · NO AI CREDITS</div>
        <h1>Biến bộ ảnh thành<br/><span>cinematic motion video.</span></h1>
        <p>Dựng chuyển động camera, zoom điện ảnh và chuyển cảnh trực tiếp trên trình duyệt. Không cần API key, không dùng credit AI.</p>
      </section>
      <section className={styles.layout}>
        <div className={styles.panel}>
          <h2><ImagePlus size={16}/> 01 · Bộ ảnh</h2>
          <p className={styles.muted}>Chọn tối đa 10 ảnh. Thứ tự ảnh quyết định trình tự video.</p>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(event)=>selectImages(event.target.files||undefined)}/>
          <button className={styles.upload} onClick={()=>inputRef.current?.click()}><ImagePlus size={22}/><b>Chọn ảnh từ thiết bị</b><span>JPG · PNG · WEBP · tối đa 15 MB/ảnh</span></button>
          {urls.length>0&&<div className={styles.thumbs}>{urls.map((url,index)=><div className={styles.thumb} key={url}><img src={url} alt={"Ảnh "+(index+1)}/><button onClick={()=>removeImage(index)} aria-label="Xóa ảnh"><X size={12}/></button></div>)}</div>}
          <div className={styles.field}><label htmlFor="motion-title">02 · TIÊU ĐỀ HIỂN THỊ TRÊN VIDEO</label><input id="motion-title" value={title} maxLength={90} onChange={(event)=>setTitle(event.target.value)} placeholder="Nhập tiêu đề video"/></div>
          <div className={styles.controls}>
            <div className={styles.field}><label>03 · TỶ LỆ KHUNG HÌNH</label><div className={styles.choices}>{(["portrait","landscape","square"] as Ratio[]).map((value)=><button key={value} className={ratio===value?styles.active:""} onClick={()=>setRatio(value)}>{value==="portrait"?"9:16":value==="landscape"?"16:9":"1:1"}</button>)}</div></div>
            <div className={styles.field}><label>04 · THỜI LƯỢNG</label><div className={styles.choices}>{[6,10,15].map((value)=><button key={value} className={duration===value?styles.active:""} onClick={()=>setDuration(value)}>{value}s</button>)}</div></div>
          </div>
          {error&&<div className={styles.error}>{error}</div>}
          <button className={styles.export} disabled={!images.length||busy} onClick={exportVideo}>{busy?<><LoaderCircle size={17} className={styles.spin}/> ĐANG DỰNG VIDEO {progress}%</>:<><Play size={16}/> XUẤT VIDEO MIỄN PHÍ</>}</button>
          {busy&&<div className={styles.progress}><span style={{width:progress+"%"}}/></div>}
        </div>
        <div className={styles.panel}>
          <h2><Film size={16}/> 05 · Xem trước & xuất</h2>
          <p className={styles.muted}>Hiệu ứng pan, zoom, chuyển cảnh chồng hình và typography.</p>
          <div className={styles.preview}><canvas ref={canvasRef}/><p>{images.length?images.length+" ảnh · camera movement · crossfade":"Chọn ảnh để xem trước bố cục video"}</p></div>
          {videoUrl&&<a className={styles.download} href={videoUrl} download={"motionlab-video."+videoType.toLowerCase()}><Download size={16}/> TẢI VIDEO {videoType}</a>}
        </div>
      </section>
      <footer className={styles.footer}>Motion graphics mode chạy trên trình duyệt, không gọi dịch vụ AI trả phí.<br/>Lấy cảm hứng từ <a href="https://github.com/Vincentwei1021/video-shotcraft" target="_blank" rel="noreferrer">video-shotcraft</a>; phần triển khai trong MotionLab là mã riêng, không sao chép template hay tài nguyên của dự án.</footer>
    </main>
  );
}
