
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

const STORAGE_KEY = "compass_demo_v2_state";

const TENANTS = [
  {
    key: "aurora",
    name: "Aurora International School",
    curriculum: "IBDP",
    brand: "#7c3aed",
    accent: "#22c55e",
    logo: "./assets/logos/aurora.svg",
    counselor: "Ms. Farah Al-Nuaimi",
  },
  {
    key: "coastline",
    name: "Coastline Academy",
    curriculum: "American Curriculum",
    brand: "#38bdf8",
    accent: "#f59e0b",
    logo: "./assets/logos/coastline.svg",
    counselor: "Mr. Daniel Reyes",
  },
  {
    key: "northbridge",
    name: "Northbridge School",
    curriculum: "British Curriculum",
    brand: "#a855f7",
    accent: "#60a5fa",
    logo: "./assets/logos/northbridge.svg",
    counselor: "Ms. Leila Hassan",
  },
];

const DEFAULT_STATE = {
  step: 0, // 0 landing, 1 tenant, 2 student, 3 assessment, 4 report
  tenantKey: "aurora",
  authCode: "",
  student: { name: "Aisha Khan", id: "STU-10482", grade: "11", email: "aisha.khan@student.demo" },
  riasec: { R: 52, I: 71, A: 42, S: 66, E: 64, C: 48 },
  big5: { O: 74, C: 58, E: 62, A: 67, N: 41 },
  hobbies: ["public speaking", "debate", "leadership club"],
  generatedAt: null, // NEW: helps report flow + demo gating
};

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return structuredClone(DEFAULT_STATE);
    const obj = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...obj };
  }catch(e){
    return structuredClone(DEFAULT_STATE);
  }
}
function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function resetAll(){
  state = structuredClone(DEFAULT_STATE);
  saveState();
  render();
}

let state = loadState();

function tenant(){
  return TENANTS.find(t => t.key === state.tenantKey) || TENANTS[0];
}
function setBrandCSS(){
  const t = tenant();
  document.documentElement.style.setProperty("--brand", t.brand);
  document.documentElement.style.setProperty("--brand2", t.accent);
}

function clamp(n,min,max){return Math.max(min, Math.min(max,n));}

function hasAssessmentData(){
  // Enough to ensure report renders and doesn't crash
  const r = state.riasec && Object.keys(state.riasec).length === 6;
  const b = state.big5 && Object.keys(state.big5).length === 5;
  const s = state.student && (state.student.name || "").trim().length > 0;
  return Boolean(r && b && s);
}

function fillDemoData(){
  // Instant “client demo” state
  state.student = { name: "Alex Johnson", id: "STU-20391", grade: "11", email: "alex.johnson@student.demo" };
  state.riasec = { R: 48, I: 74, A: 63, S: 56, E: 71, C: 42 };
  state.big5  = { O: 78, C: 63, E: 68, A: 64, N: 34 };
  state.hobbies = ["public speaking", "design", "debate", "mentoring"];
  state.generatedAt = Date.now();
  saveState();
}

function computeTopCode(riasec){
  const entries = Object.entries(riasec).sort((a,b)=>b[1]-a[1]);
  return entries.slice(0,3).map(e=>e[0]).join("");
}

function computeTagline(code, big5){
  // lightweight deterministic "AI-like" line for demos
  const tone = big5.O >= 65 ? "curious" : "practical";
  const drive = big5.C >= 60 ? "structured" : "flexible";
  const social = big5.E >= 60 ? "people-forward" : "quietly focused";
  const map = {
    S:"supportive", E:"ambitious", I:"analytical", A:"creative", R:"hands-on", C:"organized"
  };
  const flavors = code.split("").map(c=>map[c]).join(", ");
  return `A ${tone}, ${drive}, ${social} profile — ${flavors}.`;
}

