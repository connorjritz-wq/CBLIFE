
const STORAGE_KEY='bitlite_ul3_bitlife_save_v1';
let catalogs={degrees:[],cars:[],homes:[],markets:[],jobs:[]};
let allEvents=[];

function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,v))}

function newGame(){
  return {
    name:'You', age:18, money:rnd(50,500), debt:0,
    health:rnd(60,100), happiness:rnd(50,100), stress:10,
    smarts:rnd(40,100), looks:rnd(40,100),
    traits:new Set(['Rookie']),
    career:null,
    education:{level:'None', enrolled:false, yearsRemaining:0},
    homes:[], cars:[],
    relationships:[{id:crypto.randomUUID(),name:'Mom',relation:'Parent',affection:rnd(60,100)},
                   {id:crypto.randomUUID(),name:'Dad',relation:'Parent',affection:rnd(60,100)}],
    spouse:null, children:[],
    inventory:[],
    companies:[], pendingDeals:[],
    personalLoans:[],
    insurance:{has:false,premium:600},
    illness:null, healthLog:[],
    achievements:[]
  }
}
let state=load()||newGame();

function save(){const s={...state, traits:[...state.traits]}; localStorage.setItem(STORAGE_KEY, JSON.stringify(s));}
function load(){try{const raw=localStorage.getItem(STORAGE_KEY); if(!raw) return null; const p=JSON.parse(raw); p.traits=new Set(p.traits||[]); return p;}catch{return null}}

async function init(){
  const [d,c,h,m,j] = await Promise.all(['catalogs/degrees.json','catalogs/cars.json','catalogs/homes.json','catalogs/markets.json','catalogs/jobs.json'].map(p=>fetch(p).then(r=>r.json())));
  catalogs={degrees:d,cars:c,homes:h,markets:m,jobs:j};
  renderHome(); wireNav();
}

const screen=document.getElementById('screen');
const ageBtn=document.getElementById('ageBtn');
ageBtn.onclick=()=>{ageUp();};

function navigate(view){
  document.querySelectorAll('#bottomnav button').forEach(b=>b.classList.remove('active'));
  document.querySelector(`#bottomnav button[data-view="${view}"]`).classList.add('active');
  const map={home:renderHome, career:renderCareer, education:renderEducation, business:renderBusiness, assets:renderAssets, relationships:renderRelationships, health:renderHealth, settings:renderSettings};
  (map[view]||renderHome)();
}

function wireNav(){
  document.querySelectorAll('#bottomnav button').forEach(b=>{
    b.onclick=()=>navigate(b.dataset.view);
  });
}

function toast(msg){const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),1400);}

// ---------- Annual processing ----------
function annualUpkeep(){
  if(state.insurance.has) state.money -= state.insurance.premium;
  state.money -= state.homes.reduce((s,h)=>s+(h.upkeep||0),0);
  state.money -= state.cars.reduce((s,c)=>s+(c.upkeep||0),0);

  if(state.education.enrolled && state.education.yearsRemaining>0){
    const deg=catalogs.degrees.find(d=>d.id===state.education.level);
    if(deg){
      state.debt += deg.tuitionPerYear;
      state.smarts = clamp(state.smarts + rnd(2,4),0,100);
      state.education.yearsRemaining--;
      if(state.education.yearsRemaining<=0){ state.education.enrolled=false; state.traits.add('Graduate'); toast('Graduated! 🎓'); }
    }
  }
}
function ageUp(){
  state.age++;
  if(state.career){ state.money += state.career.salary; state.career.performance = clamp((state.career.performance||50) + Math.round((state.happiness-state.stress)/10),0,100); }
  annualUpkeep();
  state.health=clamp(state.health - rnd(0,2),0,100);
  save(); renderHome();
}

// ---------- Screens ----------
function statPills(){
  return `
  <div class="pills">
    <div class="pill"><span>Age</span><strong>${state.age}</strong></div>
    <div class="pill"><span>Money</span><strong>$${state.money}</strong></div>
    <div class="pill"><span>Debt</span><strong>$${state.debt}</strong></div>
    <div class="pill"><span>Health</span><strong>${state.health}</strong></div>
    <div class="pill"><span>Happy</span><strong>${state.happiness}</strong></div>
    <div class="pill"><span>Stress</span><strong>${state.stress}</strong></div>
  </div>`;
}

