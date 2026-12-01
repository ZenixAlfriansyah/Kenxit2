import {useEffect,useState} from 'react'
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom'
import {sb,rp,useAuth} from './lib'
type V={id:string;duration:string;price:number}
type Pr={id:string;name:string;slug:string;image_url:string|null;description:string|null;status:string;category_id:string|null;categories:{name:string}|null;product_variants:V[];gallery_images?:string[]|null}
const SEL='id,name,slug,image_url,description,status,category_id,categories(name),product_variants(id,duration,price)'
const bySort=(v:V[])=>[...v].sort((a,b)=>a.price-b.price)
function Card({p,i}:{p:Pr;i:number}){const v=bySort(p.product_variants),off=p.status!=='active'
  const body=<><div className="k-im">{p.image_url&&<img src={p.image_url} alt={p.name} loading="lazy"/>}{off&&<div className="k-mt">MAINTENANCE</div>}</div>
    <div className="k-bd"><div className="k-row"><h3>{p.name}</h3><span className="k-pr">{v.length?`Rp${rp(v[0].price)}`:'—'}</span></div>
    <p className="k-sub">{p.categories?.name||'Produk digital'}{v.length>1?` · ${v.length} varian`:''}</p>{!off&&<span className="k-ghost">Lihat detail</span>}</div></>
  return off?<div className="k-card" style={{'--i':i} as any}>{body}</div>:<Link className="k-card" style={{'--i':i} as any} to={`/produk/${p.slug}`}>{body}</Link>}
const Skel=()=><div className="k-grid" aria-busy="true">{Array.from({length:6}).map((_,i)=><div key={i} className="k-sk"/>)}</div>
export function Home(){const {settings:s}=useAuth(),[cats,setC]=useState<any[]>([]),[cat,setCat]=useState('all'),[list,setL]=useState<Pr[]|null>(null),[page,setPg]=useState(0)
  const per=Number(s.per_page)||12
  useEffect(()=>{sb.from('categories').select('*').eq('status','active').order('display_order').then(r=>setC(r.data||[]))},[])
  useEffect(()=>{setL(null);let q=sb.from('products').select(SEL).order('created_at',{ascending:false}).range(page*per,page*per+per-1);if(cat!=='all')q=q.eq('category_id',cat);q.then(r=>setL((r.data as any)||[]))},[cat,page,per])
  const go=()=>document.getElementById('katalog')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
  return <><section className="k-hero"><div className="k-in"><h1>{s.banner_title||'Katalog Produk Digital'}</h1><p>{s.banner_text}</p><button className="k-buy k-auto" onClick={go}>Lihat katalog</button></div></section>
    <section className="k-in" id="katalog"><div className="k-sh"><h2>Katalog</h2></div>
    <div className="k-tabs"><button className={'k-tab'+(cat==='all'?' on':'')} onClick={()=>{setCat('all');setPg(0)}}>Semua</button>{cats.map(c=><button key={c.id} className={'k-tab'+(cat===c.id?' on':'')} onClick={()=>{setCat(c.id);setPg(0)}}>{c.name}</button>)}</div>
    {!list?<Skel/>:list.length?<div className="k-grid">{list.map((p,i)=><Card key={p.id} p={p} i={i}/>)}</div>:<p className="k-empty">Belum ada produk di kategori ini.</p>}
    <div className="k-pg"><button className="k-btn2" disabled={!page} onClick={()=>setPg(page-1)}>Sebelumnya</button><button className="k-btn2" disabled={!!list&&list.length<per} onClick={()=>setPg(page+1)}>Berikutnya</button></div></section></>}
export function Products(){const [sp]=useSearchParams(),[q,setQ]=useState(sp.get('q')||''),[list,setL]=useState<Pr[]|null>(null)
  useEffect(()=>setQ(sp.get('q')||''),[sp])
  useEffect(()=>{const t=setTimeout(()=>{let r=sb.from('products').select(SEL).order('created_at',{ascending:false}).limit(50);if(q.trim())r=r.ilike('name',`%${q.trim().replace(/[%,]/g,'')}%`);r.then(x=>setL((x.data as any)||[]))},250);return()=>clearTimeout(t)},[q])
  return <div className="k-in"><div className="k-sh" style={{marginTop:36}}><h2>Produk</h2></div><input className="k-search" placeholder="Cari produk…" aria-label="Cari produk" value={q} onChange={e=>setQ(e.target.value)}/>
    {!list?<Skel/>:list.length?<div className="k-grid">{list.map((p,i)=><Card key={p.id} p={p} i={i}/>)}</div>:<p className="k-empty">Produk tidak ditemukan. Coba kata kunci lain.</p>}</div>}