// Small demo career library (enough for client wow-factor)
// Scores are tuned based on RIASEC + hobby keywords.
const CAREERS = [
  { title:"Product Manager", cluster:"Business & Leadership", tags:["Strategy","Cross-functional","Roadmapping"], w:{E:0.35,S:0.25,I:0.20,C:0.10,A:0.05,R:0.05} },
  { title:"Business Analyst", cluster:"Business & Leadership", tags:["Data","Stakeholders","Process"], w:{I:0.40,C:0.25,E:0.15,S:0.10,A:0.05,R:0.05} },
  { title:"Marketing Manager", cluster:"Business & Leadership", tags:["Brand","Campaigns","Growth"], w:{E:0.35,A:0.25,S:0.20,C:0.10,I:0.05,R:0.05} },

  { title:"UX Designer", cluster:"Creative & Human-Centered", tags:["Design","Research","Prototyping"], w:{A:0.40,S:0.20,I:0.20,E:0.10,C:0.05,R:0.05} },
  { title:"Clinical Psychologist", cluster:"Creative & Human-Centered", tags:["Care","Assessment","Therapy"], w:{S:0.45,I:0.25,A:0.10,E:0.10,C:0.10,R:0.00} },
  { title:"Teacher / Educator", cluster:"Creative & Human-Centered", tags:["Mentoring","Curriculum","Impact"], w:{S:0.50,E:0.15,A:0.15,C:0.10,I:0.10,R:0.00} },

  { title:"Software Engineer", cluster:"STEM & Innovation", tags:["Engineering","Systems","Build"], w:{I:0.45,R:0.20,C:0.15,A:0.10,E:0.05,S:0.05} },
  { title:"Data Scientist", cluster:"STEM & Innovation", tags:["Modeling","Insights","Experimentation"], w:{I:0.50,C:0.15,A:0.15,E:0.10,S:0.05,R:0.05} },
  { title:"Biomedical Engineer", cluster:"STEM & Innovation", tags:["Health","R&D","Devices"], w:{I:0.35,R:0.25,C:0.15,A:0.10,S:0.10,E:0.05} },

  { title:"Operations Manager", cluster:"Systems & Operations", tags:["Execution","Planning","Scale"], w:{C:0.45,E:0.20,I:0.15,S:0.10,R:0.05,A:0.05} },
  { title:"Accountant", cluster:"Systems & Operations", tags:["Accuracy","Compliance","Records"], w:{C:0.55,I:0.20,E:0.10,S:0.05,R:0.05,A:0.05} },
  { title:"Logistics Coordinator", cluster:"Systems & Operations", tags:["Supply Chain","Coordination","Timing"], w:{C:0.40,R:0.20,E:0.15,S:0.15,I:0.05,A:0.05} },
];

const HOBBY_BOOSTS = [
  { kw:["public speaking","debate","model un","mun","speech"], bump:{E:8,S:4} },
  { kw:["art","design","photography","drawing","fashion"], bump:{A:10} },
  { kw:["coding","hackathon","programming","robotics"], bump:{I:8,R:3} },
  { kw:["volunteer","community","mentoring","teaching"], bump:{S:10} },
  { kw:["organizing","planning","spreadsheet","finance"], bump:{C:10} },
  { kw:["sales","entrepreneur","startup"], bump:{E:10} },
];

function computeMatches(){
  const r = { ...state.riasec };
  const hobbies = (state.hobbies || []).join(" ").toLowerCase();
  for(const rule of HOBBY_BOOSTS){
    if(rule.kw.some(k=>hobbies.includes(k))){
      for(const [k,v] of Object.entries(rule.bump)){
        r[k] = clamp((r[k] ?? 50) + v, 0, 100);
      }
    }
  }
  const scored = CAREERS.map(c=>{
    let s = 0;
    for(const [k,w] of Object.entries(c.w)){
      s += (r[k] || 0) * w;
    }
    // gentle personality nudges
    const O = state.big5.O, C = state.big5.C, E = state.big5.E, A = state.big5.A;
    if(c.title.includes("Designer")) s += (O-50)*0.08;
    if(c.title.includes("Data")||c.title.includes("Engineer")) s += (C-50)*0.05;
    if(c.title.includes("Manager")) s += (E-50)*0.06;
    if(c.title.includes("Teacher")||c.title.includes("Psychologist")) s += (A-50)*0.05;
    return { ...c, score: Math.round(clamp(s,0,100)) };
  }).sort((a,b)=>b.score-a.score);
  return scored;
}

function el(tag, attrs={}, children=[]){
  const node = document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k === "class") node.className = v;
    else if(k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if(k === "html") node.innerHTML = v;
    else node.setAttribute(k, v);
  }
  for(const ch of children){
    node.appendChild(typeof ch === "string" ? document.createTextNode(ch) : ch);
  }
  return node;
}

function Topbar(){
  const t = tenant();
  return el("div",{class:"topbar"},[
    el("div",{class:"inner"},[
      el("div",{class:"brandMark"},[
        el("div",{class:"logo"},[ el("img",{src:t.logo, alt:"logo"}) ]),
        el("div",{class:"brandText"},[
          el("b",{},["Compass Demo"]),
          el("span",{},[t.name])
        ])
      ]),
      el("div",{class:"navActions"},[
        el("button",{class:"pill ghost", onClick: ()=>{ state.step=0; saveState(); render(); }},["Home"]),
        el("button",{class:"pill", onClick: ()=>{ state.step=1; saveState(); render(); }},["School"]),
        el("button",{class:"pill", onClick: ()=>{ state.step=2; saveState(); render(); }},["Student"]),
        el("button",{class:"pill", onClick: ()=>{ state.step=3; saveState(); render(); }},["Assessment"]),
        el("button",{class:"pill primary", onClick: ()=> {
          // NEW: Prevent blank/crashy report in demos
          if(!hasAssessmentData()){
            // Ensure demo never looks broken in client calls
            fillDemoData();
          }
          state.step = 4;
          saveState();
          render();
        }},["Report"]),
        el("button",{class:"pill danger", onClick: resetAll},["Reset"])
      ])
    ])
  ]);
}

