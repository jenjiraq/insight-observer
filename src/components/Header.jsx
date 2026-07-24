import { Heart } from 'lucide-react'
import './Header.css'

function Header() {
  return (
    <header className="app-header">
      <div className="app-header__bow" aria-hidden="true" />
      <div className="app-header__badge">
        <Heart className="app-header__heart" size={18} fill="currentColor" />
        <span>Hello Kitty Mode</span>
      </div>
      <h1 className="app-header__title">Insight Observer</h1>
      <p className="app-header__subtitle">AI-Assisted Video Reaction Analysis</p>
      <div className="app-header__sparkles" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </header>
  )
}

export default Header
