/* Global Opportunity Radar v2.1 — evidence-first market explorer. No charting libraries. */
(function () {
  "use strict";
  const T=siteUI.pick;
  const byId = id => document.getElementById(id);
  const METRICS = {
    gdp: {name:"GDP 年增长率",suffix:"%",code:"NY.GDP.MKTP.KD.ZG"},
    inflation: {name:"消费价格通胀",suffix:"%",code:"FP.CPI.TOTL.ZG"},
    unemployment: {name:"失业率",suffix:"%",code:"SL.UEM.TOTL.ZS"},
    fdi: {name:"外商直接投资净流入 / GDP",suffix:"%",code:"BX.KLT.DINV.WD.GD.ZS"},
    income: {name:"人均 GDP",suffix:" 美元",code:"NY.GDP.PCAP.CD"}
  };
  const COLORS = ["#1677f0","#ff9356","#9d6df0","#0ea5a4","#d86ac5"];
  const metricNames={gdp:"GDP growth",inflation:"Inflation",unemployment:"Unemployment",income:"GDP per capita",fdi:"FDI / GDP"};
  const DEFAULT = ["USA","VNM","CHN","HKG"];
  let snapshot = null;
  const archived=new URLSearchParams(location.search).get('snapshot')==='2026-12-10';
  let loadingSnapshot=true;
  let countries = [];
  let selected = "USA";
  let activeMetric = "gdp";
  let region = "ALL";
  let order = "desc";
  let showAll = false;
  let chosen = new Set(DEFAULT);
  const escapeHTML = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const numeric = x => x!==null && x!==undefined && x!=="" && Number.isFinite(Number(x));
  const format = (n,key) => numeric(n) ? Number(n).toLocaleString("zh-CN",{maximumFractionDigits:key==="income"?0:2}) + (key==="income"?"":METRICS[key].suffix) : "—";
  const economy = code => countries.find(c=>c.code===code);
  const datum = (code,key) => snapshot?.metrics?.[code]?.[key] || null;
  const sparkPoints = code => {
    const arr = snapshot?.history?.[code];
    return Array.isArray(arr) ? arr.filter(p=>p && Number.isInteger(+p.year) && numeric(p.value)).map(p=>({year:+p.year,value:+p.value})).sort((a,b)=>a.year-b.year) : [];
  };
  function setText(id,s){const el=byId(id);if(el)el.textContent=s}
  function renderQuality() {
    const metrics = snapshot?.metrics || {};
    const all = countries.map(c=>c.code);
    const covered = all.filter(c=>numeric(metrics[c]?.gdp?.value)).length;
    const dates = all.map(c=>metrics[c]?.gdp?.year).filter(Boolean).map(Number);
    const years = [...new Set(dates)].sort((a,b)=>b-a);
    const collected = snapshot?.collected_at ? new Date(snapshot.collected_at) : null;
    const capture = collected && !Number.isNaN(collected.valueOf()) ? collected.toISOString().slice(0,10)+" UTC" : T("暂无","Unavailable");
    setText("ex-coverage",covered+"/"+all.length);
    setText("ex-latest-year",years.length?String(years[0]):"—");
    setText("ex-captured",capture);
    setText("ex-quality-note",siteUI.english?"GDP coverage "+covered+"/"+all.length+" · Check each reporting year.":covered ? "GDP 可用 "+covered+"/"+all.length+" · 统计年份依各经济体分别标注 · 数据抓取不等于经济指标实时发布" : "尚无可用经济数据。地球与研究卡片仍可浏览，后台采集成功后会自动显示数值。");
  }
  function renderRanking() {
    const host = byId("ex-ranking");
    if(!host)return;
    const previous=host.contains(document.activeElement)?document.activeElement.dataset.market:null;
    host.replaceChildren();
    let rows = countries.filter(c=>region==="ALL" || c.region===region).map(c=>({c,entry:datum(c.code,activeMetric)}));
    rows.sort((a,b)=>{
      const va=numeric(a.entry?.value)?Number(a.entry.value):null;
      const vb=numeric(b.entry?.value)?Number(b.entry.value):null;
      if(va===null && vb===null)return a.c.name.localeCompare(b.c.name,"zh");
      if(va===null)return 1;if(vb===null)return -1;
      return order==="asc"?va-vb:vb-va;
    });
    const allValid=rows.filter(x=>numeric(x.entry?.value));
    const max=Math.max(...allValid.map(x=>Math.abs(Number(x.entry.value))),1);
    const visible=showAll?rows:rows.slice(0,10);
    for(let i=0;i<visible.length;i++){
      const {c,entry}=visible[i];
      const val=numeric(entry?.value)?Number(entry.value):null;
      const button=document.createElement("button");
      button.type="button";
      button.dataset.market=c.code;
      button.setAttribute("aria-pressed",String(c.code===selected));
      button.className="ex-rank-row"+(c.code===selected?" is-selected":"");
      button.setAttribute("aria-describedby","ex-rank-sub");
      const rank=document.createElement("span");rank.className="ex-rank-n";rank.textContent=String(i+1).padStart(2,"0");
      const name=document.createElement("span");name.className="ex-rank-name";name.textContent=c.name;
      const track=document.createElement("span");track.className="ex-rank-track";
      const fill=document.createElement("span");fill.className="ex-rank-fill"+(val!==null&&val<0?" negative":"");
      fill.style.width=val===null?"0%":Math.max(2,100*Math.abs(val)/max).toFixed(1)+"%";
      track.append(fill);
      const value=document.createElement("span");value.className="ex-rank-value";value.textContent=format(val,activeMetric);
      const year=document.createElement("span");year.className="ex-rank-year";year.textContent=entry?.year?String(entry.year):"暂无";
      button.append(rank,name,track,value,year);
      button.addEventListener("click",()=>window.RadarCore.selectCountry(c.code,false));
      host.append(button);
      if(c.code===previous)button.focus({preventScroll:true});
    }
    if(!rows.length){host.textContent="没有符合条件的经济体。";return}
    setText("ex-rank-sub",siteUI.english?metricNames[activeMetric]+" · "+(order==="desc"?"High to low":"Low to high")+" · Years shown per row":METRICS[activeMetric].name+" · "+(order==="desc"?"从高到低":"从低到高")+" · 每行标注各自统计年份");
    const more=byId("ex-more");if(more){more.hidden=rows.length<=10;more.textContent=siteUI.english?(showAll?"Show less":"Show all "+rows.length):showAll?"收起榜单":"查看全部 "+rows.length+" 个经济体"}
  }
  function renderMarket() {
    const c=economy(selected)||countries[0];if(!c)return;
    const g=datum(c.code,"gdp"),f=datum(c.code,"fdi"),income=datum(c.code,"income");
    setText("ex-market-name",c.name);
    setText("ex-market-english",c.english);
    setText("ex-market-gdp",format(g?.value,"gdp"));
    setText("ex-market-year",g?.year?String(g.year)+T(" 年数据",""):"缺少 GDP 统计");
    setText("ex-market-fdi",format(f?.value,"fdi"));
    setText("ex-market-income",format(income?.value,"income"));
    setText("ex-market-question",c.question||"哪些客户愿意为新的解决方案持续付费？");
    const link=byId("ex-market-source");
    if(link)link.href="https://api.worldbank.org/v2/country/"+encodeURIComponent(c.code)+"/indicator/NY.GDP.MKTP.KD.ZG?format=json";
  }
  function renderLegend(){
    const el=byId("ex-legend");if(!el)return;
    const index=[...el.children].indexOf(document.activeElement);
    el.replaceChildren();
    for(const code of chosen){
      const c=economy(code);if(!c)continue;
      const pill=document.createElement("button");pill.className="ex-legend-pill";pill.type="button";
      pill.style.setProperty("--series-color",COLORS[Array.from(chosen).indexOf(code)%COLORS.length]);
      const name=T(c.name,c.english);
      pill.disabled=chosen.size===1;
      pill.textContent=name+(pill.disabled?"":" ×");
      pill.title=pill.disabled?T("至少保留一个经济体","Keep at least one market"):T("取消显示 "+c.name,"Remove "+c.english);
      pill.setAttribute("aria-label",pill.textContent+" · "+pill.title);
      pill.addEventListener("click",()=>{if(chosen.size<=1)return;chosen.delete(code);renderTrend()});
      el.append(pill);
    }
    const chooser=byId("ex-add-economy");
    if(index>=0){
      const next=chosen.size>1?el.children[Math.min(index,chosen.size-1)]:chooser;
      next?.focus({preventScroll:true});
    }
    if(chooser){chooser.replaceChildren(new Option("添加对比经济体",""));for(const c of countries){if(!chosen.has(c.code))chooser.add(new Option(c.name,c.code))}chooser.value=""}
  }
  function restoreComparison(regions){
    const params=new URLSearchParams(location.search);
    const items=[...new Set((params.get('compare')||'').split(',').filter(c=>economy(c)))].slice(0,5);
    if(items.length)chosen=new Set(items);
    const metric=params.get('metric');
    if(metric&&Object.hasOwn(METRICS,metric))activeMetric=metric;
    if(regions.includes(params.get('region')))region=params.get('region');
    if(params.get('sort')==='asc')order='asc';
    byId('ex-metric').value=activeMetric;
    byId('ex-region').value=region;
    if(order==='asc')setText('ex-sort',T('从低到高 ↑','Lowest first ↑'));
    byId('ex-sort').setAttribute('aria-pressed',String(order==='asc'));
    byId('ex-sort').addEventListener('click',()=>{byId('ex-sort').setAttribute('aria-pressed',String(order!=='asc'));});
  }
  function shareComparison(e){
    const link=new URL(location.href);
    link.search='';link.hash='explorer';
    if(archived)link.searchParams.set('snapshot','2026-12-10');
    for(const [key,value] of Object.entries({economy:selected,compare:[...chosen].join(','),metric:activeMetric,region,sort:order}))link.searchParams.set(key,value);
    siteUI.copyLink(e.currentTarget,link);
  }
  function compareGap(){
    const box=byId('market-gap');
    const series=Array.from(chosen,code=>({code,values:sparkPoints(code)}));
    const times=series[0]?.values.map(v=>v.year).reverse()||[];
    const year=times.find(y=>series.every(s=>s.values.some(v=>v.year===y)));
    const title=document.createElement('strong'),detail=document.createElement('p');
    if(loadingSnapshot){
      title.textContent=T('正在核对年份…','Checking reporting years…');
    }else if(series.length<2){
      title.textContent=T('再选一个市场查看增速差','Add one more market to compare growth');
    }else if(!year){
      title.textContent=T('没有共同统计年份','No shared reporting year');
      detail.textContent=T('换一组经济体再试。','Try a different set of economies.');
    }else{
      const values=series.map(s=>({code:s.code,n:s.values.find(v=>v.year===year).value})).sort((a,b)=>a.n-b.n);
      const lo=values[0],hi=values[values.length-1];
      title.textContent=year+T(' 年 GDP 增速差 · ',' GDP growth spread · ')+(hi.n-lo.n).toFixed(2)+T(' 个百分点',' pp');
      const fmt=c=>T(economy(c.code).name,economy(c.code).english)+' '+c.n.toFixed(2)+'%';
      detail.textContent=T('最高 ','High · ')+fmt(hi)+T('　最低 ','   /   Low · ')+fmt(lo);
    }
    box.replaceChildren(title);
    if(detail.textContent)box.append(detail);
    if(archived){
      const note=document.createElement('p'),next=document.createElement('a');
      const link=new URL(location.href);link.searchParams.delete('snapshot');
      link.searchParams.set('compare',[...chosen].join(','));link.hash='explorer';
      next.href=link.href;next.style.textDecoration='underline';next.style.color='inherit';
      next.textContent=T('查看常规数据','Return to regular data');
      note.append(T('参考快照 · 2026-12-10 UTC · ','Reference snapshot · 2026-12-10 UTC · '),next);box.append(note);
    }
    setText('ex-share',T('复制对比链接','Copy comparison link'));
    setText('market-ask',T('和 Andy 设计验证访谈','Plan interviews with Andy')+' ↗');
  }

  function renderTrend(){
    compareGap();
    renderLegend();
    drawTrend();
  }
  function annualFigures(years,traces){
    const display=byId("ex-values");
    const table=document.createElement("table");
    const head=table.createTHead().insertRow();
    const heading=(row,text,scope)=>{
      const cell=document.createElement("th");
      cell.scope=scope;cell.textContent=text;row.append(cell);
    };
    heading(head,T("年份","Year"),"col");
    for(const line of traces){
      const market=economy(line.code);
      heading(head,T(market.name,market.english),"col");
    }
    const body=table.createTBody();
    for(const year of [...years].reverse()){
      const row=body.insertRow();
      heading(row,year,"row");
      for(const line of traces){
        const point=line.points.find(p=>p.year===year);
        row.insertCell().textContent=point?format(point.value,"gdp"):"—";
      }
    }
    display.querySelector(".ex-value-scroll").replaceChildren(table);
    display.hidden=false;
  }
  function drawTrend(){
    const host=byId("ex-trend");if(!host)return;host.replaceChildren();
    const traces=[...chosen].map((code,index)=>({code,color:COLORS[index%COLORS.length],points:sparkPoints(code)}));
    const available=traces.filter(t=>t.points.length>=2);
    const all=available.flatMap(t=>t.points);
    if(!available.length){
      const empty=document.createElement("div");empty.className="ex-chart-empty";
      byId("ex-values").hidden=true;
      empty.textContent=loadingSnapshot?T("正在读取历史数据…","Loading annual figures…"):snapshot?.collected_at?T("这些经济体的历史数据不足，请添加其他经济体。","Not enough historical data. Add another market."):T("暂无历史数据。","Historical data is unavailable.");
      host.append(empty);setText("ex-trend-period",T("GDP 实际增速（年度）· 世界银行","Annual GDP growth · World Bank"));return;
    }
    const years=[...new Set(all.map(p=>p.year))].sort((a,b)=>a-b);
    const loY=years[0],hiY=years[years.length-1];
    const values=all.map(p=>p.value);let yMin=Math.min(...values),yMax=Math.max(...values);
    const pad=Math.max((yMax-yMin)*.18,.8);yMin=Math.floor((yMin-pad)*10)/10;yMax=Math.ceil((yMax+pad)*10)/10;
    if(yMax<=yMin)yMax=yMin+1;
    annualFigures(years,traces);
    const style=getComputedStyle(host);
    const W=Math.max(200,host.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
    const H=Math.round(Math.min(300,Math.max(204,W*.52)));
    const left=54,right=18,top=18,bottom=35;
    const px=year=>left+(year-loY)/Math.max(1,hiY-loY)*(W-left-right);
    const py=value=>top+(yMax-value)/(yMax-yMin)*(H-top-bottom);
    const ns="http://www.w3.org/2000/svg";const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("role","img");
    svg.setAttribute("aria-label","各经济体 GDP 年增长率历史折线图，数据来自世界银行");
    const add=(tag,attributes,text)=>{const e=document.createElementNS(ns,tag);Object.entries(attributes||{}).forEach(([k,v])=>e.setAttribute(k,String(v)));if(text!==undefined)e.textContent=text;svg.append(e);return e};
    for(let i=0;i<=4;i++){
      const val=yMin+(yMax-yMin)*i/4,y=py(val);
      add("line",{x1:left,y1:y,x2:W-right,y2:y,stroke:"#e9eef6","stroke-width":1});
      add("text",{x:left-11,y:y+4,"text-anchor":"end",fill:"#465972","font-size":12},val.toFixed(1)+"%");
    }
    let lastLabel=-Infinity;
    for(const year of years){
      const x=px(year);
      if(year!==hiY&&(x-lastLabel<46||px(hiY)-x<46))continue;
      add("text",{x,y:H-10,"text-anchor":"middle",fill:"#465972","font-size":12},String(year));
      lastLabel=x;
    }
    for(const t of available){
      const fragments=[];let segment=[];
      for(const p of t.points){
        if(segment.length&&p.year-segment[segment.length-1].year>1){fragments.push(segment);segment=[]}
        segment.push(p);
      }
      if(segment.length)fragments.push(segment);
      for(const frag of fragments){if(frag.length>1)add("polyline",{points:frag.map(p=>px(p.year).toFixed(1)+","+py(p.value).toFixed(1)).join(" "),fill:"none",stroke:t.color,"stroke-width":W<400?2:2.6,"stroke-linecap":"round","stroke-linejoin":"round"})}
      for(const p of t.points){
        const dot=add("circle",{cx:px(p.year),cy:py(p.value),r:W<400?2.4:3.25,fill:"#fff",stroke:t.color,"stroke-width":1.8});
        const tooltip=document.createElementNS(ns,"title");tooltip.textContent=T(economy(t.code).name,economy(t.code).english)+" · "+p.year+T(" 年 · "," · ")+format(p.value,"gdp");dot.append(tooltip);
      }
    }
    host.append(svg);
    setText("ex-trend-period",loY+"—"+hiY+T(" 年 · GDP 年增长率 · 世界银行 WDI · 断点表示缺失年份"," · GDP growth · World Bank WDI · Gaps indicate missing years"));
  }
  function downloadCSV(){
    const headers=siteUI.english?["Code","Economy","Region","Indicator","Value","Unit","Year","Source"]:["经济体代码","经济体","区域","指标","值","单位","统计年份","来源"];
    const rows=[headers];
    for(const c of countries){for(const [key,def] of Object.entries(METRICS)){
      const d=datum(c.code,key);
      rows.push([c.code,T(c.name,c.english),c.region,T(def.name,metricNames[key]),numeric(d?.value)?d.value:"",key==="income"?"USD":"%",d?.year||"", "https://api.worldbank.org/v2/country/"+c.code+"/indicator/"+def.code+"?format=json"]);
    }}
    const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="global-opportunity-radar-metrics.csv";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function update(data){snapshot=data||{metrics:{}};renderQuality();renderRanking();renderMarket();renderTrend()}
  function init(){
    const core=window.RadarCore||{};
    countries=Array.isArray(core.countries)?core.countries:[];
    if(!countries.length)return;
    const reg=byId("ex-region");
    const codes=[...new Set(countries.map(c=>c.region))].sort();
    for(const code of codes)reg.add(new Option(({ "EAST ASIA":"东亚","SOUTHEAST ASIA":"东南亚","SOUTH ASIA":"南亚","NORTH AMERICA":"北美","SOUTH AMERICA":"南美","EUROPE":"欧洲","MIDDLE EAST":"中东","OCEANIA":"大洋洲"})[code]||code,code));
    restoreComparison(codes);
    byId("ex-metric").addEventListener("change",e=>{activeMetric=e.target.value;renderRanking();compareGap();resultPath.mark("activated")});
    reg.addEventListener("change",e=>{region=e.target.value;showAll=false;renderRanking()});
    byId("ex-sort").addEventListener("click",()=>{order=order==="desc"?"asc":"desc";setText("ex-sort",order==="desc"?"从高到低 ↓":"从低到高 ↑");renderRanking()});
    byId("ex-more").addEventListener("click",()=>{showAll=!showAll;renderRanking()});
    byId("ex-add-economy").addEventListener("change",e=>{const c=e.target.value;if(c){if(chosen.size>=5)chosen.delete([...chosen][0]);chosen.add(c);renderTrend();resultPath.mark("activated")}});
    byId("ex-download").addEventListener("click",downloadCSV);
    byId("ex-share").addEventListener("click",shareComparison);
    window.addEventListener("site-language",()=>update(snapshot));
    byId("to-compare").addEventListener("click",()=>{
      if(!chosen.has(selected)){
        if(chosen.size>=5)chosen.delete([...chosen][0]);
        chosen.add(selected); renderTrend();resultPath.mark("activated");
      }
    });
    window.addEventListener("radar:data",e=>{loadingSnapshot=false;update(e.detail?.snapshot)});
    window.addEventListener("radar:select",e=>{selected=e.detail?.code||selected;renderRanking();renderMarket()});
    if(window.ResizeObserver)new ResizeObserver(([entry])=>{
      const chart=entry.target.querySelector('svg');
      if(chart&&entry.contentRect.width>=200&&Math.abs(chart.viewBox.baseVal.width-entry.contentRect.width)>=1)drawTrend();
    }).observe(byId("ex-trend"));
    // Data may arrive before the explorer module on a warm or offline load.
    selected=core.selectedCode||selected;
    loadingSnapshot=!core.snapshot;
    update(core.snapshot||{metrics:{}});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();