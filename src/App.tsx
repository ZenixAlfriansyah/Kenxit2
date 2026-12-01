import {Routes,Route,Navigate,Link,NavLink,Outlet,useLocation,useNavigate} from 'react-router-dom'
import {useAuth} from './lib'
import {Home,Products,Detail,Favorites,Community,Profile} from './pages'
import {Login,Register} from './Auth'
import {AdminLogin,Admin} from './Admin'
const Guard=({admin}:{admin?:boolean})=>{const {session,profile,loading}=useAuth();const l=useLocation()
  if(loading)return <div className="wrap mu" style={{paddingTop:40}}>Memuat…</div>
  if(!session)return <Navigate to={admin?'/admin/login':'/login'} state={{from:l.pathname}} replace/>
  if(admin&&profile?.role!=='admin')return <Navigate to="/" replace/>
  return <Outlet/>}
const IC:Record<string,JSX.Element>={'/':<path d="M3 10.5 12 3l9 7.5V21H3z"/>,'/produk':<><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>,'/favorit':<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>,'/komunitas':<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>,'/profil':<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>}
function Layout(){const {session,profile,settings}=useAuth()
  const nav=useNavigate(),T=[['/','Beranda'],['/produk','Katalog'],['/favorit','Favorit'],['/komunitas','Komunitas'],['/profil','Profil']]
  const name=settings.site_name||'KENXIT STORE',cls=({isActive}:{isActive:boolean})=>isActive?'on':''
  return <div className="k"><header className="k-hdr"><div className="k-in k-hi"><Link to="/" className="k-logo">{settings.logo_url?<img src={settings.logo_url} alt=""/>:<span className="k-mono">K</span>}<span>{name}</span></Link>
    <nav className="k-links" aria-label="Navigasi utama">{T.slice(0,4).map(([p,n])=><NavLink key={p} to={p} end={p==='/'} className={cls}>{n}</NavLink>)}</nav>
    <form className="k-sf" role="search" onSubmit={e=>{e.preventDefault();const q=String(new FormData(e.currentTarget).get('q')||'').trim();nav('/produk'+(q?`?q=${encodeURIComponent(q)}`:''))}}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input name="q" placeholder="Cari produk…" aria-label="Cari produk"/></form>
    <Link to="/produk" className="k-ib" aria-label="Cari produk"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></Link>
    <Link to={session?'/profil':'/login'} className="k-av" aria-label="Profil" style={profile?.avatar_url?{backgroundImage:`url(${profile.avatar_url})`}:{}}>{!profile?.avatar_url&&(profile?.username?.[0]?.toUpperCase()||'?')}</Link></div></header>
    <main><Outlet/></main>
    <footer className="k-ft"><div className="k-in k-fi"><div><div className="k-logo">{name}</div><p>{settings.footer}</p></div><div className="k-fl">{T.slice(0,4).map(([p,n])=><Link key={p} to={p}>{n}</Link>)}</div></div></footer>
    <nav className="k-nav" aria-label="Navigasi bawah">{T.map(([p,n])=><NavLink key={p} to={p} end={p==='/'} className={cls}><svg viewBox="0 0 24 24">{IC[p]}</svg>{n}</NavLink>)}</nav></div>}
export default function App(){return <Routes>
  <Route element={<Layout/>}><Route path="/" element={<Home/>}/><Route path="/produk" element={<Products/>}/><Route path="/produk/:slug" element={<Detail/>}/><Route path="/komunitas" element={<Community/>}/>
    <Route element={<Guard/>}><Route path="/favorit" element={<Favorites/>}/><Route path="/profil" element={<Profile/>}/></Route></Route>
  <Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/admin/login" element={<AdminLogin/>}/>
  <Route element={<Guard admin/>}><Route path="/admin/dashboard" element={<Admin/>}/></Route><Route path="*" element={<Navigate to="/"/>}/></Routes>}
