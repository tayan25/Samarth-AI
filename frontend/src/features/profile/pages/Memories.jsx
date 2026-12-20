import {useState,useEffect} from "react";
import {Link} from "react-router-dom";
import {supabase} from "@/lib/supabase";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import {useLanguage} from "@/i18n/Language";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {farmDay} from "../../daily-plan/plan";
import {preferences,watchFarm,notify} from "../services/farmService";
import {categories} from "../services/notes";
import MemoryEditor from "../components/MemoryEditor";

export default function Memories(){
  const owner=useAuth().id;
  return <Manager key={owner} owner={owner}/>;
}
function Manager({owner}){
  const {t}=useLanguage();
  const [rows,setRows]=useState([]);
  const [enabled,setEnabled]=useState(false);
  const [search,setSearch]=useState("");
  const [edit,setEdit]=useState(null);
  const [version,refresh]=useState(0);
  const [status,setStatus]=useState("Loading...");
  const [busy,setBusy]=useState(false);
  useEffect(()=>watchFarm(type=>{
    if(type==="farm-settings" || type.startsWith("memory-")){
      setEdit(null);
      refresh(v=>v+1);
    }
  }),[]);
  useEffect(()=>{
    const abort=new AbortController();
    async function load(){
      const [prefs,result]=await Promise.all([
        preferences(owner,abort.signal),
        supabase.from("conversation_memories").select("*").eq("user_id",owner)
          .order("source_day",{ascending:false}).order("created_at",{ascending:false}).abortSignal(abort.signal)
      ]);
      if(abort.signal.aborted)return;
      if(result.error)throw result.error;
      setEnabled(!!prefs?.memory_enabled);
      setRows(result.data);
      setStatus("");
    }
    load().catch(()=>{if(!abort.signal.aborted)setStatus("Please try again.");});
    return ()=>abort.abort();
  },[owner,version]);
  async function forget(row){
    if(busy || !window.confirm(row ? t("Forget")+" · "+row.note+"?" : t("Delete all conversation memories?")))return;
    setBusy(true);
    try{
      let query=supabase.from("conversation_memories").delete().eq("user_id",owner);
      if(row)query=query.eq("id",row.id).eq("revision",row.revision);
      const {data,error}=await query.select("id");
      if(error || (row && data.length!==1))throw Error();
      setRows(old=>row ? old.filter(item=>item.id!==row.id) : []);
      notify("memory-change");
    }catch{setStatus("Please try again.");}
    finally{setBusy(false);}
  }
  const visible=rows.filter(row=>[row.note,t(categories[row.category]),row.source_day].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return <MainLayout title="Conversation memories">
    <PageHeader/>
    <main className="memory-ui memory-list">
      <Link to="/profile">← {t("My farm")} · {t("My memories")}</Link>
      <h1>{t("Conversation memories")}</h1>
      <p>{t("Only save facts you want Samarth to remember. Deleting history does not delete these facts.")}</p>
      {status && <p role="status">{t(status)}</p>}
      {!status && !enabled && <Link to="/profile">{t("Use saved facts in new conversations")} →</Link>}
      <label>{t("Search memories")} · {visible.length}
        <input type="search" value={search} onChange={e=>setSearch(e.target.value)}/>
      </label>
      {enabled && <button onClick={()=>setEdit({user_id:owner,note:"",category:"crop",source_day:farmDay()})}>{t("Add a fact")}</button>}
      {!!rows.length && <button disabled={busy} onClick={()=>forget(null)}>{t("Delete all conversation memories?")}</button>}
      {visible.map(row=><article key={row.id}>
        <strong>{t(categories[row.category])} · {row.source_day}</strong>
        <p>{row.note}</p>
        {row.expires_on && <p>{t(row.expires_on<=farmDay()?"Expired":"Expires on (optional)")} · {row.expires_on}</p>}
        {enabled && <button disabled={busy} onClick={()=>setEdit(row)}>{t("Edit")}</button>}
        <button disabled={busy} onClick={()=>forget(row)}>{t("Forget")}</button>
      </article>)}
      {edit && <MemoryEditor row={edit} close={()=>setEdit(null)}/>}
    </main>
  </MainLayout>;
}