export function Detail(){const {slug}=useParams(),nav=useNavigate(),{session}=useAuth(),[p,setP]=useState<Pr|null|undefined>(),[sel,setSel]=useState(''),[fav,setFav]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[rel,setRel]=useState<Pr[]>([]),[gi,setGi]=useState(0),[tab,setTab]=useState('info'),[lb,setLb]=useState(false)
  useEffect(()=>{setGi(0);setTab('info');(async()=>{let r:any=await sb.from('products').select(SEL+',gallery_images').eq('slug',slug!).maybeSingle();if(r.error)r=await sb.from('products').select(SEL).eq('slug',slug!).maybeSingle();setP(r.data as any);setSel('');if(r.data){document.title=r.data.name+' — KENXIT STORE'}})()},[slug])
  useEffect(()=>{if(!lb)return;const f=(e:KeyboardEvent)=>e.key==='Escape'&&setLb(false);addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[lb])
  useEffect(()=>{if(session&&p)sb.from('favorites').select('id').eq('product_id',p.id).maybeSingle().then(r=>setFav(!!r.data))},[session,p])
  useEffect(()=>{if(p?.category_id)sb.from('products').select(SEL).eq('status','active').eq('category_id',p.category_id).neq('id',p.id).limit(3).then(r=>setRel((r.data as any)||[]))},[p])
  if(p===undefined)return <div className="k-in k-empty">Memuat…</div>
  if(!p||p.status!=='active')return <div className="k-in k-empty"><h2>Produk tidak tersedia</h2><Link to="/produk" style={{color:'var(--k-ach)'}}>Lihat produk lain</Link></div>
  const toggle=async()=>{if(!session)return nav('/login',{state:{from:`/produk/${slug}`}});fav?await sb.from('favorites').delete().eq('product_id',p.id):await sb.from('favorites').insert({user_id:session.user.id,product_id:p.id});setFav(!fav)}
  const orderWA=async()=>{setErr('');if(!session)return nav('/login',{state:{from:`/produk/${slug}`}});if(!sel)return setErr('Pilih varian terlebih dahulu');setBusy(true)
    const r=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${session.access_token}`},body:JSON.stringify({variant_id:sel})});const d:any=await r.json();setBusy(false)
    r.ok?window.open(d.url,'_blank','noopener'):setErr(d.error||'Gagal memproses pesanan')}
  const vs=bySort(p.product_variants),cur=vs.find(v=>v.id===sel)
  const imgs=[p.image_url,...(p.gallery_images||[])].filter((x):x is string=>!!x).slice(0,5)
  const short=(p.description||'').split(/\n+/)[0].slice(0,170)
  const TABS=[['info','Informasi Produk'],['desc','Deskripsi'],['faq','FAQ']]
  return <div className="k-in"><nav className="k-bc" aria-label="Breadcrumb"><Link to="/" aria-label="Beranda"><svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V21H3z"/></svg></Link>/<Link to="/produk">Katalog</Link>{p.categories?.name&&<>/<span>{p.categories.name}</span></>}/<b>{p.name}</b></nav>
    <div className="k-pd"><div><button className="k-gal" onClick={()=>setLb(true)} aria-label="Perbesar gambar">{imgs[gi]&&<img key={imgs[gi]} src={imgs[gi]} alt={p.name}/>}</button>
      {imgs.length>1&&<div className="k-th">{imgs.map((u,i)=><button key={u+i} className={'k-t'+(gi===i?' on':'')} onClick={()=>setGi(i)} aria-label={`Gambar ${i+1}`}><img src={u} alt="" loading="lazy" onError={e=>{e.currentTarget.parentElement!.style.display='none'}}/></button>)}</div>}</div>
    <div className="k-info">{p.categories?.name&&<span className="k-pill">{p.categories.name}</span>}<h1>{p.name}</h1>{short&&<p className="k-desc">{short}</p>}
      <div className="k-price">{cur?`Rp${rp(cur.price)}`:vs.length?`Mulai Rp${rp(vs[0].price)}`:'—'}</div><p className="k-lbl">Pilih varian dan durasi:</p>
      <div className="k-vars" role="radiogroup" aria-label="Pilih durasi">{vs.map(v=><button key={v.id} role="radio" aria-checked={sel===v.id} className={'k-var'+(sel===v.id?' on':'')} onClick={()=>setSel(v.id)}>{v.duration}<small>Rp{rp(v.price)}</small></button>)}</div>
      <p className="k-note">{cur?`Dipilih: ${cur.duration}`:'Pilih durasi untuk melihat harga pesanan.'}</p>
      {err&&<p className="k-err">{err}</p>}
      <button className="k-buy" disabled={busy} onClick={orderWA}><svg viewBox="0 0 24 24"><path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z"/></svg>{busy?'Memproses…':'Beli Sekarang via WhatsApp'}</button>
      <div className="k-bar">Pesanan dikonfirmasi melalui WhatsApp</div>
      <button className={'k-fav'+(fav?' on':'')} onClick={toggle}>{fav?'Tersimpan di favorit':'Simpan ke favorit'}</button></div></div>
    <section className="k-tabs2"><div className="k-tb" role="tablist">{TABS.map(([k,n])=><button key={k} role="tab" aria-selected={tab===k} className={tab===k?'on':''} onClick={()=>setTab(k)}>{n}</button>)}</div>
      <div className="k-tp" role="tabpanel" key={tab}>
      {tab==='info'&&<><h3>Informasi Produk</h3><table className="k-tbl"><thead><tr><th>Durasi</th><th>Harga</th></tr></thead><tbody>{vs.map(v=><tr key={v.id} className={sel===v.id?'on':''} onClick={()=>setSel(v.id)}><td>{v.duration}</td><td>Rp{rp(v.price)}</td></tr>)}</tbody></table><dl className="k-dl"><dt>Kategori</dt><dd>{p.categories?.name||'-'}</dd><dt>Status</dt><dd>Aktif</dd></dl></>}
      {tab==='desc'&&<><h3>Tentang {p.name}</h3>{p.description?p.description.split(/\n+/).map((t,i)=><p key={i}>{t}</p>):<p>Belum ada deskripsi.</p>}</>}
      {tab==='faq'&&<><h3>FAQ</h3><p>Belum ada FAQ untuk produk ini.</p></>}</div></section>
    {rel.length>0&&<section className="k-sec"><h2>Produk terkait</h2><div className="k-grid">{rel.map((x,i)=><Card key={x.id} p={x} i={i}/>)}</div></section>}
    {lb&&imgs[gi]&&<div className="k-lb" role="dialog" aria-modal="true" aria-label="Gambar produk" onClick={()=>setLb(false)}><img src={imgs[gi]} alt={p.name}/></div>}</div>}
export function Favorites(){const [l,setL]=useState<Pr[]|null>(null)
  useEffect(()=>{sb.from('favorites').select(`products(${SEL})`).order('created_at',{ascending:false}).then(r=>setL((r.data||[]).map((x:any)=>x.products).filter(Boolean)))},[])
  return <div className="k-in"><div className="k-sh" style={{marginTop:36}}><h2>Favorit</h2></div>{!l?<Skel/>:l.length?<div className="k-grid" style={{marginTop:18}}>{l.map((p,i)=><Card key={p.id} p={p} i={i}/>)}</div>:<div className="k-box" style={{marginTop:18}}><h3>Belum ada favorit</h3><p style={{margin:'6px 0 14px'}}>Buka produk lalu pilih Simpan ke favorit.</p><Link className="k-ghost" to="/produk">Cari produk</Link></div>}</div>}
export function Community(){const {settings:s}=useAuth()
  return <div className="k-in k-pf"><div className="k-sh" style={{margin:'36px 0 18px'}}><h2>Komunitas</h2></div>
    <a className="k-com" href={s.whatsapp_url} target="_blank" rel="noopener"><img src="https://i.postimg.cc/nrsNdPbL/Whats-App-svg.webp" alt="WhatsApp"/><div><h2>WhatsApp</h2><p>Gabung grup dan dapatkan info terbaru.</p></div></a>
    <a className="k-com" href={s.telegram_url} target="_blank" rel="noopener"><img src="https://i.postimg.cc/v8gQ2Ptj/Telegram-logo-svg.webp" alt="Telegram"/><div><h2>Telegram</h2><p>Diskusi dan pengumuman channel.</p></div></a></div>}
export function Profile(){const {profile:p}=useAuth(),nav=useNavigate(),[o,setO]=useState<any[]>([]),[n,setN]=useState('')
  useEffect(()=>{sb.from('orders').select('*').order('created_at',{ascending:false}).limit(20).then(r=>setO(r.data||[]))},[])
  const L:any={pending:'Menunggu Konfirmasi',processing:'Diproses',done:'Selesai',cancelled:'Dibatalkan'}
  const save=async()=>{if(!/^[a-zA-Z0-9_]{3,20}$/.test(n))return;await sb.from('profiles').update({username:n}).eq('id',p!.id);location.reload()}
  return <div className="k-in k-pf" style={{marginTop:36}}><div className="k-box"><h2>{p?.username}</h2><p>{p?.email}</p>
    <div style={{display:'flex',gap:8,marginTop:12}}><input className="in" style={{margin:0}} placeholder="Ubah username" onChange={e=>setN(e.target.value)}/><button className="btn s" onClick={save}>Simpan</button></div></div>
    {p?.role==='admin'&&<Link className="k-buy" style={{marginBottom:14}} to="/admin/dashboard">Buka Admin Dashboard</Link>}
    <h3 style={{margin:'18px 0 10px',font:'500 1.5rem var(--k-serif)'}}>Riwayat pesanan</h3>{o.length?o.map(x=><div className="k-box" key={x.id}><b>{x.product_name}</b><p>{x.duration} · Rp{rp(x.price)} · {L[x.status]}</p></div>):<p className="k-empty" style={{padding:0}}>Belum ada pesanan.</p>}
    <button className="k-btn2" style={{width:'100%',marginTop:14}} onClick={async()=>{await sb.auth.signOut();nav('/')}}>Keluar</button></div>}
