import {Routes,Route,Navigate,Link,NavLink,Outlet,useLocation} from 'react-router-dom'
import {useAuth} from './lib'
import {Home,Products,Detail,Favorites,Community,Profile} from './pages'
import {Login,Register} from './Auth'
import {AdminLogin,Admin} from './Admin'
const Guard=({admin}:{admin?:boolean})=>{const {session,profile,loading}=useAuth();const l=useLocation()
  if(loading)return <div className="wrap mu" style={{paddingTop:40}}>Memuat…</div>
  if(!session)return <Navigate to={admin?'/admin/login':'/login'} state={{from:l.pathname}} replace/>
  if(admin&&profile?.role!=='admin')return <Navigate to="/" replace/>
  return <Outlet/>}
function Layout(){const {session,profile,settings}=useAuth()
  const T=[['/','Home','▦'],['/produk','Produk','▤'],['/favorit','Favorit','♡'],['/komunitas','Komunitas','☰'],['/profil','Profil','◉']]
  return <><header className="hdr"><div><Link to="/" className="logo">{settings.logo_url?<img src={settings.logo_url} height={32}/>:<b>K</b>} {settings.site_name||'KENXIT STORE'}</Link>
    <Link to="/produk" aria-label="Cari">⌕</Link>
    <Link to={session?'/profil':'/login'} className="av" style={profile?.avatar_url?{backgroundImage:`url(${profile.avatar_url})`}:{}}>{!profile?.avatar_url&&(profile?.username?.[0]?.toUpperCase()||'?')}</Link></div></header>
    <Outlet/><footer className="wrap mu" style={{textAlign:'center',paddingBottom:130,fontSize:13}}>{settings.footer}</footer>
    <nav className="nav">{T.map(([p,n,i])=><NavLink key={p} to={p} end={p==='/'} className={({isActive})=>isActive?'on':''}><span>{i}</span>{n}</NavLink>)}</nav></>}
export default function App(){return <Routes>
  <Route element={<Layout/>}><Route path="/" element={<Home/>}/><Route path="/produk" element={<Products/>}/><Route path="/produk/:slug" element={<Detail/>}/><Route path="/komunitas" element={<Community/>}/>
    <Route element={<Guard/>}><Route path="/favorit" element={<Favorites/>}/><Route path="/profil" element={<Profile/>}/></Route></Route>
  <Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/admin/login" element={<AdminLogin/>}/>
  <Route element={<Guard admin/>}><Route path="/admin/dashboard" element={<Admin/>}/></Route><Route path="*" element={<Navigate to="/"/>}/></Routes>}