function renderHome(){
  screen.innerHTML = `
    ${statPills()}
    <div class="card">
      <h1>Life Hub</h1>
      <div class="biggrid">
        <button class="bigbtn" data-go="assets">Assets</button>
        <button class="bigbtn" data-go="career">Jobs</button>
        <button class="bigbtn" data-go="relationships">Relationships</button>
        <button class="bigbtn" data-go="education">Activities</button>
      </div>
    </div>
    <div class="card">
      <h2>Current</h2>
      <p>${state.career ? ('Job: '+state.career.title+' — $'+state.career.salary+'/yr') : 'No job yet'}</p>
      <p>${state.education.enrolled? ('Studying: '+state.education.level+' ('+state.education.yearsRemaining+'y left)') : 'Not in school'}</p>
    </div>
  `;
  screen.querySelectorAll('[data-go]').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.go));
}

function renderCareer(){
  const jobOptions = catalogs.jobs.map(j=>`<option value="${j.id}">${j.title} — $${j.salary}/yr</option>`).join('');
  screen.innerHTML = `
    <div class="card"><h1>Jobs</h1><p>Apply for a job, track performance, and get promoted.</p></div>
    ${statPills()}
    <div class="card">
      <h2>${state.career? 'Your Job' : 'No Job'}</h2>
      ${state.career? `<div class="grid2">
        <div class="pill"><span>Title</span><strong>${state.career.title}</strong></div>
        <div class="pill"><span>Salary</span><strong>$${state.career.salary}</strong></div>
        <div class="pill"><span>Hours</span><strong>${state.career.hours||40}/wk</strong></div>
        <div class="pill"><span>Performance</span><strong>${state.career.performance??50}</strong></div>
      </div>
      <div class="row"><button id="raiseBtn">Request Raise</button><button id="promoteBtn" class="secondary">Seek Promotion</button><button id="quitBtn" class="secondary">Quit</button></div>`
      : `<div class="row"><select id="jobSelect">${jobOptions}</select><input id="jobHours" type="number" value="40" placeholder="Hours/wk"><button id="applyJob">Apply</button></div>`}
    </div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  if(!state.career){
    document.getElementById('applyJob').onclick=()=>{
      const id=document.getElementById('jobSelect').value;
      const j=catalogs.jobs.find(x=>x.id===id); if(!j) return;
      state.career={id:j.id,title:j.title,salary:j.salary,hours:parseInt(document.getElementById('jobHours').value||'40',10),performance:50};
      toast('Hired!');
      save(); navigate('home');
    };
  } else {
    document.getElementById('quitBtn').onclick=()=>{state.career=null; toast('You quit your job.'); save(); navigate('home');};
    document.getElementById('raiseBtn').onclick=()=>{ if(rnd(1,100)<=40){state.career.salary=Math.round(state.career.salary*1.07); toast('Raise approved!');} else {toast('Raise denied.');} save(); renderCareer();};
    document.getElementById('promoteBtn').onclick=()=>{ if((state.career.performance||0)>=70){ state.career.salary=Math.round(state.career.salary*1.2); state.career.title='Senior '+state.career.title; toast('Promoted!'); } else { toast('Not enough performance.'); } save(); renderCareer(); };
  }
}

function renderEducation(){
  const degOptions = catalogs.degrees.map(d=>`<option value="${d.id}">${d.name} — $${d.tuitionPerYear}/yr • ${d.years}y</option>`).join('');
  const edu = state.education;
  screen.innerHTML = `
    <div class="card"><h1>Education</h1><p>Enroll in a degree, do activities, and boost your smarts.</p></div>
    ${statPills()}
    <div class="card">
      <h2>Enroll</h2>
      <div class="row">
        <select id="degSel">${degOptions}</select>
        <button id="enroll">Enroll</button>
      </div>
    </div>
    <div class="card">
      <h2>Activities</h2>
      <div class="grid2">
        <button class="yellow" id="extraBtn">Extracurriculars</button>
        <button class="yellow" id="studyBtn">Study</button>
        <button class="yellow" id="examBtn">Take Exam</button>
        <button class="secondary" id="dropBtn">Drop Out</button>
      </div>
      <p>Actions will return you to the Home screen — like BitLife’s flow.</p>
    </div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  document.getElementById('enroll').onclick=()=>{
    const id=document.getElementById('degSel').value;
    const d=catalogs.degrees.find(x=>x.id===id); if(!d) return;
    state.education={level:d.id,enrolled:true,yearsRemaining:d.years};
    toast('Enrolled 🎓'); save(); navigate('home');
  };
  document.getElementById('extraBtn').onclick=()=>{ state.happiness=clamp(state.happiness+3,0,100); state.stress=clamp(state.stress-2,0,100); toast('Extracurriculars done!'); save(); navigate('home'); };
  document.getElementById('studyBtn').onclick=()=>{ state.smarts=clamp(state.smarts+3,0,100); state.stress=clamp(state.stress+1,0,100); toast('Studied hard.'); save(); navigate('home'); };
  document.getElementById('examBtn').onclick=()=>{ if(rnd(1,100) <= (30 + Math.floor(state.smarts/2))){ toast('Aced the exam!'); state.happiness+=4; } else { toast('Exam was tough.'); state.happiness-=1; } save(); navigate('home'); };
  document.getElementById('dropBtn').onclick=()=>{ if(!edu.enrolled) return toast('Not enrolled.'); edu.enrolled=false; toast('Dropped out.'); save(); navigate('home'); };
}

