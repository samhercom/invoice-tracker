import { useState, useMemo } from "react";

const today = () => new Date().toISOString().split("T")[0];
const fmt = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const fmtDate = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" }) : "—";
const isOverdue = (inv) => inv.status === "unpaid" && inv.dueDate && new Date(inv.dueDate) < new Date();

const STATUS = {
  unpaid:  { label: "UNPAID",  bg: "#000", fg: "#fff" },
  paid:    { label: "PAID",    bg: "#fff", fg: "#000", border: "2px solid #000" },
  partial: { label: "PARTIAL", bg: "#555", fg: "#fff" },
  overdue: { label: "OVERDUE", bg: "#e00", fg: "#fff" },
};

const SAMPLE = [
  { id: "INV-001", client: "Apex Roofing Co.",  amount: 4200, paid: 4200, issued: "2025-02-01", dueDate: "2025-02-15", status: "paid",    notes: "Website redesign" },
  { id: "INV-002", client: "Blue Mesa Diner",    amount: 1850, paid: 0,    issued: "2025-02-10", dueDate: "2025-02-24", status: "unpaid",  notes: "Monthly retainer" },
  { id: "INV-003", client: "Kinetic Gym",        amount: 3100, paid: 1550, issued: "2025-02-18", dueDate: "2025-03-04", status: "partial", notes: "Brand package" },
  { id: "INV-004", client: "Saltgrass Legal",    amount: 6500, paid: 0,    issued: "2025-02-25", dueDate: "2025-03-10", status: "unpaid",  notes: "SEO + ads setup" },
];

const genId = (list) => {
  const max = Math.max(0, ...list.map(i => parseInt(i.id.replace("INV-", "")) || 0));
  return `INV-${String(max + 1).padStart(3, "0")}`;
};