function Stepper(activeIdx){
  const labels = ["Tenant","Login","Assessment","Report"];
  const wrap = el("div",{class:"stepper"},[]);
  labels.forEach((l,i)=>{
    const cls = i===activeIdx ? "step active" : i<activeIdx ? "step done" : "step";
    wrap.appendChild(el("div",{class:cls},[
      el("div",{class:"dot"},[String(i+1)]),
      el("span",{},[l])
    ]));
  });
  return wrap;
}

function Landing(){
  const t = tenant();
  return el("div",{class:"container"},[
    el("div",{class:"hero"},[
      el("h1",{},["Compass Career Indicator"]),
      el("p",{class:"sub"},["A client-ready, frontend-only demo: tenant branding, assessment wizard, and a print-perfect career report that can be saved as PDF."]),
      el("div",{class:"row"},[
        el("div",{class:"kpi"},[el("b",{},["Fast walkthrough"]), el("span",{},["≈ 3 minutes end-to-end demo flow"])]),
        el("div",{class:"kpi"},[el("b",{},["Brand per school"]), el("span",{},["Logo + colors switch by tenant"])]),
        el("div",{class:"kpi"},[el("b",{},["PDF-ready"]), el("span",{},["Print layout mirrors report pages"])]),
      ]),
      el("div",{class:"kpis"},[
        el("span",{class:"badge"},[el("span",{class:"swatch"}), "Tenant: ", t.key]),
        el("span",{class:"badge ok"},[el("span",{class:"swatch"}), "Demo mode"]),
        el("span",{class:"badge warn"},[el("span",{class:"swatch"}), "No backend"])
      ]),
      el("div",{style:"margin-top:16px; display:flex; gap:10px; flex-wrap:wrap;"},[
        el("button",{class:"pill primary", onClick: ()=>{ state.step=1; saveState(); render(); }},["Start demo"]),
        el("button",{class:"pill", onClick: ()=>{ fillDemoData(); state.step=4; saveState(); render(); }},["Open report (demo data)"]),
      ]),
    ]),
    el("div",{style:"height:14px"}),

    el("div",{class:"grid two"},[
      el("div",{class:"card"},[
        el("div",{class:"head"},[el("h2",{},["What clients see"]) ]),
        el("div",{class:"pad"},[
          el("p",{},["A clean login flow → short assessment → premium report. Scores update in real-time as you tweak hobbies or traits, which makes the demo feel “alive.”"]),
          el("hr",{class:"sep"}),
          el("p",{class:"note"},["Tip: add “public speaking” and “design” in hobbies to show how matches change instantly."])
        ])
      ]),
      el("div",{class:"card"},[
        el("div",{class:"head"},[el("h2",{},["Tenant branding"]) ]),
        el("div",{class:"pad"},[
          el("p",{},["Switch between schools (logo + colors), then export the report. This sells the multi-school product story without any backend."]),
          el("hr",{class:"sep"}),
          el("p",{class:"note"},["Everything is local-only and stored in your browser."])
        ])
      ])
    ])
  ]);
}

function TenantScreen(){
  const t = tenant();
  const wrap = el("div",{class:"container"},[
    Stepper(0),
    el("div",{class:"grid two"},[
      el("div",{class:"card"},[
        el("div",{class:"head"},[
          el("h2",{},["School / Tenant"]),
          el("p",{},["Pick a school brand for the demo. This simulates subdomain-based access (frontend-only)."])
        ]),
        el("div",{class:"pad"},[
          el("div",{class:"field"},[
            el("label",{},["Select school tenant"]),
            (()=> {
              const sel = el("select",{});
              TENANTS.forEach(tt=>{
                const opt = el("option",{value:tt.key},[`${tt.name} (${tt.curriculum})`]);
                if(tt.key===state.tenantKey) opt.selected=true;
                sel.appendChild(opt);
              });
              sel.addEventListener("change", (e)=>{
                state.tenantKey = e.target.value;
                saveState();
                setBrandCSS();
                render();
              });
              return sel;
            })()
          ]),
          el("div",{class:"field"},[
            el("label",{},["Authorization code (demo)"]),
            (()=> {
              const inp = el("input",{placeholder:"e.g., SCHOOL-2026"});
              inp.value = state.authCode || "";
              inp.addEventListener("input",(e)=>{ state.authCode = e.target.value; saveState(); });
              return inp;
            })(),
            el("small",{},["Any code works for demo."])
          ]),
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap; margin-top:10px"},[
            el("button",{class:"pill primary", onClick: ()=>{ state.step=2; saveState(); render(); }},["Continue"]),
            el("button",{class:"pill", onClick: ()=>{ state.step=0; saveState(); render(); }},["Back"])
          ])
        ])
      ]),
      el("div",{class:"card"},[
        el("div",{class:"head"},[el("h2",{},["Preview"]), el("p",{},["This is how the report will be branded."]) ]),
        el("div",{class:"pad"},[
          el("div",{style:"display:flex; gap:12px; align-items:center;"},[
            el("div",{class:"logo", style:"width:56px;height:56px;border-radius:16px;"},[el("img",{src:t.logo, alt:""})]),
            el("div",{},[
              el("div",{style:"font-weight:700; font-size:16px;"},[t.name]),
              el("div",{class:"muted", style:"font-size:13px; margin-top:2px;"},[`${t.curriculum} • Counselor: ${t.counselor}`]),
              el("div",{style:"margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"},[
                el("span",{class:"badge"},[el("span",{class:"swatch"}), "Primary"]),
                el("span",{class:"badge"},[el("span",{class:"swatch", style:"background:var(--brand2); box-shadow:0 0 0 3px rgba(34,197,94,.18);"}), "Accent"]),
              ])
            ])
          ]),
          el("hr",{class:"sep"}),
          el("p",{class:"note"},["For a real system, the tenant would come from a subdomain, and branding would load from the backend. This demo keeps it client-ready with zero infrastructure."])
        ])
      ])
    ])
  ]);
  return wrap;
}

