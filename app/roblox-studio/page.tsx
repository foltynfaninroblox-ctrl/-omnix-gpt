"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Scene = { number:number; seconds:number; location:string; action:string; camera:string; caption:string; narration:string; mood:string; sound:string };
type Storyboard = { title:string; hook:string; narration:string; scenes:Scene[] };
type Format = "9:16" | "16:9";

export default function RobloxStoryStudio() {
  const [prompt,setPrompt]=useState("A poor Roblox boy finds a mysterious wallet, returns it, and discovers the owner is secretly testing the town.");
  const [duration,setDuration]=useState(30);
  const [format,setFormat]=useState<Format>("9:16");
  const [language,setLanguage]=useState("English");
  const [story,setStory]=useState<Storyboard|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [rendering,setRendering]=useState(false);
  const [progress,setProgress]=useState(0);
  const [videoUrl,setVideoUrl]=useState("");
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const rafRef=useRef<number|undefined>(undefined);

  useEffect(()=>()=>{if(rafRef.current)cancelAnimationFrame(rafRef.current);if(videoUrl)URL.revokeObjectURL(videoUrl)},[videoUrl]);

  async function createStory(){
    setBusy(true);setError("");setStory(null);setVideoUrl("");
    try{
      const res=await fetch("/api/storyboard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,duration,format,language})});
      const data=await res.json();
      if(!res.ok)throw new Error(data.error||"Could not create the story.");
      setStory(data.storyboard);
    }catch(e){setError(e instanceof Error?e.message:"Could not create the story.");}
    finally{setBusy(false);}
  }

  function draw(ctx:CanvasRenderingContext2D,w:number,h:number,scene:Scene,index:number,elapsed:number){
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#18233b");sky.addColorStop(.58,"#4b4050");sky.addColorStop(1,"#17131c");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const ground=h*.77;ctx.fillStyle="#263b32";ctx.fillRect(0,ground,w,h-ground);
    for(let i=0;i<9;i++){const x=(i*173+index*29)%w;const bh=h*(.12+(i%3)*.055);ctx.fillStyle=i%2?"#26344a":"#303b4b";ctx.fillRect(x,ground-bh,w*.12,bh);ctx.fillStyle="#f6c86c";for(let r=0;r<3;r++)for(let c=0;c<2;c++){ctx.fillRect(x+w*.025+c*w*.045,ground-bh+h*.025+r*h*.04,w*.012,h*.018)}}
    ctx.fillStyle="#314c39";ctx.fillRect(0,ground,w, h-ground);
    const bob=Math.sin(elapsed*4)*h*.008;const cx=w*(.5+Math.sin(elapsed*.7)*.035);const unit=w*.13;
    // Blocky Roblox-inspired character (original generic avatar, not a copied game asset).
    ctx.save();ctx.translate(cx,ground+bob);
    ctx.fillStyle="#e8b88d";ctx.fillRect(-unit*.28,-unit*1.72,unit*.56,unit*.5);
    ctx.fillStyle="#5b3527";ctx.fillRect(-unit*.3,-unit*1.79,unit*.6,unit*.18);
    ctx.fillStyle="#20212a";ctx.fillRect(-unit*.17,-unit*1.55,unit*.07,unit*.07);ctx.fillRect(unit*.1,-unit*1.55,unit*.07,unit*.07);
    ctx.fillStyle=index%3===0?"#3e7dd1":"#bd3856";ctx.fillRect(-unit*.38,-unit*1.2,unit*.76,unit*.62);
    ctx.fillStyle="#e8b88d";ctx.fillRect(-unit*.55,-unit*1.16,unit*.17,unit*.52);ctx.fillRect(unit*.38,-unit*1.16,unit*.17,unit*.52);
    ctx.fillStyle="#26304a";ctx.fillRect(-unit*.34,-unit*.58,unit*.28,unit*.58);ctx.fillRect(unit*.06,-unit*.58,unit*.28,unit*.58);
    ctx.restore();
    // Cinematic lighting
    const glow=ctx.createRadialGradient(w*.5,h*.43,1,w*.5,h*.43,w*.55);glow.addColorStop(0,"rgba(255,190,115,.13)");glow.addColorStop(1,"rgba(0,0,0,.38)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.textAlign="center";ctx.fillStyle="#ff6c86";ctx.font="800 "+Math.round(w*.035)+"px system-ui";ctx.fillText("OMNIX • ROBLOX STORY",w/2,h*.075);
    const cap=(scene.caption||scene.action||"").toUpperCase();ctx.font="900 "+Math.round(w*.052)+"px system-ui";ctx.lineWidth=Math.max(4,w*.009);ctx.strokeStyle="#171016";ctx.fillStyle="#fff";wrap(ctx,cap,w/2,h*.84,w*.84,Math.round(w*.064));ctx.fillStyle="rgba(255,255,255,.7)";ctx.font="600 "+Math.round(w*.022)+"px system-ui";ctx.fillText("MADE BY IVAN JAMES ESPINO",w/2,h*.96);
  }
  function wrap(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,max:number,line:number){let row="";const lines:string[]=[];for(const word of text.split(/\s+/)){const test=row?row+" "+word:word;if(ctx.measureText(test).width>max&&row){lines.push(row);row=word}else row=test}if(row)lines.push(row);lines.slice(0,3).forEach((s,i)=>{ctx.strokeText(s,x,y+i*line);ctx.fillText(s,x,y+i*line)})}

  async function renderVideo(){
    if(!story||!canvasRef.current)return;
    const canvas=canvasRef.current;const ctx=canvas.getContext("2d");if(!ctx)return;
    if(typeof MediaRecorder==="undefined"||!canvas.captureStream){setError("Video export is not supported in this browser. Try Chrome.");return}
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(m=>MediaRecorder.isTypeSupported(m));if(!mime){setError("This browser cannot record WebM video.");return}
    if(videoUrl)URL.revokeObjectURL(videoUrl);setVideoUrl("");setError("");setProgress(0);setRendering(true);
    const width=format==="9:16"?270:480,height=format==="9:16"?480:270;canvas.width=width;canvas.height=height;
    const stream=canvas.captureStream(24);const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1600000});const chunks:BlobPart[]=[];
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onerror=()=>{setError("The browser could not record this video.");setRendering(false);stream.getTracks().forEach(t=>t.stop())};
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const url=URL.createObjectURL(new Blob(chunks,{type:"video/webm"}));setVideoUrl(url);setRendering(false);setProgress(100)};
    const scenes=story.scenes;const total=Math.min(duration,90)*1000;const perScene=total/scenes.length;rec.start(250);const start=performance.now();let lastProgress=-1;
    const frame=(now:number)=>{const elapsed=now-start;const idx=Math.min(scenes.length-1,Math.floor(elapsed/perScene));const local=(elapsed%perScene)/1000;draw(ctx,width,height,scenes[idx],idx,local);const nextProgress=Math.min(99,Math.floor(elapsed/total*100));if(nextProgress!==lastProgress){lastProgress=nextProgress;setProgress(nextProgress)}if(elapsed<total)rafRef.current=requestAnimationFrame(frame);else rec.stop()};
    rafRef.current=requestAnimationFrame(frame);
  }

  const w=format==="9:16"?360:640,h=format==="9:16"?640:360;
  return <main className="rs-shell"><header className="rs-top"><Link href="/" className="rs-back">← OMNIX GPT</Link><span>✦ ROBLOX STORY STUDIO</span></header>
    <section className="rs-wrap"><div className="rs-intro"><small>OMNIX CREATIVE WORKSPACE / 02</small><h1>Turn a story into<br/><b>a cinematic.</b></h1><p>Build a short Roblox-inspired story, get a scene-by-scene script, then render a lightweight animated video locally in your browser. Faster export settings reduce device load and file size.</p></div>
      <div className="rs-grid"><section className="rs-panel"><label htmlFor="idea">YOUR STORY IDEA</label><textarea id="idea" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={3000}/>
        <div className="rs-row"><div><label htmlFor="duration">LENGTH</label><select id="duration" value={duration} onChange={e=>setDuration(Number(e.target.value))}><option value={30}>30 seconds</option><option value={60}>60 seconds</option><option value={90}>90 seconds</option></select></div><div><label htmlFor="format">FORMAT</label><select id="format" value={format} onChange={e=>setFormat(e.target.value as Format)}><option>9:16</option><option>16:9</option></select></div></div>
        <label htmlFor="language">NARRATION LANGUAGE</label><select id="language" value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Filipino</option><option>Taglish</option><option>Spanish</option></select>
        <button className="rs-primary" onClick={()=>void createStory()} disabled={busy||!prompt.trim()}>{busy?"Creating your story…":"✦ Generate AI storyboard"}</button>
        {error&&<p className="rs-error">{error}</p>}
        <p className="rs-note">AI creates the story and scene plan using your existing Groq connection. Quick-render optimization: lower-resolution 24 FPS export, lighter video encoding, and progress updates only when the percentage changes. This keeps mobile rendering smoother. It still creates the current original blocky animation; AI-generated scene footage and voice tracks require a connected video/audio provider.</p>
      </section>
      <section className="rs-preview"><div className="rs-preview-head"><b>VIDEO PREVIEW</b><span>{format} · {duration}s</span></div><canvas ref={canvasRef} width={w} height={h}/><div className="rs-preview-actions"><button onClick={()=>void renderVideo()} disabled={!story||rendering}>{rendering?"Rendering…":"Render video"}</button>{videoUrl&&<a href={videoUrl} download="omnix-roblox-story.webm">↓ Download WebM</a>}</div>
        {rendering&&<div className="rs-progress"><i style={{width:progress+"%"}}/></div>}
      </section></div>
      {story&&<section className="rs-story"><div><small>AI STORYBOARD</small><h2>{story.title}</h2><p>{story.hook}</p></div><h3>Scene breakdown</h3><div className="rs-scenes">{story.scenes.map((s,i)=><article key={i}><span>SCENE {s.number||i+1} · {s.seconds}s</span><h4>{s.location}</h4><p>{s.action}</p><blockquote>{s.narration}</blockquote><small>CAMERA: {s.camera} · SOUND: {s.sound}</small></article>)}</div></section>}
      <footer>Made by <b>Ivan James Espino</b> · OMNIX GPT</footer>
    </section>
    <style jsx>{`
      .rs-shell{min-height:100dvh;background:radial-gradient(ellipse at 85% 0%,rgba(158,18,53,.23),transparent 42%),#08090d;color:#f6edf0;font-family:Inter,system-ui,sans-serif}
      .rs-top{height:66px;border-bottom:1px solid #29212a;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(18px,5vw,70px);font-size:10px;letter-spacing:2px;color:#ff8296}
      .rs-back{color:#f4e9ed;text-decoration:none;font-weight:800;letter-spacing:1px}
      .rs-wrap{max-width:1100px;margin:auto;padding:42px 22px 24px}.rs-intro small,.rs-story small{font-size:10px;letter-spacing:2px;color:#a99aa1;font-weight:800}
      .rs-intro h1{font-size:clamp(42px,7vw,68px);letter-spacing:-3px;line-height:1;margin:14px 0}.rs-intro h1 b{color:#ff5574}.rs-intro p{color:#a99ea5;max-width:550px;line-height:1.7;font-size:14px;margin-bottom:30px}
      .rs-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.9fr);gap:20px;align-items:start}.rs-panel,.rs-preview,.rs-story{border:1px solid #382630;border-radius:19px;padding:20px;background:linear-gradient(145deg,#1a1119,#0c0d13);box-shadow:0 20px 55px rgba(0,0,0,.24)}
      .rs-panel label{display:block;color:#b8a8af;font-size:10px;font-weight:800;letter-spacing:1.5px;margin:0 0 9px}.rs-panel textarea,.rs-panel select{width:100%;border:1px solid #49303a;border-radius:11px;background:#0b0c12;color:#fff;padding:12px;margin-bottom:18px;font:inherit}.rs-panel textarea{min-height:125px;resize:vertical;line-height:1.55}
      .rs-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rs-primary,.rs-preview-actions button{width:100%;min-height:48px;border:0;border-radius:12px;background:linear-gradient(110deg,#f34c70,#a8133b);color:white;font-weight:800}
      .rs-primary:disabled,.rs-preview-actions button:disabled{opacity:.45}.rs-note{color:#968991;font-size:10px;line-height:1.6;margin:13px 0 0}.rs-error{color:#ff9bad;font-size:12px}
      .rs-preview-head{display:flex;justify-content:space-between;color:#d9c6ce;font-size:10px;letter-spacing:1px;margin-bottom:13px}.rs-preview-head span{color:#a28c95}
      .rs-preview canvas{display:block;width:min(100%,360px);height:auto;max-height:65vh;object-fit:contain;margin:auto;border:1px solid #51303c;border-radius:12px;background:#111}
      .rs-preview-actions{display:flex;gap:9px;margin-top:13px}.rs-preview-actions button,.rs-preview-actions a{display:grid;place-items:center;min-height:44px;border-radius:10px;padding:0 13px;font-size:12px;text-decoration:none}.rs-preview-actions a{border:1px solid #713449;color:#ff9caf;white-space:nowrap}
      .rs-progress{height:5px;background:#33202a;border-radius:9px;overflow:hidden;margin-top:12px}.rs-progress i{display:block;height:100%;background:#ff5878}
      .rs-story{margin-top:20px}.rs-story h2{font-size:28px;margin:8px 0}.rs-story>div>p{color:#ff9bad}.rs-story h3{font-size:13px;letter-spacing:1px;margin:24px 0 12px}.rs-scenes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.rs-scenes article{padding:14px;border:1px solid #382630;border-radius:12px;background:#100e14}.rs-scenes article>span,.rs-scenes article>small{font-size:9px;letter-spacing:1px;color:#ff8296}.rs-scenes h4{margin:9px 0 5px}.rs-scenes p,.rs-scenes blockquote{font-size:12px;line-height:1.6;color:#c9bbc1;margin:6px 0}.rs-scenes blockquote{border-left:2px solid #e94368;padding-left:9px}.rs-wrap footer{text-align:center;color:#a18b94;font-size:10px;padding:22px}.rs-wrap footer b{color:#ff7188}
      @media(max-width:760px){.rs-wrap{padding:30px 14px 18px}.rs-grid{grid-template-columns:1fr}.rs-scenes{grid-template-columns:1fr}.rs-panel,.rs-preview,.rs-story{padding:15px}.rs-preview canvas{width:min(100%,300px)}.rs-intro h1{font-size:45px}}
    `}</style>
  </main>;
}
