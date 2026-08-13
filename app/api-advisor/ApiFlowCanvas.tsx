"use client";
import { Dispatch, FormEvent, SetStateAction, useEffect, useMemo, useState } from "react";
import { Background, Controls, Edge, Handle, MarkerType, Node, NodeProps, Position, ReactFlow, useEdgesState, useNodesState } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

type Recommendation={id:string;name:string;provider:string;reason:string;caveat:string;bestFor:string[];sdkLanguages:string[];auth:string;secretPlacement:string;costProfile:string;docsUrl:string;pricingUrl:string;verificationStatus:"verified"|"unverified";sourceStatus:"reachable"|"unavailable"|"not-checked";checkedAt:string};
type Integration={dataFlow:string;clientResponsibilities:string[];serverResponsibilities:string[];environmentVariables:string[];setupSteps:string[];codeSample:string};
type Capability={capability:string;reasonNeeded:string;primary:Recommendation;alternatives:Recommendation[];integration:Integration};
type Plan={title:string;summary:string;capabilities:Capability[];stackFlow:Array<{from:string;to:string;data:string}>;warnings:string[]};
type OpenSourceOption={id:string;name:string;repo:string;capabilities:string[];summary:string;adoption:"foundation"|"integrate"|"reference";license:string;selfHost:string;stacks:string[];covers:string[];missing:string[];licenseNote:string;hosting:{runtime:string;compute:string;data:string;network:string;deployment:string;operations:"Low"|"Medium"|"High"};github:{url:string;stars:number|null;forks:number|null;openIssues:number|null;lastPush:string|null;archived:boolean;live:boolean}};
type Detail={kind:"provider";item:Recommendation}|{kind:"integration";title:string;item:Integration}|{kind:"capability";item:Capability}|{kind:"opensource";item:OpenSourceOption;replacements:Array<{capability:string;api:string;action:string}>;retained:Array<{capability:string;api:string}>};
type ThreadData={kind:"project"|"capability"|"provider"|"integration"|"boundary"|"data"|"opensource"|"adoption";index:number;label:string;eyebrow:string;description:string;meta?:string;status?:"primary"|"alternative";logoDomain?:string;hosting?:{runtime:string;compute:string;deployment:string;operations:string};outputs:number;open?:()=>void};
type ThreadNode=Node<ThreadData>;
const names:Record<string,string>={calls:"Voice calling",video:"Video",chat:"Realtime chat",stt:"Speech to text",tts:"Text to speech",translation:"Translation",auth:"Authentication",payments:"Payments",email:"Email",sms:"SMS and messaging",search:"Search",maps:"Maps and location",monitoring:"Monitoring"};
const logoDevKey=process.env.NEXT_PUBLIC_LOGO_DEV_KEY;
const providerLogoDomains:Record<string,string>={"livekit":"livekit.io","stream-video":"getstream.io","twilio-video":"twilio.com","stream-chat":"getstream.io","sendbird-chat":"sendbird.com","twilio-conversations":"twilio.com","sarvam":"sarvam.ai","azure-speech":"microsoft.com","deepgram":"deepgram.com","elevenlabs":"elevenlabs.io","azure-translator":"microsoft.com","google-translate":"cloud.google.com","clerk":"clerk.com","supabase-auth":"supabase.com","entra-external":"microsoft.com","stripe":"stripe.com","resend":"resend.com","twilio-messaging":"twilio.com","algolia":"algolia.com","mapbox":"mapbox.com","sentry":"sentry.io"};
const openSourceLogoDomains:Record<string,string>={livekit:"livekit.io",jitsi:"jitsi.org",supabase:"supabase.com",appwrite:"appwrite.io",chatwoot:"chatwoot.com",libretranslate:"libretranslate.com",medusa:"medusajs.com",calcom:"cal.com","faster-whisper":"systransoft.com",piper:"openhomefoundation.org"};
const providerLogoDomain=(provider:Recommendation)=>providerLogoDomains[provider.id]||provider.docsUrl?.replace(/^https?:\/\//,"").split("/")[0].replace(/^docs\./,"");

function AppLogo({domain,label,className=""}:{domain?:string;label:string;className?:string}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[domain]);
 if(!domain||!logoDevKey||failed)return <span className={`api-logo-fallback ${className}`}>{label.replace(/[^A-Z0-9]/gi,"").slice(0,2).toUpperCase()}</span>;
 return <span className={`api-app-logo ${className}`}><img src={`https://img.logo.dev/${domain}?token=${logoDevKey}&size=128&format=png&theme=dark&retina=true&fallback=404`} alt="" aria-hidden="true" onError={()=>setFailed(true)}/></span>;
}

