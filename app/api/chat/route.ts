import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
type Message = { role: "user" | "assistant"; content: string };
type Call = { id: string; function: { name: string; arguments: string } };

const modes: Record<string,string> = {
  General:"Be accurate, helpful and direct. Ask only essential questions.",
  Coding:"Act as a senior engineer. Provide complete, secure, maintainable code and honest test status.",
  Roblox:"Specialize in Roblox Studio Luau. Give exact script placement and secure server-authoritative designs.",
  Debugger:"Debug methodically, separate evidence from hypotheses, and give the smallest safe fix first.",
  Research:"Separate facts, inferences and uncertainty. Use web_search and read_webpage for current information when useful, and cite the URLs returned by those tools.",
  Creative:"Create original work while following the user's constraints.",
  Math:"Solve carefully, show essential steps and verify calculations."
};
const plugins: Record<string,string> = {
  none:"", code:"Focus on complete maintainable code, exact file placement, security and testing.",
  roblox:"Put complete Luau scripts in standalone fenced code blocks with filename=\"DescriptiveName.lua\" and explain exact Studio placement.",
  research:"Be careful with facts and uncertainty. Never fabricate citations.",
  writing:"Produce polished writing that preserves the user's meaning.",
  robloxstory:"Create Roblox-inspired stories, storyboards and prompts. Never claim to render video.",
  stickman:"Create stick-figure storyboards, narration and scene prompts. Never claim to render video."
};
const tools = [
 {type:"function",function:{name:"create_task_plan",description:"Create an ordered plan for a complex task.",parameters:{type:"object",properties:{goal:{type:"string"},steps:{type:"array",items:{type:"string"}}},required:["goal","steps"],additionalProperties:false}}},
 {type:"function",function:{name:"calculate",description:"Calculate arithmetic.",parameters:{type:"object",properties:{expression:{type:"string"}},required:["expression"],additionalProperties:false}}},
 {type:"function",function:{name:"analyze_text",description:"Count characters, words and lines.",parameters:{type:"object",properties:{text:{type:"string"}},required:["text"],additionalProperties:false}}},
 {type:"function",function:{name:"verify_requirements",description:"Check required phrases in a draft; text check only.",parameters:{type:"object",properties:{draft:{type:"string"},requirements:{type:"array",items:{type:"string"}}},required:["draft","requirements"],additionalProperties:false}}},
 {type:"function",function:{name:"web_search",description:"Search the public web for current information and return result URLs.",parameters:{type:"object",properties:{query:{type:"string"}},required:["query"],additionalProperties:false}}},
 {type:"function",function:{name:"read_webpage",description:"Read a public HTTPS webpage.",parameters:{type:"object",properties:{url:{type:"string"}},required:["url"],additionalProperties:false}}},
 {type:"function",function:{name:"run_code",description:"Run JavaScript or Python in a remote isolated code sandbox. Never send secrets.",parameters:{type:"object",properties:{language:{type:"string",enum:["javascript","python"]},code:{type:"string"},stdin:{type:"string"}},required:["language","code"],additionalProperties:false}}},
 {type:"function",function:{name:"create_workspace_file",description:"Create a file in the user's browser-persisted workspace.",parameters:{type:"object",properties:{path:{type:"string"},content:{type:"string"}},required:["path","content"],additionalProperties:false}}},
 {type:"function",function:{name:"edit_workspace_file",description:"Edit an existing workspace file.",parameters:{type:"object",properties:{path:{type:"string"},content:{type:"string"}},required:["path","content"],additionalProperties:false}}},
 {type:"function",function:{name:"list_workspace_files",description:"List files in the user's workspace.",parameters:{type:"object",properties:{},additionalProperties:false}}},
 {type:"function",function:{name:"debug_code",description:"Run JavaScript or Python in the sandbox and return runtime errors/output for debugging.",parameters:{type:"object",properties:{language:{type:"string",enum:["javascript","python"]},code:{type:"string"}},required:["language","code"],additionalProperties:false}}}
];