const exportPDF = (invoices) => {
  const total = invoices.reduce((s,i)=>s+i.amount,0);
  const collected = invoices.reduce((s,i)=>s+i.paid,0);
  const outstanding = total - collected;
  const rate = total ? Math.round(collected/total*100) : 0;
  const dateStr = new Date().toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
  const rows = invoices.map((inv, idx) => {
    const over = isOverdue(inv);
    const key = over ? "overdue" : inv.status;
    const balance = inv.amount - inv.paid;
    const bg = over ? "#fff5f5" : idx%2===0 ? "#fff" : "#faf8f5";
    const bl = over ? "border-left:3px solid #cc0000;" : "";
    return `<tr style="background:${bg};${bl}">
      <td style="font-family:monospace;font-size:11px;color:#999">${inv.id}</td>
      <td><strong>${inv.client}</strong>${inv.notes?`<br><span style="font-size:10px;color:#888;font-style:italic">${inv.notes}</span>`:""}</td>
      <td style="font-family:monospace;font-size:11px;color:#777">${fmtDate(inv.issued)}</td>
      <td style="font-family:monospace;font-size:11px;color:${over?"#cc0000":"#777"}">${fmtDate(inv.dueDate)}</td>
      <td style="text-align:right;font-family:monospace;font-weight:700">${fmt(inv.amount)}</td>
      <td style="text-align:right;font-family:monospace;color:${inv.paid>0?"#007700":"#bbb"}">${fmt(inv.paid)}</td>
      <td style="text-align:right;font-family:monospace;font-weight:900">${fmt(balance)}</td>
      <td><span style="background:${STATUS[key]?.bg||"#000"};color:${STATUS[key]?.fg||"#fff"};padding:2px 8px;font-size:9px;font-weight:900;letter-spacing:1px;font-family:monospace">${STATUS[key]?.label||key.toUpperCase()}</span></td>
    </tr>`;
  }).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice Report</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Georgia,serif;background:#fff;color:#000;padding:40px;font-size:13px}
    .topbar{height:6px;background:#000;margin:-40px -40px 28px}
    .head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #000;padding-bottom:16px;margin-bottom:24px}
    h1{font-size:52px;font-weight:900;letter-spacing:-2px;line-height:0.9;font-family:Impact,sans-serif}
    .meta{font-family:monospace;font-size:10px;color:#777;text-align:right}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);border:2px solid #000;margin-bottom:28px}
    .stat{padding:14px 16px;border-right:2px solid #000}.stat:last-child{border-right:none}
    .sl{font-family:monospace;font-size:9px;letter-spacing:2px;color:#888;text-transform:uppercase;margin-bottom:4px}
    .sv{font-size:26px;font-weight:900;font-family:Impact,sans-serif;letter-spacing:-1px}
    table{width:100%;border-collapse:collapse}
    thead tr{background:#000;color:#fff}
    th{padding:8px 10px;font-family:monospace;font-size:9px;letter-spacing:1px;text-align:left;font-weight:700}
    td{padding:9px 10px;border-bottom:1px solid #e0ddd8;vertical-align:middle;font-size:12px}
    .footer{margin-top:24px;padding-top:10px;border-top:2px solid #000;font-family:monospace;font-size:9px;color:#aaa;display:flex;justify-content:space-between}
    @media print{@page{size:landscape}}
  </style></head><body>
  <div class="topbar"></div>
  <div class="head">
    <h1>INVOICE<br>REPORT</h1>
    <div class="meta">Generated ${dateStr}<br>${invoices.length} record${invoices.length!==1?"s":""}</div>
  </div>
  <div class="stats">
    <div class="stat"><div class="sl">Invoiced</div><div class="sv">${fmt(total)}</div></div>
    <div class="stat"><div class="sl">Collected</div><div class="sv" style="color:#007700">${fmt(collected)}</div></div>
    <div class="stat"><div class="sl">Outstanding</div><div class="sv" style="color:#bb5500">${fmt(outstanding)}</div></div>
    <div class="stat"><div class="sl">Rate</div><div class="sv">${rate}%</div></div>
  </div>
  <table><thead><tr>
    <th>ID</th><th>CLIENT</th><th>ISSUED</th><th>DUE</th>
    <th style="text-align:right">AMOUNT</th><th style="text-align:right">PAID</th>
    <th style="text-align:right">BALANCE</th><th>STATUS</th>
  </tr></thead><tbody>${rows}</tbody></table>
  <div class="footer"><span>INVOICE TRACKER</span><span>${invoices.length} RECORDS · ${new Date().toISOString().split("T")[0]}</span></div>
  </body></html>`;
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `invoice-report-${new Date().toISOString().split("T")[0]}.html`;
  a.click();
  URL.revokeObjectURL(url);
};

// ── Pill ──────────────────────────────────────────────────────────────────────
const Pill = ({ status, overdue }) => {
  const key = overdue ? "overdue" : status;
  const s = STATUS[key] || STATUS.unpaid;
  return (
    <span style={{
      display: "inline-block",
      background: s.bg, color: s.fg,
      border: s.border || "none",
      padding: "2px 10px",
      fontSize: 10, fontWeight: 900,
      letterSpacing: 1.5,
      fontFamily: "'IBM Plex Mono', monospace",
    }}>{s.label}</span>
  );
};

// ── Modal ─────────────────────────────────────────────────────────────────────
const EMPTY = { client:"", amount:"", paid:"", issued:today(), dueDate:"", status:"unpaid", notes:"" };

const field = (label, children) => (
  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
    <label style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:10, letterSpacing:2, textTransform:"uppercase", color:"#555" }}>{label}</label>
    {children}
  </div>
);

const inp = (val, set, type="text", placeholder="") => (
  <input type={type} value={val} onChange={e=>set(e.target.value)} placeholder={placeholder} style={{
    border:"2px solid #000", padding:"10px 12px", fontSize:14,
    fontFamily:"'Libre Baskerville',serif", outline:"none", background:"#fff",
    width:"100%",
  }} />
);

const Modal = ({ invoice, onSave, onClose, nextId }) => {
  const editing = !!invoice?.id;
  const [f, setF] = useState(editing
    ? { ...invoice, amount:String(invoice.amount), paid:String(invoice.paid) }
    : { ...EMPTY, id: nextId }
  );
  const set = k => v => setF(p => ({...p, [k]:v}));
  const save = () => {
    if (!f.client.trim() || !f.amount) return;
    onSave({ ...f, amount: parseFloat(f.amount)||0, paid: parseFloat(f.paid)||0 });
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:20 }}>
      <div style={{ background:"#fff", border:"3px solid #000", padding:0, width:"100%", maxWidth:540, maxHeight:"92vh", overflowY:"auto" }}>
        {/* modal header */}
        <div style={{ borderBottom:"3px solid #000", padding:"16px 24px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:28, letterSpacing:1, lineHeight:1 }}>{editing ? "EDIT INVOICE" : "NEW INVOICE"}</div>
            <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#555", marginTop:2 }}>{f.id}</div>
          </div>
          <button onClick={onClose} style={{ border:"2px solid #000", background:"#fff", padding:"6px 14px", cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace", fontSize:11, fontWeight:700 }}>✕ CLOSE</button>
        </div>
        <div style={{ padding:24, display:"grid", gap:16 }}>
          {field("Client Name *", inp(f.client, set("client"), "text", "e.g. Apex Roofing Co."))}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            {field("Invoice Amount ($) *", inp(f.amount, set("amount"), "number", "0"))}
            {field("Amount Paid ($)", inp(f.paid, set("paid"), "number", "0"))}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            {field("Date Issued", inp(f.issued, set("issued"), "date"))}
            {field("Due Date", inp(f.dueDate, set("dueDate"), "date"))}
          </div>
          {field("Status",
            <select value={f.status} onChange={e=>set("status")(e.target.value)} style={{ border:"2px solid #000", padding:"10px 12px", fontSize:13, fontFamily:"'IBM Plex Mono',monospace", outline:"none", background:"#fff", cursor:"pointer" }}>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="overdue">Overdue</option>
            </select>
          )}
          {field("Notes", inp(f.notes, set("notes"), "text", "Project description, PO #, etc."))}
          <div style={{ display:"flex", gap:12, justifyContent:"flex-end", marginTop:8 }}>
            <button onClick={onClose} style={{ border:"2px solid #000", background:"#fff", padding:"10px 20px", cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace", fontSize:12, fontWeight:700 }}>CANCEL</button>
            <button onClick={save} style={{ border:"none", background:"#000", color:"#fff", padding:"10px 24px", cursor:"pointer", fontFamily:"'Bebas Neue',sans-serif", fontSize:18, letterSpacing:1 }}>SAVE</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [invoices, setInvoices] = useState(SAMPLE);
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("issued_desc");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("list");

  const nextId = useMemo(() => genId(invoices), [invoices]);

  const stats = useMemo(() => {
    const total = invoices.reduce((s,i)=>s+i.amount,0);
    const collected = invoices.reduce((s,i)=>s+i.paid,0);
    const overdueList = invoices.filter(i=>isOverdue(i));
    return {
      total, collected,
      outstanding: total - collected,
      overdueAmt: overdueList.reduce((s,i)=>s+(i.amount-i.paid),0),
      overdueCount: overdueList.length,
      rate: total ? Math.round(collected/total*100) : 0,
    };
  }, [invoices]);

  const filtered = useMemo(() => {
    let list = [...invoices];
    if (filter === "overdue") list = list.filter(i=>isOverdue(i));
    else if (filter !== "all") list = list.filter(i=>i.status===filter && !isOverdue(i));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(i=>i.client.toLowerCase().includes(q)||i.id.toLowerCase().includes(q)||(i.notes||"").toLowerCase().includes(q));
    }
    list.sort((a,b)=>{
      if (sort==="issued_desc") return new Date(b.issued)-new Date(a.issued);
      if (sort==="issued_asc")  return new Date(a.issued)-new Date(b.issued);
      if (sort==="amount_desc") return b.amount-a.amount;
      if (sort==="client")      return a.client.localeCompare(b.client);
      return 0;
    });
    return list;
  }, [invoices, filter, sort, search]);

  const save = (inv) => {
    setInvoices(prev => prev.find(i=>i.id===inv.id) ? prev.map(i=>i.id===inv.id?inv:i) : [...prev,inv]);
    setModal(null);
  };
  const del = (id) => { if (window.confirm("Delete?")) setInvoices(p=>p.filter(i=>i.id!==id)); };

  const FILTERS = [
    {k:"all",    label:`ALL · ${invoices.length}`},
    {k:"unpaid", label:"UNPAID"},
    {k:"paid",   label:"PAID"},
    {k:"partial",label:"PARTIAL"},
    {k:"overdue",label:`OVERDUE${stats.overdueCount?` · ${stats.overdueCount}`:""}`, red: true},
  ];

  return (
    <div style={{ minHeight:"100vh", background:"#f5f3ee", fontFamily:"'Libre Baskerville',serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:ital,wght@0,400;0,700;1,400&family=Libre+Baskerville:wght@400;700&display=swap');
        *{box-sizing:border-box}
        input[type=date]::-webkit-calendar-picker-indicator{opacity:0.5}
        select option{background:#fff}
        ::selection{background:#000;color:#fff}
      `}</style>

      {/* ── MASTHEAD ── */}
      <div style={{ background:"#fff", borderBottom:"5px solid #000" }}>
        <div style={{ maxWidth:1100, margin:"0 auto", padding:"0 32px" }}>
          <div style={{ borderBottom:"1px solid #000", padding:"12px 0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:10, letterSpacing:2, color:"#555" }}>
              {new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"}).toUpperCase()}
            </div>
            <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:10, letterSpacing:2, color:"#555" }}>
              {invoices.length} RECORDS · {stats.rate}% COLLECTED
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", padding:"20px 0 0" }}>
            <div>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:72, letterSpacing:-2, lineHeight:0.85, color:"#000" }}>
                INVOICE<br/>TRACKER
              </div>
              <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#777", marginTop:10, marginBottom:16, letterSpacing:1 }}>
                PAYMENT MANAGEMENT FOR SMALL BUSINESS
              </div>
            </div>
            <div style={{ display:"flex", gap:0, marginBottom:16 }}>
              {["list","dashboard"].map((v,i) => (
                <button key={v} onClick={()=>setTab(v)} style={{
                  border:"2px solid #000",
                  borderLeft: i===1?"none":"2px solid #000",
                  background: tab===v?"#000":"#fff",
                  color: tab===v?"#fff":"#000",
                  padding:"8px 20px",
                  fontFamily:"'IBM Plex Mono',monospace",
                  fontSize:11, fontWeight:700, letterSpacing:1,
                  cursor:"pointer",
                }}>{v.toUpperCase()}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── STAT TICKER ── */}
      <div style={{ background:"#000", color:"#fff" }}>
        <div style={{ maxWidth:1100, margin:"0 auto", padding:"0 32px", display:"grid", gridTemplateColumns:"repeat(4,1fr)" }}>
          {[
            {label:"INVOICED",  val:fmt(stats.total),       sub:null},
            {label:"COLLECTED", val:fmt(stats.collected),   sub:`${stats.rate}%`},
            {label:"OUTSTANDING",val:fmt(stats.outstanding), sub:null},
            {label:"OVERDUE",   val:fmt(stats.overdueAmt),  sub:stats.overdueCount?`${stats.overdueCount} inv`:null, red:true},
          ].map((s,i)=>(
            <div key={s.label} style={{ padding:"18px 0", borderRight: i<3?"1px solid #333":"none", paddingRight:24, paddingLeft: i>0?24:0 }}>
              <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:9, letterSpacing:2, color:"#888", marginBottom:4 }}>{s.label}</div>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:32, letterSpacing:-1, color: s.red&&stats.overdueAmt>0?"#ff4444":"#fff", lineHeight:1 }}>
                {s.val}
                {s.sub && <span style={{ fontSize:16, color:"#888", marginLeft:8 }}>{s.sub}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ maxWidth:1100, margin:"0 auto", padding:"28px 32px" }}>

        {tab === "dashboard" ? (
          // ── DASHBOARD ──────────────────────────────────────────────────────
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0, border:"2px solid #000" }}>
            {/* Status breakdown */}
            <div style={{ padding:28, borderRight:"2px solid #000", borderBottom:"2px solid #000" }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:22, letterSpacing:1, borderBottom:"2px solid #000", paddingBottom:10, marginBottom:20 }}>STATUS BREAKDOWN</div>
              {Object.entries(STATUS).map(([key, cfg]) => {
                const list = invoices.filter(i => key==="overdue" ? isOverdue(i) : i.status===key && !isOverdue(i));
                const amt = list.reduce((s,i)=>s+i.amount,0);
                const pct = invoices.length ? list.length/invoices.length*100 : 0;
                return (
                  <div key={key} style={{ marginBottom:18 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, alignItems:"center" }}>
                      <span style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, fontWeight:700, letterSpacing:1 }}>{cfg.label}</span>
                      <span style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#555" }}>{list.length} · {fmt(amt)}</span>
                    </div>
                    <div style={{ height:8, background:"#e8e4de", border:"1px solid #ccc" }}>
                      <div style={{ width:`${pct}%`, height:"100%", background: key==="overdue"?"#e00":key==="paid"?"#000":"#555", transition:"width 0.4s" }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Top clients */}
            <div style={{ padding:28, borderBottom:"2px solid #000" }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:22, letterSpacing:1, borderBottom:"2px solid #000", paddingBottom:10, marginBottom:20 }}>TOP CLIENTS</div>
              {Object.entries(invoices.reduce((acc,i)=>{ acc[i.client]=(acc[i.client]||0)+i.amount; return acc; },{}))
                .sort((a,b)=>b[1]-a[1]).slice(0,5).map(([client,amt],idx)=>(
                <div key={client} style={{ display:"flex", alignItems:"baseline", gap:12, marginBottom:14, paddingBottom:14, borderBottom: idx<4?"1px solid #ddd":"none" }}>
                  <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:28, color:"#ccc", minWidth:30, lineHeight:1 }}>{idx+1}</div>
                  <div style={{ flex:1, fontSize:14, fontWeight:700 }}>{client}</div>
                  <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:13, fontWeight:700 }}>{fmt(amt)}</div>
                </div>
              ))}
            </div>

            {/* Collection rate */}
            <div style={{ padding:28, borderRight:"2px solid #000" }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:22, letterSpacing:1, borderBottom:"2px solid #000", paddingBottom:10, marginBottom:20 }}>COLLECTION RATE</div>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:80, letterSpacing:-4, lineHeight:1, marginBottom:16 }}>{stats.rate}<span style={{fontSize:40}}>%</span></div>
              <div style={{ height:16, background:"#e8e4de", border:"2px solid #000", marginBottom:12 }}>
                <div style={{ width:`${stats.rate}%`, height:"100%", background:"#000", transition:"width 0.5s" }} />
              </div>
              <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#555", display:"flex", justifyContent:"space-between" }}>
                <span>COLLECTED: {fmt(stats.collected)}</span>
                <span>OUTSTANDING: {fmt(stats.outstanding)}</span>
              </div>
            </div>

            {/* Recent */}
            <div style={{ padding:28 }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:22, letterSpacing:1, borderBottom:"2px solid #000", paddingBottom:10, marginBottom:20 }}>RECENT</div>
              {[...invoices].sort((a,b)=>new Date(b.issued)-new Date(a.issued)).slice(0,5).map((inv,idx)=>(
                <div key={inv.id} onClick={()=>setModal(inv)} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12, paddingBottom:12, borderBottom:idx<4?"1px solid #ddd":"none", cursor:"pointer" }}>
                  <Pill status={inv.status} overdue={isOverdue(inv)} />
                  <div style={{ flex:1, fontSize:13, fontWeight:700 }}>{inv.client}</div>
                  <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:12 }}>{fmt(inv.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          // ── LIST ───────────────────────────────────────────────────────────
          <>
            {/* Controls */}
            <div style={{ display:"flex", gap:0, marginBottom:20, flexWrap:"wrap", alignItems:"stretch", borderBottom:"3px solid #000", paddingBottom:16 }}>
              <div style={{ display:"flex", gap:0, flex:1, flexWrap:"wrap" }}>
                {FILTERS.map((f,i)=>(
                  <button key={f.k} onClick={()=>setFilter(f.k)} style={{
                    border:"2px solid #000",
                    borderLeft: i>0?"none":"2px solid #000",
                    background: filter===f.k ? (f.red?"#e00":"#000") : "#fff",
                    color: filter===f.k?"#fff":"#000",
                    padding:"8px 16px",
                    fontFamily:"'IBM Plex Mono',monospace",
                    fontSize:10, fontWeight:700, letterSpacing:1,
                    cursor:"pointer",
                  }}>{f.label}</button>
                ))}
              </div>
              <div style={{ display:"flex", gap:0 }}>
                <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="SEARCH..." style={{
                  border:"2px solid #000", borderRight:"none", padding:"8px 14px",
                  fontFamily:"'IBM Plex Mono',monospace", fontSize:11, outline:"none",
                  background:"#fff", width:180, letterSpacing:1,
                }} />
                <select value={sort} onChange={e=>setSort(e.target.value)} style={{
                  border:"2px solid #000", padding:"8px 12px",
                  fontFamily:"'IBM Plex Mono',monospace", fontSize:10,
                  outline:"none", background:"#fff", cursor:"pointer",
                }}>
                  <option value="issued_desc">NEWEST</option>
                  <option value="issued_asc">OLDEST</option>
                  <option value="amount_desc">AMOUNT ↓</option>
                  <option value="client">CLIENT A–Z</option>
                </select>
                <button onClick={()=>exportPDF(filtered)} style={{ border:"2px solid #000", borderLeft:"none", background:"#fff", padding:"8px 16px", cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace", fontSize:10, fontWeight:700, letterSpacing:1 }}>↓ PDF</button>
                <button onClick={()=>setModal("new")} style={{ border:"none", background:"#000", color:"#fff", padding:"8px 20px", cursor:"pointer", fontFamily:"'Bebas Neue',sans-serif", fontSize:20, letterSpacing:1 }}>+ NEW</button>
              </div>
            </div>

            {/* Table head */}
            <div style={{ display:"grid", gridTemplateColumns:"90px 1fr 90px 90px 110px 110px 100px 72px", gap:0, padding:"8px 12px", background:"#000", color:"#fff" }}>
              {["ID","CLIENT","ISSUED","DUE","AMOUNT","PAID","STATUS",""].map(h=>(
                <div key={h} style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:9, letterSpacing:2, textAlign: ["AMOUNT","PAID"].includes(h)?"right":"left" }}>{h}</div>
              ))}
            </div>

            {/* Rows */}
            <div style={{ border:"2px solid #000", borderTop:"none" }}>
              {filtered.length === 0 ? (
                <div style={{ padding:48, textAlign:"center", fontFamily:"'Bebas Neue',sans-serif", fontSize:24, color:"#999", letterSpacing:2 }}>NO INVOICES FOUND</div>
              ) : filtered.map((inv, idx) => {
                const over = isOverdue(inv);
                const balance = inv.amount - inv.paid;
                return (
                  <div key={inv.id}
                    onClick={()=>setModal(inv)}
                    style={{
                      display:"grid",
                      gridTemplateColumns:"90px 1fr 90px 90px 110px 110px 100px 72px",
                      gap:0, padding:"13px 12px",
                      background: over ? "#fff5f5" : idx%2===0?"#fff":"#faf8f5",
                      borderBottom: idx<filtered.length-1?"1px solid #ddd":"none",
                      alignItems:"center", cursor:"pointer",
                      borderLeft: over?"3px solid #e00":"3px solid transparent",
                      transition:"background 0.1s",
                    }}
                    onMouseEnter={e=>e.currentTarget.style.background="#f0ede7"}
                    onMouseLeave={e=>e.currentTarget.style.background=over?"#fff5f5":idx%2===0?"#fff":"#faf8f5"}
                  >
                    <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:10, color:"#888" }}>{inv.id}</div>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700 }}>{inv.client}</div>
                      {inv.notes && <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:10, color:"#888", marginTop:2, fontStyle:"italic" }}>{inv.notes}</div>}
                    </div>
                    <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#777" }}>{fmtDate(inv.issued)}</div>
                    <div style={{ fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color: over?"#e00":"#777" }}>{fmtDate(inv.dueDate)}</div>
                    <div style={{ textAlign:"right", fontFamily:"'IBM Plex Mono',monospace", fontSize:13, fontWeight:700 }}>{fmt(inv.amount)}</div>
                    <div style={{ textAlign:"right", fontFamily:"'IBM Plex Mono',monospace", fontSize:13, color: inv.paid>0?"#333":"#bbb" }}>{fmt(inv.paid)}</div>
                    <div><Pill status={inv.status} overdue={over} /></div>
                    <div style={{ display:"flex", gap:4 }} onClick={e=>e.stopPropagation()}>
                      <button onClick={()=>setModal(inv)} style={{ border:"1px solid #000", background:"#fff", padding:"4px 8px", cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace", fontSize:10 }}>✎</button>
                      <button onClick={()=>del(inv.id)} style={{ border:"1px solid #e00", background:"#fff", color:"#e00", padding:"4px 8px", cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace", fontSize:10 }}>✕</button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop:10, fontFamily:"'IBM Plex Mono',monospace", fontSize:10, color:"#999", letterSpacing:1 }}>
              {filtered.length} RECORD{filtered.length!==1?"S":""} · {fmt(filtered.reduce((s,i)=>s+i.amount,0))} SHOWN
            </div>
          </>
        )}
      </div>

      {modal && <Modal invoice={modal==="new"?null:modal} onSave={save} onClose={()=>setModal(null)} nextId={nextId} />}
    </div>
  );
}