function renderAssets(){
  const homeOpts = catalogs.homes.map(h=>`<option value="${h.id}">${h.type} — $${h.price}</option>`).join('');
  const carOpts = catalogs.cars.map(c=>`<option value="${c.id}">${c.make} ${c.model} — $${c.price}</option>`).join('');
  const homes = state.homes.map((h,i)=>`<li><div>${h.type}</div><div>$${h.price} <button data-sellhome="${i}" class="secondary">Sell</button></div></li>`).join('') || '<p class="muted">No homes yet.</p>';
  const cars = state.cars.map((c,i)=>`<li><div>${c.make} ${c.model}</div><div>$${c.price} <button data-sellcar="${i}" class="secondary">Sell</button></div></li>`).join('') || '<p class="muted">No cars yet.</p>';
  screen.innerHTML = `
    <div class="card"><h1>Assets</h1></div>
    ${statPills()}
    <div class="card"><h2>Homes</h2>
      <ul class="list">${homes}</ul>
      <div class="row"><select id="homeSel">${homeOpts}</select><button id="buyHome">Buy Home</button></div>
    </div>
    <div class="card"><h2>Cars</h2>
      <ul class="list">${cars}</ul>
      <div class="row"><select id="carSel">${carOpts}</select><button id="buyCar">Buy Car</button></div>
    </div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  screen.querySelectorAll('[data-sellhome]').forEach(btn=>btn.onclick=()=>{ const i=parseInt(btn.dataset.sellhome,10); const h=state.homes[i]; state.money += Math.round(h.price*0.9); state.homes.splice(i,1); toast('Home sold'); save(); renderAssets(); });
  screen.querySelectorAll('[data-sellcar]').forEach(btn=>btn.onclick=()=>{ const i=parseInt(btn.dataset.sellcar,10); const c=state.cars[i]; state.money += Math.round(c.price*0.8); state.cars.splice(i,1); toast('Car sold'); save(); renderAssets(); });
  document.getElementById('buyHome').onclick=()=>{ const id=document.getElementById('homeSel').value; const h=catalogs.homes.find(x=>x.id===id); if(!h) return; if(state.money<h.price) return toast('Not enough money'); state.money-=h.price; state.homes.push({id:crypto.randomUUID(),type:h.type,price:h.price,upkeep:h.upkeep}); toast('Home purchased'); save(); navigate('home'); };
  document.getElementById('buyCar').onclick=()=>{ const id=document.getElementById('carSel').value; const c=catalogs.cars.find(x=>x.id===id); if(!c) return; if(state.money<c.price) return toast('Not enough money'); state.money-=c.price; state.cars.push({id:crypto.randomUUID(),make:c.make,model:c.model,price:c.price,upkeep:c.upkeep}); toast('Car purchased'); save(); navigate('home'); };
}

function renderBusiness(){
  const marketOpts = catalogs.markets.map(m=>`<option value="${m.id}">${m.name} — Size $${m.annualSize}/yr</option>`).join('');
  const cos = state.companies.map((co,i)=>`<li><div>${co.name}<span style="color:#888"> (${marketName(co.marketId)})</span></div><div>Share ${co.share.toFixed(1)}% • Profit $${co.lastProfit??0} <button data-manage="${i}" class="secondary">Manage</button></div></li>`).join('') || '<p class="muted">No companies yet.</p>';
  screen.innerHTML = `
    <div class="card"><h1>Business</h1></div>
    ${statPills()}
    <div class="card"><h2>Your Companies</h2><ul class="list">${cos}</ul>
      <div class="row"><input id="coName" placeholder="Company name"><select id="marketSel">${marketOpts}</select><button id="createCo">Create</button></div>
    </div>
    <div class="card"><h2>Deals</h2><ul class="list" id="dealList"></ul><div class="row"><button id="refreshDeals" class="secondary">Refresh Deals</button></div></div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  document.getElementById('createCo').onclick=()=>{ const name=document.getElementById('coName').value.trim(); const m=document.getElementById('marketSel').value; if(!name) return; state.companies.push({id:crypto.randomUUID(),name,marketId:m,share:Math.max(0.2,rnd(1,50)/100),employees:[],products:[],marketing:0,rnd:0,opex:15000,quality:50,satisfaction:50,loans:[],lastRevenue:0,lastProfit:0}); toast('Company created'); save(); renderBusiness(); };
  const dealList=document.getElementById('dealList');
  function refresh(){ const deals=Array.from({length:3}).map(()=>{ const m=catalogs.markets[rnd(0,catalogs.markets.length-1)]; const share=rnd(1,20); const ask=Math.round(m.annualSize*(share/100)*1.3); return {name:`${m.name} Co. ${rnd(100,999)}`, marketId:m.id, share, ask}; }); dealList.innerHTML = deals.map((d,i)=>`<li><div>${d.name}<span style="color:#888"> (${marketName(d.marketId)})</span></div><div>Share ${d.share}% • $${d.ask} <button data-buy="${i}" class="secondary">Acquire</button></div></li>`).join(''); dealList.querySelectorAll('[data-buy]').forEach((b,i)=>b.onclick=()=>{ const d=deals[i]; if(state.money<d.ask) return toast('Not enough money'); state.money-=d.ask; state.companies.push({id:crypto.randomUUID(),name:d.name,marketId:d.marketId,share:d.share,employees:[],products:[],marketing:0,rnd:0,opex:10000,quality:50,satisfaction:50,loans:[],lastRevenue:0,lastProfit:0}); toast('Acquired company'); save(); renderBusiness();}); }
  refresh(); document.getElementById('refreshDeals').onclick=refresh;
  screen.querySelectorAll('[data-manage]').forEach(btn=>btn.onclick=()=>{ const idx=parseInt(btn.dataset.manage,10); renderCompany(idx); });
}
function renderCompany(idx){
  const co=state.companies[idx];
  screen.innerHTML = `
    <div class="card"><h1>${co.name}</h1></div>
    <div class="grid2">
      <div class="pill"><span>Market</span><strong>${marketName(co.marketId)}</strong></div>
      <div class="pill"><span>Share</span><strong>${co.share.toFixed(1)}%</strong></div>
      <div class="pill"><span>Quality</span><strong>${co.quality}</strong></div>
      <div class="pill"><span>Satisfaction</span><strong>${co.satisfaction}</strong></div>
      <div class="pill"><span>Revenue</span><strong>$${co.lastRevenue??0}</strong></div>
      <div class="pill"><span>Profit</span><strong>$${co.lastProfit??0}</strong></div>
    </div>
    <div class="card">
      <h2>Actions</h2>
      <div class="grid2">
        <button id="mktBtn" class="yellow">Marketing +$5,000</button>
        <button id="rndBtn" class="yellow">R&D +$10,000</button>
        <button id="hireBtn" class="secondary">Hire (Engineer)</button>
        <button id="sellBtn" class="secondary">Sell Company</button>
      </div>
    </div>
    <div class="row"><button class="secondary" id="backBiz">Back</button></div>
  `;
  document.getElementById('backBiz').onclick=()=>renderBusiness();
  document.getElementById('mktBtn').onclick=()=>{ if(state.money<5000) return toast('Not enough money'); state.money-=5000; co.marketing=(co.marketing||0)+5000; co.share=clamp(co.share+0.3,0,100); toast('Marketing push!'); save(); renderCompany(idx); };
  document.getElementById('rndBtn').onclick=()=>{ if(state.money<10000) return toast('Not enough money'); state.money-=10000; co.rnd=(co.rnd||0)+10000; co.quality=clamp(co.quality+3,0,100); toast('R&D invested'); save(); renderCompany(idx); };
  document.getElementById('hireBtn').onclick=()=>{ co.employees.push({id:crypto.randomUUID(),role:'Engineer',salary:90000}); co.quality=clamp(co.quality+2,0,100); toast('Engineer hired'); save(); renderCompany(idx); };
  document.getElementById('sellBtn').onclick=()=>{ const price=Math.max(0, Math.round((co.lastRevenue??0)*0.5 + (co.lastProfit??0)*2 + 30000)); state.money+=price; state.companies.splice(idx,1); toast('Company sold'); save(); renderBusiness(); };
}