function StudentScreen(){
  const wrap = el("div",{class:"container"},[
    Stepper(1),
    el("div",{class:"grid two"},[
      el("div",{class:"card"},[
        el("div",{class:"head"},[el("h2",{},["Student Login (Demo)"]), el("p",{},["Use any email/password. This is a client demo – no backend."]) ]),
        el("div",{class:"pad"},[
          el("div",{class:"row"},[
            fieldText("Student name", state.student.name, (v)=>{ state.student.name=v; }),
            fieldText("Student ID", state.student.id, (v)=>{ state.student.id=v; })
          ]),
          el("div",{class:"row"},[
            fieldText("Email", state.student.email, (v)=>{ state.student.email=v; }),
            fieldSelect("Grade", state.student.grade, ["9","10","11","12"], (v)=>{ state.student.grade=v; })
          ]),
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap; margin-top:10px"},[
            el("button",{class:"pill primary", onClick: ()=>{ state.step=3; saveState(); render(); }},["Start assessment"]),
            el("button",{class:"pill", onClick: ()=>{ state.step=1; saveState(); render(); }},["Back"])
          ])
        ])
      ]),
      el("div",{class:"card"},[
        el("div",{class:"head"},[el("h2",{},["How the demo feels"]), el("p",{},["Clients see the full product flow without the complexity."]) ]),
        el("div",{class:"pad"},[
          el("p",{},["• Login is scoped to the selected school brand."]),
          el("p",{},["• Students see their report only (simulated)."]),
          el("p",{},["• Counselor view can be added as another frontend-only route."]),
          el("hr",{class:"sep"}),
          el("p",{class:"note"},["Next: You’ll set interests + personality + hobbies. Matches update instantly."])
        ])
      ])
    ])
  ]);
  return wrap;
}

function fieldText(label, value, onChange){
  const wrap = el("div",{class:"field"},[
    el("label",{},[label]),
  ]);
  const inp = el("input",{placeholder:label});
  inp.value = value || "";
  inp.addEventListener("input", e=>{ onChange(e.target.value); saveState(); });
  wrap.appendChild(inp);
  return wrap;
}
function fieldSelect(label, value, options, onChange){
  const wrap = el("div",{class:"field"},[ el("label",{},[label]) ]);
  const sel = el("select",{});
  options.forEach(o=>{
    const opt=el("option",{value:o},[o]);
    if(o===value) opt.selected=true;
    sel.appendChild(opt);
  });
  sel.addEventListener("change", e=>{ onChange(e.target.value); saveState(); });
  wrap.appendChild(sel);
  return wrap;
}