function calc(s:string):number {
 if(s.length>160||!/^[0-9+\-*/().\s^]+$/.test(s)) throw Error("Only basic arithmetic is supported.");
 const t=s.match(/\d+(?:\.\d+)?|[()+\-*/^]/g)||[]; if(t.join("")!==s.replace(/\s/g,"")) throw Error("Invalid expression.");
 let i=0; const peek=()=>t[i], take=()=>t[i++];
 function atom():number {if(peek()==="+"){take();return atom()} if(peek()==="-"){take();return -atom()} if(peek()==="("){take();const v=add();if(take()!==")")throw Error("Missing )");return v} const n=take();if(!n||!/^\d+(?:\.\d+)?$/.test(n))throw Error("Expected a number");return Number(n)}
 function pow():number{let v=atom();if(peek()==="^"){take();v=v**pow()}return v}
 function mul():number{let v=pow();while(peek()==="*"||peek()==="/"){const op=take(),r=pow();v=op==="*"?v*r:v/r}return v}
 function add():number{let v=mul();while(peek()==="+"||peek()==="-"){const op=take(),r=mul();v=op==="+"?v+r:v-r}return v}
 const result=add();if(i!==t.length||!Number.isFinite(result))throw Error("Invalid or non-finite result");return result;
}

type WorkspaceFile={path:string;content:string;updatedAt?:number};
function safePath(v:string){const p=String(v||"").replace(/\\/g,"/").trim();if(!p||p.length>120||p.startsWith("/")||p.split("/").some(x=>!x||x==="."||x==="..")||!/^[a-zA-Z0-9._/-]+$/.test(p))throw Error("Use a safe relative file path.");return p}
async function publicPage(raw:string){
 let u=new URL(raw);if(u.protocol!=="https:"||u.username||u.password||u.port)throw Error("Only public HTTPS URLs are allowed.");
 const host=u.hostname.toLowerCase();if(host==="localhost"||host.endsWith(".local")||host.endsWith(".localhost")||/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(host)||host.includes(":"))throw Error("Private network URLs are blocked.");
 const {lookup}=await import("node:dns/promises");const ips=await lookup(host,{all:true}).catch(()=>[]);if(!ips.length||ips.some(x=>/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(x.address)||/^f[cd]|^fe80:/i.test(x.address)||x.address==="::1"))throw Error("Only public hostnames are allowed.");
 for(let n=0;n<4;n++){const r=await fetch(u,{redirect:"manual",signal:AbortSignal.timeout(10000),headers:{"User-Agent":"OMNIX-Research/1.0"}});if([301,302,303,307,308].includes(r.status)){const l=r.headers.get("location");if(!l)throw Error("Invalid redirect");u=new URL(l,u);if(u.protocol!=="https:"||u.username||u.password||u.port||u.hostname==="localhost"||u.hostname.endsWith(".local")||u.hostname.endsWith(".localhost")||/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(u.hostname)||u.hostname.includes(":"))throw Error("Blocked unsafe redirect");const redirectIps=await lookup(u.hostname,{all:true}).catch(()=>[]);if(!redirectIps.length||redirectIps.some(x=>/^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(x.address)||/^f[cd]|^fe80:/i.test(x.address)||x.address==="::1"))throw Error("Redirect target is not public");continue}if(!r.ok)throw Error("Webpage returned HTTP "+r.status);const ct=r.headers.get("content-type")||"";if(!/text\/(html|plain)|application\/xhtml\+xml/i.test(ct))throw Error("Unsupported webpage content type");const h=(await r.text()).slice(0,100000);return ("URL: "+u+"\n"+h.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/\s+/g," ").trim()).slice(0,10000)}throw Error("Too many redirects")
}
async function webSearch(q:string){const r=await fetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q.slice(0,300)),{headers:{"User-Agent":"Mozilla/5.0 OMNIX/1.0"},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("Search provider HTTP "+r.status);const h=(await r.text()).slice(0,250000);const pattern=/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;const m:RegExpExecArray[]=[];let match:RegExpExecArray|null;while((match=pattern.exec(h))!==null&&m.length<8){m.push(match)}const clean=(x:string)=>x.replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/\s+/g," ").trim();return m.length?m.map((x,i)=>(i+1)+". "+clean(x[2])+"\n"+clean(x[3])+"\nURL: "+x[1]).join("\n\n"):"No search results returned."}
async function sandbox(language:string,code:string,stdin=""){if(!["javascript","python"].includes(language)||!code.trim()||code.length>12000)throw Error("Only JavaScript/Python snippets up to 12 KB are supported.");const lang=language==="javascript"?"javascript":"python",version=language==="javascript"?"18.15.0":"3.10.0";const r=await fetch("https://emkc.org/api/v2/piston/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({language:lang,version,files:[{name:lang==="javascript"?"main.js":"main.py",content:code}],stdin:String(stdin).slice(0,2000),run_timeout:8000,compile_timeout:8000}),signal:AbortSignal.timeout(12000)});const d=await r.json().catch(()=>null);if(!r.ok||!d?.run)throw Error("Sandbox unavailable or request rejected");const x=d.run;return JSON.stringify({language,exitCode:x.code,stdout:String(x.stdout||"").slice(0,6000),stderr:String(x.stderr||"").slice(0,6000),success:x.code===0&&!x.signal,service:"Piston isolated execution"})}


async function execute(name:string,raw:string,w:Record<string,WorkspaceFile>):Promise<string>{
 const a=JSON.parse(raw||"{}");
 if(name==="create_task_plan"){const xs=Array.isArray(a.steps)?a.steps.filter((x:unknown)=>typeof x==="string").slice(0,12):[];return JSON.stringify({goal:String(a.goal||"").slice(0,500),steps:xs.map((title:string,i:number)=>({number:i+1,title,status:"planned"})),note:"A plan is not execution."})}
 if(name==="calculate")return JSON.stringify({expression:a.expression,result:calc(String(a.expression||""))});
 if(name==="analyze_text"){const t=String(a.text||"").slice(0,20000);return JSON.stringify({characters:t.length,words:(t.trim().match(/\S+/g)||[]).length,lines:t?t.split(/\r?\n/).length:0})}
 if(name==="verify_requirements"){const d=String(a.draft||"").toLowerCase(),rs=Array.isArray(a.requirements)?a.requirements.slice(0,20):[];const results=rs.map((r:string)=>({requirement:r,present:d.includes(String(r).toLowerCase())}));return JSON.stringify({results,passed:results.filter((x:{present:boolean})=>x.present).length,total:results.length,limitation:"Text-only check; not a runtime test."})}
 if(name==="web_search")return await webSearch(String(a.query||""));
 if(name==="read_webpage")return await publicPage(String(a.url||""));
 if(name==="run_code"||name==="debug_code")return await sandbox(String(a.language||""),String(a.code||""),String(a.stdin||""));
 if(name==="list_workspace_files")return JSON.stringify(Object.values(w).map(x=>({path:x.path,characters:x.content.length})));
 if(name==="create_workspace_file"||name==="edit_workspace_file"){const path=safePath(String(a.path||"")),content=String(a.content??""),exists=!!w[path];if(content.length>50000)throw Error("File limit is 50 KB");if(name==="create_workspace_file"&&exists)throw Error("File already exists; use edit_workspace_file");if(name==="edit_workspace_file"&&!exists)throw Error("File not found; use create_workspace_file");if(!exists&&Object.keys(w).length>=30)throw Error("Workspace limit is 30 files");w[path]={path,content,updatedAt:Date.now()};return JSON.stringify({success:true,path,action:exists?"updated":"created",characters:content.length,storage:"Browser workspace"})}
 throw Error("Tool unavailable")
}

export async function POST(request:NextRequest) {
 const key=process.env.GROQ_API_KEY;
 if(!key)return NextResponse.json({error:"Groq is not configured. Add GROQ_API_KEY to Vercel environment variables."},{status:503});
 let body:{messages?:Message[];mode?:string;plugin?:string;workspaceFiles?:WorkspaceFile[]};try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request body."},{status:400})}
 const mode=body.mode&&modes[body.mode]?body.mode:"General",plugin=body.plugin&&plugins[body.plugin]!==undefined?body.plugin:"none",messages=body.messages;
 if(!Array.isArray(messages)||!messages.length||messages.length>30)return NextResponse.json({error:"Send between 1 and 30 recent messages."},{status:400});
 const clean=messages.map(m=>m&&(m.role==="user"||m.role==="assistant")&&typeof m.content==="string"?{role:m.role,content:m.content.slice(0,30000)}:null);
 if(clean.some(x=>x===null)||!clean.some(x=>x?.role==="user"))return NextResponse.json({error:"Invalid messages or missing user message."},{status:400});
 const workspace:Record<string,WorkspaceFile>={};for(const f of Array.isArray(body.workspaceFiles)?body.workspaceFiles.slice(0,30):[]){try{const path=safePath(f.path);if(typeof f.content==="string"&&f.content.length<=50000)workspace[path]={path,content:f.content,updatedAt:f.updatedAt}}catch{}}
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),55000),used:string[]=[],activity=["Understanding your request"];
 const conversation:any[]=[{role:"system",content:`You are OMNIX GPT, a reliable tool-using assistant. Mode: ${mode}. ${modes[mode]} ${plugins[plugin]}
Plan complex tasks, then execute using supplied tools and verify outcomes. web_search/read_webpage provide live public web access. run_code/debug_code send code to the external Piston sandbox; never send secrets. Workspace files are returned to the browser for local persistence, not server disk. Report completed versus pending work honestly. Never reveal private chain-of-thought or claim tests ran without a real test runner.`},...clean];
 try {
  let reply="";
  for(let turn=0;turn<5;turn++){
   const res=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`},body:JSON.stringify({model:process.env.GROQ_MODEL||"openai/gpt-oss-120b",max_tokens:4096,temperature:0.2,messages:conversation,tools,tool_choice:"auto"}),signal:controller.signal,cache:"no-store"});
   const data=await res.json().catch(()=>null);
   if(!res.ok){const msg=typeof data?.error?.message==="string"?data.error.message:"Groq rejected the request.";console.error("Groq API error:",res.status,msg);return NextResponse.json({error:res.status===429?"Groq's usage limit was reached. Wait and try again.":res.status===401?"Groq API key was rejected. Check GROQ_API_KEY.":msg},{status:res.status===429?429:res.status===401?401:502})}
   const m=data?.choices?.[0]?.message;if(!m)return NextResponse.json({error:"Groq returned an empty response."},{status:502});
   const calls:Call[]=Array.isArray(m.tool_calls)?m.tool_calls:[];
   if(!calls.length){reply=typeof m.content==="string"?m.content:"";break}
   conversation.push({role:"assistant",content:m.content||null,tool_calls:calls});
   for(const c of calls.slice(0,4)){const name=c.function.name;activity.push("Using "+name.replace(/_/g," "));try{const result=await execute(name,c.function.arguments,workspace);used.push(name);conversation.push({role:"tool",tool_call_id:c.id,name,content:result})}catch(e){conversation.push({role:"tool",tool_call_id:c.id,name,content:JSON.stringify({error:e instanceof Error?e.message:"Tool failed"})})}}
   if(turn===4)conversation.push({role:"system",content:"Tool limit reached. Summarize only what was actually completed."});
  }
  if(!reply){const res=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`},body:JSON.stringify({model:process.env.GROQ_MODEL||"openai/gpt-oss-120b",max_tokens:4096,temperature:0.2,messages:conversation}),signal:controller.signal});const d=await res.json().catch(()=>null);reply=d?.choices?.[0]?.message?.content||""}
  if(!reply.trim())return NextResponse.json({error:"OMNIX could not produce a final response."},{status:502});
  activity.push("Reviewing tool results and task status","Preparing final result");
  return NextResponse.json({reply,activitySteps:activity,toolsUsed:used,verified:used.includes("verify_requirements")||used.includes("run_code")||used.includes("debug_code"),workspaceFiles:Object.values(workspace)});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.name==="AbortError"?"OMNIX took too long to respond.":"Could not connect to Groq. Check your deployment."},{status:504})}
 finally{clearTimeout(timeout)}
}