function renderRelationships(){
  const list=state.relationships.map((r,i)=>`<li><div>${r.name}<span style="color:#888"> (${r.relation})</span></div><div>Affection ${r.affection} <button data-call="${i}" class="secondary">Call</button></div></li>`).join('') || '<p class="muted">No relationships tracked.</p>';
  screen.innerHTML = `
    <div class="card"><h1>Relationships</h1></div>
    ${statPills()}
    <div class="card"><h2>People</h2><ul class="list">${list}</ul></div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  screen.querySelectorAll('[data-call]').forEach(btn=>btn.onclick=()=>{ const i=parseInt(btn.dataset.call,10); const rel=state.relationships[i]; rel.affection=clamp(rel.affection + rnd(-2,5),0,100); toast('You called '+rel.name); save(); renderRelationships(); });
}

function renderHealth(){
  const log = state.healthLog.slice(0,8).map(x=>`<li>${x}</li>`).join('') || '<p class="muted">No health events.</p>';
  screen.innerHTML = `
    <div class="card"><h1>Health</h1></div>
    ${statPills()}
    <div class="card"><h2>Insurance: ${state.insurance.has? 'Active':'None'}</h2>
      <div class="row"><button class="yellow" id="buyIns">Buy Insurance ($${state.insurance.premium}/yr)</button><button class="secondary" id="doctor">Doctor Visit ($${state.insurance.has?20:100})</button></div>
    </div>
    <div class="card"><h2>Log</h2><ul class="list">${log}</ul></div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  document.getElementById('buyIns').onclick=()=>{ if(state.insurance.has) return toast('Insurance already active'); if(state.money<state.insurance.premium) return toast('Not enough money'); state.money-=state.insurance.premium; state.insurance.has=true; toast('Insurance purchased'); save(); navigate('home'); };
  document.getElementById('doctor').onclick=()=>{ const cost=state.insurance.has?20:100; if(state.money<cost) return toast('Not enough money'); state.money-=cost; state.health=clamp(state.health+2,0,100); state.healthLog.unshift(`Year ${state.age}: Doctor visit (-$${cost})`); toast('Visited doctor'); save(); navigate('home'); };
}

