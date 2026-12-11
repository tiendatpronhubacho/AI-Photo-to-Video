"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowRight, Check, Clapperboard, ImagePlus, LoaderCircle, LockKeyhole, Play, Sparkles, Upload, WandSparkles, X } from "lucide-react";

type Stage = "idle" | "starting" | "processing" | "succeeded" | "failed";
const examples = ["Máy quay tiến chậm, tóc và áo bay nhẹ trong gió, ánh sáng điện ảnh.", "Nhân vật mỉm cười tự nhiên, chớp mắt và khẽ quay đầu nhìn camera.", "Cảnh biển chuyển động nhẹ, sóng vỗ bờ, mây trôi chậm trên bầu trời.", "Hiệu ứng cinematic, camera orbit nhẹ quanh chủ thể, giữ nguyên khuôn mặt."];
const MAX_IMAGES = 10;
export default function Home() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [prompt, setPrompt] = useState(examples[0]);
  const [stage, setStage] = useState<Stage>("idle");
  const [video, setVideo] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); previews.forEach(URL.revokeObjectURL); }, []);
  function choose(selected?: FileList | File[]) {
    if (!selected?.length) return;
    const incoming = Array.from(selected);
    const valid: File[] = [];
    for (const f of incoming) {
      if (!f.type.startsWith("image/")) { setError("Chỉ chấp nhận tệp hình ảnh."); continue; }
      if (f.size > 15 * 1024 * 1024) { setError("Mỗi ảnh tối đa 15 MB."); continue; }
      valid.push(f);
    }
    const room = MAX_IMAGES - files.length;
    if (valid.length > room) setError("Bạn chỉ có thể chọn tối đa 10 ảnh.");
    const additions = valid.slice(0, Math.max(0, room));
    if (additions.length) {
      setFiles(current => [...current, ...additions]);
      setPreviews(current => [...current, ...additions.map(f => URL.createObjectURL(f))]);
      setVideo(""); setStage("idle");
      if (valid.length === additions.length) setError("");
    }
    if (inputRef.current) inputRef.current.value = "";
  }
  function removeImage(index: number) {
    URL.revokeObjectURL(previews[index]);
    setFiles(current => current.filter((_, i) => i !== index));
    setPreviews(current => current.filter((_, i) => i !== index));
    setVideo(""); setStage("idle");
  }
  async function compressImage(source: File) {
    const url = URL.createObjectURL(source);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas"); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Không thể xử lý ảnh.");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let quality = .76, result = canvas.toDataURL("image/jpeg", quality);
      while (result.length > 250000 && quality > .32) { quality -= .08; result = canvas.toDataURL("image/jpeg", quality); }
      if (result.length > 280000) throw new Error("Một ảnh quá lớn sau khi nén. Hãy chọn ảnh khác.");
      return result;
    } finally { URL.revokeObjectURL(url); }
  }
  async function generate() {
    if (!files.length || !prompt.trim()) return;
    setError(""); setVideo(""); setProgress(4); setStage("starting");
    try {
      const images = await Promise.all(files.map(compressImage));
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images, prompt }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể bắt đầu tạo video.");
      setStage("processing"); setProgress(12);
      let ticks = 0;
      timer.current = setInterval(async () => {
        ticks++; setProgress(Math.min(92, 12 + ticks * 2));
        try {
          const r = await fetch("/api/status/" + data.id, { cache: "no-store" }); const s = await r.json();
          if (!r.ok) throw new Error(s.error || "Lỗi kiểm tra tiến trình.");
          if (s.status === "succeeded" && s.video) {
            if (timer.current) clearInterval(timer.current); setVideo(s.video); setStage("succeeded"); setProgress(100);
          } else if (s.status === "failed" || s.status === "canceled") {
            if (timer.current) clearInterval(timer.current); setStage("failed"); setError(s.error || "AI không thể tạo video từ bộ ảnh này.");
          }
        } catch (e) { if (timer.current) clearInterval(timer.current); setStage("failed"); setError(e instanceof Error ? e.message : "Lỗi kết nối."); }
      }, 5000);
    } catch (e) { setStage("failed"); setError(e instanceof Error ? e.message : "Đã xảy ra lỗi."); }
  }
  const busy = stage === "starting" || stage === "processing";
  return <main className="shell">
    <header className="topbar"><a className="brand" href="#"><span className="brand-icon"><WandSparkles size={19}/></span><span>MOTION<span className="brand-accent">LAB</span><small>AI CREATIVE STUDIO</small></span></a><div className="top-right"><span className="status-dot"/> AI VIDEO STUDIO <span className="top-pill">BETA</span></div><a href="/motion-studio" style={{color:"#e7bd83",fontSize:12,fontWeight:700,textDecoration:"none",marginLeft:14}}>MOTION STUDIO ↗</a></header>
    <section className="hero"><div className="eyebrow"><Sparkles size={14}/> FROM STILL TO CINEMATIC</div><h1>Biến ảnh tĩnh thành<br/><span>thước phim sống động.</span></h1><p>Chọn nhiều ảnh, sắp xếp câu chuyện bằng khung hình đầu và cuối, rồi để AI tạo chuyển động.</p></section>
    <section className="workspace">
      <div className="panel input-panel"><div className="panel-heading"><div><span className="step">01</span><div><h2>Bộ ảnh của bạn</h2><p>Chọn tối đa 10 ảnh cho một video</p></div></div><span className="optional">JPG · PNG · WEBP</span></div>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={e=>choose(e.target.files||undefined)}/>
        {previews.length === 0 ? <button className="dropzone" onClick={()=>inputRef.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(e.dataTransfer.files);}}><span className="upload-icon"><ImagePlus size={27}/></span><strong>Chọn nhiều ảnh cùng lúc</strong><span>hoặc <b>duyệt thư viện</b> trên thiết bị</span><small><Upload size={13}/> Tối đa 10 ảnh · 15 MB/ảnh</small></button> : <><div className="image-grid">{previews.map((src,i)=><div className="image-thumb" key={src}><img src={src} alt={"Ảnh "+(i+1)}/><button className="remove-image" onClick={()=>removeImage(i)} aria-label={"Xóa ảnh "+(i+1)}><X size={14}/></button><span className="image-number">{i===0?"ẢNH ĐẦU":i===previews.length-1&&previews.length>1?"ẢNH CUỐI":"ẢNH "+(i+1)}</span></div>)}{files.length<MAX_IMAGES&&<button className="add-image" onClick={()=>inputRef.current?.click()}><ImagePlus size={22}/><span>Thêm ảnh</span></button>}</div><div className="image-help">Ảnh đầu = khung hình mở đầu · Ảnh cuối = khung hình kết thúc · Ảnh ở giữa = ảnh tham chiếu</div></>}
        <div className="prompt-label"><label htmlFor="prompt">02 <span>MÔ TẢ CHUYỂN ĐỘNG</span></label><span className="hint">Viết càng cụ thể, kết quả càng tốt</span></div><textarea id="prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={2000} placeholder="Ví dụ: Chuyển cảnh mượt từ ảnh đầu sang ảnh cuối..."/>
        <div className="prompt-foot"><span>✨ Gợi ý nhanh</span><span>{prompt.length}/2000</span></div><div className="chips">{examples.map((v,i)=><button key={i} className="chip" onClick={()=>setPrompt(v)}>{["🎬 Cinematic","🙂 Chân dung","🌊 Thiên nhiên","🎥 Camera"][i]}</button>)}</div>
        {error && <div className="error"><X size={16}/>{error}</div>}
        <button className="generate" disabled={!files.length || !prompt.trim() || busy} onClick={generate}>{busy?<><LoaderCircle className="spin" size={18}/> ĐANG TẠO VIDEO...</>:<><Sparkles size={18}/> TẠO VIDEO AI <ArrowRight size={17}/></>}</button>
        <div className="secure-note"><LockKeyhole size={13}/> API key được bảo vệ phía máy chủ · Không hiển thị công khai</div>
      </div>
      <div className="panel result-panel"><div className="panel-heading"><div><span className="step">03</span><div><h2>Kết quả video</h2><p>Video AI của bạn sẽ xuất hiện tại đây</p></div></div><span className="result-badge"><span className="status-dot"/> LIVE PREVIEW</span></div>
        <div className="video-stage">{video ? <video src={video} controls playsInline autoPlay loop/> : busy ? <div className="generating"><div className="loader-orb"><LoaderCircle size={34}/></div><h3>AI đang tạo chuyển động</h3><p>Đang dựng video từ bộ ảnh. Quá trình có thể mất vài phút.</p><div className="progress"><span style={{width:progress+"%"}}/></div><small>{progress}% · Vui lòng giữ trang này mở</small></div> : <div className="empty-result"><div className="film-art"><div className="film-frame"><Clapperboard size={37}/><span/></div><Sparkles className="sparkle s1" size={17}/><Sparkles className="sparkle s2" size={12}/></div><h3>Khoảnh khắc tiếp theo<br/>đang chờ được tạo ra.</h3><p>Video của bạn sẽ được hiển thị<br/>ngay sau khi AI hoàn tất.</p><span className="format-pill"><Play size={11}/> MP4 VIDEO</span></div>}</div>
        {stage === "succeeded" && video && <a className="download" href={video} target="_blank" rel="noreferrer" download><ArrowDownToLine size={17}/> TẢI VIDEO MP4</a>}
        {stage === "failed" && <button className="retry" onClick={generate}>Thử tạo lại <ArrowRight size={16}/></button>}
        <div className="result-footer"><span><span className="status-dot"/> {stage==="succeeded"?"HOÀN TẤT":busy?"ĐANG XỬ LÝ":"SẴN SÀNG"}</span><span>POWERED BY MINIMAX AI</span></div>
      </div>
    </section>
    <footer><span>© 2026 MOTIONLAB AI</span><span>MAKE EVERY PHOTO MOVE <Sparkles size={12}/></span></footer>
  </main>;
}
