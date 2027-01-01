const SUPABASE_URL = "https://fvngxsznkfrdvcyezcmm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_G8QINCTvmQ6ap2mRUVGVvA_g_8AL8tI";
const players = await (await fetch("players.json")).json();
const $ = id => document.getElementById(id);
const money = n => `₹${Number(n||0).toFixed(1).replace(/\.0$/,"")}L`;
const ready = !SUPABASE_URL.startsWith("PASTE_") && !SUPABASE_ANON_KEY.startsWith("PASTE_");
let sb=null, teams=[], sales=[], state=null, isAdmin=false;
const basePrices={"Intermediate":5,"Beginner":3}; // "Never played before" registrations are normalised to Beginner.
function setMessage(s){$("adminMessage").textContent=s}
function teamName(id){return teams.find(t=>t.id===id)?.name||"—"}
function teamPlayers(id){return sales.filter(s=>s.team_id===id)}
function slotCounts(list){
 const c={mbi:0,mb:0,fi:0,fb:0};
 list.forEach(s=>{const p=players.find(p=>p.serial===s.player_serial);if(!p)return;
  const g=p.gender.toLowerCase(), k=p.category.toLowerCase();
  if(g==="male"&&k==="intermediate")c.mbi++; else if(g==="male"&&k==="beginner")c.mb++;
  else if(g==="female"&&k==="intermediate")c.fi++; else if(g==="female"&&k==="beginner")c.fb++;
 });return c;
}
function requiredBaseAfter(list,candidate){
 const c=slotCounts(list), g=candidate.gender.toLowerCase(), k=candidate.category.toLowerCase();
 if(!["male","female"].includes(g)||!["intermediate","beginner"].includes(k))return null;
 if(g==="male"&&k==="intermediate"){if(c.mbi>=2)return null;c.mbi++}
 if(g==="male"&&k==="beginner"){if(c.mb>=1)return null;c.mb++}
 if(g==="female"&&k==="intermediate"){if(c.fi>=1)return null;c.fi++}
 if(g==="female"&&k==="beginner"){if(c.fb>=2)return null;c.fb++}
 const req=[Math.max(0,2-c.mbi)*5,Math.max(0,1-c.mb)*3,Math.max(0,1-c.fi)*5,Math.max(0,2-c.fb)*3];
 return req.reduce((a,b)=>a+b,0);
}
function maxBid(team,candidate){
 const roster=teamPlayers(team.id), remaining=Number(team.budget)-roster.reduce((a,s)=>a+Number(s.amount),0);
 const reserve=requiredBaseAfter(roster,candidate);
 if(reserve===null)return 0;
 return Math.max(0,remaining-reserve);
}
function renderCurrent(){
 const p=players.find(p=>p.serial===state?.current_player_serial);
 $("auctionStatus").textContent=state?.status||"WAITING";
 $("auctionStatus").classList.toggle("live",state?.status==="LIVE");
 if(!p){$("currentPlayer").className="current-empty";$("currentPlayer").textContent="Auction has not started yet. The organiser will bring the first player to the block.";$("currentBid").textContent="—";$("leadingTeam").textContent="—";$("basePrice").textContent="—";return}
 $("currentPlayer").className="current-player";
 $("currentPlayer").innerHTML=`<img src="${p.photo}" alt=""><div><span class="tag">${p.category}</span><h3>${p.name}</h3><div class="muted">${p.gender} · ${p.role}</div></div>`;
 $("currentBid").textContent=state.current_bid?money(state.current_bid):"Awaiting first bid";
 $("leadingTeam").textContent=teamName(state.leading_team_id);
 $("basePrice").textContent=money(state.base_price);
}
function renderTeams(){
 $("teams").innerHTML=teams.map(t=>{
  const squad=teamPlayers(t.id),spent=squad.reduce((a,s)=>a+Number(s.amount),0),remaining=Number(t.budget)-spent;
  const current=players.find(p=>p.serial===state?.current_player_serial);
  const max=current?maxBid(t,current):null;
  return `<article class="team-card"><div class="team-head"><h3>${t.name}</h3><span class="tag">${squad.length}/6 PLAYERS</span></div><div class="budget">${money(remaining)}</div><div class="budget-label">REMAINING PURSE · ${money(spent)} SPENT</div><div class="bar"><span style="width:${Math.max(0,Math.min(100,spent/Number(t.budget)*100))}%"></span></div><div class="team-meta"><span>Budget ${money(t.budget)}</span><span>${6-squad.length} slots left</span></div><div class="squad">${squad.length?squad.map(s=>{const p=players.find(p=>p.serial===s.player_serial);return `<div class="squad-row"><span>${p?.name||"Player"}</span><b>${money(s.amount)}</b></div>`}).join(""):`<div class="muted">No players purchased yet.</div>`}</div>${current?`<div class="maxbid"><small>MAX BID FOR CURRENT PLAYER</small><b>${money(max)}</b></div>`:""}</article>`;
 }).join("");
}
function renderPlayers(){
 const q=($("playerSearch").value||"").toLowerCase();
 const sold=new Map(sales.map(s=>[s.player_serial,s]));
 $("players").innerHTML=players.filter(p=>(p.name+" "+p.category+" "+p.gender).toLowerCase().includes(q)).map(p=>{
  const s=sold.get(p.serial);
  return `<article class="player-card"><img loading="lazy" src="${p.photo}" alt="${p.name}"><div class="player-info"><b>${p.serial}. ${p.name}</b><small>${p.gender} · ${p.category}</small><span class="player-state ${s?"sold":""}">${s?`SOLD · ${teamName(s.team_id)} · ${money(s.amount)}`:"AVAILABLE"}</span></div></article>`;
 }).join("");
}
function renderLeaderboard(){
 const rows=teams.map(t=>{const squad=teamPlayers(t.id),spent=squad.reduce((a,s)=>a+Number(s.amount),0);return {...t,count:squad.length,spent,remaining:Number(t.budget)-spent}})
 .sort((a,b)=>b.count-a.count||a.spent-b.spent);
 $("leaderboard").innerHTML=rows.map((t,i)=>`<tr><td>${i+1}</td><td>${t.name}</td><td>${t.count}/6</td><td>${money(t.spent)}</td><td>${money(t.remaining)}</td></tr>`).join("");
}
function renderHistory(){
 $("history").innerHTML=sales.length?[...sales].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map((s,i)=>{const p=players.find(p=>p.serial===s.player_serial);return `<tr><td>${i+1}</td><td>${p?.name||"—"}</td><td>${p?.category||"—"}</td><td>${teamName(s.team_id)}</td><td>${money(s.amount)}</td></tr>`}).join(""):`<tr><td colspan="5" class="muted">No players sold yet.</td></tr>`;
}
function fillAdminSelects(){
 $("auctionPlayer").innerHTML=players.filter(p=>!sales.some(s=>s.player_serial===p.serial)).map(p=>`<option value="${p.serial}">${p.serial}. ${p.name} · ${p.category}</option>`).join("");
 const opts=teams.map(t=>`<option value="${t.id}">${t.name}</option>`).join("");
 $("bidTeam").innerHTML=opts;$("winnerTeam").innerHTML=opts;
}
function render(){renderCurrent();renderTeams();renderLeaderboard();renderPlayers();renderHistory();if(isAdmin)fillAdminSelects()}
async function loadAll(){
 const [tr,sr,ar]=await Promise.all([sb.from("picklepop_teams").select("*").order("team_no"),sb.from("picklepop_sales").select("*").order("created_at"),sb.from("picklepop_auction_state").select("*").eq("id",1).single()]);
 if(tr.error||sr.error||ar.error){$("connection").textContent="DATABASE SETUP NEEDED";console.error(tr.error,sr.error,ar.error);return}
 teams=tr.data;sales=sr.data;state=ar.data;$("connection").textContent="LIVE · CONNECTED";render();
}
async function requireOk(promise){const {error}=await promise;if(error)throw error;await loadAll()}
async function login(){
 const {data,error}=await sb.auth.signInWithPassword({email:$("adminEmail").value,password:$("adminPassword").value});
 if(error){setMessage(error.message);return}
 const {data:admin,error:ae}=await sb.from("picklepop_admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
 if(ae||!admin){await sb.auth.signOut();setMessage("This account is not authorised as an auction admin.");return}
 isAdmin=true;$("loginBox").classList.add("hidden");$("controls").classList.remove("hidden");$("adminToggle").textContent="Admin controls";setMessage("Admin access granted.");fillAdminSelects();
}
async function startPlayer(){
 const serial=Number($("auctionPlayer").value), p=players.find(p=>p.serial===serial), base=Number($("auctionBase").value);
 if(!p||base<=0)return setMessage("Choose a player and enter a valid base price.");
 if(sales.some(s=>s.player_serial===serial))return setMessage("This player has already been sold.");
 await requireOk(sb.from("picklepop_auction_state").update({current_player_serial:serial,base_price:base,current_bid:base,leading_team_id:null,status:"LIVE",updated_at:new Date().toISOString()}).eq("id",1));
 setMessage(`${p.name} is now on the auction block.`);
}
async function updateBid(){
 const amount=Number($("bidAmount").value),teamId=$("bidTeam").value,p=players.find(p=>p.serial===state.current_player_serial),team=teams.find(t=>t.id===teamId);
 const step=Number(state.current_bid)<10?0.5:1;
 if(!p||!team||Math.abs(amount-(Number(state.current_bid)+step))>0.001||amount>maxBid(team,p))return setMessage(`Invalid bid. Next increment is ${money(step)} and this team cannot exceed its calculated maximum.`);
 await requireOk(sb.from("picklepop_auction_state").update({current_bid:amount,leading_team_id:teamId,updated_at:new Date().toISOString()}).eq("id",1));
 setMessage("Live bid updated.");
}
async function sell(){
 const serial=state.current_player_serial,teamId=$("winnerTeam").value,amount=Number($("finalAmount").value),p=players.find(p=>p.serial===serial),team=teams.find(t=>t.id===teamId);
 if(!p||!team||!amount||amount>maxBid(team,p))return setMessage("Invalid sale. Check the team budget, roster slot and maximum bid.");
 const {error}=await sb.rpc("picklepop_record_sale",{p_player_serial:serial,p_team_id:teamId,p_amount:amount});
 if(error)return setMessage(error.message);
 await sb.from("picklepop_auction_state").update({current_player_serial:null,current_bid:null,leading_team_id:null,base_price:null,status:"SOLD",updated_at:new Date().toISOString()}).eq("id",1);
 await loadAll();setMessage(`${p.name} sold to ${team.name} for ${money(amount)}.`);
}
async function unsold(){
 const serial=state.current_player_serial;if(!serial)return setMessage("No player is currently on the block.");
 const {error}=await sb.from("picklepop_unsold").insert({player_serial:serial});
 if(error)return setMessage(error.message);
 await sb.from("picklepop_auction_state").update({current_player_serial:null,current_bid:null,leading_team_id:null,base_price:null,status:"UNSOLD",updated_at:new Date().toISOString()}).eq("id",1);
 state.current_player_serial=null;await loadAll();setMessage("Player marked UNSOLD.");
}

async function undoLastSale(){
 if(!confirm("Undo the most recent player sale? The player will become available again and the team purse will be restored.")) return;
 const {data,error}=await sb.rpc("picklepop_undo_last_sale");
 if(error) return setMessage(error.message);
 await loadAll();
 setMessage(data || "Most recent sale undone. The player is available for auction again.");
}
async function undoLastAction(){
 if(!confirm("Undo the most recent reversible auction action? This can remove the latest UNSOLD entry or clear the current live player.")) return;
 const {data,error}=await sb.rpc("picklepop_undo_last_action");
 if(error) return setMessage(error.message);
 await loadAll();
 setMessage(data || "Last reversible auction action undone.");
}
async function resetEntireAuction(){
 const first=confirm("RESET THE ENTIRE AUCTION? This permanently clears every sale and unsold result, and restores the auction to WAITING. Team names, budgets, players and admin accounts will be kept.");
 if(!first) return;
 const second=prompt('Type RESET to confirm clearing all auction results.');
 if(second!=="RESET") return setMessage("Reset cancelled. No data was changed.");
 const {data,error}=await sb.rpc("picklepop_reset_auction");
 if(error) return setMessage(error.message);
 await loadAll();
 setMessage(data || "Auction results cleared. Teams, budgets, players and admin accounts were preserved.");
}

$("playerSearch").addEventListener("input",renderPlayers);
$("adminToggle").onclick=()=> $("adminPanel").classList.toggle("hidden");
$("loginBtn").onclick=login;
$("logoutBtn").onclick=async()=>{await sb.auth.signOut();isAdmin=false;$("loginBox").classList.remove("hidden");$("controls").classList.add("hidden");$("adminToggle").textContent="Admin login"};
$("startPlayer").onclick=()=>startPlayer().catch(e=>setMessage(e.message));
$("updateBid").onclick=()=>updateBid().catch(e=>setMessage(e.message));
$("sellPlayer").onclick=()=>sell().catch(e=>setMessage(e.message));
$("unsoldPlayer").onclick=()=>unsold().catch(e=>setMessage(e.message));
$("undoLastSale").onclick=()=>undoLastSale().catch(e=>setMessage(e.message));
$("undoLastAction").onclick=()=>undoLastAction().catch(e=>setMessage(e.message));
$("resetAuction").onclick=()=>resetEntireAuction().catch(e=>setMessage(e.message));
if(!ready){$("connection").textContent="SETUP REQUIRED";$("adminToggle").onclick=()=>{$("adminPanel").classList.remove("hidden");$("adminPanel").innerHTML='<p><b>Connect Supabase first.</b> Follow SETUP.md in the project ZIP, then add your project URL and anon key to app.js.</p>'};}
else{
 sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 await loadAll();
 sb.channel("picklepop-live").on("postgres_changes",{event:"*",schema:"public",table:"picklepop_teams"},loadAll)
 .on("postgres_changes",{event:"*",schema:"public",table:"picklepop_sales"},loadAll)
 .on("postgres_changes",{event:"*",schema:"public",table:"picklepop_auction_state"},loadAll)
 .subscribe();
 sb.auth.onAuthStateChange(()=>{});
}
