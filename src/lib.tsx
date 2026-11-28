import {createContext,useContext,useEffect,useState,ReactNode} from 'react'
import {createClient,Session} from '@supabase/supabase-js'
export const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const rp=(n:number)=>Number(n).toLocaleString('id-ID')
export const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')+'-'+Math.random().toString(36).slice(2,6)
type P={id:string;username:string;email:string;avatar_url:string|null;role:string;status:string;created_at:string}
const Ctx=createContext<{session:Session|null;profile:P|null;loading:boolean;settings:Record<string,string>}>({session:null,profile:null,loading:true,settings:{}})
export const useAuth=()=>useContext(Ctx)
export function AuthProvider({children}:{children:ReactNode}){
  const [session,setS]=useState<Session|null>(null),[profile,setP]=useState<P|null>(null),[loading,setL]=useState(true),[settings,setSet]=useState<Record<string,string>>({})
  useEffect(()=>{
    sb.auth.getSession().then(({data})=>{setS(data.session);if(!data.session)setL(false)})
    const {data:l}=sb.auth.onAuthStateChange((_e,s)=>{setS(s);if(!s){setP(null);setL(false)}})
    sb.from('website_settings').select('setting_key,setting_value').then(({data})=>{const o:Record<string,string>={};data?.forEach(r=>o[r.setting_key]=r.setting_value||'');setSet(o);if(o.site_name)document.title=o.site_name+' — Katalog Produk Digital'})
    return()=>l.subscription.unsubscribe()},[])
  useEffect(()=>{if(!session)return;sb.from('profiles').select('*').eq('id',session.user.id).single().then(({data})=>{setP(data as P);setL(false)})},[session])
  return <Ctx.Provider value={{session,profile,loading,settings}}>{children}</Ctx.Provider>}
