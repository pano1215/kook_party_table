// 운영자: 핵심 행동 기록과 인터뷰 신청(연락처·동의 기록) (OPS_KEY 필요)
const L = require("./_lib");
// Operational fields only. No host/invite/card tokens, guest identities, health details or private notes.
function partySummary(p,id,detail=false) {
  if (!p) return {id,available:false};
  const summary={id:p.id,available:true,name:p.name,date:p.date,start:p.start,people:p.people,mood:p.mood,created_at:p.created_at,src:L.normChannel(p.src),ad:L.normAd(p.ad)};
  return detail?{...summary,budget:p.budget,budget_pp:p.budget_pp,menu_count:p.menu_count,kinds:Array.isArray(p.kinds)?p.kinds:[],methods:Array.isArray(p.methods)?p.methods:[],card_count:(p.guests||[]).filter(g=>!g.by_host).length,host_card_count:(p.guests||[]).filter(g=>g.by_host).length,has_plan:!!p.plan}:summary;
}
module.exports = async (req, res) => {
  try {
    if (req.method !== "GET") return L.send(res,405,{});
    const key = process.env.OPS_KEY || "";
    if (await L.blocked(req, "opsfail", 10)) return L.send(res, 429, { error: "여러 번 틀렸어요. 한 시간 뒤 다시 시도해 주세요." });
    if (!key || !L.safeEq(req.headers["x-ops-key"] || "", key)) { await L.bump(req, "opsfail"); return L.send(res, 401, { error: "운영자 키가 맞지 않아요." }); }
    const q=new URL(req.url,"http://x").searchParams;
    if(q.has("party_id")||q.has("party_ids")){
      const detail=q.has("party_id");
      const ids=detail?[q.get("party_id")]:[...new Set((q.get("party_ids")||"").split(","))];
      if(!ids.length||ids.length>30||ids.some(id=>!/^[a-f0-9]{16}$/.test(id||"")))return L.send(res,400,{error:"파티 ID를 확인해 주세요."});
      const parties=[];
      for(let i=0;i<ids.length;i+=6)parties.push(...await Promise.all(ids.slice(i,i+6).map(async id=>partySummary(await L.getParty(id),id,detail))));
      return L.send(res,200,detail?{party:parties[0]}:{parties});
    }
    const events = ((await L.cmd("LRANGE", "events", "0", "-1")) || []).map((x) => JSON.parse(x));
    const ids = (await L.cmd("LRANGE", "leadids", "0", "-1")) || [];
    const leads = [];
    for (const id of ids) {                 // 90일이 지나 지워졌거나 취소된 신청은 건너뛴다
      const v = await L.cmd("GET", `lead:${id}`);
      if (v) { const { token_hash, ...r } = JSON.parse(v); leads.push(r); }
    }
    L.send(res, 200, { events, leads });
  } catch (e) { console.error("[moggu]", req.method, req.url, e && e.message); L.send(res, 500, { error: "서버에서 문제가 생겼어요." }); }
};