function AssessmentScreen(){
  const matches = computeMatches();
  const top3 = matches.slice(0,3);
  const code = computeTopCode(state.riasec);
  const tagline = computeTagline(code, state.big5);

  const wrap = el("div",{class:"container"},[
    Stepper(2),
    el("div",{class:"grid two"},[
      el("div",{class:"card"},[
        el("div",{class:"head"},[
          el("h2",{},["Assessment (Demo)"]),
          el("p",{},["Move sliders and add hobbies. The report updates instantly."])
        ]),
        el("div",{class:"pad"},[
          el("h3",{},["RIASEC – Career Interests"]),
          ...Object.entries(state.riasec).map(([k,v])=> slider(k, v, 0, 100, (nv)=>{ state.riasec[k]=nv; })),
          el("hr",{class:"sep"}),
          el("h3",{},["Big Five – Personality"]),
          ...Object.entries(state.big5).map(([k,v])=> slider(big5Label(k), v, 0, 100, (nv)=>{ state.big5[k]=nv; })),
          el("hr",{class:"sep"}),
          el("h3",{},["Hobbies & Activities"]),
          hobbyInput(),
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap; margin-top:14px"},[
            // UPDATED: Generate report is now “safe” + sets generatedAt
            el("button",{class:"pill primary", onClick: ()=>{
              state.generatedAt = Date.now();
              state.step=4;
              saveState();
              render();
            }},["Generate report"]),
            el("button",{class:"pill", onClick: ()=>{ state.step=2; saveState(); render(); }},["Back"])
          ])
        ])
      ]),
      el("div",{class:"card"},[
        el("div",{class:"head"},[
          el("h2",{},["Live Preview"]),
          el("p",{},["What the client sees changing in real time."])
        ]),
        el("div",{class:"pad"},[
          el("div",{class:"row"},[
            el("span",{class:"badge"},[el("span",{class:"swatch"}), "Top code: ", code]),
            el("span",{class:"badge"},["Student: ", state.student.name])
          ]),
          el("p",{style:"margin-top:8px"},[tagline]),
          el("table",{class:"table"},[
            el("thead",{},[
              el("tr",{},[
                el("th",{},["Top matches"]),
                el("th",{},["Fit"]),
                el("th",{},["Cluster"]),
              ])
            ]),
            el("tbody",{}, top3.map(c=> el("tr",{},[
              el("td",{},[c.title]),
              el("td",{},[
                el("div",{class:"progress"},[el("i",{style:`width:${c.score}%`})]),
                el("div",{style:"font-size:11px; color:rgba(232,238,247,.72); margin-top:6px"},[`${c.score}/100`])
              ]),
              el("td",{},[c.cluster])
            ])))
          ]),
          el("hr",{class:"sep"}),
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap; margin-top:10px"},[
            el("button",{class:"pill", onClick: ()=>{ fillDemoData(); state.step=4; saveState(); render(); }},["Use demo data + open report"]),
          ]),
          el("p",{class:"note"},["Clients love this part: add “public speaking” or “design” and watch the top matches shift."])
        ])
      ])
    ])
  ]);
  return wrap;
}

function slider(label, value, min, max, onChange){
  const row = el("div",{class:"sliderRow"},[
    el("b",{},[label]),
  ]);
  const range = el("input",{type:"range", min:String(min), max:String(max), value:String(value)});
  const val = el("span",{class:"badge", style:"margin-left:auto;"},[String(value)]);
  range.addEventListener("input", e=>{
    const nv = Number(e.target.value);
    val.textContent = String(nv);
    onChange(nv);
    saveState();
  });
  range.addEventListener("change", ()=> render());
  row.appendChild(range);
  row.appendChild(val);
  return row;
}

function big5Label(k){
  return ({
    O:"Openness",
    C:"Conscientiousness",
    E:"Extraversion",
    A:"Agreeableness",
    N:"Neuroticism"
  }[k] || k);
}

function hobbyInput(){
  const wrap = el("div",{},[]);
  const row = el("div",{class:"row"},[]);
  const inpWrap = el("div",{class:"field"},[
    el("label",{},["Add hobby / activity"]),
  ]);
  const inp = el("input",{placeholder:"e.g., public speaking, robotics, volunteering"});
  inpWrap.appendChild(inp);

  const addBtn = el("button",{class:"pill", style:"align-self:end; height:44px; margin-top:18px;"},["Add"]);
  addBtn.addEventListener("click", ()=>{
    const v = (inp.value||"").trim();
    if(!v) return;
    state.hobbies = Array.from(new Set([...(state.hobbies||[]), v]));
    inp.value="";
    saveState();
    render();
  });

  row.appendChild(inpWrap);
  row.appendChild(addBtn);
  wrap.appendChild(row);

  const chips = el("div",{class:"chips"},[]);
  (state.hobbies||[]).forEach(h=>{
    const chip = el("span",{class:"chip"},[
      h,
      el("button",{title:"Remove"},["×"])
    ]);
    chip.querySelector("button").addEventListener("click", ()=>{
      state.hobbies = (state.hobbies||[]).filter(x=>x!==h);
      saveState();
      render();
    });
    chips.appendChild(chip);
  });
  wrap.appendChild(chips);
  return wrap;
}

