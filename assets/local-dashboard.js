(() => {
  "use strict";
  const KEY = "felizNatalVisitsV1";
  const SESSION = "felizNatalAdminSessionV1";
  const ATTEMPTS = "felizNatalAdminAttemptsV1";
  const SALT = "cf64b736534da3da86f9e164998c3dc0";
  const HASH = "b630fbd46b182a4331effb94d4136e4974f17986dd90a1a901d8ed6d6d09ccaf";
  const $ = id => document.getElementById(id);
  const number = n => new Intl.NumberFormat("pt-BR").format(n);
  const status = message => { $("status").textContent = message; };
  const shortDate = key => key ? `${key.slice(8,10)}/${key.slice(5,7)}/${key.slice(0,4)}` : "—";
  const code = id => `#${String(id).replace(/-/g, "").slice(0,8).toUpperCase()}`;
  const when = at => new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Sao_Paulo"}).format(new Date(at));
  function place(item) {
    if (item.city) return `${item.city}${item.regionCode || item.region ? `, ${item.regionCode || item.region}` : ""}${item.country && item.country !== "BR" ? ` · ${item.country}` : ""}`;
    return item.timezone && item.timezone !== "Não informado" ? `Fuso: ${item.timezone}` : "Não identificada";
  }
  function dateKey(at) {
    const parts = new Intl.DateTimeFormat("en",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(at));
    const v = Object.fromEntries(parts.map(part => [part.type,part.value]));
    return `${v.year}-${v.month}-${v.day}`;
  }
  function getVisits() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(value) ? value.filter(v => v && Number.isFinite(v.at) && typeof v.visitorId === "string") : [];
    } catch (_) { return []; }
  }
  function showDashboard(active) {
    $("dashboard").hidden = !active;
    $("login-panel").hidden = active;
    $("logout").hidden = !active;
  }
  function fill(id, data, columns) {
    const body = $(id); body.replaceChildren();
    if (!data.length) {
      const tr=document.createElement("tr"), td=document.createElement("td");
      td.colSpan=columns.length; td.textContent="Nenhum registro neste período."; tr.append(td); body.append(tr); return;
    }
    for (const row of data) {
      const tr=document.createElement("tr");
      for (const [getValue,isNumber] of columns) {
        const td=document.createElement("td"); td.textContent=getValue(row);
        if (isNumber) td.className="num";
        tr.append(td);
      }
      body.append(tr);
    }
  }
  function render() {
    if ($("dashboard").hidden) return;
    const from=$("from").value,to=$("to").value;
    if (!from || !to || from>to) { status("Escolha um intervalo de datas válido."); return; }
    const all=getVisits();
    const visits=all.filter(v => { const day=dateKey(v.at); return day>=from && day<=to; });
    const daily=new Map(), visitors=new Map(), zones=new Map(), dayPlaces=new Map();
    for (const item of visits) {
      const day=dateKey(item.at), d=daily.get(day)||{day,count:0,ids:new Set()}; d.count++; d.ids.add(item.visitorId); daily.set(day,d);
      const person=visitors.get(item.visitorId)||{id:item.visitorId,count:0,last:0}; person.count++; person.last=Math.max(person.last,item.at); visitors.set(item.visitorId,person);
      const location=place(item); zones.set(location,(zones.get(location)||0)+1);
      const pair=`${day}|${location}`, grouped=dayPlaces.get(pair)||{day,location,count:0,ids:new Set()};
      grouped.count++; grouped.ids.add(item.visitorId); dayPlaces.set(pair,grouped);
    }
    $("total").textContent=number(visits.length);
    $("unique").textContent=number(visitors.size);
    $("days-count").textContent=number(daily.size);
    fill("daily",[...daily.values()].sort((a,b)=>b.day.localeCompare(a.day)),[[v=>shortDate(v.day)],[v=>number(v.count),true],[v=>number(v.ids.size),true]]);
    fill("visitors",[...visitors.values()].sort((a,b)=>b.count-a.count),[[v=>code(v.id)],[v=>number(v.count),true],[v=>when(v.last)]]);
    fill("day-places",[...dayPlaces.values()].sort((a,b)=>b.day.localeCompare(a.day)||b.count-a.count),[[v=>shortDate(v.day)],[v=>v.location],[v=>number(v.count),true],[v=>number(v.ids.size),true]]);
    fill("locations",[...zones].sort((a,b)=>b[1]-a[1]),[[v=>v[0]],[v=>number(v[1]),true]]);
    fill("recent",visits.slice().sort((a,b)=>b.at-a.at).slice(0,50),[[v=>when(v.at)],[v=>code(v.visitorId)],[place]]);
    const chart=$("chart"); chart.replaceChildren();
    const dates=Array.from({length:14},(_,i)=>dateKey(Date.now()-(13-i)*86400000));
    const max=Math.max(1,...dates.map(d=>daily.get(d)?.count||0));
    for (const d of dates) {
      const count=daily.get(d)?.count||0;
      const wrap=document.createElement("div"),bar=document.createElement("div"),label=document.createElement("small");
      wrap.className="bar-wrap"; bar.className="bar"; bar.style.height=`${Math.max(3,120*count/max)}px`;
      wrap.title=`${shortDate(d)}: ${number(count)} aberturas`; label.textContent=shortDate(d).slice(0,5);
      wrap.append(bar,label); chart.append(wrap);
    }
    status(`${number(visits.length)} aberturas de ${shortDate(from)} até ${shortDate(to)} neste navegador.`);
  }
  const toBytes = hex => Uint8Array.from(hex.match(/../g),byte=>parseInt(byte,16));
  async function checkPin(pin) {
    if (!crypto.subtle) throw new Error("Abra o painel pelo endereço HTTPS publicado no GitHub Pages.");
    const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
    const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:toBytes(SALT),iterations:250000,hash:"SHA-256"},key,256);
    const actual=[...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
    return actual===HASH;
  }
  $("to").value=dateKey(Date.now()); $("from").value=dateKey(Date.now()-29*86400000);
  $("login-form").addEventListener("submit",async event=>{
    event.preventDefault(); const button=$("login-form").querySelector("button"); button.disabled=true;
    try {
      const attempts=JSON.parse(localStorage.getItem(ATTEMPTS)||"null")||{count:0,until:0};
      if (attempts.until>Date.now()) { status("Muitas tentativas. Aguarde alguns minutos."); return; }
      const valid=await checkPin($("pin").value);
      $("pin").value="";
      if (!valid) {
        const count=(attempts.count||0)+1;
        localStorage.setItem(ATTEMPTS,JSON.stringify({count:count>=5?0:count,until:count>=5?Date.now()+10*60000:0}));
        status("Senha incorreta."); return;
      }
      localStorage.removeItem(ATTEMPTS); sessionStorage.setItem(SESSION,"1"); showDashboard(true); render();
    } catch (error) { status(error.message||"Não foi possível abrir o painel."); }
    finally { button.disabled=false; }
  });
  $("logout").addEventListener("click",()=>{ sessionStorage.removeItem(SESSION); showDashboard(false); status("Você saiu do painel."); });
  $("filters").addEventListener("submit",event=>{ event.preventDefault(); render(); });
  $("export").addEventListener("click",()=>{
    const data=new Blob([JSON.stringify(getVisits(),null,2)],{type:"application/json"});
    const url=URL.createObjectURL(data),a=document.createElement("a");
    a.href=url; a.download=`feliz-natal-visitas-${dateKey(Date.now())}.json`; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  addEventListener("storage",event=>{ if(event.key===KEY) render(); });
  if (sessionStorage.getItem(SESSION)==="1") { showDashboard(true); render(); }
})();
