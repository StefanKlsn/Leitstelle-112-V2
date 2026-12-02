(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = {
    elos: 2500, sirenen: 5, xp: 0, reputation: 75, completed: 0, streak: 1,
    stations: [], vehicles: [], staff: [], incidents: [], sound: true,
    autoTimer: null, gameMinutes: 8*60, selectedIncident: null, pendingCall: null,
    weather: "Klar", lastLogin: new Date().toDateString()
  };
  const catalogue = {
    Feuerwehr: [{name:"LF 10",price:900,icon:"🚒",crew:6},{name:"HLF 20",price:1450,icon:"🚒",crew:9},{name:"DLK 23/12",price:1900,icon:"🚒",crew:3},{name:"ELW 1",price:750,icon:"🚐",crew:2}],
    Rettungsdienst: [{name:"RTW",price:800,icon:"🚑",crew:2},{name:"NEF",price:650,icon:"🚑",crew:2},{name:"KTW",price:500,icon:"🚑",crew:2}],
    Polizei: [{name:"Streifenwagen",price:600,icon:"🚓",crew:2},{name:"GruKW",price:1100,icon:"🚓",crew:6},{name:"Motorrad",price:450,icon:"🏍️",crew:1}]
  };
  const incidentTypes = [
    {name:"Kleinbrand",desc:"Gemeldeter Kleinbrand im Freien.",org:"Feuerwehr",need:"LF 10",xp:35,duration:5,icon:"🔥"},
    {name:"Verkehrsunfall",desc:"Verkehrsunfall mit möglicher Verletzung.",org:"Rettungsdienst",need:"RTW",xp:45,duration:7,icon:"🚑"},
    {name:"Verkehrskontrolle",desc:"Unterstützung bei einer Verkehrslage.",org:"Polizei",need:"Streifenwagen",xp:25,duration:4,icon:"🚓"},
    {name:"Brandmeldeanlage",desc:"Automatische Brandmeldung – Lageerkundung erforderlich.",org:"Feuerwehr",need:"LF 10",xp:30,duration:5,icon:"🚨"},
    {name:"Medizinischer Notfall",desc:"Person mit akutem medizinischem Problem.",org:"Rettungsdienst",need:"RTW",xp:40,duration:6,icon:"✚"}
  ];
  const fmt = n => Math.round(n).toLocaleString("de-DE");
  const toast = msg => { $("toast").textContent=msg; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),2600); };
  function tone(freq=720,duration=.11,type="sine",volume=.045){
    if(!state.sound) return;
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
      const ctx=tone.ctx||(tone.ctx=new Ctx());
      if(ctx.state==="suspended")ctx.resume();
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration);
    }catch(e){}
  }
  function sound(kind){
    if(kind==="alarm"){tone(660,.18,"square",.035);setTimeout(()=>tone(880,.22,"square",.04),210);setTimeout(()=>tone(660,.18,"square",.035),470);}
    else if(kind==="radio"){tone(1100,.07,"sine",.025);setTimeout(()=>tone(720,.09,"sine",.025),100);}
    else if(kind==="priority"){tone(950,.16,"square",.05);setTimeout(()=>tone(1250,.2,"square",.05),190);setTimeout(()=>tone(950,.2,"square",.05),420);}
    else if(kind==="success"){tone(620,.1);setTimeout(()=>tone(880,.18),120);}
    else if(kind==="warning"){tone(260,.25,"triangle",.04);}
    else if(kind==="call"){tone(520,.15,"sine",.04);setTimeout(()=>tone(680,.18,"sine",.04),180);}
  }
  function log(message,kind="radio"){const row=document.createElement("div");row.className="log-row";row.innerHTML=`<b>${clock()}</b><span>${message}</span>`;$("radioLog").prepend(row);while($("radioLog").children.length>8)$("radioLog").lastChild.remove();sound(kind);}
  function clock(){const h=Math.floor(state.gameMinutes/60)%24,m=state.gameMinutes%60;return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;}
  function update(){
    $("elos").textContent=fmt(state.elos);$("sirenen").textContent=fmt(state.sirenen);$("xp").textContent=fmt(state.xp)+" EP";
    $("reputation").textContent=state.reputation+" %";$("activeCount").textContent=state.incidents.filter(x=>!x.done).length;
    $("availableCount").textContent=state.vehicles.filter(v=>v.status==="Einsatzbereit").length;
    $("completedCount").textContent=state.completed;$("stationCount").textContent=state.stations.length;
    $("vehicleCount").textContent=state.vehicles.length;$("staffCount").textContent=state.staff.length;
    $("gameClock").textContent=clock();$("weather").textContent=state.weather;
    $("taskProgress").style.width=Math.min(100,state.completed*100)+"%";$("taskStatus").textContent=`${Math.min(1,state.completed)} / 1 Einsätze abgeschlossen`;
    $("streak").textContent=`Streak: ${state.streak} Tag${state.streak===1?"":"e"}`;
    $("rank").textContent=state.xp>=300?"Oberfeuerwehrmann":state.xp>=100?"Feuerwehrmann":"Feuerwehrmann-Anwärter";
    renderIncidents();renderStations();renderVehicles();renderStaff();renderMap();
  }
  function renderIncidents(){
    const root=$("incidentList");root.innerHTML="";
    const open=state.incidents.filter(i=>!i.done);
    if(!open.length){root.innerHTML='<div class="empty">Noch keine Einsätze. Die Lage ist ruhig.</div>';return;}
    open.forEach(i=>{const el=document.createElement("div");el.className="station-card";el.style.marginBottom="10px";el.innerHTML=`<div class="panel-head"><b>${i.icon} ${i.name}</b><span class="pill">${i.status}</span></div><p>${i.desc}</p><div class="progress"><i style="width:${i.progress}%"></i></div><small class="muted">${i.need} benötigt · ${i.remaining} Min. geschätzt</small><button class="secondary full" data-incident="${i.id}">Lage öffnen</button>`;root.appendChild(el);});
    root.querySelectorAll("[data-incident]").forEach(b=>b.onclick=()=>openIncident(+b.dataset.incident));
  }
  function renderStations(){
    const root=$("stationList");root.innerHTML="";
    if(!state.stations.length){root.innerHTML='<div class="panel empty">Noch keine Wachen vorhanden. Errichte deine erste Wache über „Neue Wache“.</div>';return;}
    state.stations.forEach(s=>{const el=document.createElement("article");el.className="station-card";el.innerHTML=`<h3>${s.icon} ${s.name}</h3><span class="pill">${s.org}</span><p>${s.vehicles.length} Fahrzeuge · ${s.staff.length} Personal</p><small class="muted">Ausbau: Basisstufe</small>`;root.appendChild(el);});
  }
  function renderVehicles(){
    const root=$("vehicleList");if(!state.vehicles.length){root.innerHTML='<div class="empty">Noch keine Fahrzeuge im Fuhrpark.</div>';return;}
    root.innerHTML='<div class="table-row head"><span>Fahrzeug</span><span>Wache / Organisation</span><span>FMS-Status</span><span>Besatzung</span></div>';
    state.vehicles.forEach(v=>{const s=state.stations.find(x=>x.id===v.station);const row=document.createElement("div");row.className="table-row";row.innerHTML=`<b>${v.icon} ${v.name}</b><span>${s?s.name:v.org}</span><span class="status">${v.status}</span><span>${v.crew||0} / ${v.required}</span>`;root.appendChild(row);});
  }
  function renderStaff(){
    const root=$("staffList");if(!state.staff.length){root.innerHTML='<div class="empty">Noch kein Personal eingestellt.</div>';return;}
    root.innerHTML='<div class="table-row head"><span>Name</span><span>Organisation</span><span>Qualifikation</span><span>Wache</span></div>';
    state.staff.forEach(p=>{const s=state.stations.find(x=>x.id===p.station);const row=document.createElement("div");row.className="table-row";row.innerHTML=`<b>${p.name}</b><span>${p.org}</span><span>${p.qual}</span><span>${s?s.name:"–"}</span>`;root.appendChild(row);});
  }
  function renderMap(){
    const root=$("mapMarkers");root.innerHTML="";
    state.stations.forEach((s,i)=>{const m=document.createElement("div");m.className="map-marker";m.style.left=(20+(i*23)%65)+"%";m.style.top=(25+(i*29)%55)+"%";m.textContent=s.icon; m.title=s.name;root.appendChild(m);});
    state.incidents.filter(i=>!i.done).forEach((i,n)=>{const m=document.createElement("div");m.className="map-marker incident";m.style.left=(65-(n*17)%45)+"%";m.style.top=(30+(n*21)%50)+"%";m.textContent=i.icon;m.title=i.name;root.appendChild(m);});
  }
  function createIncident(type=null){
    const t=type||incidentTypes[Math.floor(Math.random()*incidentTypes.length)];
    const i={id:Date.now()+Math.floor(Math.random()*1000),...t,status:"Offen",progress:0,remaining:t.duration,done:false,dispatched:false};
    state.incidents.unshift(i);log(`Neuer Einsatz: ${i.name}.`,"alarm");update();toast(`Neuer Einsatz: ${i.name}`);return i;
  }
  function openIncident(id){
    const i=state.incidents.find(x=>x.id===id);if(!i)return;state.selectedIncident=id;
    $("incidentTitle").textContent=i.icon+" "+i.name;$("incidentDescription").textContent=i.desc;
    $("incidentProgress").style.width=i.progress+"%";$("incidentStatus").textContent=i.status;
    $("incidentNeeds").textContent=i.need;$("incidentTime").textContent=i.remaining+" Minuten (Spielschätzung)";
    $("incidentDialog").showModal();
  }
  function dispatch(i){
    const v=state.vehicles.find(x=>x.name===i.need&&x.org===i.org&&x.status==="Einsatzbereit"&&(x.crew||0)>=x.required);
    if(!v){toast(`Keine passende verfügbare Einheit: ${i.need}`);sound("warning");return;}
    v.status="3 – Auf Anfahrt";i.status="Kräfte alarmiert";i.dispatched=true;
    log(`${v.name}: Status 3 – Einsatz übernommen.`,"radio");
    setTimeout(()=>{if(i.done)return;v.status="4 – Am Einsatzort";i.status="Am Einsatzort";i.progress=25;log(`${v.name}: Status 4 – Am Einsatzort.`,"radio");update();},2500);
    setTimeout(()=>{if(i.done)return;i.status="In Bearbeitung";i.progress=55;v.status="7 – Einsatzgebunden";update();},5000);
    update();toast(`${v.name} alarmiert`);
  }
  function finish(i){
    if(i.done)return;i.done=true;i.status="Abgeschlossen";i.progress=100;i.remaining=0;
    state.completed++;state.xp+=i.xp;state.elos+=Math.max(30,i.xp*2);state.sirenen+=1;state.reputation=Math.min(100,state.reputation+1);
    const v=state.vehicles.find(x=>x.status.includes("Einsatz")||x.status.includes("Anfahrt")||x.status.includes("Einsatzort"));if(v){v.status="1 – Einsatzbereit über Funk";setTimeout(()=>{v.status="2 – Einsatzbereit auf Wache";update();},1800);}
    log(`Einsatz ${i.name} abgeschlossen. Kräfte melden sich frei.`,"success");update();toast(`Einsatz abgeschlossen: +${i.xp} EP · +${i.xp*2} ELOS · +1 Sirene`);
  }
  function updateVehicleSelect(){
    const org=document.querySelector('input[name="org"]:checked').value;
    $("starterVehicle").innerHTML=catalogue[org].map(v=>`<option value="${v.name}">${v.icon} ${v.name} – ${fmt(v.price)} ELOS</option>`).join("");
  }
  function buildStation(){
    const org=document.querySelector('input[name="org"]:checked').value,name=$("stationName").value.trim(),v=catalogue[org].find(x=>x.name===$("starterVehicle").value);
    if(!name){toast("Bitte einen Wachennamen eingeben.");return false;}
    if(state.elos<1000+v.price){toast("Nicht genügend ELOS.");sound("warning");return false;}
    state.elos-=1000+v.price;const s={id:Date.now(),name,org,icon:org==="Feuerwehr"?"🏢":org==="Rettungsdienst"?"🏥":"🚔",vehicles:[],staff:[]};state.stations.push(s);
    state.vehicles.push({id:Date.now()+1,name:v.name,org,icon:v.icon,station:s.id,status:"Einsatzbereit",crew:0,required:v.crew});s.vehicles.push(v.name);
    log(`${name} errichtet. ${v.name} übernommen.`,"success");update();toast("Wache errichtet und Startfahrzeug gekauft.");$("stationName").value="";return true;
  }
  function hire(){
    if(!state.stations.length){toast("Baue zuerst eine Wache.");return;}
    const s=state.stations[0],org=s.org,cost=120;
    if(state.elos<cost){toast("Nicht genügend ELOS.");return;}
    state.elos-=cost;const names=["Alex Berger","Mia Schneider","Lukas Richter","Lea Hoffmann","Noah Fischer","Emma Weber","Ben Wagner","Lina Koch"];
    const p={id:Date.now(),name:names[Math.floor(Math.random()*names.length)],org,station:s.id,qual:org==="Feuerwehr"?"Truppmann":org==="Rettungsdienst"?"Rettungssanitäter":"Streifenbeamter"};
    state.staff.push(p);s.staff.push(p.id);
    const v=state.vehicles.find(x=>x.station===s.id&&x.crew<x.required);if(v)v.crew++;
    log(`${p.name} wurde eingestellt.`,"success");update();toast(`${p.name} eingestellt.`);
  }
  function takeCall(){
    const t=incidentTypes[Math.floor(Math.random()*incidentTypes.length)];
    state.pendingCall=t;$("callTranscript").textContent=`Leitstelle 112, wo genau ist der Notfall? „Hier wird ein ${t.name.toLowerCase()} gemeldet. Bitte schicken Sie Hilfe. Die genaue Lage muss noch erfragt werden.“`;
    $("callDialog").showModal();sound("call");
  }
  function startAuto(){
    clearInterval(state.autoTimer);if(!$("autoIncidents").checked)return;
    state.autoTimer=setInterval(()=>createIncident(),Number($("interval").value)*1000);
  }
  document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".nav").forEach(x=>x.classList.remove("active"));document.querySelectorAll(".tab-panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("tab-"+b.dataset.tab).classList.add("active");}));
  ["placeStation","placeStation2"].forEach(id=>$(id).onclick=()=>{$("stationDialog").showModal();updateVehicleSelect();});
  document.querySelectorAll('input[name="org"]').forEach(x=>x.onchange=updateVehicleSelect);
  $("stationForm").addEventListener("submit",e=>{e.preventDefault();if(buildStation())$("stationDialog").close();});
  $("newIncident").onclick=()=>createIncident();
  $("dispatchIncident").onclick=()=>{const i=state.incidents.find(x=>x.id===state.selectedIncident);if(i)dispatch(i);};
  $("completeIncident").onclick=()=>{const i=state.incidents.find(x=>x.id===state.selectedIncident);if(i){finish(i);$("incidentDialog").close();}};
  $("closeIncident").onclick=()=>$("incidentDialog").close();
  $("hireStaff").onclick=hire;
  $("takeCall").onclick=takeCall;$("closeCall").onclick=()=>$("callDialog").close();
  $("askQuestion").onclick=()=>{const q=$("callQuestion").value; $("callTranscript").textContent+="\n\nLeitstelle: "+q+" – Anrufer: „Die Information wird aufgenommen.“";sound("radio");};
  $("createFromCall").onclick=()=>{if(state.pendingCall)createIncident(state.pendingCall);$("callDialog").close();};
  $("autoIncidents").onchange=startAuto;$("interval").onchange=startAuto;
  $("soundToggle").onclick=()=>{state.sound=!state.sound;$("soundToggle").textContent=state.sound?"🔊":"🔇";if(state.sound)sound("success");toast(state.sound?"Töne eingeschaltet":"Töne stummgeschaltet");};
  setInterval(()=>{state.gameMinutes=(state.gameMinutes+1)%(24*60);$("gameClock").textContent=clock();},15000);
  setInterval(()=>{state.incidents.filter(i=>i.dispatched&&!i.done&&i.remaining>0).forEach(i=>{i.remaining--;i.progress=Math.min(95,i.progress+5);if(i.remaining<=0)finish(i);});update();},12000);
  updateVehicleSelect();update();
})();