function renderSettings(){
  screen.innerHTML = `
    <div class="card"><h1>Settings</h1></div>
    ${statPills()}
    <div class="card">
      <div class="row"><input id="nameInp" placeholder="Your name" value="${state.name}"><button id="saveName">Save</button></div>
      <div class="row"><button id="exportSave" class="secondary">Export Save</button><input type="file" id="importFile" style="display:none"><button id="importBtn" class="secondary">Import Save</button></div>
      <div class="row"><button id="reset" class="secondary">Reset Life</button></div>
    </div>
    <div class="row"><button class="secondary" id="backHome">Back to Home</button></div>
  `;
  document.getElementById('backHome').onclick=()=>navigate('home');
  document.getElementById('saveName').onclick=()=>{ const v=document.getElementById('nameInp').value.trim(); if(!v) return; state.name=v; save(); toast('Saved'); };
  document.getElementById('reset').onclick=()=>{ if(confirm('Reset your life?')){ state=newGame(); save(); navigate('home'); } };
  document.getElementById('exportSave').onclick=()=>{ const blob=new Blob([JSON.stringify({...state,traits:[...state.traits]},null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='bitlite_ul3_save.json'; a.click(); URL.revokeObjectURL(url); };
  const importFile=document.getElementById('importFile'); document.getElementById('importBtn').onclick=()=>importFile.click(); importFile.onchange=e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ const p=JSON.parse(r.result); p.traits=new Set(p.traits||[]); state=p; save(); toast('Imported'); navigate('home'); }catch{ toast('Invalid save'); } }; r.readAsText(f); };
}

// Utilities
function marketName(id){const m=catalogs.markets.find(x=>x.id===id); return m?m.name:'Unknown';}

init();