function ReportScreen(){
  // NEW: Never crash to blank screen in demos
  if(!hasAssessmentData()){
    return el("div",{class:"container"},[
      Stepper(3),
      el("div",{class:"card"},[
        el("div",{class:"head"},[
          el("h2",{},["Report unavailable"]),
          el("p",{},["Complete the assessment or use demo data to generate a report."])
        ]),
        el("div",{class:"pad"},[
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap;"},[
            el("button",{class:"pill primary", onClick: ()=>{ state.step=3; saveState(); render(); }},["Go to Assessment"]),
            el("button",{class:"pill", onClick: ()=>{ fillDemoData(); state.step=4; saveState(); render(); }},["Use Demo Data"]),
          ]),
        ])
      ])
    ]);
  }

  const t = tenant();
  const matches = computeMatches();
  const topCode = computeTopCode(state.riasec);
  const tagline = computeTagline(topCode, state.big5);
  const today = new Date();
  const dateStr = today.toLocaleDateString(undefined, {year:"numeric", month:"short", day:"2-digit"});
  const reportId = `CP-${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}-${String(Math.floor(Math.random()*9000+1000))}`;

  const top5 = matches.slice(0,5);
  const clusters = groupBy(matches.slice(0,9), "cluster");

  const because = becauseNote(topCode, top5[0], state.hobbies);

  const wrap = el("div",{class:"container"},[
    Stepper(3),
    el("div",{class:"card"},[
      el("div",{class:"head"},[
        el("h2",{},["Report Preview (Print-Ready)"]),
        el("p",{},["Click “Download PDF” to open print view → choose “Save as PDF”. Pages are formatted like a report."])
      ]),
      el("div",{class:"pad"},[
        el("div",{class:"reportControls"},[
          el("div",{class:"left"},[
            el("span",{class:"badge"},[el("span",{class:"swatch"}), "Tenant branded"]),
            el("span",{class:"badge"},["Top code: ", topCode]),
            el("span",{class:"badge"},["Student: ", state.student.name]),
          ]),
          el("div",{class:"right"},[
            el("button",{class:"pill primary", onClick: ()=> window.print()},["Download PDF"]),
            el("button",{class:"pill", onClick: ()=>{ state.step=3; saveState(); render(); }},["Edit answers"]),
          ])
        ]),
        el("div",{class:"reportWrap"},[
          pageCover(t, dateStr, reportId, topCode),
          pageSnapshot(t, topCode, tagline, top5),
          pageProfiles(t),
          pageMatches(t, top5, clusters, because),
        ])
      ])
    ])
  ]);
  return wrap;
}

function pageCover(t, dateStr, reportId, topCode){
  return el("section",{class:"page"},[
    el("div",{class:"pTop"},[
      el("div",{class:"meta"},[
        el("b",{},["Student Career Report"]),
        el("span",{},[`${t.name} • ${t.curriculum}`]),
        el("span",{},[`Date: ${dateStr} • Report ID: ${reportId}`]),
      ]),
      el("div",{class:"brandBox"},[
        el("div",{class:"mark"},[el("img",{src:t.logo, alt:""})]),
      ])
    ]),
    el("div",{class:"pPad"},[
      el("h1",{},["Compass Career Indicator"]),
      el("p",{},["A personalized snapshot of interests, personality, and career directions."]),
      el("div",{class:"kv"},[
        kv("Student Name", state.student.name),
        kv("Student ID", state.student.id),
        kv("Grade", state.student.grade),
        kv("Curriculum", t.curriculum),
      ]),
      el("hr",{style:"border:none; height:1px; background:rgba(0,0,0,.10); margin:18px 0;"}),
      el("div",{class:"cols"},[
        el("div",{},[
          el("h2",{},["Your Top Career Interest Code"]),
          el("div",{class:"bigCode"},[topCode]),
          el("p",{class:"tagline"},["This code summarizes your strongest career-interest themes based on your inputs."]),
          el("div",{class:"box"},[
            el("div",{class:"small"},["How to use this report"]),
            el("p",{},["Use the top matches as a starting point. Explore roles, try projects, and discuss options with your counselor."])
          ])
        ]),
        el("div",{},[
          el("h2",{},["At a glance"]),
          el("div",{class:"cards2"},[
            miniCard("Time to complete", "Demo version (3–5 mins)"),
            miniCard("Scope", "Interests + Personality + Hobbies"),
            miniCard("Output", "Career clusters + role ideas"),
            miniCard("Export", "Print → Save as PDF"),
          ])
        ])
      ]),
    ]),
    el("div",{class:"footerNote"},[
      el("span",{},["Confidential • For student & counselor use"]),
      el("span",{},[t.name]),
    ])
  ]);
}

function pageSnapshot(t, topCode, tagline, top5){
  return el("section",{class:"page"},[
    el("div",{class:"pTop"},[
      el("div",{class:"meta"},[
        el("b",{},["Executive Snapshot"]),
        el("span",{},[`Top-3 code: ${topCode}`]),
        el("span",{},[`Student: ${state.student.name}`]),
      ]),
      el("div",{class:"brandBox"},[
        el("div",{class:"mark"},[el("img",{src:t.logo, alt:""})]),
      ])
    ]),
    el("div",{class:"pPad"},[
      el("h1",{},["You in one line"]),
      el("p",{class:"tagline"},[tagline]),
      el("div",{class:"cols"},[
        el("div",{},[
          el("h2",{},["Top career matches (preview)"]),
          el("div",{class:"cards2"}, top5.slice(0,4).map((c,idx)=> matchCard(idx+1, c))),
          el("p",{style:"margin-top:10px; font-size:12px; color:rgba(11,18,32,.62);"},["Scores are indicative in demo mode and update as inputs change."]),
        ]),
        el("div",{},[
          el("h2",{},["Big Five (bars)"]),
          barsBlock(state.big5, true),
          el("h2",{style:"margin-top:14px;"},["RIASEC (summary)"]),
          barsBlock(state.riasec, false),
        ])
      ]),
    ]),
    el("div",{class:"footerNote"},[
      el("span",{},[`Report section: Executive Snapshot`]),
      el("span",{},[t.name]),
    ])
  ]);
}

