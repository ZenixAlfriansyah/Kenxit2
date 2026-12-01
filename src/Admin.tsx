import {useEffect,useState,FormEvent} from 'react'
import {useNavigate} from 'react-router-dom'
import {sb,rp,slug} from './lib'
export function AdminLogin(){const nav=useNavigate(),[e,setE]=useState(''),[p,setP]=useState(''),[err,setErr]=useState('')
  const go=async(ev:FormEvent)=>{ev.preventDefault();const {data,error}=await sb.auth.signInWithPassword({email:e,password:p});if(error)return setErr('Login gagal')
    const {data:pr}=await sb.from('profiles').select('role').eq('id',data.user.id).single();if(pr?.role!=='admin'){await sb.auth.signOut();return setErr('Akun ini bukan admin')}nav('/admin/dashboard')}
  return <form className="wrap" style={{paddingTop:60}} onSubmit={go}><h1 style={{marginBottom:20}}>Admin</h1><input className="in" type="email" placeholder="Email" onChange={x=>setE(x.target.value)}/><input className="in" type="password" placeholder="Password" onChange={x=>setP(x.target.value)}/>{err&&<p className="err">{err}</p>}<button className="btn p" style={{width:'100%'}}>Masuk</button></form>}
const TABS=['Overview','Katalog','Kategori','Pesanan','Pengguna','Website']
export function Admin(){const [t,setT]=useState('Overview'),nav=useNavigate()
  return <div className="wrap wide" style={{paddingTop:16}}><div style={{display:'flex',justifyContent:'space-between'}}><h1>Admin</h1><button className="btn s" onClick={()=>nav('/')}>Ke situs</button></div>
    <div className="chips">{TABS.map(x=><button key={x} className={'chip'+(t===x?' on':'')} onClick={()=>setT(x)}>{x}</button>)}</div>
    {t==='Overview'&&<Overview/>}{t==='Katalog'&&<Catalog/>}{t==='Kategori'&&<Cats/>}{t==='Pesanan'&&<Orders/>}{t==='Pengguna'&&<Users/>}{t==='Website'&&<Site/>}</div>}
function Overview(){const [s,setS]=useState<any>({})
  useEffect(()=>{(async()=>{const [a,b,c,d]=await Promise.all([sb.from('products').select('*',{count:'exact',head:true}),sb.from('product_variants').select('price'),sb.from('orders').select('*',{count:'exact',head:true}).eq('status','done'),sb.from('profiles').select('*',{count:'exact',head:true})])
    setS({p:a.count,v:b.data?.length,sold:c.count,val:(b.data||[]).reduce((n,x)=>n+Number(x.price),0),u:d.count})})()},[])
  return <div className="grid">{[['Total Produk',s.p],['Total Varian',s.v],['Total Terjual',s.sold],['Total Nilai Varian','Rp'+rp(s.val||0)]].map(([k,v])=><div className="card" key={k as string}><p className="mu">{k}</p><h2 style={{color:'var(--am)'}}>{v??'…'}</h2></div>)}</div>}
function Cats(){const [l,setL]=useState<any[]>([]),[n,setN]=useState('');const load=()=>sb.from('categories').select('*').order('display_order').then(r=>setL(r.data||[]));useEffect(()=>{load()},[])
  const up=async(id:string,v:any)=>{await sb.from('categories').update({...v,updated_at:new Date().toISOString()}).eq('id',id);load()}
  const add=async()=>{if(!n.trim())return;await sb.from('categories').insert({name:n,slug:slug(n),display_order:l.length+1});setN('');load()}
  const mv=async(i:number,d:number)=>{const a=l[i],b=l[i+d];if(!b)return;await up(a.id,{display_order:b.display_order});await up(b.id,{display_order:a.display_order})}
  return <div><div style={{display:'flex',gap:8,marginBottom:14}}><input className="in" style={{margin:0}} placeholder="Nama kategori" value={n} onChange={e=>setN(e.target.value)}/><button className="btn p" onClick={add}>Tambah</button></div>
    {l.map((c,i)=><div className="card" key={c.id} style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><input className="in" style={{margin:0,flex:1,minWidth:140}} defaultValue={c.name} onBlur={e=>e.target.value!==c.name&&up(c.id,{name:e.target.value})}/>
      <button className="btn s" onClick={()=>mv(i,-1)}>↑</button><button className="btn s" onClick={()=>mv(i,1)}>↓</button><button className="btn s" onClick={()=>up(c.id,{status:c.status==='active'?'inactive':'active'})}>{c.status==='active'?'Nonaktifkan':'Aktifkan'}</button>
      <button className="btn d s" onClick={async()=>{if(confirm('Hapus kategori?')){await sb.from('categories').delete().eq('id',c.id);load()}}}>Hapus</button></div>)}</div>}
