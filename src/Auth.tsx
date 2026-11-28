import {useState,FormEvent} from 'react'
import {Link,useNavigate,useLocation} from 'react-router-dom'
import {Turnstile} from '@marsidev/react-turnstile'
import {sb} from './lib'
const SK=import.meta.env.VITE_TURNSTILE_SITE_KEY
const google=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}})
export function Login(){const nav=useNavigate(),loc:any=useLocation(),[e,setE]=useState(''),[p,setP]=useState(''),[err,setErr]=useState(''),[msg,setMsg]=useState('')
  const go=async(ev:FormEvent)=>{ev.preventDefault();setErr('');const {error}=await sb.auth.signInWithPassword({email:e,password:p});error?setErr('Email atau password salah'):nav(loc.state?.from||'/')}
  const reset=async()=>{if(!e)return setErr('Isi email dulu');await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+'/login'});setMsg('Link reset dikirim ke email Anda')}
  return <form className="wrap" style={{paddingTop:60}} onSubmit={go}><h1 style={{marginBottom:20}}>Masuk</h1>
    <input className="in" type="email" placeholder="Email" value={e} onChange={x=>setE(x.target.value)} required/>
    <input className="in" type="password" placeholder="Password" value={p} onChange={x=>setP(x.target.value)} required/>
    {err&&<p className="err">{err}</p>}{msg&&<p className="mu">{msg}</p>}
    <button className="btn p" style={{width:'100%'}}>Masuk</button>
    <button type="button" className="btn" style={{width:'100%',marginTop:10}} onClick={google}>Masuk dengan Google</button>
    <p className="mu" style={{marginTop:16}}><a href="#" onClick={x=>{x.preventDefault();reset()}}>Lupa password?</a> · <Link to="/register" style={{color:'var(--am)'}}>Buat akun</Link></p></form>}
export function Register(){const nav=useNavigate(),[f,setF]=useState({email:'',username:'',password:'',c:''}),[tok,setTok]=useState(''),[err,setErr]=useState(''),[ok,setOk]=useState(false)
  const go=async(ev:FormEvent)=>{ev.preventDefault();setErr('')
    if(!/^[a-zA-Z0-9_]{3,20}$/.test(f.username))return setErr('Username 3–20 karakter (huruf, angka, _)')
    if(f.password.length<8)return setErr('Password minimal 8 karakter');if(f.password!==f.c)return setErr('Konfirmasi password tidak sama')
    if(!tok)return setErr('Selesaikan verifikasi CAPTCHA')
    const {data,error}=await sb.auth.signUp({email:f.email,password:f.password,options:{captchaToken:tok,data:{username:f.username},emailRedirectTo:location.origin+'/login'}})
    if(error)return setErr(error.message);data.session?nav('/'):setOk(true)}
  const s=(k:string)=>(x:any)=>setF({...f,[k]:x.target.value})
  if(ok)return <div className="wrap" style={{paddingTop:60}}><h1>Cek email Anda</h1><p className="mu">Klik link konfirmasi, lalu <Link to="/login" style={{color:'var(--am)'}}>masuk</Link>.</p></div>
  return <form className="wrap" style={{paddingTop:40}} onSubmit={go}><h1 style={{marginBottom:20}}>Buat akun</h1>
    <input className="in" type="email" placeholder="Email" onChange={s('email')} required/><input className="in" placeholder="Username" onChange={s('username')} required/>
    <input className="in" type="password" placeholder="Password" onChange={s('password')} required/><input className="in" type="password" placeholder="Konfirmasi password" onChange={s('c')} required/>
    <Turnstile siteKey={SK} onSuccess={setTok} options={{theme:'dark'}}/>{err&&<p className="err">{err}</p>}
    <button className="btn p" style={{width:'100%',marginTop:12}}>Buat akun</button>
    <button type="button" className="btn" style={{width:'100%',marginTop:10}} onClick={google}>Daftar dengan Google</button>
    <p className="mu" style={{marginTop:16}}>Sudah punya akun? <Link to="/login" style={{color:'var(--am)'}}>Masuk</Link></p></form>}
