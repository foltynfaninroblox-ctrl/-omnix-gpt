"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Format = "9:16" | "16:9";
const clamp = (n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

export default function StickmanStudio(){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const rafRef=useRef<number|undefined>(undefined);
  const recorderRef=useRef<MediaRecorder|null>(null);
  const chunksRef=useRef<BlobPart[]>([]);
  const [topic,setTopic]=useState("A little stickman discovers a mysterious glowing door.");
  const [format,setFormat]=useState<Format>("9:16");
  const [duration,setDuration]=useState(10);
  const [status,setStatus]=useState<"idle"|"rendering"|"ready"|"error">("idle");
  const [progress,setProgress]=useState(0);
  const [downloadUrl,setDownloadUrl]=useState("");
  const [error,setError]=useState("");
  const [previewTick,setPreviewTick]=useState(0);

  useEffect(()=>{ return ()=>{ if(rafRef.current) cancelAnimationFrame(rafRef.current); if(downloadUrl) URL.revokeObjectURL(downloadUrl); }; },[downloadUrl]);
  useEffect(()=>{ preview(); },[format,topic]);

  function drawFrame(ctx:CanvasRenderingContext2D,w:number,h:number,t:number,caption:string){
    const bg=ctx.createLinearGradient(0,0,w,h); bg.addColorStop(0,"#160b13");bg.addColorStop(.55,"#090b12");bg.addColorStop(1,"#260b18");
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    for(let i=0;i<34;i++){const x=(i*137+Math.sin(t*.35+i)*18)%w;const y=(i*83)%h;ctx.fillStyle="rgba(255,90,120,"+(.12+.1*Math.sin(t+i))+")";ctx.beginPath();ctx.arc(x,y,Math.max(1,w*.0018),0,Math.PI*2);ctx.fill();}
    const ground=h*.79;ctx.strokeStyle="rgba(255,82,112,.35)";ctx.lineWidth=Math.max(2,w*.002);ctx.beginPath();ctx.moveTo(w*.08,ground);ctx.lineTo(w*.92,ground);ctx.stroke();
    const cx=w*(.5+Math.sin(t*.65)*.12), cy=ground-h*.17, scale=Math.min(w,h)*.0011;
    const bob=Math.sin(t*5)*h*.008, stride=Math.sin(t*5)*h*.035;
    ctx.save();ctx.translate(cx,cy+bob);ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#fff1f3";ctx.lineWidth=Math.max(4,scale*5);ctx.shadowColor="#ff365d";ctx.shadowBlur=18;
    ctx.beginPath();ctx.arc(0,-h*.12, h*.035,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-h*.085);ctx.lineTo(0,h*.025);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-h*.045);ctx.lineTo(-h*.045+stride*.25,-h*.005);ctx.moveTo(0,-h*.045);ctx.lineTo(h*.045-stride*.25,-h*.005);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,h*.025);ctx.lineTo(-h*.035+stride,h*.095);ctx.moveTo(0,h*.025);ctx.lineTo(h*.035-stride,h*.095);ctx.stroke();ctx.restore();
    ctx.textAlign="center";ctx.fillStyle="#ff607d";ctx.font="800 "+Math.round(w*.035)+"px system-ui";ctx.fillText("OMNIX • STICKMAN STUDIO",w/2,h*.1);
    ctx.fillStyle="#fff";ctx.font="700 "+Math.round(w*.045)+"px system-ui";
    const words=caption.trim().split(/\s+/);let line="",lines:string[]=[];const max=w*.82;
    for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>max&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);
    lines.slice(0,3).forEach((l,i)=>ctx.fillText(l,w/2,h*.22+i*h*.055));
    ctx.fillStyle="rgba(255,255,255,.56)";ctx.font="500 "+Math.round(w*.021)+"px system-ui";ctx.fillText("MADE BY IVAN JAMES ESPINO",w/2,h*.94);
  }

  function preview(){
    const canvas=canvasRef.current;if(!canvas)return;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    drawFrame(ctx,canvas.width,canvas.height,previewTick/18,topic||"Your story starts here");
    setPreviewTick(v=>v+1);
  }

  async function generate(){
    const canvas=canvasRef.current;
    if(!canvas||!topic.trim())return;
    if(typeof MediaRecorder==="undefined"||!canvas.captureStream){setError("Video export is not supported by this browser. Try the latest Chrome.");setStatus("error");return;}
    setError("");setProgress(0);setStatus("rendering");
    if(downloadUrl){URL.revokeObjectURL(downloadUrl);setDownloadUrl("");}
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const stream=canvas.captureStream(30);
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(m=>MediaRecorder.isTypeSupported(m));
    if(!mime){setError("This browser does not support WebM recording.");setStatus("error");return;}
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});
    recorderRef.current=recorder;chunksRef.current=[];
    recorder.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data);};
    recorder.onerror=()=>{setError("The browser could not finish recording. Please try again.");setStatus("error");};
    recorder.onstop=()=>{
      stream.getTracks().forEach(track=>track.stop());
      const blob=new Blob(chunksRef.current,{type:"video/webm"});
      const url=URL.createObjectURL(blob);setDownloadUrl(url);setStatus("ready");setProgress(100);
    };
    recorder.start(250);
    const start=performance.now(),total=duration*1000;
    const frame=(now:number)=>{
      const elapsed=now-start;const seconds=elapsed/1000;
      drawFrame(ctx,canvas.width,canvas.height,seconds,topic.trim());
      setProgress(clamp(Math.round(elapsed/total*100),0,99));
      if(elapsed<total){rafRef.current=requestAnimationFrame(frame);}else{recorder.stop();}
    };
    rafRef.current=requestAnimationFrame(frame);
  }

  const width=format==="9:16"?360:640, height=format==="9:16"?640:360;
  return <main className="studio-shell">
    <header className="studio-top"><Link href="/" className="studio-back">← <span>OMNIX GPT</span></Link><div className="studio-pill"><i/> STICKMAN STUDIO</div></header>
    <section className="studio-layout">
      <div className="studio-intro"><div className="studio-kicker">CREATIVE WORKSPACE / 01</div><h1>Bring your story<br/><span>to life.</span></h1><p>Create a short animated stickman clip right in your browser. No extra API key or paid video service required.</p></div>
      <div className="studio-grid">
        <section className="studio-controls">
          <label className="studio-label" htmlFor="story">YOUR STORY OR IDEA</label>
          <textarea id="story" value={topic} onChange={e=>setTopic(e.target.value)} maxLength={180} placeholder="Describe the story you want to animate…"/>
          <div className="studio-label">VIDEO FORMAT</div>
          <div className="studio-options">{(["9:16","16:9"] as Format[]).map(f=><button key={f} className={format===f?"chosen":""} onClick={()=>{setFormat(f);setStatus("idle");}}>{f}<small>{f==="9:16"?"Shorts / TikTok":"YouTube / landscape"}</small></button>)}</div>
          <div className="studio-label">CLIP LENGTH</div>
          <div className="studio-options duration-options">{[10,20,30].map(d=><button key={d} className={duration===d?"chosen":""} onClick={()=>setDuration(d)}>{d}s</button>)}</div>
          <button className="studio-generate" onClick={()=>void generate()} disabled={status==="rendering"||!topic.trim()}>{status==="rendering"?"Rendering your video…":"✦  Generate video"}</button>
          {status==="rendering"&&<div className="studio-progress"><div><span>Rendering animation</span><b>{progress}%</b></div><i><span style={{width:progress+"%"}}/></i></div>}
          {error&&<p className="studio-error">{error}</p>}
          {status==="ready"&&downloadUrl&&<a className="studio-download" href={downloadUrl} download="omnix-stickman-video.webm">↓ Download video (.webm)</a>}
          <p className="studio-note">Rendering happens on your device. This starter engine creates animated stickman visuals and captions; it does not yet create AI-generated scenes, voice narration, or MP4 files.</p>
        </section>
        <section className="studio-preview-card"><div className="studio-preview-head"><span>LIVE PREVIEW</span><button onClick={preview}>↻ Refresh preview</button></div>
          <div className={"studio-canvas-wrap "+(format==="16:9"?"landscape":"")}><canvas ref={canvasRef} width={width} height={height} /></div>
          <div className="studio-preview-foot"><span><i/> READY TO RENDER</span><span>{format} · {duration} SEC</span></div>
        </section>
      </div>
      <footer className="studio-credit">Made by <strong>Ivan James Espino</strong> · OMNIX GPT</footer>
    </section>
    <style jsx>{`
      .studio-shell{min-height:100dvh;background:radial-gradient(ellipse at 80% 0%,rgba(145,15,48,.2),transparent 38%),#08090d;color:#f5f2f4;font-family:Inter,system-ui,sans-serif}
      .studio-top{height:68px;border-bottom:1px solid #25212a;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(18px,5vw,70px)}
      .studio-back{color:#f4e9ed;text-decoration:none;font-weight:800;letter-spacing:1px}.studio-back:first-letter{color:#ff526f}
      .studio-pill{font-size:10px;letter-spacing:2px;color:#ff8296;border:1px solid #602536;border-radius:30px;padding:9px 13px}.studio-pill i,.studio-preview-foot i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#ff4868;box-shadow:0 0 9px #ff4868;margin-right:7px}
      .studio-layout{max-width:1100px;margin:auto;padding:45px 24px 24px}.studio-kicker,.studio-label{font-size:10px;letter-spacing:2px;color:#a5a0a8;font-weight:800}.studio-intro h1{font-size:clamp(42px,7vw,68px);letter-spacing:-3px;line-height:1;margin:14px 0}.studio-intro h1 span{color:#ff5574}.studio-intro p{color:#a29ba4;max-width:510px;line-height:1.7;font-size:14px;margin-bottom:34px}
      .studio-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.9fr);gap:22px;align-items:start}.studio-controls,.studio-preview-card{border:1px solid #30242d;background:linear-gradient(145deg,rgba(26,17,24,.96),rgba(12,13,19,.97));border-radius:20px;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.25)}
      .studio-controls textarea{display:block;width:100%;min-height:112px;margin:12px 0 22px;padding:14px;border-radius:12px;border:1px solid #49303a;background:#0c0c12;color:#fff;resize:vertical;outline:none;font:14px system-ui}.studio-controls textarea:focus{border-color:#e34b6b}
      .studio-options{display:flex;gap:9px;margin:11px 0 22px}.studio-options button{flex:1;border:1px solid #3a3038;background:#12121a;color:#d9d1d7;border-radius:11px;padding:12px 9px;font-weight:700}.studio-options button.chosen{border-color:#fa5272;background:rgba(190,28,64,.19);color:#ff8ca1;box-shadow:inset 0 0 18px rgba(255,50,90,.08)}.studio-options small{display:block;font-size:9px;font-weight:500;color:#968b94;margin-top:5px}.duration-options button{flex:0 0 70px}
      .studio-generate,.studio-download{width:100%;display:flex;justify-content:center;align-items:center;text-decoration:none;border:0;border-radius:12px;padding:15px;background:linear-gradient(110deg,#fa4669,#a9133d);color:white;font-weight:850;box-shadow:0 8px 25px rgba(200,25,65,.2)}.studio-generate:disabled{opacity:.55}.studio-download{margin-top:12px;background:#21141d;border:1px solid #a53651;color:#ff9aac}
      .studio-note{font-size:10px;color:#8e858e;line-height:1.6;margin:15px 0 0}.studio-progress{margin-top:15px}.studio-progress>div{display:flex;justify-content:space-between;color:#cfc5cc;font-size:11px;margin-bottom:8px}.studio-progress i{display:block;height:6px;border-radius:9px;background:#30212a;overflow:hidden}.studio-progress i span{display:block;height:100%;background:#fa4669;transition:width .2s}.studio-error{color:#ff9eae;font-size:12px}
      .studio-preview-card{padding:15px}.studio-preview-head,.studio-preview-foot{display:flex;justify-content:space-between;align-items:center;font-size:9px;letter-spacing:1.5px;color:#b4a8b0}.studio-preview-head button{border:0;background:transparent;color:#ff8296;font-size:11px}.studio-canvas-wrap{margin:14px auto;width:min(100%,270px);aspect-ratio:9/16;background:#08090d;border:1px solid #51303c;border-radius:13px;overflow:hidden;box-shadow:0 0 35px rgba(255,40,80,.1)}.studio-canvas-wrap.landscape{width:100%;aspect-ratio:16/9}.studio-canvas-wrap canvas{width:100%;height:100%;display:block}.studio-preview-foot{padding:6px 3px 2px;font-size:9px}.studio-preview-foot span:last-child{color:#8f8790}.studio-credit{text-align:center;color:#8f858d;font-size:10px;padding:25px}.studio-credit strong{color:#ff8296}
      @media(max-width:760px){.studio-layout{padding:32px 15px 18px}.studio-intro h1{font-size:48px}.studio-intro p{font-size:13px;margin-bottom:22px}.studio-grid{grid-template-columns:1fr;gap:14px}.studio-controls,.studio-preview-card{padding:17px;border-radius:16px}.studio-canvas-wrap{width:min(100%,230px)}.studio-canvas-wrap.landscape{width:100%}.studio-credit{padding-bottom:30px}}
    `}</style>
  </main>;
}
