import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import {AuthProvider} from './lib'
import App from './App'
import './styles.css'
import './public.css'
createRoot(document.getElementById('root')!).render(<BrowserRouter><AuthProvider><App/></AuthProvider></BrowserRouter>)
