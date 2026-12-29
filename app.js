/* Global Opportunity Radar v2. No third-party JS or map CDN. */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const T=siteUI.pick;
const archived=new URLSearchParams(location.search).get('snapshot')==='2026-12-10';
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches;
function showSpin(){
 $("spin").textContent=paused?T("开启自转","Rotate"):T("暂停自转","Pause");
 $("spin").setAttribute("aria-pressed",String(paused));
}
function preview(code){
 const c=countriesByCode[code];
 $("market").value=code;$("route").textContent=code;
 $("coordinates").textContent=Math.abs(c[4])+"°"+(c[4]<0?"S":"N")+"　"+Math.abs(c[5])+"°"+(c[5]<0?"W":"E");
 for(const key of ["gdp","inflation","unemployment"]){
  const d=metricEntry(code,key);
  $("quick-"+key).textContent=d?format(d.value,"%"):"—";
  $("quick-year-"+key).textContent=d?String(d.year):T("暂缺","Unavailable");
 }
 $("capture").textContent="World Bank · WDI"+(snapshot?.collected_at?(usingReference?T("　参考快照 ","　Reference "):T("　快照 ","　Snapshot "))+snapshot.collected_at.slice(0,10):"");
}
const C = [
["USA","美国","United States","NORTH AMERICA",39,-98,"AI 研发投入怎样转化为企业客户愿意持续购买的产品？"],
["VNM","越南","Vietnam","SOUTHEAST ASIA",16,108,"产业链迁移带来哪些可验证的软件、物流与本地服务需求？"],
["CHN","中国内地","Mainland China","EAST ASIA",35,104,"当获客成本上升，哪些 AI 服务能明确改善企业利润？"],
["HKG","中国香港","Hong Kong SAR","EAST ASIA",22.3,114.2,"国际交易与专业服务的哪部分需求正在增加？"],
["SGP","新加坡","Singapore","SOUTHEAST ASIA",1.35,103.8,"区域总部的技术预算如何流向可交付的服务？"],
["TWN","中国台湾","Taiwan","EAST ASIA",23.7,121,"半导体与 AI 计算供应链的增量机会在哪里？"],
["JPN","日本","Japan","EAST ASIA",36,138,"老龄化与企业自动化能催生哪些稳定付费场景？"],
["KOR","韩国","South Korea","EAST ASIA",36,128,"半导体、制造和内容产业的价值链正在如何改变？"],
["IND","印度","India","SOUTH ASIA",22,78,"软件、制造与消费市场中有哪些尚未被满足的需求？"],
["IDN","印度尼西亚","Indonesia","SOUTHEAST ASIA",-2,118,"年轻人口与数字服务能否支撑可持续客单价？"],
["MYS","马来西亚","Malaysia","SOUTHEAST ASIA",4,102,"数据中心与制造业投资怎样传导到本地中小企业？"],
["THA","泰国","Thailand","SOUTHEAST ASIA",15,101,"旅游、零售和制造的数字化投资集中在哪里？"],
["PHL","菲律宾","Philippines","SOUTHEAST ASIA",12,123,"服务外包与 AI 的结合创造哪些新岗位和业务？"],
["AUS","澳大利亚","Australia","OCEANIA",-25,134,"高人工成本的行业有哪些自动化采购机会？"],
["NZL","新西兰","New Zealand","OCEANIA",-41,174,"相对较小的国内市场适合哪类可跨境产品？"],
["DEU","德国","Germany","EUROPE",51,10,"工业企业采用 AI 时最迫切的成本和效率问题是什么？"],
["GBR","英国","United Kingdom","EUROPE",54,-2,"金融及专业服务愿为哪些 AI 产品付费？"],
["FRA","法国","France","EUROPE",46,2,"科研成果与本地商业采购之间有哪些鸿沟？"],
["NLD","荷兰","Netherlands","EUROPE",52,5,"港口、物流和芯片产业中的新需求来自哪里？"],
["CHE","瑞士","Switzerland","EUROPE",47,8,"高附加值专业服务如何结合 AI 做更深的交付？"],
["ARE","阿联酋","United Arab Emirates","MIDDLE EAST",24,54,"数字基础设施投入能否转为长期经营收入？"],
["SAU","沙特阿拉伯","Saudi Arabia","MIDDLE EAST",24,45,"大型项目怎样形成可持续的本地服务市场？"],
["BRA","巴西","Brazil","SOUTH AMERICA",-14,-52,"支付、零售和数字消费的真实增长在哪里？"],
["MEX","墨西哥","Mexico","NORTH AMERICA",23,-102,"近岸制造如何拉动本地供应链与企业软件需求？"],
["CAN","加拿大","Canada","NORTH AMERICA",56,-106,"研究与工程人才优势如何形成可持续的商业产品？"]
];
const LABELS={gdp:"NY.GDP.MKTP.KD.ZG",inflation:"FP.CPI.TOTL.ZG",unemployment:"SL.UEM.TOTL.ZS",fdi:"BX.KLT.DINV.WD.GD.ZS",income:"NY.GDP.PCAP.CD"};
const RANK=["USA","VNM","CHN","HKG","SGP","IND","JPN","DEU","GBR","MYS"];
const LAND_FALLBACK=[
[[-168,69],[-158,60],[-148,59],[-139,60],[-129,51],[-125,42],[-117,32],[-107,29],[-98,24],[-89,22],[-83,26],[-80,32],[-72,43],[-66,49],[-57,51],[-62,56],[-78,60],[-82,69],[-99,72],[-129,70],[-155,72],[-168,69]],
[[-81,12],[-73,11],[-64,11],[-51,5],[-46,-1],[-35,-7],[-38,-15],[-43,-23],[-51,-33],[-56,-38],[-67,-53],[-74,-48],[-72,-33],[-70,-18],[-77,-8],[-81,12]],
[[-10,35],[5,37],[21,33],[34,32],[43,12],[51,11],[47,0],[41,-11],[35,-22],[26,-34],[17,-34],[12,-20],[9,-5],[-5,5],[-17,18],[-10,35]],
[[-11,36],[-7,43],[8,51],[20,57],[30,70],[47,69],[67,73],[91,76],[110,72],[145,60],[166,61],[180,57],[160,48],[140,47],[130,33],[122,20],[110,11],[106,1],[99,5],[96,17],[82,9],[70,22],[57,26],[50,30],[40,40],[30,42],[20,37],[10,36],[-11,36]],
[[112,-12],[125,-14],[136,-13],[152,-24],[154,-29],[146,-39],[130,-35],[115,-34],[112,-22],[112,-12]],
[[-52,60],[-45,60],[-41,64],[-42,70],[-51,80],[-60,83],[-63,78],[-54,69],[-52,60]],
[[46,-13],[50,-13],[49,-25],[45,-26],[43,-20],[46,-13]],
[[129,31],[140,36],[144,43],[142,45],[136,36],[129,31]],
[[95,5],[106,-6],[117,-7],[117,0],[109,5],[95,5]],
[[130,-1],[142,-1],[151,-9],[141,-9],[130,-1]]
];
const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const isLink=url=>typeof url==="string"&&/^https:\/\/[a-z0-9.-]+\//i.test(url);
const cleanLink=(value,fallback)=>isLink(value)?value:fallback;
const format=(v,unit)=>v===null||v===undefined||Number.isNaN(Number(v))?"—":Number(v).toLocaleString("zh-CN",{maximumFractionDigits:2})+(unit||"");
const shortNum=value=>!Number.isFinite(Number(value))?"—":new Intl.NumberFormat(T("zh-CN","en-US"),{notation:"compact",maximumFractionDigits:1}).format(Number(value));
const countriesByCode=Object.fromEntries(C.map(c=>[c[0],c]));
let selected=C[0],snapshot=null,requestSerial=0,usingReference=archived;

