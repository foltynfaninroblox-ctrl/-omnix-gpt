import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
type Message = { role: "user" | "assistant"; content: string };
type Call = { id: string; function: { name: string; arguments: string } };

const modes: Record<string,string> = {
  General:"Be accurate, helpful and direct. Ask only essential questions.",
  Coding:"Act as a senior engineer. Provide complete, secure, maintainable code and honest test status.",
  Roblox:"Specialize in Roblox Studio Luau. Give exact script placement and secure server-authoritative designs.",
  Debugger:"Debug methodically, separate evidence from hypotheses, and give the smallest safe fix first.",
  Research:"Separate facts, inferences and uncertainty. Never invent sources or claim live browsing.",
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
 {type:"function",function:{name:"create_task_plan",description:"Create an ordered plan for a complex task before doing the work.",parameters:{type:"object",properties:{goal:{type:"string"},steps:{type:"array",items:{type:"string"}}},required:["goal","steps"],additionalProperties:false}}},
 {type:"function",function:{name:"calculate",description:"Calculate arithmetic using numbers, + - * / ^ and parentheses.",parameters:{type:"object",properties:{expression:{type:"string"}},required:["expression"],additionalProperties:false}}},
 {type:"function",function:{name:"analyze_text",description:"Return exact character, word, line and code-fence counts for text.",parameters:{type:"object",properties:{text:{type:"string"}},required:["text"],additionalProperties:false}}},
 {type:"function",function:{name:"verify_requirements",description:"Check whether each required phrase appears in a draft. This is a text check, not a runtime test.",parameters:{type:"object",properties:{draft:{type:"string"},requirements:{type:"array",items:{type:"string"}}},required:["draft","requirements"],additionalProperties:false}}}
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
function execute(name:string,raw:string):string {
 const a=JSON.parse(raw||"{}");
 if(name==="create_task_plan"){const steps=Array.isArray(a.steps)?a.steps.filter((x:unknown)=>typeof x==="string").slice(0,12):[];return JSON.stringify({goal:String(a.goal||"").slice(0,500),steps:steps.map((title:string,i:number)=>({number:i+1,title,status:"planned"})),note:"Planning only; a planned step is not a completed action."})}
 if(name==="calculate")return JSON.stringify({expression:a.expression,result:calc(String(a.expression||""))});
 if(name==="analyze_text"){const s=String(a.text||"").slice(0,20000);return JSON.stringify({characters:s.length,words:(s.trim().match(/\S+/g)||[]).length,lines:s?s.split(/\r?\n/).length:0,codeBlocks:(s.match(/```/g)||[]).length/2})}
 if(name==="verify_requirements"){const d=String(a.draft||"").toLowerCase(),r=Array.isArray(a.requirements)?a.requirements.filter((x:unknown)=>typeof x==="string").slice(0,20):[];const results=r.map((requirement:string)=>({requirement,present:d.includes(requirement.toLowerCase())}));return JSON.stringify({passed:results.filter((x:{present:boolean})=>x.present).length,total:results.length,results,limitation:"Text-presence check only; this does not prove runtime correctness."})}
 throw Error("Tool unavailable");
}

export async function POST(request:NextRequest) {
 const key=process.env.GROQ_API_KEY;
 if(!key)return NextResponse.json({error:"Groq is not configured. Add GROQ_API_KEY to Vercel environment variables."},{status:503});
 let body:{messages?:Message[];mode?:string;plugin?:string};try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request body."},{status:400})}
 const mode=body.mode&&modes[body.mode]?body.mode:"General",plugin=body.plugin&&plugins[body.plugin]!==undefined?body.plugin:"none",messages=body.messages;
 if(!Array.isArray(messages)||!messages.length||messages.length>30)return NextResponse.json({error:"Send between 1 and 30 recent messages."},{status:400});
 const clean=messages.map(m=>m&&(m.role==="user"||m.role==="assistant")&&typeof m.content==="string"?{role:m.role,content:m.content.slice(0,30000)}:null);
 if(clean.some(x=>x===null)||!clean.some(x=>x?.role==="user"))return NextResponse.json({error:"Invalid messages or missing user message."},{status:400});
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),55000),used:string[]=[],activity=["Understanding your request"];
 const conversation:any[]=[{role:"system",content:`You are OMNIX GPT, a reliable tool-using assistant. Mode: ${mode}. ${modes[mode]} ${plugins[plugin]}
For complex tasks, call create_task_plan, then use available tools where helpful, then verify relevant results. Use only supplied tools. Never claim web browsing, arbitrary code execution, file edits, deployment, or external actions. A plan is not execution. Report completed versus pending work honestly. Use calculate for arithmetic. Use analyze_text for exact text metrics. Use verify_requirements for textual checklist checks and explain its limits. Never reveal private chain-of-thought. Never claim tests ran unless a test runner actually ran.`},...clean];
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
   for(const c of calls.slice(0,4)){const name=c.function.name;activity.push("Using "+name.replace(/_/g," "));try{const result=execute(name,c.function.arguments);used.push(name);conversation.push({role:"tool",tool_call_id:c.id,name,content:result})}catch(e){conversation.push({role:"tool",tool_call_id:c.id,name,content:JSON.stringify({error:e instanceof Error?e.message:"Tool failed"})})}}
   if(turn===4)conversation.push({role:"system",content:"Tool limit reached. Summarize only what was actually completed."});
  }
  if(!reply){const res=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`},body:JSON.stringify({model:process.env.GROQ_MODEL||"openai/gpt-oss-120b",max_tokens:4096,temperature:0.2,messages:conversation}),signal:controller.signal});const d=await res.json().catch(()=>null);reply=d?.choices?.[0]?.message?.content||""}
  if(!reply.trim())return NextResponse.json({error:"OMNIX could not produce a final response."},{status:502});
  activity.push("Reviewing tool results and task status","Preparing final result");
  return NextResponse.json({reply,activitySteps:activity,toolsUsed:used,verified:used.includes("verify_requirements")});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.name==="AbortError"?"OMNIX took too long to respond.":"Could not connect to Groq. Check your deployment."},{status:504})}
 finally{clearTimeout(timeout)}
}
