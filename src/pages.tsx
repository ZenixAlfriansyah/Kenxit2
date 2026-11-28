import {useEffect,useState} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {sb,rp,useAuth} from './lib'
type V={id:string;duration:string;price:number}
type Pr={id:string;name:string;slug:string;image_url:string|null;description:string|null;status:string;category_id:string|null;categories:{name:string}|null;product_variants:V[]}
const SEL='id,name,slug,image_url,description,status,category_id,categories(name),product_variants(id,duration,price)'
const bySort=(v:V[])=>[...v].sort((a,b)=>a.price-b.price)
function Card({p,i}:{p:Pr;i:number}){const v=bySort(p.product_variants),off=p.status!=='active'
  const inner=<><div className="im" style={{backgroundImage:`url(${p.image_url})`}}>{off&&<div className="mt">MAINTENANCE</div>}</div><h3>{p.name}</h3>
    <p>{v.slice(0,2).map(x=><span key={x.id}><b>Rp{rp(x.price)}</b> </span>)}{v.length>2&&<span>+{v.length-2}</span>}</p></>
  return off?<div className="pc" style={{'--i':i} as any}>{inner}</div>:<Link className="pc" style={{'--i':i} as any} to={`/produk/${p.slug}`}>{inner}</Link>}
const Skel=()=><div className="grid">{Array.from({length:8}).map((_,i)=><div key={i} className="sk"/>)}</div>
export function Home(){const {settings:s}=useAuth(),[cats,setC]=useState<any[]>([]),[cat,setCat]=useState('all'),[list,setL]=useState<Pr[]|null>(null),[page,setPg]=useState(0)
  const per=Number(s.per_page)||12
  useEffect(()=>{sb.from('categories').select('*').eq('status','active').order('display_order').then(r=>setC(r.data||[]))},[])
  useEffect(()=>{setL(null);let q=sb.from('products').select(SEL).order('created_at',{ascending:false}).range(page*per,page*per+per-1);if(cat!=='all')q=q.eq('category_id',cat);q.then(r=>setL((r.data as any)||[]))},[cat,page,per])
  return <div className="wrap wide">
    <div className="ban"><h2>{s.banner_title}</h2><p>{s.banner_text}</p></div>
    <div className="chips"><button className={'chip'+(cat==='all'?' on':'')} onClick={()=>{setCat('all');setPg(0)}}>Semua</button>{cats.map(c=><button key={c.id} className={'chip'+(cat===c.id?' on':'')} onClick={()=>{setCat(c.id);setPg(0)}}>{c.name}</button>)}</div>
    {!list?<Skel/>:list.length?<div className="grid">{list.map((p,i)=><Card key={p.id} p={p} i={i}/>)}</div>:<p className="mu">Belum ada produk di kategori ini.</p>}
    <div className="pg"><button className="btn s" disabled={!page} onClick={()=>setPg(page-1)}>Sebelumnya</button><button className="btn s" disabled={!!list&&list.length<per} onClick={()=>setPg(page+1)}>Berikutnya</button></div></div>}
export function Products(){const [q,setQ]=useState(''),[list,setL]=useState<Pr[]|null>(null)
  useEffect(()=>{const t=setTimeout(()=>{let r=sb.from('products').select(SEL).order('created_at',{ascending:false}).limit(50);if(q.trim())r=r.ilike('name',`%${q.trim().replace(/[%,]/g,'')}%`);r.then(x=>setL((x.data as any)||[]))},250);return()=>clearTimeout(t)},[q])
  return <div className="wrap"><h1 style={{margin:'20px 0'}}>Daftar Produk</h1><input className="in" placeholder="Cari produk…" value={q} onChange={e=>setQ(e.target.value)}/>
    {!list?<Skel/>:list.length?list.map(p=>{const v=bySort(p.product_variants),off=p.status!=='active';const body=<><div className="im" style={{backgroundImage:`url(${p.image_url})`}}>{off&&<div className="mt" style={{fontSize:11}}>MAINTENANCE</div>}</div>
      <div><h3>{p.name}</h3><p className="mu">{p.categories?.name} · {off?'Maintenance':'Aktif'}</p><p style={{color:'var(--am)',margin:'6px 0'}}>{v.length?`Mulai Rp${rp(v[0].price)} · ${v.length} varian`:'Belum ada varian'}</p><p className="mu" style={{fontSize:14}}>{(p.description||'').slice(0,80)}</p></div></>
      return off?<div key={p.id} className="row">{body}</div>:<Link key={p.id} to={`/produk/${p.slug}`} className="row">{body}</Link>}):<p className="mu">Produk tidak ditemukan.</p>}</div>}