function Catalog(){const [l,setL]=useState<any[]>([]),[cats,setC]=useState<any[]>([]),[f,setF]=useState<any>(null),[ge,setGe]=useState('')
  const load=()=>sb.from('products').select('*,product_variants(*)').order('created_at',{ascending:false}).then(r=>setL(r.data||[]))
  useEffect(()=>{load();sb.from('categories').select('id,name').then(r=>setC(r.data||[]))},[])
  const save=async()=>{if(!f.name)return;const {id,product_variants,...rest}=f
    const gal=(rest.gallery_images||[]).map((x:string)=>x.trim()).filter(Boolean).slice(0,4)
    if(gal.some((u:string)=>!/^https:\/\//i.test(u))){setGe('Link gambar galeri harus diawali https://');return}
    setGe('');rest.gallery_images=gal;let pid=id
    const w=(pl:any)=>id?sb.from('products').update({...pl,updated_at:new Date().toISOString()}).eq('id',id).select('id'):sb.from('products').insert({...pl,slug:slug(f.name)}).select('id').single()
    let r:any=await w(rest);if(r.error&&/gallery_images/.test(r.error.message)){const {gallery_images,...r2}=rest;r=await w(r2)}
    if(r.error){setGe(r.error.message);return}
    if(!id)pid=r.data?.id
    await sb.from('product_variants').delete().eq('product_id',pid)
    const vs=(product_variants||[]).filter((v:any)=>v.duration&&v.price!=='').map((v:any)=>({product_id:pid,duration:v.duration,price:Number(v.price)}));if(vs.length)await sb.from('product_variants').insert(vs);setF(null);load()}
  const set=(k:string,v:any)=>setF({...f,[k]:v}),vs=f?.product_variants||[]
  if(f)return <div className="card"><input className="in" placeholder="Nama produk" value={f.name||''} onChange={e=>set('name',e.target.value)}/><input className="in" placeholder="URL foto" value={f.image_url||''} onChange={e=>set('image_url',e.target.value)}/>
    <h3 style={{margin:'6px 0 8px'}}>Galeri produk <span className="mu" style={{fontSize:13}}>(maks. 4 gambar tambahan, link https)</span></h3>
    <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:10,marginBottom:8}}>{[0,1,2,3].map(i=>{const u=(f.gallery_images||[])[i]||'';const upd=(v:string)=>{const g=[...(f.gallery_images||[])];while(g.length<4)g.push('');g[i]=v;set('gallery_images',g)};return <div key={i}><div style={{aspectRatio:'3/2',borderRadius:10,background:'var(--chip)',overflow:'hidden',marginBottom:6}}>{u&&<img key={u} src={u} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>{e.currentTarget.style.display='none'}}/>}</div>
      <input className="in" style={{marginBottom:6}} placeholder={`Gambar galeri ${i+1}`} value={u} onChange={e=>upd(e.target.value)}/>{u&&<button className="btn d s" onClick={()=>upd('')}>Hapus</button>}</div>})}</div>{ge&&<p className="err">{ge}</p>}
    <textarea className="in" rows={3} placeholder="Deskripsi" value={f.description||''} onChange={e=>set('description',e.target.value)}/>
    <select className="in" value={f.category_id||''} onChange={e=>set('category_id',e.target.value||null)}><option value="">Tanpa kategori</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <select className="in" value={f.status} onChange={e=>set('status',e.target.value)}><option value="active">Aktif</option><option value="inactive">Nonaktif (Maintenance)</option></select>
    <h3 style={{marginBottom:8}}>Varian</h3>{vs.map((v:any,i:number)=><div key={i} style={{display:'flex',gap:8}}><input className="in" placeholder="Durasi" value={v.duration} onChange={e=>set('product_variants',vs.map((x:any,j:number)=>j===i?{...x,duration:e.target.value}:x))}/><input className="in" type="number" placeholder="Harga" value={v.price} onChange={e=>set('product_variants',vs.map((x:any,j:number)=>j===i?{...x,price:e.target.value}:x))}/><button className="btn d s" style={{height:48}} onClick={()=>set('product_variants',vs.filter((_:any,j:number)=>j!==i))}>×</button></div>)}
    <button className="btn s" onClick={()=>set('product_variants',[...vs,{duration:'',price:''}])}>+ Varian</button><div style={{display:'flex',gap:8,marginTop:16}}><button className="btn p" onClick={save}>Simpan</button><button className="btn" onClick={()=>setF(null)}>Batal</button></div></div>
  return <div><button className="btn p" style={{marginBottom:14}} onClick={()=>setF({name:'',status:'active',product_variants:[]})}>+ Tambah katalog</button>
    {l.map(p=><div className="card" key={p.id} style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'center'}}><div><b>{p.name}</b><p className="mu">{p.status==='active'?'Aktif':'MAINTENANCE'} · {p.product_variants.length} varian</p></div>
      <div style={{display:'flex',gap:6}}><button className="btn s" onClick={()=>setF(p)}>Edit</button><button className="btn d s" onClick={async()=>{if(confirm('Hapus katalog?')){await sb.from('products').delete().eq('id',p.id);load()}}}>Hapus</button></div></div>)}</div>}