function pageProfiles(t){
  return el("section",{class:"page"},[
    el("div",{class:"pTop"},[
      el("div",{class:"meta"},[
        el("b",{},["Profiles"]),
        el("span",{},["Career Interests (RIASEC) + Personality (Big Five)"]),
        el("span",{},[`Student: ${state.student.name}`]),
      ]),
      el("div",{class:"brandBox"},[
        el("div",{class:"mark"},[el("img",{src:t.logo, alt:""})]),
      ])
    ]),
    el("div",{class:"pPad"},[
      el("h1",{},["Career Interest Profile (RIASEC)"]),
      el("p",{},["Your interest pattern reflects the types of activities and environments you enjoy."]),
      el("div",{class:"box"},[
        el("div",{class:"small"},["Top themes"]),
        el("p",{},[describeCode(computeTopCode(state.riasec))])
      ]),
      el("div",{style:"margin-top:10px"},[barsBlock(state.riasec, false)]),

      el("hr",{style:"border:none; height:1px; background:rgba(0,0,0,.10); margin:18px 0;"}),

      el("h1",{},["Personality Profile (Big Five)"]),
      el("p",{},["These traits describe how you tend to think, plan, and collaborate."]),
      el("div",{style:"margin-top:10px"},[barsBlock(state.big5, true)]),
      el("div",{class:"cards2", style:"margin-top:12px"},[
        insightCard("Strength lever", strengthFromBig5(state.big5)),
        insightCard("Watch-out", watchoutFromBig5(state.big5)),
      ]),
    ]),
    el("div",{class:"footerNote"},[
      el("span",{},["Report section: Profiles"]),
      el("span",{},[t.name]),
    ])
  ]);
}

function pageMatches(t, top5, clusters, because){
  return el("section",{class:"page"},[
    el("div",{class:"pTop"},[
      el("div",{class:"meta"},[
        el("b",{},["Career Matches & Next Steps"]),
        el("span",{},["Clusters + actionable steps"]),
        el("span",{},[`Student: ${state.student.name}`]),
      ]),
      el("div",{class:"brandBox"},[
        el("div",{class:"mark"},[el("img",{src:t.logo, alt:""})]),
      ])
    ]),
    el("div",{class:"pPad"},[
      el("h1",{},["Top Matches (Top 5)"]),
      el("div",{class:"cards2"}, top5.map((c,i)=> matchCard(i+1, c, true))),
      el("hr",{style:"border:none; height:1px; background:rgba(0,0,0,.10); margin:18px 0;"}),

      el("h2",{},["Why this fits (Because Note)"]),
      el("div",{class:"box"},[
        el("p",{},[because])
      ]),
      el("h2",{style:"margin-top:14px;"},["Next steps (demo)"]),
      el("div",{class:"cards2"},[
        miniCard("Explore", "Pick 2 roles and read job descriptions + day-in-the-life videos."),
        miniCard("Try a project", "Build something small (club event, prototype, case study) aligned to your top code."),
        miniCard("Talk to someone", "Interview a professional or alumni in a top role."),
        miniCard("Counselor session", "Use this report to narrow electives, activities, and applications."),
      ]),
      el("hr",{style:"border:none; height:1px; background:rgba(0,0,0,.10); margin:18px 0;"}),

      el("h2",{},["Cluster view (Top 9)"]),
      el("div",{class:"cards2"}, Object.entries(clusters).map(([cluster, items])=> el("div",{class:"box"},[
        el("b",{},[cluster]),
        el("p",{class:"small", style:"margin-top:6px;"},[items.slice(0,3).map(x=>x.title).join(" • ")]),
      ]))),
    ]),
    el("div",{class:"footerNote"},[
      el("span",{},["Report section: Matches"]),
      el("span",{},[t.name]),
    ])
  ]);
}