export function Detail(){const {slug}=useParams(),nav=useNavigate(),{session}=useAuth(),[p,setP]=useState<Pr|null|undefined>(),[sel,setSel]=useState(''),[fav,setFav]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{sb.from('products').select(SEL).eq('slug',slug!).maybeSingle().then(r=>{setP(r.data as any);if(r.data){document.title=r.data.name+' — KENXIT STORE'}})},[slug])
  useEffect(()=>{if(session&&p)sb.from('favorites').select('id').eq('product_id',p.id).maybeSingle().then(r=>setFav(!!r.data))},[session,p])
  if(p===undefined)return <div className="wrap mu" style={{paddingTop:30}}>Memuat…</div>
  if(!p||p.status!=='active')return <div className="wrap" style={{paddingTop:30}}><h2>Produk tidak tersedia</h2><Link to="/produk" style={{color:'var(--am)'}}>Lihat produk lain</Link></div>
  const toggle=async()=>{if(!session)return nav('/login',{state:{from:`/produk/${slug}`}});fav?await sb.from('favorites').delete().eq('product_id',p.id):await sb.from('favorites').insert({user_id:session.user.id,product_id:p.id});setFav(!fav)}
  const orderWA=async()=>{setErr('');if(!session)return nav('/login',{state:{from:`/produk/${slug}`}});if(!sel)return setErr('Pilih varian terlebih dahulu');setBusy(true)
    const r=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${session.access_token}`},body:JSON.stringify({variant_id:sel})});const d:any=await r.json();setBusy(false)
    r.ok?window.open(d.url,'_blank','noopener'):setErr(d.error||'Gagal memproses pesanan')}
  return <div className="wrap"><div style={{aspectRatio:'1',borderRadius:22,background:`var(--card) url(${p.image_url}) center/cover`,margin:'16px 0'}}/>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'start'}}><div><h1>{p.name}</h1><p className="mu">{p.categories?.name} · <span style={{color:'#4ade80'}}>Aktif</span></p></div><button className="btn" onClick={toggle} aria-label="Favorit" style={{color:fav?'var(--am)':undefined}}>{fav?'♥':'♡'}</button></div>
    <p className="mu" style={{margin:'14px 0',whiteSpace:'pre-line'}}>{p.description}</p><h3 style={{marginBottom:10}}>Pilih durasi</h3>
    {bySort(p.product_variants).map(v=><div key={v.id} className={'var'+(sel===v.id?' on':'')} onClick={()=>setSel(v.id)}><span>{v.duration}</span><b style={{color:'var(--am)'}}>Rp{rp(v.price)}</b></div>)}
    {err&&<p className="err">{err}</p>}<button className="btn p" style={{width:'100%'}} disabled={busy} onClick={orderWA}>{busy?'Memproses…':'Beli via WhatsApp'}</button></div>}
export function Favorites(){const [l,setL]=useState<Pr[]|null>(null)
  useEffect(()=>{sb.from('favorites').select(`products(${SEL})`).order('created_at',{ascending:false}).then(r=>setL((r.data||[]).map((x:any)=>x.products).filter(Boolean)))},[])
  return <div className="wrap wide"><h1 style={{margin:'20px 0'}}>Favorit</h1>{!l?<Skel/>:l.length?<div className="grid">{l.map((p,i)=><Card key={p.id} p={p} i={i}/>)}</div>:<div className="card"><h3>Belum ada favorit</h3><p className="mu" style={{margin:'6px 0 12px'}}>Tap ♡ pada produk untuk menyimpannya di sini.</p><Link className="btn p" to="/produk">Cari produk</Link></div>}</div>}
export function Community(){const {settings:s}=useAuth()
  return <div className="wrap"><h1 style={{margin:'20px 0'}}>Komunitas</h1>
    <a className="com" href={s.whatsapp_url} target="_blank" rel="noopener"><img src="https://i.postimg.cc/nrsNdPbL/Whats-App-svg.webp" alt="WhatsApp"/><div><h2>WhatsApp</h2><p className="mu">Gabung grup dan dapatkan info terbaru.</p></div></a>
    <a className="com" href={s.telegram_url} target="_blank" rel="noopener"><img src="https://i.postimg.cc/v8gQ2Ptj/Telegram-logo-svg.webp" alt="Telegram"/><div><h2>Telegram</h2><p className="mu">Diskusi dan pengumuman channel.</p></div></a></div>}
export function Profile(){const {profile:p}=useAuth(),nav=useNavigate(),[o,setO]=useState<any[]>([]),[n,setN]=useState('')
  useEffect(()=>{sb.from('orders').select('*').order('created_at',{ascending:false}).limit(20).then(r=>setO(r.data||[]))},[])
  const L:any={pending:'Menunggu Konfirmasi',processing:'Diproses',done:'Selesai',cancelled:'Dibatalkan'}
  const save=async()=>{if(!/^[a-zA-Z0-9_]{3,20}$/.test(n))return;await sb.from('profiles').update({username:n}).eq('id',p!.id);location.reload()}
  return <div className="wrap"><div className="card" style={{marginTop:20}}><h2>{p?.username}</h2><p className="mu">{p?.email}</p>
    <div style={{display:'flex',gap:8,marginTop:12}}><input className="in" style={{margin:0}} placeholder="Ubah username" onChange={e=>setN(e.target.value)}/><button className="btn s" onClick={save}>Simpan</button></div></div>
    {p?.role==='admin'&&<Link className="btn p" style={{display:'block',textAlign:'center',marginBottom:14}} to="/admin/dashboard">Buka Admin Dashboard</Link>}
    <h3 style={{margin:'10px 0'}}>Riwayat pesanan</h3>{o.length?o.map(x=><div className="card" key={x.id}><b>{x.product_name}</b><p className="mu">{x.duration} · Rp{rp(x.price)} · {L[x.status]}</p></div>):<p className="mu">Belum ada pesanan.</p>}
    <button className="btn d" style={{width:'100%',marginTop:14}} onClick={async()=>{await sb.auth.signOut();nav('/')}}>Keluar</button></div>}
