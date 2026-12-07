// 운영자: 핵심 행동 기록과 인터뷰 신청(연락처·동의 기록) (OPS_KEY 필요)
const L = require("./_lib");
// Operational fields only. No host/invite/card tokens, guest identities, health details or private notes.
function partySummary(p,id,detail=false) {
  if (!p) return {id,available:false};
  const summary={id:p.id,available:true,name:p.name,date:p.date,start:p.start,people:p.people,mood:p.mood,created_at:p.created_at,src:L.normChannel(p.src),ad:L.normAd(p.ad)};
  return detail?{...summary,budget:p.budget,budget_pp:p.budget_pp,menu_count:p.menu_count,kinds:Array.isArray(p.kinds)?p.kinds:[],methods:Array.isArray(p.methods)?p.methods:[],card_count:(p.guests||[]).filter(g=>!g.by_host).length,host_card_count:(p.guests||[]).filter(g=>g.by_host).length,has_plan:!!p.plan}:summary;
}
async function storedPartySummary(id,detail) {
  const p=await L.getParty(id);
  if(p)return partySummary(p,id,detail);
  const a=await L.getPartyArchive(id);
  if(!a)return {id,available:false};
  const summary={id,available:true,archived:true,name:(a.mood||"모임")+" · 보관 기록",date:a.date,start:a.start,people:a.people,mood:a.mood,created_at:a.created_at,src:a.src,ad:a.ad};
  return detail?{...summary,budget:a.budget,budget_pp:a.budget_pp,menu_count:a.menu_count,kinds:a.kinds,methods:a.methods,card_count:a.card_count,host_card_count:a.host_card_count,has_plan:a.has_plan}:summary;
}
module.exports = async (req, res) => {
  try {
    if (!["GET","POST","DELETE"].includes(req.method)) return L.send(res,405,{});
    const key = process.env.OPS_KEY || "";
    if (await L.blocked(req, "opsfail", 10)) return L.send(res, 429, { error: "여러 번 틀렸어요. 한 시간 뒤 다시 시도해 주세요." });
    if (!key || !L.safeEq(req.headers["x-ops-key"] || "", key)) { await L.bump(req, "opsfail"); return L.send(res, 401, { error: "운영자 키가 맞지 않아요." }); }
    const q=new URL(req.url,"http://x").searchParams;
    if(req.method==="POST"){
      if(!q.has("archive_existing"))return L.send(res,405,{});
      if(!(await L.limit(req,"opsarchive",120)))return L.send(res,429,{error:"잠시 뒤 다시 시도해 주세요."});
      const b=await L.body(req), ids=Array.isArray(b.party_ids)?[...new Set(b.party_ids)]:[];
      if(!ids.length||ids.length>30||ids.some(id=>typeof id!=="string"||!/^[a-f0-9]{16}$/.test(id)))return L.send(res,400,{error:"파티 ID를 확인해 주세요."});
      const result={saved:0,existing:0,missing:0,failed:0};
      for(let i=0;i<ids.length;i+=5)await Promise.all(ids.slice(i,i+5).map(async id=>{
        try{const p=await L.getParty(id);if(!p){result.missing++;return;}
          const n=await L.archiveParty(p,true);if(n===1)result.saved++;else if(n===2)result.existing++;else result.failed++;
        }catch(e){result.failed++;console.error("[moggu] archive backfill",e.message);}
      }));
      return L.send(res,200,result);
    }
    if(req.method==="DELETE"){
      const id=q.get("archive_id");
      if(!/^[a-f0-9]{16}$/.test(id||""))return L.send(res,400,{error:"파티 ID를 확인해 주세요."});
      if(await L.getParty(id))return L.send(res,409,{error:"아직 원본이 있는 파티예요. 호스트 삭제 기능을 이용해 주세요."});
      await L.cmd("DEL","partyarchive:"+id);return L.send(res,200,{ok:true});
    }
    if(q.has("party_id")||q.has("party_ids")){
      const detail=q.has("party_id");
      const ids=detail?[q.get("party_id")]:[...new Set((q.get("party_ids")||"").split(","))];
      if(!ids.length||ids.length>30||ids.some(id=>!/^[a-f0-9]{16}$/.test(id||"")))return L.send(res,400,{error:"파티 ID를 확인해 주세요."});
      const parties=[];
      for(let i=0;i<ids.length;i+=6)parties.push(...await Promise.all(ids.slice(i,i+6).map(async id=>storedPartySummary(id,detail))));
      return L.send(res,200,detail?{party:parties[0]}:{parties});
    }
    const events = ((await L.cmd("LRANGE", "events", "0", "-1")) || []).map((x) => JSON.parse(x));
    const ids = (await L.cmd("LRANGE", "leadids", "0", "-1")) || [];
    const leads = [];
    for (const id of ids) {                 // 90일이 지나 지워졌거나 취소된 신청은 건너뛴다
      const v = await L.cmd("GET", `lead:${id}`);
      if (v) { const { token_hash, ...r } = JSON.parse(v); leads.push(r); }
    }
    let archive_refs=[],archive_error=false;
    try{archive_refs=await L.listPartyArchiveRefs();}catch(e){archive_error=true;console.error("[moggu] archive list",e.message);}
    L.send(res, 200, { events, leads, archive_refs, archive_error });
  } catch (e) { console.error("[moggu]", req.method, req.url, e && e.message); L.send(res, 500, { error: "서버에서 문제가 생겼어요." }); }
};
