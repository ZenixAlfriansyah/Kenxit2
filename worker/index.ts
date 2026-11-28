interface Env{ASSETS:Fetcher;SUPABASE_URL:string;SUPABASE_ANON_KEY:string;SUPABASE_SERVICE_ROLE_KEY:string}
const J=(d:unknown,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}})
export default{async fetch(req:Request,env:Env){
  const u=new URL(req.url)
  if(u.pathname==='/api/order'&&req.method==='POST')return order(req,env)
  if(u.pathname.startsWith('/api/'))return J({error:'not_found'},404)
  return env.ASSETS.fetch(req)}}
const svc=(env:Env,path:string,init:RequestInit={})=>fetch(`${env.SUPABASE_URL}/rest/v1/${path}`,{...init,headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,'content-type':'application/json',prefer:'return=representation'}})
async function order(req:Request,env:Env){
  const token=(req.headers.get('authorization')||'').replace(/^Bearer /,'')
  if(!token)return J({error:'Login diperlukan'},401)
  const ur=await fetch(`${env.SUPABASE_URL}/auth/v1/user`,{headers:{apikey:env.SUPABASE_ANON_KEY,authorization:`Bearer ${token}`}})
  if(!ur.ok)return J({error:'Sesi tidak valid'},401)
  const user:any=await ur.json()
  let body:any;try{body=await req.json()}catch{return J({error:'Input salah'},400)}
  const vid=String(body?.variant_id||'')
  if(!/^[0-9a-f-]{36}$/i.test(vid))return J({error:'Varian wajib dipilih'},400)
  const [prof]:any=await(await svc(env,`profiles?id=eq.${user.id}&select=status`)).json()
  if(!prof||prof.status!=='active')return J({error:'Akun tidak aktif'},403)
  const [v]:any=await(await svc(env,`product_variants?id=eq.${vid}&select=id,duration,price,products(id,name,status,categories(name))`)).json()
  if(!v||v.products?.status!=='active')return J({error:'Produk tidak tersedia'},400)
  const game=v.products.categories?.name||'-'
  const ins=await fetch(`${env.SUPABASE_URL}/rest/v1/orders`,{method:'POST',headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,'content-type':'application/json'},body:JSON.stringify({user_id:user.id,product_id:v.products.id,variant_id:v.id,product_name:v.products.name,category_name:game,duration:v.duration,price:v.price})})
  if(!ins.ok)return J({error:'Gagal menyimpan pesanan'},500)
  const [s]:any=await(await svc(env,'website_settings?setting_key=eq.order_number&select=setting_value')).json()
  const num=(s?.setting_value||'6285701863281').replace(/\D/g,'')
  const msg=`✦ ORDER REQUEST — KENXIT\n\nSaya ingin melakukan pemesanan produk dengan detail berikut:\n\nPRODUCT : ${v.products.name}\n\nGAME : ${game}\n\nDURATION : ${v.duration}\n\nTOTAL PRICE : Rp${Number(v.price).toLocaleString('id-ID')}\n\nMohon konfirmasi ketersediaan produk dan proses pemesanan.\n\n— KENXIT STORE`
  return J({url:`https://wa.me/${num}?text=${encodeURIComponent(msg)}`})}
