import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './Codigo2.jsx'
import './styles.css'

window.addEventListener('vite:preloadError', () => {
  if (!sessionStorage.getItem('ugc_chunk_reloaded')) {
    sessionStorage.setItem('ugc_chunk_reloaded', '1')
    window.location.reload()
  }
})

ReactDOM.createRoot(document.getElementById('root')).render(<App />)