function Orders(){const [l,setL]=useState<any[]>([]);const load=()=>sb.from('orders').select('*,profiles:user_id(username)').order('created_at',{ascending:false}).limit(100).then(r=>setL(r.data||[]));useEffect(()=>{load()},[])
  return <div style={{overflowX:'auto'}}><table className="tb"><thead><tr><th>ID</th><th>User</th><th>Produk</th><th>Kategori</th><th>Varian</th><th>Harga</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>
    {l.map(o=><tr key={o.id}><td>{o.id.slice(0,8)}</td><td>{o.profiles?.username}</td><td>{o.product_name}</td><td>{o.category_name}</td><td>{o.duration}</td><td>Rp{rp(o.price)}</td><td>{new Date(o.created_at).toLocaleDateString('id-ID')}</td>
    <td><select className="in" style={{margin:0,padding:6}} value={o.status} onChange={async e=>{await sb.from('orders').update({status:e.target.value,updated_at:new Date().toISOString()}).eq('id',o.id);load()}}><option value="pending">Menunggu Konfirmasi</option><option value="processing">Diproses</option><option value="done">Selesai</option><option value="cancelled">Dibatalkan</option></select></td></tr>)}</tbody></table></div>}
function Users(){const [l,setL]=useState<any[]>([]);const load=()=>sb.from('profiles').select('*').order('created_at',{ascending:false}).then(r=>setL(r.data||[]));useEffect(()=>{load()},[])
  return <div style={{overflowX:'auto'}}><table className="tb"><thead><tr><th>Username</th><th>Email</th><th>Daftar</th><th>Status</th></tr></thead><tbody>{l.map(u=><tr key={u.id}><td>{u.username}{u.role==='admin'&&' ★'}</td><td>{u.email}</td><td>{new Date(u.created_at).toLocaleDateString('id-ID')}</td>
    <td>{u.role==='admin'?'admin':<button className={'btn s'+(u.status==='active'?'':' d')} onClick={async()=>{await sb.from('profiles').update({status:u.status==='active'?'suspended':'active'}).eq('id',u.id);load()}}>{u.status==='active'?'Aktif':'Ditangguhkan'}</button>}</td></tr>)}</tbody></table></div>}
const KEYS=[['site_name','Nama website'],['logo_url','URL logo'],['banner_title','Judul banner'],['banner_text','Teks banner'],['footer','Footer'],['whatsapp_url','URL WhatsApp komunitas'],['telegram_url','URL Telegram'],['order_number','Nomor WhatsApp pemesanan (628…)'],['per_page','Katalog per halaman']]
function Site(){const [s,setS]=useState<Record<string,string>>({}),[ok,setOk]=useState(false)
  useEffect(()=>{sb.from('website_settings').select('*').then(r=>{const o:any={};r.data?.forEach(x=>o[x.setting_key]=x.setting_value||'');setS(o)})},[])
  const save=async()=>{await sb.from('website_settings').upsert(KEYS.map(([k])=>({setting_key:k,setting_value:s[k]||'',updated_at:new Date().toISOString()})),{onConflict:'setting_key'});setOk(true)}
  return <div className="card">{KEYS.map(([k,l])=><div key={k}><p className="mu" style={{fontSize:13,marginBottom:4}}>{l}</p><input className="in" value={s[k]||''} onChange={e=>setS({...s,[k]:e.target.value})}/></div>)}<button className="btn p" onClick={save}>Simpan</button>{ok&&<span className="mu"> Tersimpan</span>}</div>}