class CanvasGlobe {
 constructor(canvas,onSelect) {
  this.canvas=canvas;this.ctx=canvas.getContext("2d",{alpha:true});
  this.onSelect=onSelect;this.lon=101;this.lat=22;this.zoom=1;this.paths=LAND_FALLBACK;
  this.drag=null;this.lastInput=0;this.active=true;this.visible=true;this.lastTick=0;this.lastFrame=0;this.visiblePoints=[];
  this.canvas.setAttribute("tabindex","0");
  this.canvas.setAttribute("aria-label","可交互地球。使用左右方向键旋转，拖拽或点击国家光点进行选择。");
  this.install();
  this.resize();
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{this.visible=entries[0]?.isIntersecting??true}).observe(this.canvas);
  if("ResizeObserver" in window)new ResizeObserver(()=>this.resize()).observe(this.canvas);
  else window.addEventListener("resize",()=>this.resize());
  requestAnimationFrame(t=>this.loop(t));
 }
 install(){
  this.canvas.addEventListener("pointerdown",e=>{this.drag={x:e.clientX,y:e.clientY,lon:this.lon,lat:this.lat,moved:false};this.canvas.setPointerCapture(e.pointerId);this.lastInput=performance.now()});
  this.canvas.addEventListener("pointermove",e=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>5)this.drag.moved=true;this.lon=this.drag.lon-dx*.32;this.lat=Math.max(-70,Math.min(70,this.drag.lat+dy*.25));this.lastInput=performance.now();this.draw()});
  this.canvas.addEventListener("pointerup",e=>{if(!this.drag)return;const moved=this.drag.moved;this.drag=null;if(!moved){const box=this.canvas.getBoundingClientRect();const x=(e.clientX-box.left),y=(e.clientY-box.top);let hit=null,min=24;for(const p of this.visiblePoints){const d=Math.hypot(x-p.x,y-p.y);if(d<min){hit=p.country;min=d}}if(hit)this.onSelect(hit[0])}this.lastInput=performance.now()});
  this.canvas.addEventListener("pointercancel",()=>{this.drag=null});
  this.canvas.addEventListener("wheel",e=>{if(this.canvas.id==="hero-earth"&&document.activeElement!==this.canvas)return;e.preventDefault();this.zoom=Math.max(.8,Math.min(1.23,this.zoom+(e.deltaY<0?.06:-.06)));this.lastInput=performance.now();this.draw()},{passive:false});
  this.canvas.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();this.lon+=e.key==="ArrowLeft"?-12:e.key==="ArrowRight"?12:0;this.lat=Math.max(-70,Math.min(70,this.lat+(e.key==="ArrowUp"?8:e.key==="ArrowDown"?-8:0)));this.lastInput=performance.now();this.draw()}});
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect();
  this.w=Math.max(220,rect.width||520);this.h=Math.max(220,rect.height||520);
  const dpr=Math.min(window.devicePixelRatio||1,2);
  this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr);
  this.ctx.setTransform(dpr,0,0,dpr,0,0);this.draw()
 }
 lookAt(c){
  this.lon=c[5];this.lat=Math.max(-55,Math.min(65,c[4]));this.lastInput=performance.now();this.draw()
 }
 reset(){this.zoom=1;this.lon=101;this.lat=22;this.lastInput=performance.now();this.draw()}
 project(lon,lat){
  const a=lat*Math.PI/180,b=(lon-this.lon)*Math.PI/180,cl=this.lat*Math.PI/180;
  const z=Math.sin(a)*Math.sin(cl)+Math.cos(a)*Math.cos(cl)*Math.cos(b);
  const x=Math.cos(a)*Math.sin(b),y=Math.sin(a)*Math.cos(cl)-Math.cos(a)*Math.cos(b)*Math.sin(cl);
  return{x:this.cx+x*this.r,y:this.cy-y*this.r,z}
 }
 drawLand(){
  const ctx=this.ctx;
  ctx.fillStyle="rgba(167,217,237,.28)";ctx.strokeStyle="rgba(203,239,255,.43)";ctx.lineWidth=.9;
  for(const region of this.paths){
   if(!region||region.length<3)continue;
   const p=region.map(pt=>this.project(pt[0],pt[1]));
   let chain=[];const chains=[];
   const closeChain=()=>{if(chain.length>2)chains.push(chain);chain=[]};
   for(let i=0;i<p.length;i++){
    const a=p[i];const b=p[(i+1)%p.length],vis=a.z>0,visB=b.z>0;
    if(vis)chain.push(a);
    if(vis!==visB){
     const ratio=Math.abs(a.z)/(Math.abs(a.z)+Math.abs(b.z));
     const edge={x:a.x+(b.x-a.x)*ratio,y:a.y+(b.y-a.y)*ratio,z:0};
     chain.push(edge);closeChain();
     if(visB)chain=[edge]
    }
   }
   closeChain();
   if(p.every(pt=>pt.z>0))chains.push(p);
   for(const seg of chains){
    if(seg.length<3)continue;
    ctx.beginPath();ctx.moveTo(seg[0].x,seg[0].y);
    for(let j=1;j<seg.length;j++)ctx.lineTo(seg[j].x,seg[j].y);
    ctx.closePath();ctx.fill();ctx.stroke();
   }
  }
 }
 drawGrid(){
  const ctx=this.ctx;ctx.lineWidth=.65;ctx.strokeStyle="rgba(181,219,253,.14)";
  const trace=points=>{ctx.beginPath();let started=false;for(const [lon,lat] of points){const p=this.project(lon,lat);if(p.z>0){if(!started){ctx.moveTo(p.x,p.y);started=true}else ctx.lineTo(p.x,p.y)}else started=false}ctx.stroke()};
  for(let lat=-60;lat<=60;lat+=30){const pts=[];for(let lon=-180;lon<=180;lon+=3)pts.push([lon,lat]);trace(pts)}
  for(let lon=-180;lon<180;lon+=30){const pts=[];for(let lat=-87;lat<=87;lat+=3)pts.push([lon,lat]);trace(pts)}
 }
 draw(){
  if(!this.ctx||!this.w)return;
  const ctx=this.ctx,w=this.w,h=this.h;this.cx=w/2;this.cy=h/2;this.r=Math.min(w,h)*.39*this.zoom;
  ctx.clearRect(0,0,w,h);
  const glow=ctx.createRadialGradient(this.cx,this.cy,this.r*.68,this.cx,this.cy,this.r*1.28);
  glow.addColorStop(0,"rgba(29,136,244,0)");glow.addColorStop(.63,"rgba(42,161,255,.13)");glow.addColorStop(1,"rgba(71,176,255,0)");
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(this.cx,this.cy,this.r*1.27,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(this.cx,this.cy,this.r,0,Math.PI*2);ctx.clip();
  const ocean=ctx.createRadialGradient(this.cx-this.r*.32,this.cy-this.r*.34,this.r*.04,this.cx+this.r*.13,this.cy+this.r*.10,this.r*1.45);
  ocean.addColorStop(0,"#4d849f");ocean.addColorStop(.36,"#144869");ocean.addColorStop(.72,"#082942");ocean.addColorStop(1,"#020c19");
  ctx.fillStyle=ocean;ctx.fillRect(this.cx-this.r,this.cy-this.r,this.r*2,this.r*2);
  this.drawGrid();this.drawLand();
  const shine=ctx.createRadialGradient(this.cx-this.r*.46,this.cy-this.r*.52,0,this.cx,this.cy,this.r*1.3);
  shine.addColorStop(0,"rgba(255,255,255,.19)");shine.addColorStop(.54,"rgba(255,255,255,.0)");shine.addColorStop(1,"rgba(0,8,34,.36)");
  ctx.fillStyle=shine;ctx.fillRect(this.cx-this.r,this.cy-this.r,this.r*2,this.r*2);
  ctx.restore();
  ctx.beginPath();ctx.arc(this.cx,this.cy,this.r,0,Math.PI*2);ctx.strokeStyle="rgba(166,218,255,.55)";ctx.lineWidth=1.6;ctx.stroke();
  this.visiblePoints=[];
  for(const c of C){
   const p=this.project(c[5],c[4]);if(p.z<=.03)continue;
   this.visiblePoints.push({x:p.x,y:p.y,country:c});
   const active=c[0]===selected[0],radius=active?5.3:2.6;
   ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fillStyle=active?"#ffd087":"#b8edff";ctx.fill();
   if(active){ctx.beginPath();ctx.arc(p.x,p.y,12,0,Math.PI*2);ctx.strokeStyle="rgba(228,252,255,.76)";ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font='600 12px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';ctx.fillText(T(c[1],c[2]),p.x,p.y-19);}
  }
 }
 loop(t){
  if(document.hidden||!this.visible){this.lastTick=t;this.lastFrame=t;requestAnimationFrame(now=>this.loop(now));return}
  if(!this.lastFrame||t-this.lastFrame>48){
   if(!this.lastTick)this.lastTick=t;
   if(!this.drag&&t-this.lastInput>5500&&!paused)this.lon+=(t-this.lastTick)*.00125;
   this.lastTick=t;this.lastFrame=t;if(!paused)this.draw()
  }
  requestAnimationFrame(now=>this.loop(now))
 }
}
let globe,heroGlobe;
window.RadarCore={get snapshot(){return snapshot},get selectedCode(){return selected[0]},countries:C.map(c=>({code:c[0],name:c[1],english:c[2],region:c[3],question:c[6]})),selectCountry:(code,scroll)=>selectCountry(code,Boolean(scroll))};
function metricEntry(code,key){const value=snapshot?.metrics?.[code]?.[key];return value&&value.value!==null?value:null}
function showMetrics(code){
 preview(code);
 let found=0;for(const key of Object.keys(LABELS)){const d=metricEntry(code,key);if(d)found++;$( "metric-"+key).textContent=d?format(d.value,key==="income"?"":"%"):"—";$( "year-"+key).textContent=d?String(d.year)+T(" 年",""):"暂无统计"}
 $("profile-status").textContent=T(found===5?"5 项指标已加载":found?"已获取 "+found+"/5 项":"等待数据源",found+" / 5 indicators");
}
function clearSearchError(){
 $("country-search").removeAttribute("aria-invalid");
 $("country-status").textContent="";
}
let selecting=false;
function selectCountry(code,scroll){
 if(!Object.hasOwn(countriesByCode,code))return;const c=countriesByCode[code];
 selected=c;
 clearSearchError();
 try {const url=new URL(window.location.href);url.searchParams.set("economy",code);window.history.replaceState(null,"",url.pathname+url.search+url.hash)} catch(_) {}
 $("place-region").textContent=c[3];$("place-title").textContent=c[1];$("place-english").textContent=c[2];$("place-question").textContent=c[6];$("country-search").value=T(c[1],c[2]);
 $("worldbank-link").href="https://api.worldbank.org/v2/country/"+c[0]+"/indicator/NY.GDP.MKTP.KD.ZG?format=json";
 document.querySelectorAll("[data-country]").forEach(b=>b.classList.toggle("active",b.dataset.country===code));
 showMetrics(code);if(globe)globe.lookAt(c);if(heroGlobe)heroGlobe.lookAt(c);renderComparison();
 window.dispatchEvent(new CustomEvent("radar:select",{detail:{code}}));
 if(scroll)document.querySelector("#globe-section").scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});
 if(!archived && (!snapshot||!Object.keys(snapshot.metrics?.[code]||{}).length))loadCountryOnDemand(code);
}
function renderComparison(){
 const body=$("compare-body");body.textContent="";
 for(const code of RANK){const c=countriesByCode[code];const tr=document.createElement("tr");tr.tabIndex=0;tr.title=T("查看"+c[1],"View "+c[2]);const datum=k=>metricEntry(code,k);const d=datum("gdp");const inflation=datum("inflation"),unemp=datum("unemployment"),income=datum("income");
 for(const value of [c[1],d?format(d.value,"%"):"—",inflation?format(inflation.value,"%"):"—",unemp?format(unemp.value,"%"):"—",income?format(income.value):"—",d?String(d.year):"暂无"]){const td=document.createElement("td");td.textContent=value;tr.appendChild(td)}
 if(c[0]===selected[0])tr.style.background="#eff5ff";
 tr.addEventListener("click",()=>selectCountry(code,true));
 tr.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();selectCountry(code,true)}});
 body.appendChild(tr)
 }
}
async function getJSON(url,ms=8500){
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),ms);
 try{const res=await fetch(document.documentElement.dataset.entry==="en" && url.startsWith("data/") ? "../"+url : url,{signal:controller.signal,cache:"no-store"});if(!res.ok)throw new Error("HTTP "+res.status);return await res.json()}finally{clearTimeout(timeout)}
}
async function loadCountryOnDemand(code){
 const serial=++requestSerial;const outputs=await Promise.allSettled(Object.entries(LABELS).map(async([key,ind])=>{
  const url="https://api.worldbank.org/v2/country/"+code+"/indicator/"+ind+"?format=json&per_page=12";
  const data=await getJSON(url,6500);const row=Array.isArray(data?.[1])?data[1].find(item=>item&&item.value!==null&&item.value!==undefined):null;
  return {key,value:row?{value:row.value,year:row.date,indicator:ind}:null}
 }));
 if(!snapshot)snapshot={metrics:{},sources:{}};if(!snapshot.metrics)snapshot.metrics={};
 if(!snapshot.metrics[code])snapshot.metrics[code]={};
 outputs.forEach(r=>{if(r.status==="fulfilled"&&r.value.value)snapshot.metrics[code][r.value.key]=r.value.value});
 if(serial===requestSerial&&selected[0]===code)showMetrics(code);
 renderComparison();
 window.dispatchEvent(new CustomEvent("radar:data",{detail:{snapshot}}));
}
function buildSignalItems(el,items,type){
 el.textContent="";
 const limited=items.slice(0,6);
 if(!limited.length){el.innerHTML='<div class="feed-empty">暂无新数据。可以通过下方来源链接查看最新发布。</div>';return}
 for(const item of limited){
  const a=document.createElement("a");a.className="feed-item";a.target="_blank";a.rel="noopener noreferrer";
  a.href=cleanLink(item.url,type==="github"?"https://github.com/topics/ai-agents":"https://news.ycombinator.com/show");
  const left=document.createElement("span");const strong=document.createElement("strong");strong.textContent=(item.name||item.title||"未命名项目").slice(0,100);
  const small=document.createElement("small");small.textContent=type==="github"?"★ "+format(item.stars)+" · "+String(item.description||"公开开源项目").slice(0,93):String(item.date||"").slice(0,10)+(item.points!=null?" · "+item.points+" points":"");
  left.append(strong,small);const arrow=document.createElement("span");arrow.textContent="↗";a.append(left,arrow);el.appendChild(a)
 }
}
function renderSignals(){
 const github=snapshot?.github;const hn=snapshot?.hackernews;const openalex=snapshot?.openalex;
 if(github&&Array.isArray(github.items)){buildSignalItems($("github-feed"),github.items,"github");$("github-count").textContent=shortNum(github.matched)}
 if(hn&&Array.isArray(hn.items)){buildSignalItems($("hn-feed"),hn.items,"hn");$("hn-count").textContent=String(hn.items.length)}
 if(openalex?.matched_works!==undefined&&openalex.matched_works!==null){$("openalex-count").textContent=shortNum(openalex.matched_works);$("openalex-period").textContent="OpenAlex · "+String(openalex.period||"上一自然月").split("/").join(" — ")}
}
async function fallbackSignals(){
 const date=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
 const jobs=[
  (async()=>{if(snapshot?.github)return;try{const d=await getJSON("https://api.github.com/search/repositories?q="+encodeURIComponent("topic:ai-agents created:>="+date)+"&sort=stars&order=desc&per_page=6",9000);snapshot.github={matched:d.total_count,items:(d.items||[]).map(item=>({name:item.full_name,url:item.html_url,stars:item.stargazers_count,description:item.description}))};}catch(e){$("github-feed").innerHTML='<div class="feed-empty">数据暂不可用。请点击下方 GitHub 来源查看。</div>'}})(),
  (async()=>{if(snapshot?.hackernews)return;try{const d=await getJSON("https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=AI&hitsPerPage=6",9000);snapshot.hackernews={items:(d.hits||[]).map(x=>({title:x.title,url:x.url||"https://news.ycombinator.com/item?id="+x.objectID,date:x.created_at,points:x.points}))};}catch(e){$("hn-feed").innerHTML='<div class="feed-empty">数据暂不可用。请点击下方 Hacker News 来源查看。</div>'}})()
 ];await Promise.allSettled(jobs);renderSignals();
}
function showDate(){
 if(!snapshot?.collected_at)return;
 const count=Object.values(snapshot.sources||{}).filter(x=>x&&x.ok).length;
 if(usingReference){
  $("refresh-state").textContent=T("参考快照 · 2026-12-10 UTC · 统计年份按指标分别标注","Reference snapshot · 2026-12-10 UTC · Reporting years vary");
  return;
 }
 const date=new Date(snapshot.collected_at).toISOString().slice(0,16).replace("T"," ")+" UTC";
 $("refresh-state").textContent=T("最近抓取 "+date+" · "+count+" 类采集项成功 · 指标以各自统计年为准","Captured "+date+" · "+count+" feeds · Years vary by indicator");
}
async function start(){
 globe=new CanvasGlobe($("earth"),code=>selectCountry(code,false));
 heroGlobe=new CanvasGlobe($("hero-earth"),code=>selectCountry(code,false));
 for(const c of C)$("market").add(new Option(c[1],c[0]));
 $("market").onchange=e=>selectCountry(e.target.value,false);
 $("spin").onclick=()=>{paused=!paused;showSpin()};
 reduced.addEventListener("change",e=>{if(e.matches){paused=true;showSpin()}});
 showSpin();
 $("market-link").onclick=e=>{
  const link=new URL(location.href);
  link.search="?economy="+selected[0];link.hash="";
  if(archived)link.searchParams.set("snapshot","2026-12-10");
  siteUI.copyLink(e.currentTarget,link);
 };
 $("copy-wechat").onclick=async()=>{
  const out=$("wechat-status");
  try{await navigator.clipboard.writeText("AIPMAndy");out.textContent="已复制微信号 AIPMAndy"}
  catch{out.textContent="请手动选中并复制微信号 AIPMAndy"}
 };
 window.addEventListener("site-language",()=>{
  showSpin();showMetrics(selected[0]);renderComparison();
  const search=$("country-search");
  if([selected[1],selected[2]].includes(search.value))search.value=T(selected[1],selected[2]);
  heroGlobe.draw();globe.draw();renderSignals();showDate();
 });

 $("earth-status").textContent="离线地球 · 本地渲染";
 // Real Natural Earth coastlines are bundled as a small file. The in-script shapes remain a fallback.
 getJSON("data/world.json",7000).then(data=>{if(Array.isArray(data)&&data.length){globe.paths=data;globe.draw();heroGlobe.paths=data;heroGlobe.draw()}}).catch(()=>{});
 $("country-list").innerHTML=C.map(c=>'<option value="'+escapeHTML(c[1])+'"></option><option value="'+escapeHTML(c[2])+'"></option>').join("");
 document.querySelectorAll("[data-country]").forEach(el=>el.addEventListener("click",()=>selectCountry(el.dataset.country,el.classList.contains("region-card"))));
 $("reset-earth").addEventListener("click",()=>globe.reset());
 const search=$("country-search");
 const restore=()=>{search.value=T(selected[1],selected[2]);clearSearchError()};
 const fromSearch=()=>{
  const term=search.value.trim().toLowerCase();
  if(!term){restore();return}
  const exact=C.find(row=>row.slice(0,3).some(name=>name.toLowerCase()===term));
  const matches=exact?[exact]:C.filter(row=>row.slice(1,3).some(name=>name.toLowerCase().includes(term)));
  if(matches.length===1){selectCountry(matches[0][0],false);return}
  search.setAttribute("aria-invalid","true");
  $("country-status").textContent="没有唯一匹配。请选择列表中的经济体，或按 Esc 恢复。";
 };
 search.addEventListener("input",clearSearchError);
 search.addEventListener("change",fromSearch);
 search.addEventListener("keydown",e=>{
  if(e.isComposing)return;
  if(e.key==="Escape"){e.preventDefault();restore();search.select()}
  if(e.key==="Enter")fromSearch();
 });
 try{
  let data=await getJSON(archived ? "data/reference.json" : "data/snapshot.json",8500).catch(()=>null);
  // The pinned example must use the same public capture even if the live feed advances.
  if(archived && data?.collected_at!=="2026-12-10T22:50:08.131094Z") data=null;
  usingReference=archived || (!data?.collected_at && !Object.keys(data?.metrics||{}).length);
  if(!data?.collected_at && !Object.keys(data?.metrics||{}).length) data={"schema":2,"collected_at":"2026-12-10T22:50:08.131094Z","countries":["USA","VNM","CHN","HKG","SGP","TWN","JPN","KOR","IND","IDN","MYS","THA","PHL","AUS","NZL","DEU","GBR","FRA","NLD","CHE","ARE","SAU","BRA","MEX","CAN"],"indicators":{"gdp":"NY.GDP.MKTP.KD.ZG","inflation":"FP.CPI.TOTL.ZG","unemployment":"SL.UEM.TOTL.ZS","fdi":"BX.KLT.DINV.WD.GD.ZS","income":"NY.GDP.PCAP.CD"},"metrics":{"USA":{"unemployment":{"value":4.198,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.94952520485207,"year":"2024","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":2.16138195623856,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"VNM":{"unemployment":{"value":1.523,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":3.30999314219739,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":8.01882998978245,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"CHN":{"unemployment":{"value":4.615,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":0.0595646916565402,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":4.95994886240992,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"HKG":{"unemployment":{"value":2.799,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":1.43633540372673,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":3.48764886355949,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"SGP":{"unemployment":{"value":2.818,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":0.902998495002676,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":5.02588199508003,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"TWN":{},"JPN":{"unemployment":{"value":2.451,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":3.17253034260247,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.19311288444599,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"KOR":{"unemployment":{"value":2.683,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.12309421458659,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.00701840291242,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"IND":{"unemployment":{"value":4.219,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.39884954182294,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":7.56666179284244,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"IDN":{"unemployment":{"value":3.237,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":1.91333443295079,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":5.10808904438025,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"MYS":{"unemployment":{"value":3.764,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":1.38060872293691,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":5.17127082911057,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"THA":{"unemployment":{"value":0.781,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":-0.133634356480206,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":2.44247444990198,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"PHL":{"unemployment":{"value":2.235,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":1.6587364525509,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":4.40240158710621,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"AUS":{"unemployment":{"value":4.09,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.87403791660173,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.35039785076631,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"NZL":{"unemployment":{"value":5.076,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.8397963180572,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":0.462871830681081,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"DEU":{"unemployment":{"value":3.711,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.17178770949721,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":0.239578342117881,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"GBR":{"unemployment":{"value":4.746,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":3.88306881625999,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.38844207858726,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"FRA":{"unemployment":{"value":7.542,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":0.943824761520197,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":0.840949955479587,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"NLD":{"unemployment":{"value":3.874,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":3.20363967869003,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.78463214703797,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"CHE":{"unemployment":{"value":4.873,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":0.154376978290185,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.30007790958307,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"ARE":{"unemployment":{"value":2.174,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":1.250865245598,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":3.99181200361831,"year":"2024","indicator":"NY.GDP.MKTP.KD.ZG"}},"SAU":{"unemployment":{"value":3.038,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.03559944812264,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":4.50246560191663,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"BRA":{"unemployment":{"value":5.97,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":5.01675279604836,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":2.2857464902475,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"MEX":{"unemployment":{"value":2.673,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":3.80957950037393,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":0.561683456144578,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}},"CAN":{"unemployment":{"value":6.907,"year":"2025","indicator":"SL.UEM.TOTL.ZS"},"inflation":{"value":2.07232411149103,"year":"2025","indicator":"FP.CPI.TOTL.ZG"},"gdp":{"value":1.74268536175708,"year":"2025","indicator":"NY.GDP.MKTP.KD.ZG"}}},"history":{"USA":[{"year":2016,"value":1.81945147909089},{"year":2017,"value":2.45762230126449},{"year":2018,"value":2.96650506701943},{"year":2019,"value":2.58382533052225},{"year":2020,"value":-2.081375977796},{"year":2021,"value":6.15202247867526},{"year":2022,"value":2.52421385073222},{"year":2023,"value":2.93436322440155},{"year":2024,"value":2.79318715363841},{"year":2025,"value":2.16138195623856}],"VNM":[{"year":2016,"value":6.69000892660424},{"year":2017,"value":6.94019037359206},{"year":2018,"value":7.46500685572751},{"year":2019,"value":7.35926270105006},{"year":2020,"value":2.86541320912272},{"year":2021,"value":2.55372852648131},{"year":2022,"value":8.53750041218142},{"year":2023,"value":4.97865959483225},{"year":2024,"value":7.03955197123018},{"year":2025,"value":8.01882998978245}],"CHN":[{"year":2016,"value":6.7736886867727},{"year":2017,"value":6.89123916636191},{"year":2018,"value":6.757806142324},{"year":2019,"value":6.06737806333672},{"year":2020,"value":2.33950385203023},{"year":2021,"value":8.57038414981781},{"year":2022,"value":3.13385438394069},{"year":2023,"value":5.41600334492955},{"year":2024,"value":4.95830378788091},{"year":2025,"value":4.95994886240992}],"HKG":[{"year":2016,"value":2.17544820327555},{"year":2017,"value":3.79610937243891},{"year":2018,"value":2.84690922660509},{"year":2019,"value":-1.67242865968056},{"year":2020,"value":-6.54479640529367},{"year":2021,"value":6.45443038333934},{"year":2022,"value":-3.68528359281325},{"year":2023,"value":3.15034461759902},{"year":2024,"value":2.62936861207362},{"year":2025,"value":3.48764886355949}],"SGP":[{"year":2016,"value":3.91095306322606},{"year":2017,"value":4.32679370770501},{"year":2018,"value":3.18660848474074},{"year":2019,"value":1.15877947300108},{"year":2020,"value":-3.61084281729929},{"year":2021,"value":10.1410845197192},{"year":2022,"value":4.01027884472296},{"year":2023,"value":1.45026775889565},{"year":2024,"value":5.3435120192366},{"year":2025,"value":5.02588199508003}],"TWN":[],"JPN":[{"year":2016,"value":0.704986495111257},{"year":2017,"value":1.62345062245441},{"year":2018,"value":0.834143845965585},{"year":2019,"value":-0.308496921143259},{"year":2020,"value":-4.28327942675573},{"year":2021,"value":3.56419531474475},{"year":2022,"value":1.33164750653741},{"year":2023,"value":0.720785304749811},{"year":2024,"value":-0.240084236041696},{"year":2025,"value":1.19311288444599}],"KOR":[{"year":2016,"value":3.17152748983935},{"year":2017,"value":3.433191763972},{"year":2018,"value":3.17611568177327},{"year":2019,"value":2.31380210595475},{"year":2020,"value":-0.700242317542106},{"year":2021,"value":4.61296795454287},{"year":2022,"value":2.72756456708991},{"year":2023,"value":1.58301467403629},{"year":2024,"value":2.00361101838986},{"year":2025,"value":1.00701840291242}],"IND":[{"year":2016,"value":8.25630550176662},{"year":2017,"value":6.79538341902422},{"year":2018,"value":6.45385134495295},{"year":2019,"value":3.87143694070524},{"year":2020,"value":-5.77772470687303},{"year":2021,"value":9.68959249191741},{"year":2022,"value":7.6093649776932},{"year":2023,"value":7.210224629335},{"year":2024,"value":7.09927893176518},{"year":2025,"value":7.56666179284244}],"IDN":[{"year":2016,"value":5.03306918280177},{"year":2017,"value":5.06978590134916},{"year":2018,"value":5.17429153955024},{"year":2019,"value":5.01928768046282},{"year":2020,"value":-2.06551182934165},{"year":2021,"value":3.70288562827751},{"year":2022,"value":5.30719722664799},{"year":2023,"value":5.04883117855516},{"year":2024,"value":5.03257477088519},{"year":2025,"value":5.10808904438025}],"MYS":[{"year":2016,"value":4.44978139761541},{"year":2017,"value":5.81272240983328},{"year":2018,"value":4.84308697634881},{"year":2019,"value":4.41318742129586},{"year":2020,"value":-5.45684658426701},{"year":2021,"value":3.31534954399166},{"year":2022,"value":9.03173723044451},{"year":2023,"value":3.5370638041057},{"year":2024,"value":5.10545921024041},{"year":2025,"value":5.17127082911057}],"THA":[{"year":2016,"value":3.43515771692182},{"year":2017,"value":4.1776810321001},{"year":2018,"value":4.22287028746071},{"year":2019,"value":2.11455779628278},{"year":2020,"value":-6.09306312966953},{"year":2021,"value":1.55858232076893},{"year":2022,"value":2.63784213566305},{"year":2023,"value":2.24883437970568},{"year":2024,"value":2.94859986593323},{"year":2025,"value":2.44247444990198}],"PHL":[{"year":2016,"value":7.14945675000752},{"year":2017,"value":6.9309883258402},{"year":2018,"value":6.34148557153473},{"year":2019,"value":6.11852566221303},{"year":2020,"value":-9.51829474045297},{"year":2021,"value":5.71473313185116},{"year":2022,"value":7.58098212785563},{"year":2023,"value":5.51894967856043},{"year":2024,"value":5.71474526128652},{"year":2025,"value":4.40240158710621}],"AUS":[{"year":2016,"value":2.75564065529868},{"year":2017,"value":2.29331030192918},{"year":2018,"value":2.87417039499501},{"year":2019,"value":2.19401703622717},{"year":2020,"value":-0.133531904304775},{"year":2021,"value":2.00694844335034},{"year":2022,"value":4.25304559238732},{"year":2023,"value":3.58382100798981},{"year":2024,"value":1.37340773365975},{"year":2025,"value":1.35039785076631}],"NZL":[{"year":2016,"value":3.7435247472109},{"year":2017,"value":3.31568621648204},{"year":2018,"value":3.32219666491432},{"year":2019,"value":2.32371708441623},{"year":2020,"value":-0.240916114758988},{"year":2021,"value":4.29916005216614},{"year":2022,"value":3.34521847792682},{"year":2023,"value":1.81389453412019},{"year":2024,"value":-0.868722371893952},{"year":2025,"value":0.462871830681081}],"DEU":[{"year":2016,"value":2.22222216259371},{"year":2017,"value":2.797906720551},{"year":2018,"value":1.13569604599849},{"year":2019,"value":0.977734697038784},{"year":2020,"value":-4.13191443239947},{"year":2021,"value":3.90999994204108},{"year":2022,"value":1.8092581243061},{"year":2023,"value":-0.869647578573321},{"year":2024,"value":-0.495851897260366},{"year":2025,"value":0.239578342117881}],"GBR":[{"year":2016,"value":2.20652020635357},{"year":2017,"value":3.02322219840339},{"year":2018,"value":1.55133095078786},{"year":2019,"value":1.25629899760824},{"year":2020,"value":-10.047896637362},{"year":2021,"value":8.5431118453255},{"year":2022,"value":5.14970388522993},{"year":2023,"value":0.271650048355255},{"year":2024,"value":1.08027716858781},{"year":2025,"value":1.38844207858726}],"FRA":[{"year":2016,"value":0.860031075424033},{"year":2017,"value":2.08361485997399},{"year":2018,"value":1.64590872395887},{"year":2019,"value":2.02744646419237},{"year":2020,"value":-7.44064589948231},{"year":2021,"value":6.88233783360239},{"year":2022,"value":2.71676264185913},{"year":2023,"value":1.43921494437743},{"year":2024,"value":1.19046798275883},{"year":2025,"value":0.840949955479587}],"NLD":[{"year":2016,"value":2.42428065449427},{"year":2017,"value":2.78150834679987},{"year":2018,"value":2.25873158164956},{"year":2019,"value":2.3001616053659},{"year":2020,"value":-3.86799714191608},{"year":2021,"value":6.27683593745216},{"year":2022,"value":5.00723453395074},{"year":2023,"value":-0.598061017580278},{"year":2024,"value":1.07383137319854},{"year":2025,"value":1.78463214703797}],"CHE":[{"year":2016,"value":1.91159094214852},{"year":2017,"value":1.42034612231261},{"year":2018,"value":3.32743256101493},{"year":2019,"value":1.11532187197474},{"year":2020,"value":-2.2552579425106},{"year":2021,"value":6.17622836050151},{"year":2022,"value":3.53430286842426},{"year":2023,"value":0.825560934124624},{"year":2024,"value":1.39033363875791},{"year":2025,"value":1.30007790958307}],"ARE":[{"year":2016,"value":5.65790147196586},{"year":2017,"value":-1.06137114472548},{"year":2018,"value":1.53720634021511},{"year":2019,"value":1.27129120536284},{"year":2020,"value":-8.69343363776639},{"year":2021,"value":4.55280140106356},{"year":2022,"value":7.51452414254605},{"year":2023,"value":4.30113648499413},{"year":2024,"value":3.99181200361831}],"SAU":[{"year":2016,"value":1.70404739202878},{"year":2017,"value":1.18210705878283},{"year":2018,"value":3.2269508901591},{"year":2019,"value":1.65158925617395},{"year":2020,"value":-3.80478901996312},{"year":2021,"value":6.51959698325419},{"year":2022,"value":12.0005874752929},{"year":2023,"value":0.542592439393161},{"year":2024,"value":2.64893068308965},{"year":2025,"value":4.50246560191663}],"BRA":[{"year":2016,"value":-3.27591690782192},{"year":2017,"value":1.32286905404399},{"year":2018,"value":1.783666761634},{"year":2019,"value":1.22077782360842},{"year":2020,"value":-3.2767587964736},{"year":2021,"value":4.76260437908608},{"year":2022,"value":3.01669435393015},{"year":2023,"value":3.24165532906981},{"year":2024,"value":3.41931516501906},{"year":2025,"value":2.2857464902475}],"MEX":[{"year":2016,"value":1.7724932254128},{"year":2017,"value":1.87172854648381},{"year":2018,"value":1.97208211101069},{"year":2019,"value":-0.392690513290532},{"year":2020,"value":-8.35403459379062},{"year":2021,"value":6.04848347173572},{"year":2022,"value":3.70975708309098},{"year":2023,"value":3.1067964131456},{"year":2024,"value":1.35057631384696},{"year":2025,"value":0.561683456144578}],"CAN":[{"year":2016,"value":1.03855091989323},{"year":2017,"value":3.03383491841392},{"year":2018,"value":2.74296341402246},{"year":2019,"value":1.90843193887251},{"year":2020,"value":-5.03823342794087},{"year":2021,"value":5.95052804984759},{"year":2022,"value":4.69541985045903},{"year":2023,"value":1.95308552199025},{"year":2024,"value":2.04626605401701},{"year":2025,"value":1.74268536175708}]},"sources":{"hackernews":{"ok":true,"url":"https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=AI&hitsPerPage=8"},"openalex":{"ok":true,"url":"https://api.openalex.org/works?search=artificial+intelligence&filter=from_publication_date%3A2026-11-01%2Cto_publication_date%3A2026-11-30&per-page=1"},"github":{"ok":true,"url":"https://api.github.com/search/repositories?q=topic%3Aai-agents+created%3A%3E%3D2026-11-10&sort=stars&order=desc&per_page=8"},"worldbank_unemployment":{"ok":true,"url":"https://api.worldbank.org/v2/country/USA;VNM;CHN;HKG;SGP;TWN;JPN;KOR;IND;IDN;MYS;THA;PHL;AUS;NZL;DEU;GBR;FRA;NLD;CHE;ARE;SAU;BRA;MEX;CAN/indicator/SL.UEM.TOTL.ZS?format=json&date=2021:2026&per_page=1000"},"worldbank_inflation":{"ok":true,"url":"https://api.worldbank.org/v2/country/USA;VNM;CHN;HKG;SGP;TWN;JPN;KOR;IND;IDN;MYS;THA;PHL;AUS;NZL;DEU;GBR;FRA;NLD;CHE;ARE;SAU;BRA;MEX;CAN/indicator/FP.CPI.TOTL.ZG?format=json&date=2021:2026&per_page=1000"},"worldbank_gdp":{"ok":true,"url":"https://api.worldbank.org/v2/country/USA;VNM;CHN;HKG;SGP;TWN;JPN;KOR;IND;IDN;MYS;THA;PHL;AUS;NZL;DEU;GBR;FRA;NLD;CHE;ARE;SAU;BRA;MEX;CAN/indicator/NY.GDP.MKTP.KD.ZG?format=json&date=2016:2026&per_page=1000"},"worldbank_income":{"ok":false,"url":"https://api.worldbank.org/v2/country/USA;VNM;CHN;HKG;SGP;TWN;JPN;KOR;IND;IDN;MYS;THA;PHL;AUS;NZL;DEU;GBR;FRA;NLD;CHE;ARE;SAU;BRA;MEX;CAN/indicator/NY.GDP.PCAP.CD?format=json&date=2021:2026&per_page=1000","error":"The read operation timed out"},"worldbank_fdi":{"ok":false,"url":"https://api.worldbank.org/v2/country/USA;VNM;CHN;HKG;SGP;TWN;JPN;KOR;IND;IDN;MYS;THA;PHL;AUS;NZL;DEU;GBR;FRA;NLD;CHE;ARE;SAU;BRA;MEX;CAN/indicator/BX.KLT.DINV.WD.GD.ZS?format=json&date=2021:2026&per_page=1000","error":"The read operation timed out"}},"github":{"matched":326790,"window_start":"2026-11-10","items":[{"name":"wrong-nebula/sculta","url":"https://github.com/wrong-nebula/sculta","stars":17385,"description":"A 1.2 MB pure-Rust 3D modeling engine for AI agents, an independent alternative to headless Blender: B-rep modeling, CLI, and MCP server"},{"name":"microsoft/FreeHand","url":"https://github.com/microsoft/FreeHand","stars":9779,"description":"The bitter lesson, applied to agent harnesses: preset workflows help weaker models but hold frontier ones back. Freehand keeps only one bash tool, a ~200-word prompt, a context the model manages itself, and a meter for context, cost and time, and leaves the rest to the model."},{"name":"EL4CTEO/fast-anything","url":"https://github.com/EL4CTEO/fast-anything","stars":7218,"description":"Don't rewrite it in Rust. Rewrite the 5% that's slow: profile your app, port the hot functions with your coding agent, prove they behave the same."},{"name":"nexu-io/opengame","url":"https://github.com/nexu-io/opengame","stars":6601,"description":"The Super Game Agent — ship your first $100K game with AI. Unity & Unreal for 20+ coding agents (Claude Code, Codex, DeepSeek) with 100+ viral games to remix. Publish 3D & mini-games to TapTap, WeChat, Douyin, Telegram & itch.io, and playable ads to 9 networks (AppLovin, Meta, TikTok & more)."},{"name":"DeadInternetStudios/100x-engineer-skill","url":"https://github.com/DeadInternetStudios/100x-engineer-skill","stars":6040,"description":"100x is a skill by a former Cursor engineer that turns prompts into formally verified, production-ready code"},{"name":"HKUDS/Game-Anything","url":"https://github.com/HKUDS/Game-Anything","stars":5761,"description":"Game-Anything: Play Games. Learn Anything"},{"name":"pierridotite/mobile-agent-testers","url":"https://github.com/pierridotite/mobile-agent-testers","stars":4299,"description":"AI testers that use your mobile app like real users. 20 Claude Code agents on 20 iOS and Android phones, in parallel, on GitHub Actions. They report broken flows, translation, layout and accessibility bugs."},{"name":"clipy-recorder/clipy","url":"https://github.com/clipy-recorder/clipy","stars":2302,"description":"Open-source, AI-native screen recorder. Record your screen and talk; AI agents like Claude Code, Codex and Cursor get the transcript, key moments and screenshots."}]},"hackernews":{"items":[{"title":"Show HN: Nexis-4 – A 100% AI K-pop group built on custom audio/vector engines","url":"https://nexis4.rmaa.pk","date":"2026-12-10T22:44:20Z","points":1},{"title":"Show HN: GravityBot – Persistent AI teammates as an Antigravity 2.0 plugin","url":"https://github.com/sadlil/gravitybot","date":"2026-12-10T22:20:46Z","points":1},{"title":"Show HN: Using Jev to make Christmas cards","url":"https://news.ycombinator.com/item?id=50844795","date":"2026-12-10T21:28:09Z","points":2},{"title":"Show HN: Bulx Sims, watch up to 1,024 AI agents react to an idea in the browser","url":"https://bulx.ai","date":"2026-12-10T21:21:55Z","points":2},{"title":"Show HN: Drift – a GPS for your attention (Chrome ext and Android, local-first)","url":"https://joindrift.surge.sh/","date":"2026-12-10T21:11:30Z","points":1},{"title":"Show HN: Let AI intro you to ppl going to the same Luma events","url":"https://meets.chat/","date":"2026-12-10T20:47:05Z","points":1},{"title":"Show HN: Simulate GitLab pipeline creation and job processing","url":"https://github.com/t2bhuyen/gitlab-ci-sim","date":"2026-12-10T19:42:25Z","points":2},{"title":"Show HN: I made a VHS video effect app that simulates real tape and signal wear","url":"https://www.apposite.ai/vhs/","date":"2026-12-10T19:10:04Z","points":4}]},"openalex":{"search_term":"artificial intelligence","period":"2026-11-01/2026-11-30","matched_works":105741,"definition":"Keyword search of indexed works, not all AI research."},"coverage":{"gdp":24,"inflation":24,"unemployment":24,"fdi":0,"income":0}};
  if(!data||typeof data!=="object")throw new Error("invalid snapshot");
  snapshot=data;snapshot.metrics=snapshot.metrics||{};
  showDate();
 }catch(e){snapshot={metrics:{},sources:{}};$("refresh-state").textContent="自动采集快照暂不可用，正在尝试直接查询公开接口。"}
 window.dispatchEvent(new CustomEvent("radar:data",{detail:{snapshot}}));
 const fromLink=new URLSearchParams(window.location.search).get("economy");
 selectCountry(Object.hasOwn(countriesByCode,fromLink)?fromLink:"USA",false);renderSignals();if(!archived)fallbackSignals();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