function ThreadCard({data,selected}:NodeProps<ThreadNode>){
 return <article className={`api-thread-node ${data.kind} ${data.status||""} ${data.hosting?"hosting-card":""} ${selected?"selected":""}`}>
  {data.kind!=="project"&&<Handle id="target" type="target" position={Position.Left} className="api-thread-handle"/>}
  {Array.from({length:Math.max(1,data.outputs)},(_,i)=><Handle key={i} id={`source-${i}`} type="source" position={Position.Right} className="api-thread-handle" style={{top:`${((i+1)/(Math.max(1,data.outputs)+1))*100}%`}}/>)}
  <header><span>{String(data.index).padStart(2,"0")}</span><small>{data.eyebrow}</small>{data.status&&<b>{data.status==="primary"?"Recommended":"Alternative"}</b>}</header>
  <div className="api-thread-title">{data.logoDomain&&<AppLogo domain={data.logoDomain} label={data.label}/>}<h3>{data.label}</h3></div>
  {data.hosting?<div className="hosting-node-copy"><div><span>Runtime</span><p>{data.hosting.runtime}</p></div><div><span>Compute</span><p>{data.hosting.compute}</p></div><small>{data.hosting.deployment}</small></div>:<><p>{data.description}</p>{data.meta&&<small className="api-thread-meta">{data.meta}</small>}</>}
  {data.open&&<button className="api-thread-open nodrag nopan" type="button" onClick={data.open}>View details <span>&#8599;</span></button>}
 </article>;
}
const nodeTypes={thread:ThreadCard};

function Details({detail,stack,close}:{detail:Detail;stack:string;close:()=>void}){
 const [copied,setCopied]=useState(false);
 const copy=async(value:string)=>{await navigator.clipboard.writeText(value);setCopied(true);window.setTimeout(()=>setCopied(false),1400);};
 return <div className="screen-modal-backdrop" onMouseDown={close}><aside className="api-canvas-detail" role="dialog" aria-modal="true" aria-label="API recommendation details" onMouseDown={event=>event.stopPropagation()}><button className="screen-modal-close" onClick={close} aria-label="Close details">&times;</button>
 {detail.kind==="opensource"?<section className="api-canvas-detail-body oss-detail">
  <header className="api-detail-hero oss"><AppLogo domain={openSourceLogoDomains[detail.item.id]} label={detail.item.name} className="detail"/><div><span className="eyebrow">Open-source accelerator</span><h2>{detail.item.name}</h2><small>{detail.item.repo}</small></div><b className="oss-license">{detail.item.license}</b></header>
  <section className="oss-adoption-callout"><span>Recommended approach</span><strong>{detail.item.adoption==="foundation"?"Host as a core product service":detail.item.adoption==="integrate"?"Host as a dedicated backend service":"Study the code as a reference; no runtime hosting required"}</strong><p>{detail.item.summary}</p></section>
  <section className="api-detail-block oss-stack-change"><span className="api-detail-section-label">What changes in your stack</span><div className="oss-replacement-list">{detail.replacements.map(item=><div className="oss-replacement-row" key={item.capability}><div><small>Current API</small><strong>{item.api}</strong></div><span className="oss-change-arrow">&rarr;</span><div><small>{item.action}</small><strong>{detail.item.name}</strong></div><b>{item.capability}</b></div>)}</div>{detail.retained.length>0&&<div className="oss-retained"><strong>These APIs stay unchanged</strong><p>{detail.retained.map(item=>item.capability+": "+item.api).join(" / ")}</p></div>}</section>
  <section className="api-detail-block"><span className="api-detail-section-label">Repository health</span><div className="oss-stats"><div><strong>{detail.item.github.stars===null?"--":detail.item.github.stars.toLocaleString()}</strong><span>Stars</span></div><div><strong>{detail.item.github.forks===null?"--":detail.item.github.forks.toLocaleString()}</strong><span>Forks</span></div><div><strong>{detail.item.github.openIssues===null?"--":detail.item.github.openIssues.toLocaleString()}</strong><span>Open issues</span></div><div><strong>{detail.item.github.lastPush?new Date(detail.item.github.lastPush).toLocaleDateString():"Not checked"}</strong><span>Last activity</span></div></div></section>
  <div className="oss-coverage-grid"><section><span className="api-detail-section-label">What it already covers</span><ul>{detail.item.covers.map(value=><li key={value}>{value}</li>)}</ul></section><section><span className="api-detail-section-label">What you still build</span><ul className="missing">{detail.item.missing.map(value=><li key={value}>{value}</li>)}</ul></section></div>
  <section className="api-detail-block oss-hosting"><span className="api-detail-section-label">What you need to host</span><div className="oss-hosting-grid"><div><span>Backend runtime</span><p>{detail.item.hosting.runtime}</p></div><div><span>Compute</span><p>{detail.item.hosting.compute}</p></div><div><span>Database and storage</span><p>{detail.item.hosting.data}</p></div><div><span>Network and security</span><p>{detail.item.hosting.network}</p></div><div><span>Deployment</span><p>{detail.item.hosting.deployment}</p></div><div className={"effort "+detail.item.hosting.operations.toLowerCase()}><span>Operations effort</span><strong>{detail.item.hosting.operations}</strong><p>{detail.item.hosting.operations==="High"?"Requires production monitoring, scaling, backups, upgrades, and an experienced backend or DevOps owner.":detail.item.hosting.operations==="Medium"?"Requires routine upgrades, backups, monitoring, and a backend owner.":"Can run with limited infrastructure and routine maintenance."}</p></div></div></section>
  <section className="api-detail-block"><span className="api-detail-section-label">Technology and deployment</span><dl className="api-detail-facts"><div><dt>Primary stack</dt><dd>{detail.item.stacks.join(", ")}</dd></div><div><dt>Self-hosting</dt><dd>{detail.item.selfHost}</dd></div></dl></section>
  <section className="api-detail-warning oss"><span>License review required</span><p>{detail.item.licenseNote}</p></section>
  <footer className="api-detail-source-footer"><div><span className="api-detail-section-label">GitHub source</span><small>{detail.item.github.live?"Live repository metadata":"Catalog metadata; GitHub was unavailable"}</small></div><div className="api-detail-links"><a className="primary oss" href={detail.item.github.url} target="_blank" rel="noreferrer">Open repository <span>&#8599;</span></a></div></footer>
 </section>
 :detail.kind==="provider"?<section className="api-canvas-detail-body">
  <header className="api-detail-hero"><AppLogo domain={providerLogoDomain(detail.item)} label={detail.item.name} className="detail"/><div><span className="eyebrow">{detail.item.provider}</span><h2>{detail.item.name}</h2></div><b className={"api-detail-badge "+detail.item.verificationStatus}>{detail.item.verificationStatus}</b></header>
  <section className="api-detail-block"><span className="api-detail-section-label">Why this API</span><p className="api-detail-reason">{detail.item.reason}</p></section>
  <section className="api-detail-block"><span className="api-detail-section-label">Decision details</span><dl className="api-detail-facts"><div><dt>Best for</dt><dd>{detail.item.bestFor.join(", ")||"Review the official documentation"}</dd></div><div><dt>Cost profile</dt><dd>{detail.item.costProfile}</dd></div><div><dt>Authentication</dt><dd>{detail.item.auth}</dd></div><div><dt>Secret placement</dt><dd>{detail.item.secretPlacement}</dd></div><div><dt>Available SDKs</dt><dd>{detail.item.sdkLanguages.join(", ")||"See provider documentation"}</dd></div></dl></section>
  <section className="api-detail-warning"><span>Consider before choosing</span><p>{detail.item.caveat}</p></section>
  <footer className="api-detail-source-footer"><div><span className="api-detail-section-label">Official sources</span><small>Checked {new Date(detail.item.checkedAt).toLocaleString()}</small></div><div className="api-detail-links"><a href={detail.item.docsUrl} target="_blank" rel="noreferrer">Open documentation <span>&#8599;</span></a><a className="primary" href={detail.item.pricingUrl} target="_blank" rel="noreferrer">View pricing <i className={detail.item.sourceStatus}/></a></div></footer>
 </section>
 :detail.kind==="integration"?<section className="api-canvas-detail-body integration">
  <header className="api-detail-hero"><div className="api-detail-monogram code">{"</>"}</div><div><span className="eyebrow">Implementation blueprint</span><h2>{detail.title}</h2></div></header>
  <section className="api-detail-flow-callout"><span>Data flow</span><p>{detail.item.dataFlow}</p></section>
  <section className="api-detail-block"><span className="api-detail-section-label">Responsibility split</span><div className="api-detail-responsibilities"><div><h3>Client application</h3><ul>{detail.item.clientResponsibilities.map(value=><li key={value}>{value}</li>)}</ul></div><div><h3>Secure backend</h3><ul>{detail.item.serverResponsibilities.map(value=><li key={value}>{value}</li>)}</ul></div></div></section>
  <section className="api-detail-block"><span className="api-detail-section-label">Setup sequence</span><ol className="api-detail-steps">{detail.item.setupSteps.map(value=><li key={value}>{value}</li>)}</ol></section>
  <section className="api-detail-block"><div className="api-detail-config-title"><span className="api-detail-section-label">Configuration and code</span><small>Keep all secret values on the server</small></div><div className="api-detail-env">{detail.item.environmentVariables.map(value=><code key={value}>{value}</code>)}</div><div className="api-detail-code"><header><span>{stack}</span><button onClick={()=>copy(detail.item.codeSample)}>{copied?"Copied":"Copy code"}</button></header><pre><code>{detail.item.codeSample}</code></pre></div></section>
 </section>
 :<section className="api-canvas-detail-body"><header className="api-detail-hero"><div className="api-detail-monogram">API</div><div><span className="eyebrow">Required capability</span><h2>{names[detail.item.capability]||detail.item.capability}</h2></div></header><section className="api-detail-block"><span className="api-detail-section-label">Why it is required</span><p className="api-detail-reason">{detail.item.reasonNeeded}</p></section><section className="api-detail-block"><span className="api-detail-section-label">Provider decision</span><div className="api-detail-path"><span>Recommended</span><strong>{detail.item.primary.name}</strong><i/><span>Alternatives</span><strong>{detail.item.alternatives.map(value=>value.name).join(" / ")||"No alternatives required"}</strong></div></section></section>}
 </aside></div>;
}

type Priority="balanced"|"cost"|"speed"|"privacy"|"enterprise"|"india"|"open-source";
type Scenario="none"|"outage"|"rate-limit"|"region"|"pricing";
type CanvasView="decision"|"data"|"opensource";
const priorityOptions:Array<{id:Priority;label:string}>=[{id:"balanced",label:"Balanced fit"},{id:"cost",label:"Lowest cost"},{id:"speed",label:"Fastest build"},{id:"privacy",label:"Privacy first"},{id:"enterprise",label:"Enterprise ready"},{id:"india",label:"India first"},{id:"open-source",label:"Open source"}];
const scenarioOptions:Array<{id:Scenario;label:string}>=[{id:"none",label:"No failure simulation"},{id:"outage",label:"Provider unavailable"},{id:"rate-limit",label:"Rate limit reached"},{id:"region",label:"Region unsupported"},{id:"pricing",label:"Pricing becomes unsuitable"}];
const scenarioLabels:Record<Exclude<Scenario,"none">,string>={outage:"If unavailable", "rate-limit":"If rate limited",region:"If region blocked",pricing:"If cost changes"};

function scoreProvider(provider:Recommendation,priority:Priority,originalPrimary:boolean){
 const text=(provider.name+" "+provider.provider+" "+provider.reason+" "+provider.costProfile+" "+provider.bestFor.join(" ")+" "+provider.sdkLanguages.join(" ")).toLowerCase();
 let score=originalPrimary?18:10;
 if(priority==="balanced")score+=originalPrimary?10:0;
 if(priority==="cost")score+=/free|usage based|pay.as.you.go|open.source|prototype/.test(text)?18:0;
 if(priority==="speed")score+=provider.sdkLanguages.length*2+(/managed|quick|developer|prebuilt|realtime/.test(text)?12:0);
 if(priority==="privacy")score+=(provider.secretPlacement==="server"?12:0)+(/self.host|private|azure|supabase|livekit/.test(text)?8:0);
 if(priority==="enterprise")score+=/enterprise|azure|google|twilio|stream|sentry|sendbird/.test(text)?17:0;
 if(priority==="india")score+=/sarvam|india|indian.language/.test(text)?28:0;
 if(priority==="open-source")score+=/open.source|livekit|supabase/.test(text)?24:0;
 return score;
}
function optimizePlan(plan:Plan,priority:Priority):Plan{
 return {...plan,capabilities:plan.capabilities.map(capability=>{const providers=[capability.primary,...capability.alternatives].map((provider,index)=>({provider,score:scoreProvider(provider,priority,index===0)})).sort((a,b)=>b.score-a.score).map(item=>item.provider);return{...capability,primary:providers[0],alternatives:providers.slice(1)};})};
}
function stackHealth(plan:Plan){
 const all=plan.capabilities.flatMap(item=>[item.primary,...item.alternatives]);
 const verified=all.filter(item=>item.verificationStatus==="verified").length/Math.max(1,all.length);
 const caveats=plan.capabilities.filter(item=>item.primary.caveat.length>90).length;
 const compatibility=Math.min(98,76+(plan.stackFlow?.length||0)*4);
 const security=Math.min(98,82+plan.capabilities.filter(item=>item.primary.secretPlacement==="server").length*2);
 const resilience=Math.min(96,68+plan.capabilities.filter(item=>item.alternatives.length>0).length*5);
 const pricing=Math.max(58,88-caveats*4);
 return{overall:Math.round((compatibility+security+resilience+pricing+verified*100)/5),compatibility,security,resilience,pricing};
}

export default function ApiFlowCanvas({plan,project,setProject,stack,loading,error,onGenerate,onReset}:{plan:Plan;project:string;setProject:Dispatch<SetStateAction<string>>;stack:string;loading:boolean;error:string;onGenerate:(event:FormEvent)=>void;onReset:()=>void}){
 const [detail,setDetail]=useState<Detail|null>(null);
 const [priority,setPriority]=useState<Priority>("balanced");
 const [scenario,setScenario]=useState<Scenario>("none");
 const [view,setView]=useState<CanvasView>("decision");
 const [showHealth,setShowHealth]=useState(false);
 const [openSourceOptions,setOpenSourceOptions]=useState<OpenSourceOption[]>([]);
 const [openSourceLoading,setOpenSourceLoading]=useState(false);
 const [openSourceError,setOpenSourceError]=useState("");
 const [openSourceKey,setOpenSourceKey]=useState("");
 const [nodes,setNodes,onNodesChange]=useNodesState<ThreadNode>([]);
 const [edges,setEdges,onEdgesChange]=useEdgesState<Edge>([]);
 const activePlan=useMemo(()=>optimizePlan(plan,priority),[plan,priority]);
 const health=useMemo(()=>stackHealth(activePlan),[activePlan]);
 const changes=useMemo(()=>activePlan.capabilities.filter((item,index)=>item.primary.id!==plan.capabilities[index]?.primary.id).map(item=>names[item.capability]||item.capability),[activePlan,plan]);

 useEffect(()=>{if(view!=="opensource")return;const key=activePlan.capabilities.map(item=>item.capability).sort().join("|");if(openSourceKey===key)return;setOpenSourceLoading(true);setOpenSourceError("");fetch("/api/open-source-options",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({capabilities:activePlan.capabilities.map(item=>item.capability)})}).then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not find open-source foundations.");setOpenSourceOptions(result.options||[]);setOpenSourceKey(key);}).catch(reason=>setOpenSourceError(reason instanceof Error?reason.message:"Could not find open-source foundations.")).finally(()=>setOpenSourceLoading(false));},[activePlan.capabilities,openSourceKey,view]);

 useEffect(()=>{
  const ns:ThreadNode[]=[],es:Edge[]=[];
  if(view==="opensource"){
   if(openSourceLoading||(!openSourceOptions.length&&!openSourceError)){ns.push({id:"oss-loading",type:"thread",position:{x:80,y:160},data:{kind:"adoption",index:1,label:"Evaluating GitHub projects",eyebrow:"Repository intelligence",description:"Matching each current API to projects that can replace or self-host that capability.",meta:"Checking license, activity, and infrastructure",outputs:0}});}
   else if(openSourceError){ns.push({id:"oss-error",type:"thread",position:{x:80,y:160},data:{kind:"adoption",index:1,label:"Repository analysis unavailable",eyebrow:"Try again",description:openSourceError,meta:"Switch views and return to retry",outputs:0}});}
   else{
    const groupMap=new Map<string,{api:Recommendation;capabilities:Capability[];options:OpenSourceOption[]}>();
    for(const capability of activePlan.capabilities){const matches=openSourceOptions.filter(option=>option.capabilities.includes(capability.capability));if(!matches.length)continue;const key=capability.primary.id,existing=groupMap.get(key)||{api:capability.primary,capabilities:[],options:[]};existing.capabilities.push(capability);for(const option of matches)if(!existing.options.some(item=>item.id===option.id))existing.options.push(option);groupMap.set(key,existing);}
    const groups=Array.from(groupMap.values()),groupY:number[]=[];let cursor=100,repoStep=292,groupGap=120;
    for(const group of groups){groupY.push(cursor);cursor+=Math.max(1,group.options.length)*repoStep+groupGap;}
    groups.forEach((group,groupIndex)=>{const startY=groupY[groupIndex],managedY=startY+(Math.max(1,group.options.length)-1)*repoStep/2,managedId="managed-"+group.api.id,capabilityLabels=group.capabilities.map(item=>names[item.capability]||item.capability);
     ns.push({id:managedId,type:"thread",position:{x:60,y:managedY},data:{kind:"provider",index:groupIndex+1,label:group.api.name,logoDomain:providerLogoDomain(group.api),eyebrow:"Current managed API",description:"Currently handles "+capabilityLabels.join(", ")+". Choose an open-source path to replace or self-host this part of the stack.",meta:group.options.length+" open-source replacement"+(group.options.length===1?"":"s"),status:"primary",outputs:group.options.length,open:()=>setDetail({kind:"provider",item:group.api})}});
     group.options.forEach((option,optionIndex)=>{const y=startY+optionIndex*repoStep,repoId="oss-"+group.api.id+"-"+option.id,hostId="host-"+group.api.id+"-"+option.id,matched=group.capabilities.filter(item=>option.capabilities.includes(item.capability)),same=group.api.name.toLowerCase().includes(option.name.toLowerCase())||option.name.toLowerCase().includes(group.api.name.toLowerCase()),replacements=matched.map(item=>({capability:names[item.capability]||item.capability,api:group.api.name,action:same?"Self-host instead of managed API":"Replace managed API"})),replacedCapabilities=new Set(matched.map(item=>item.capability)),retained=activePlan.capabilities.filter(item=>!replacedCapabilities.has(item.capability)).map(item=>({capability:names[item.capability]||item.capability,api:item.primary.name})),action=same?"Self-host "+group.api.name:"Replace "+group.api.name;
      ns.push({id:repoId,type:"thread",position:{x:520,y},data:{kind:"opensource",index:optionIndex+1,label:option.name,logoDomain:openSourceLogoDomains[option.id],eyebrow:"Open source / "+option.license,description:action+" for "+matched.map(item=>names[item.capability]||item.capability).join(", ")+".",meta:option.repo,outputs:1,open:()=>setDetail({kind:"opensource",item:option,replacements,retained})}});
      ns.push({id:hostId,type:"thread",position:{x:1000,y},data:{kind:"adoption",index:optionIndex+1,label:"Hosting requirements",eyebrow:option.hosting.operations+" operations effort",description:"Infrastructure required to self-host "+option.name+".",hosting:{runtime:option.hosting.runtime,compute:option.hosting.compute,deployment:option.hosting.deployment,operations:option.hosting.operations},outputs:0,open:()=>setDetail({kind:"opensource",item:option,replacements,retained})}});
      es.push(makeEdge(managedId+"-"+repoId,managedId,repoId,"source-"+optionIndex,action,"#5f9298"));es.push(makeEdge(repoId+"-"+hostId,repoId,hostId,"source-0","Host and operate","#748da8"));
     });
    });
   }
  }else if(view==="data"){
   const providerStep=260,firstY=100,lastY=firstY+Math.max(0,activePlan.capabilities.length-1)*providerStep,center=(firstY+lastY)/2;
   ns.push({id:"client",type:"thread",position:{x:40,y:center-90},data:{kind:"boundary",index:1,label:"Client experience",eyebrow:"Trust boundary",description:"Browser or mobile interface. Holds only short-lived, scoped access credentials.",meta:"No permanent provider secrets",outputs:1}});
   ns.push({id:"backend",type:"thread",position:{x:500,y:center-90},data:{kind:"boundary",index:2,label:"Secure application backend",eyebrow:"Server boundary",description:"Authenticates users, protects provider credentials, validates webhooks, and applies business rules.",meta:stack,outputs:activePlan.capabilities.length+2}});
   ns.push({id:"vault",type:"thread",position:{x:500,y:lastY+290},data:{kind:"data",index:3,label:"Secret vault",eyebrow:"Restricted data",description:"Stores provider keys and signing secrets outside client applications.",meta:"Server access only",outputs:0}});
   ns.push({id:"data",type:"thread",position:{x:1420,y:center-90},data:{kind:"data",index:4,label:"Application data",eyebrow:"Validated storage",description:"Stores normalized business events after webhook verification and authorization.",meta:"Apply retention and encryption",outputs:0}});
   es.push(makeEdge("client-backend","client","backend","source-0","Scoped request","#65d991"));
   activePlan.capabilities.forEach((capability,index)=>{const pid="data-provider-"+index,y=firstY+index*providerStep;ns.push({id:pid,type:"thread",position:{x:960,y},data:{kind:"provider",index:index+1,label:capability.primary.name,logoDomain:providerLogoDomain(capability.primary),eyebrow:names[capability.capability]||capability.capability,description:capability.primary.reason,meta:capability.primary.auth,status:"primary",outputs:1,open:()=>setDetail({kind:"provider",item:capability.primary})}});es.push(makeEdge("backend-"+pid,"backend",pid,"source-"+index,names[capability.capability]||capability.capability,"#65d991"));es.push(makeEdge(pid+"-data",pid,"data","source-0","Validated result","#8f79cc",true));});
   es.push(makeEdge("backend-vault","backend","vault","source-"+activePlan.capabilities.length,"Reads secrets","#d2a258"));
   es.push(makeEdge("backend-data","backend","data","source-"+(activePlan.capabilities.length+1),"Persists events","#89968e"));
  }else{
   const providerStep=218,laneGap=92,laneY:number[]=[];let cursor=80;
   for(const capability of activePlan.capabilities){laneY.push(cursor);cursor+=(1+capability.alternatives.length)*providerStep+laneGap;}
   const contentBottom=activePlan.capabilities.reduce((bottom,capability,index)=>Math.max(bottom,laneY[index]+capability.alternatives.length*providerStep+188),268),rootY=Math.max(80,(80+contentBottom)/2-94);
   ns.push({id:"project",type:"thread",position:{x:40,y:rootY},data:{kind:"project",index:0,label:activePlan.title,eyebrow:"Product API plan",description:activePlan.summary,meta:activePlan.capabilities.length+" capabilities",outputs:activePlan.capabilities.length}});
   const providerIds=new Map<string,string[]>();
   activePlan.capabilities.forEach((capability,index)=>{const y=laneY[index],cid="cap-"+index,iid="int-"+index,providers=[capability.primary,...capability.alternatives];
    ns.push({id:cid,type:"thread",position:{x:460,y},data:{kind:"capability",index:index+1,label:names[capability.capability]||capability.capability,eyebrow:"Required capability",description:capability.reasonNeeded,meta:providers.length+" provider choices",outputs:providers.length,open:()=>setDetail({kind:"capability",item:capability})}});
    es.push(makeEdge("root-"+index,"project",cid,"source-"+index,"Requires","#65d991"));
    providers.forEach((provider,providerIndex)=>{const pid="provider-"+index+"-"+providerIndex,primary=providerIndex===0,hasFallback=primary&&scenario!=="none"&&capability.alternatives.length>0;providerIds.set(provider.name,[...(providerIds.get(provider.name)||[]),pid]);ns.push({id:pid,type:"thread",position:{x:880,y:y+providerIndex*providerStep-12},data:{kind:"provider",index:providerIndex+1,label:provider.name,logoDomain:providerLogoDomain(provider),eyebrow:provider.provider,description:provider.reason,meta:provider.costProfile+" / "+provider.verificationStatus,status:primary?"primary":"alternative",outputs:primary?(hasFallback?2:1):0,open:()=>setDetail({kind:"provider",item:provider})}});es.push(makeEdge(cid+"-"+pid,cid,pid,"source-"+providerIndex,primary?"Recommended":"Alternative "+providerIndex,primary?"#65d991":"#dfa85d"));if(primary)es.push(makeEdge(pid+"-"+iid,pid,iid,"source-0","If selected","#89968e"));});
    if(scenario!=="none"&&capability.alternatives[0])es.push(makeEdge("fallback-"+index,"provider-"+index+"-0","provider-"+index+"-1","source-1",scenarioLabels[scenario],"#ef8077",true,true));
    ns.push({id:iid,type:"thread",position:{x:1300,y:y+8},data:{kind:"integration",index:index+1,label:"Integration blueprint",eyebrow:stack,description:capability.integration.dataFlow,meta:capability.integration.setupSteps.length+" setup steps",outputs:0,open:()=>setDetail({kind:"integration",title:capability.primary.name+" integration",item:capability.integration})}});
   });
   (activePlan.stackFlow||[]).slice(0,6).forEach((flow,index)=>{const from=providerIds.get(flow.from)?.[0],to=providerIds.get(flow.to)?.find(id=>id!==from);if(from&&to)es.push(makeEdge("compat-"+index,from,to,"source-0",flow.data||"Compatible data","#9d86df",true));});
  }
  setNodes(ns);setEdges(es);
 },[activePlan,openSourceError,openSourceLoading,openSourceOptions,scenario,setEdges,setNodes,stack,view]);

 const verified=activePlan.capabilities.reduce((count,item)=>count+1+item.alternatives.filter(value=>value.verificationStatus==="verified").length,0);
 const handoff=(workspace:"architecture"|"screen-flow")=>{localStorage.setItem("blueprint-cross-workspace-context",JSON.stringify({source:"api-advisor",title:activePlan.title,summary:activePlan.summary,providers:activePlan.capabilities.map(item=>({capability:item.capability,provider:item.primary.name})),savedAt:new Date().toISOString()}));window.location.href=workspace==="architecture"?"/":"/screen-flow";};
 return <main className="api-flow-dashboard">
  <header className="flow-board-header api-flow-header"><div className="studio-identity"><span className="eyebrow">Blueprint AI</span><strong>API Decision Lab</strong></div><nav className="studio-view-tabs"><button className={view==="decision"?"active":""} onClick={()=>setView("decision")}>Decision map</button><button className={view==="data"?"active":""} onClick={()=>setView("data")}>Data and security</button><button className={view==="opensource"?"active":""} onClick={()=>setView("opensource")}>Open source</button></nav><div className="api-sim-controls"><label>Optimize<select value={priority} onChange={event=>setPriority(event.target.value as Priority)}>{priorityOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label><label>Simulate<select value={scenario} onChange={event=>setScenario(event.target.value as Scenario)}>{scenarioOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label></div><button className="api-health-button" onClick={()=>setShowHealth(value=>!value)}><strong>{health.overall}</strong><span>Stack health</span></button><button className="flow-toolbar-new" onClick={()=>handoff("architecture")}>Architecture</button><button className="flow-toolbar-new" onClick={()=>handoff("screen-flow")}>Screen flow</button><button className="flow-toolbar-new" onClick={onReset}>New plan</button></header>
  <section className="api-flow-stage"><ReactFlow key={view+"-"+openSourceKey+"-"+openSourceLoading+"-"+priority+"-"+scenario} nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} fitView fitViewOptions={{padding:.12,maxZoom:.86}} minZoom={.1} maxZoom={1.4} nodesConnectable={false}><Background color="#2b312d" gap={24} size={1}/><Controls position="bottom-right" showInteractive={false}/></ReactFlow></section>
  <aside className="api-decision-summary"><span>{view==="opensource"?"Build vs API":view==="data"?"Security boundaries":priorityOptions.find(option=>option.id===priority)?.label}</span><strong>{view==="opensource"?(openSourceLoading?"Checking reusable projects":openSourceOptions.length+" open-source option"+(openSourceOptions.length===1?"":"s")+" found"):view==="data"?"See where code, secrets, and data live":changes.length?changes.length+" recommendation"+(changes.length>1?"s":"")+" changed":"Original recommendations preserved"}</strong><small>{view==="opensource"?"Start with the current API, follow its branches to open-source replacements, then review the hosting requirements on the right.":view==="data"?"Follow each thread from the client through your backend to external providers and validated storage.":changes.length?"Updated: "+changes.join(", "):scenario==="none"?"Change a priority or simulate a failure to test the stack.":"Fallback paths are highlighted in red."}</small></aside>
  {showHealth&&<aside className="api-health-panel"><header><div><span className="eyebrow">API stack health</span><strong>{health.overall}/100</strong></div><button onClick={()=>setShowHealth(false)}>&times;</button></header>{(["compatibility","security","resilience","pricing"] as const).map(key=><div className="api-health-row" key={key}><span>{key}</span><i><b style={{width:health[key]+"%"}}/></i><strong>{health[key]}</strong></div>)}<p>Calculated from provider verification, server-side secret boundaries, alternatives, compatibility links, and pricing caveats.</p></aside>}
  <form className="screen-flow-refine api-flow-refine" onSubmit={onGenerate}><input value={project} onChange={event=>setProject(event.target.value)} placeholder="Ask what changes if you add a constraint or capability"/><button className="screen-submit" disabled={loading||project.trim().length<20}>{loading?"Updating...":"Regenerate flow"}</button></form>
  {logoDevKey&&<a className="logo-dev-attribution api-logo-attribution" href="https://logo.dev" target="_blank" rel="noopener noreferrer">Logos by Logo.dev</a>}
  {error&&<div className="flow-canvas-error">{error}</div>}{detail&&<Details detail={detail} stack={stack} close={()=>setDetail(null)}/>}
 </main>;
}
function makeEdge(id:string,source:string,target:string,sourceHandle:string,label:string,color:string,dashed=false,animated=false):Edge{return{id,source,target,sourceHandle,targetHandle:"target",type:"bezier",label,animated,markerEnd:{type:MarkerType.ArrowClosed,color},style:{stroke:color,strokeWidth:animated?2.2:1.8,strokeDasharray:dashed?"7 5":undefined},labelStyle:{fill:color,fontSize:10,fontFamily:"DM Mono",fontWeight:500},labelBgStyle:{fill:"#111512",fillOpacity:.98},labelBgPadding:[8,6],labelBgBorderRadius:6};}
