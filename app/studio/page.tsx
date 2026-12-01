"use client";

import Link from "next/link";
import { useState } from "react";

type Ratio = "9:16" | "16:9" | "1:1";
type Style = "Cinematic" | "Realistic" | "3D animation" | "Anime" | "Cartoon" | "Horror" | "Documentary" | "Roblox-inspired";
type Scene = { number:number; seconds:number; location?:string; action?:string; camera?:string; caption?:string; narration?:string; mood?:string; sound?:string };

export default function VideoStudio(){
  const [prompt,setPrompt]=useState("");
  const [style,setStyle]=useState<Style>("Cinematic");
  const [ratio,setRatio]=useState<Ratio>("9:16");
  const [duration,setDuration]=useState(30);
  const [language,setLanguage]=useState("English");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [storyboard,setStoryboard]=useState<any>(null);

  async function create(){
    if(!prompt.trim()||busy)return;
    setBusy(true);setError("");setStoryboard(null);
    try{
      const response=await fetch("/api/storyboard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:prompt.trim(),duration,format:ratio,language,style})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not create your video plan.");
      setStoryboard(data.storyboard);
    }catch(e){setError(e instanceof Error?e.message:"Something went wrong. Please try again.");}
    finally{setBusy(false);}
  }
  function downloadPlan(){
    if(!storyboard)return;
    const blob=new Blob([JSON.stringify({prompt,style,ratio,duration,storyboard},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="omnix-video-storyboard.json";a.click();URL.revokeObjectURL(url);
  }

  return <main className="vs-shell">
    <header className="vs-top"><Link href="/" className="vs-brand"><span className="vs-mark">O</span><span>OMNIX <small>GPT</small></span></Link><div className="vs-top-right"><span className="vs-live-dot"/> CREATIVE STUDIO <span className="vs-version">BETA</span></div></header>
    <div className="vs-wrap">
      <section className="vs-hero"><div className="vs-eyebrow">OMNIX CREATIVE ENGINE / VIDEO</div><h1>Turn your words<br/><em>into worlds.</em></h1><p>Describe the video you imagine. OMNIX will shape it into a scene-by-scene production plan, with camera direction, action, captions and narration.</p></section>
      <div className="vs-grid">
        <section className="vs-panel vs-form">
          <div className="vs-panel-title"><span>01 / YOUR IDEA</span><b>✦</b></div>
          <label htmlFor="video-prompt">WHAT SHOULD HAPPEN IN YOUR VIDEO?</label>
          <textarea id="video-prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={3000} placeholder="Example: A lone astronaut discovers a glowing ocean beneath the ice of Europa. The camera dives underwater as enormous lights awaken in the distance…"/>
          <div className="vs-counter">{prompt.length}/3000</div>
          <label>VISUAL STYLE</label>
          <div className="vs-styles">{(["Cinematic","Realistic","3D animation","Anime","Cartoon","Horror","Documentary","Roblox-inspired"] as Style[]).map(s=><button key={s} className={style===s?"active":""} onClick={()=>setStyle(s)}>{s}</button>)}</div>
          <label>FRAME</label><div className="vs-choice">{(["9:16","16:9","1:1"] as Ratio[]).map(r=><button key={r} className={ratio===r?"active":""} onClick={()=>setRatio(r)}><b>{r}</b><small>{r==="9:16"?"Vertical":r==="16:9"?"Widescreen":"Square"}</small></button>)}</div>
          <div className="vs-two"><div><label>DURATION</label><select value={duration} onChange={e=>setDuration(Number(e.target.value))}><option value={30}>30 seconds</option><option value={60}>60 seconds</option><option value={90}>90 seconds</option></select></div><div><label>NARRATION LANGUAGE</label><select value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Filipino</option><option>Spanish</option><option>Japanese</option></select></div></div>
          <button className="vs-generate" disabled={!prompt.trim()||busy} onClick={()=>void create()}>{busy?<><span className="vs-spinner"/> Building your scenes…</>:"✦  Generate video plan"}</button>
          {error&&<div className="vs-error">{error}</div>}
          <div className="vs-disclaimer">Storyboard generation uses OMNIX's connected AI endpoint. Rendering finished video files and generating cloned voice audio require separate media-provider credentials; no silent stickman animation will be substituted.</div>
        </section>
        <section className="vs-output">
          <div className="vs-output-head"><span>02 / PRODUCTION BOARD</span><span className="vs-status">{storyboard?"PLAN READY":busy?"WORKING":"AWAITING IDEA"}</span></div>
          {!storyboard&&!busy&&<div className="vs-empty"><div className="vs-orbit"><span>✦</span></div><h2>Your next video starts here.</h2><p>Your scene list, narration draft and camera directions will appear in this space.</p><div className="vs-empty-tags"><span>SCENES</span><span>CAMERA</span><span>NARRATION</span><span>CAPTIONS</span></div></div>}
          {busy&&<div className="vs-loading"><div className="vs-loader"/><h2>Directing your video…</h2><p>Building the story, visual beats and scene sequence.</p></div>}
          {storyboard&&<div className="vs-result"><div className="vs-result-title"><div><span className="vs-eyebrow">YOUR PROJECT</span><h2>{storyboard.title||"Untitled video"}</h2></div><button onClick={downloadPlan}>↓ Export plan</button></div>{storyboard.hook&&<div className="vs-hook"><small>OPENING HOOK</small><p>{storyboard.hook}</p></div>}{Array.isArray(storyboard.scenes)&&storyboard.scenes.map((scene:Scene,i:number)=><article className="vs-scene" key={scene.number||i}><div className="vs-scene-num">{String(scene.number||i+1).padStart(2,"0")}<small>{scene.seconds||"—"}s</small></div><div className="vs-scene-body"><h3>{scene.location||"Scene "+(i+1)}</h3><p>{scene.action}</p>{scene.camera&&<div><b>CAMERA</b> {scene.camera}</div>}{scene.caption&&<div><b>CAPTION</b> {scene.caption}</div>}{scene.narration&&<div><b>NARRATION</b> {scene.narration}</div>}{scene.sound&&<div><b>SOUND</b> {scene.sound}</div>}</div></article>)}{storyboard.narration&&<div className="vs-narration"><small>FULL NARRATION DRAFT</small><p>{storyboard.narration}</p></div>}<div className="vs-next-step">PRODUCTION PLAN COMPLETE <span>Video rendering is not connected yet.</span></div></div>}
        </section>
      </div>
      <footer className="vs-footer">Made by <b>Ivan James Espino</b><span>OMNIX GPT · VIDEO STUDIO</span></footer>
    </div>
    <style jsx>{`
      .vs-shell{min-height:100dvh;background:radial-gradient(ellipse at 78% 2%,rgba(151,19,53,.2),transparent 35%),#08090d;color:#f7f1f4;font-family:Inter,system-ui,sans-serif}.vs-top{height:68px;border-bottom:1px solid #29222a;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(16px,5vw,68px)}.vs-brand{display:flex;gap:10px;align-items:center;text-decoration:none;color:#fff;font-weight:900;letter-spacing:2px}.vs-brand small{font-size:9px;color:#f05b7a}.vs-mark{width:30px;height:30px;border:1px solid #e84a6c;color:#ff7892;border-radius:9px;display:grid;place-items:center;box-shadow:0 0 17px #8e1a39;font-size:19px}.vs-top-right{font-size:9px;letter-spacing:2px;color:#b8aab2}.vs-live-dot{display:inline-block;width:6px;height:6px;background:#ff526f;border-radius:50%;box-shadow:0 0 9px #ff526f;margin-right:8px}.vs-version{border:1px solid #613043;border-radius:5px;padding:4px 6px;color:#ff8ba1;margin-left:8px}.vs-wrap{max-width:1180px;margin:auto;padding:44px 22px 20px}.vs-eyebrow{font-size:10px;letter-spacing:2.4px;color:#fa7892;font-weight:800}.vs-hero h1{font-size:clamp(43px,6vw,68px);line-height:.99;letter-spacing:-3px;margin:15px 0}.vs-hero h1 em{font-style:normal;color:#ff5575}.vs-hero>p{max-width:590px;color:#a99da5;font-size:14px;line-height:1.7;margin-bottom:30px}.vs-grid{display:grid;grid-template-columns:minmax(0,.94fr) minmax(0,1.06fr);gap:18px;align-items:start}.vs-panel,.vs-output{border:1px solid #352630;background:linear-gradient(145deg,rgba(25,17,24,.97),rgba(12,13,19,.98));border-radius:19px;padding:21px;min-width:0;box-shadow:0 18px 55px #0005}.vs-panel-title,.vs-output-head{display:flex;justify-content:space-between;align-items:center;color:#c5b4bd;font-size:10px;letter-spacing:2px;font-weight:800;margin-bottom:22px}.vs-panel-title b{color:#ff6883;font-size:18px}.vs-form label{display:block;color:#b7aab2;font-size:9px;letter-spacing:1.6px;font-weight:800;margin:18px 0 9px}.vs-form textarea{width:100%;min-height:128px;resize:vertical;background:#0b0c12;border:1px solid #4a303b;border-radius:11px;padding:13px;color:#fff;font:13px/1.6 system-ui;outline:none}.vs-form textarea:focus{border-color:#e34a6c}.vs-counter{text-align:right;color:#82757e;font-size:9px;margin-top:5px}.vs-styles{display:flex;flex-wrap:wrap;gap:7px}.vs-styles button,.vs-choice button{border:1px solid #3e303a;background:#111119;color:#c9bdc4;border-radius:9px;padding:9px 11px;font-size:11px}.vs-styles button.active,.vs-choice button.active{border-color:#ed5273;color:#ff91a5;background:#5b172b55}.vs-choice{display:flex;gap:8px}.vs-choice button{flex:1;text-align:left}.vs-choice b,.vs-choice small{display:block}.vs-choice small{font-size:9px;color:#92848e;margin-top:4px}.vs-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.vs-two select{width:100%;background:#111119;color:#eee;border:1px solid #44313b;border-radius:9px;padding:11px;font-size:12px}.vs-generate{width:100%;margin-top:22px;border:0;border-radius:11px;padding:15px;background:linear-gradient(110deg,#fa466a,#a91541);color:#fff;font-weight:900;box-shadow:0 9px 25px #bd174033}.vs-generate:disabled{opacity:.6}.vs-disclaimer{font-size:10px;line-height:1.6;color:#8e818a;margin-top:13px}.vs-error{margin-top:12px;padding:10px;border:1px solid #813349;background:#3a1221;border-radius:9px;color:#ff9caf;font-size:12px}.vs-output{min-height:560px}.vs-status{font-size:9px;color:#ff8ba1;border:1px solid #673046;border-radius:20px;padding:6px 9px}.vs-empty,.vs-loading{min-height:470px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:20px}.vs-orbit{width:105px;height:105px;border:1px solid #773249;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 45px #b61e4933,inset 0 0 30px #b61e4922;margin-bottom:20px}.vs-orbit span{font-size:34px;color:#ff6b87;text-shadow:0 0 20px #ff4368}.vs-empty h2,.vs-loading h2{font-size:19px;margin:0 0 8px}.vs-empty p,.vs-loading p{font-size:12px;color:#938690;max-width:290px;line-height:1.6}.vs-empty-tags{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:16px}.vs-empty-tags span{font-size:8px;letter-spacing:1px;color:#d17b8e;border:1px solid #55303d;border-radius:20px;padding:6px 8px}.vs-spinner,.vs-loader{display:inline-block;width:14px;height:14px;border:2px solid #ffffff55;border-top-color:white;border-radius:50%;animation:spin .8s linear infinite}.vs-loader{width:40px;height:40px;border:3px solid #512535;border-top-color:#ff5575;margin-bottom:22px}@keyframes spin{to{transform:rotate(360deg)}}.vs-result-title{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:18px}.vs-result-title h2{font-size:21px;margin:7px 0}.vs-result-title button{background:#28151f;border:1px solid #874057;border-radius:8px;padding:9px;color:#ff9caf;font-size:10px;white-space:nowrap}.vs-hook,.vs-narration{padding:13px;background:#25141e;border:1px solid #593044;border-radius:10px;margin-bottom:13px}.vs-hook small,.vs-narration small{font-size:9px;letter-spacing:1.5px;color:#ff829a}.vs-hook p,.vs-narration p{font-size:12px;line-height:1.6;color:#f1e2e8;margin:8px 0 0}.vs-scene{display:flex;gap:13px;border-bottom:1px solid #332630;padding:15px 0}.vs-scene-num{font-size:17px;font-weight:900;color:#ff7892;min-width:34px}.vs-scene-num small{display:block;font-size:9px;color:#9d8994;font-weight:500;margin-top:3px}.vs-scene-body{min-width:0}.vs-scene h3{font-size:13px;margin:1px 0 6px}.vs-scene p{font-size:11px;line-height:1.6;color:#c1b4bc;margin:0 0 7px}.vs-scene-body div{font-size:10px;color:#a99aa3;line-height:1.6;margin-top:4px}.vs-scene-body b{font-size:8px;letter-spacing:1px;color:#ff8ca2;margin-right:5px}.vs-next-step{margin-top:16px;padding:12px;background:#15131a;border-radius:9px;color:#ff8ca2;font-size:9px;letter-spacing:1px}.vs-next-step span{display:block;color:#9e929a;letter-spacing:0;font-size:10px;margin-top:6px}.vs-footer{display:flex;justify-content:space-between;color:#8e818a;font-size:10px;padding:27px 2px}.vs-footer b{color:#ff8ba1}.vs-footer span{letter-spacing:1.5px;font-size:8px}@media(max-width:800px){.vs-wrap{padding:32px 14px 15px}.vs-grid{grid-template-columns:1fr}.vs-hero h1{font-size:48px}.vs-output{min-height:400px}.vs-empty,.vs-loading{min-height:320px}.vs-panel,.vs-output{padding:16px}.vs-footer{gap:8px;flex-wrap:wrap}.vs-top-right{font-size:8px;letter-spacing:1px}}@media(max-width:390px){.vs-two{grid-template-columns:1fr}.vs-styles button{font-size:10px;padding:8px}}
    `}</style>
  </main>;
}