function kv(label, value){
  return el("div",{class:"item"},[
    el("span",{},[label]),
    el("b",{},[value || "—"])
  ]);
}
function miniCard(title, value){
  return el("div",{class:"box"},[
    el("div",{class:"small"},[title]),
    el("b",{},[value])
  ]);
}
function matchCard(rank, c, showTags=false){
  const wrap = el("div",{class:"box"},[
    el("div",{style:"display:flex; justify-content:space-between; gap:10px; align-items:flex-start;"},[
      el("div",{},[
        el("b",{},[`${rank}. ${c.title}`]),
        el("div",{class:"small", style:"margin-top:4px;"},[c.cluster]),
      ]),
      el("div",{style:"text-align:right;"},[
        el("div",{style:"font-weight:700; font-size:14px;"},[`${c.score}/100`]),
        el("div",{class:"small"},["Fit score"])
      ])
    ]),
    el("div",{style:"margin-top:10px"},[
      el("div",{class:"miniBars"},[
        el("div",{class:"barRow"},[
          el("b",{},["Fit"]),
          el("div",{class:"track"},[el("i",{style:`width:${c.score}%`})]),
          el("span",{},[`${c.score}%`])
        ])
      ])
    ]),
  ]);
  if(showTags){
    wrap.appendChild(el("div",{style:"margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;"}, c.tags.map(t=>el("span",{class:"badge", style:"border-color:rgba(0,0,0,.10); background:rgba(0,0,0,.03); color:rgba(11,18,32,.75);"},[t]))));
  }
  return wrap;
}

function barsBlock(obj, isBig5){
  const items = Object.entries(obj).map(([k,v])=>{
    const label = isBig5 ? big5Label(k) : riasecLabel(k);
    return el("div",{class:"barRow"},[
      el("b",{},[label]),
      el("div",{class:"track"},[el("i",{style:`width:${v}%`})]),
      el("span",{},[String(v)])
    ]);
  });
  return el("div",{class:"miniBars"}, items);
}

function riasecLabel(k){
  return ({
    R:"Realistic",
    I:"Investigative",
    A:"Artistic",
    S:"Social",
    E:"Enterprising",
    C:"Conventional"
  }[k] || k);
}

function describeCode(code){
  const m = {
    R:"hands-on, practical problem-solving",
    I:"curiosity, analysis, and discovery",
    A:"creativity and expressive thinking",
    S:"helping, teaching, and collaboration",
    E:"leadership, persuasion, and initiative",
    C:"structure, accuracy, and planning",
  };
  return code.split("").map(c=>m[c]).join("; ") + ".";
}

function strengthFromBig5(b){
  if(b.C>=65) return "You build momentum with structure: planning, checklists, and steady follow-through.";
  if(b.O>=65) return "You learn fast by exploring: try new projects, electives, and creative experiments.";
  if(b.E>=65) return "You energize groups: presentations, teamwork, and leadership roles suit you.";
  if(b.A>=65) return "You create trust: mentoring, facilitation, and supportive collaboration.";
  return "You adapt well: use small experiments to discover what motivates you most.";
}
function watchoutFromBig5(b){
  if(b.N>=65) return "Stress may spike under uncertainty — build routines and break big goals into smaller steps.";
  if(b.C<=40) return "Big goals can feel overwhelming — use short deadlines and simple systems to stay on track.";
  if(b.E<=40) return "Networking may feel draining — try smaller group settings and 1:1 conversations.";
  return "Avoid overcommitting — choose a few high-impact activities instead of doing everything at once.";
}

function becauseNote(code, topCareer, hobbies){
  const h = (hobbies||[]).slice(0,3).join(", ");
  const drivers = describeCode(code);
  return `Your results point to ${code} — a mix of ${drivers} This aligns with ${topCareer.title}, where you can combine your strengths with real-world action. Your activities (${h || "your chosen hobbies"}) reinforce these themes, which is why this direction scores highly.`;
}

function groupBy(items, key){
  const out = {};
  for(const it of items){
    const k = it[key] || "Other";
    (out[k] ||= []).push(it);
  }
  return out;
}

function insightCard(title, text){
  return el("div",{class:"box"},[
    el("div",{class:"small"},[title]),
    el("p",{},[text])
  ]);
}

function render(){
  setBrandCSS();
  const root = $("#app");
  root.innerHTML = "";
  root.appendChild(Topbar());

  try{
    const view = (() => {
      switch(state.step){
        case 0: return Landing();
        case 1: return TenantScreen();
        case 2: return StudentScreen();
        case 3: return AssessmentScreen();
        case 4: return ReportScreen();
        default: return Landing();
      }
    })();
    root.appendChild(view);
  }catch(err){
    console.error("Render failed:", err);
    // Never show blank screen in demo — show a friendly fallback
    root.appendChild(el("div",{class:"container"},[
      el("div",{class:"card"},[
        el("div",{class:"head"},[
          el("h2",{},["Something went wrong (demo-safe fallback)"]),
          el("p",{},["Open DevTools → Console to see the error. For now, use demo data and continue."])
        ]),
        el("div",{class:"pad"},[
          el("div",{style:"display:flex; gap:10px; flex-wrap:wrap;"},[
            el("button",{class:"pill primary", onClick: ()=>{ fillDemoData(); state.step=4; saveState(); render(); }},["Load demo data + open report"]),
            el("button",{class:"pill", onClick: resetAll},["Reset demo"]),
          ]),
        ])
      ])
    ]));
  }
}

render();
