'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, FlaskConical, LockKeyhole } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

const demoAccounts = [
  { label: 'Laboratory administrator', email: 'admin@labwise.com' },
  { label: 'Technician', email: 'tech@labwise.com' },
  { label: 'Academic staff', email: 'staff@labwise.com' },
]
const demoPassword = 'Labwise123!'

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const isSignUp = mode === 'sign-up'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const response = isSignUp
        ? await authClient.signUp.email({ email: email.trim(), password, name: name.trim() })
        : await authClient.signIn.email({ email: email.trim(), password })
      if (response.error) {
        setError(isSignUp ? 'We could not create your account with those details. Check the information and try again.' : 'Email or password is incorrect. Please try again.')
        return
      }
      router.push('/')
      router.refresh()
    } catch {
      setError('We could not complete your request. Please try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <a className="auth-brand" href="/"><span className="brand-mark"><FlaskConical aria-hidden="true" /></span><span>lab<span className="auth-brand-accent">wise</span></span></a>
        <section className="auth-message">
          <span className="auth-kicker"><span className="auth-kicker-dot" /> LAB OPERATIONS, IN GOOD ORDER</span>
          <h1>More time for the work that <span>matters.</span></h1>
          <p>A calmer way to coordinate shared equipment, keep maintenance on track and support the research happening in your labs.</p>
          <div className="auth-features">
            <div className="auth-feature"><span><Check size={14} /></span>Know what&apos;s ready to use</div>
            <div className="auth-feature"><span><Check size={14} /></span>Make bookings without clashes</div>
            <div className="auth-feature"><span><Check size={14} /></span>Stay ahead of service work</div>
          </div>
        </section>
        <small className="auth-copyright">Thoughtful tools for better-equipped labs.</small>
      </aside>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <a className="auth-mobile-brand" href="/"><span className="brand-mark"><FlaskConical aria-hidden="true" /></span><span>lab<span className="auth-brand-accent">wise</span></span></a>
          <header className="auth-heading"><h2>{isSignUp ? 'Create your account' : 'Welcome back'}</h2><p>{isSignUp ? 'Get your laboratory workspace organised.' : 'Sign in to your laboratory workspace.'}</p></header>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignUp && <label className="field"><span>Full name</span><input value={name} onChange={(event) => setName(event.target.value)} name="name" autoComplete="name" placeholder="e.g. Alex Morgan" required maxLength={120} /></label>}
            <label className="field"><span>Email address</span><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" name="email" autoComplete="email" placeholder="you@university.edu" required maxLength={254} /></label>
            <label className="field"><span>Password</span><input value={password} onChange={(event) => setPassword(event.target.value)} type="password" name="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} placeholder={isSignUp ? 'At least 8 characters' : 'Enter your password'} minLength={8} required /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}{!loading && <ArrowRight size={15} aria-hidden="true" />}</button>
          </form>
          <p className="auth-switch">{isSignUp ? 'Already have an account?' : 'New to Labwise?'}{' '}<Link href={isSignUp ? '/sign-in' : '/sign-up'}>{isSignUp ? 'Sign in' : 'Create an account'}</Link></p>
          {!isSignUp && <section className="demo-box"><div className="demo-box-title"><LockKeyhole size={14} /> Demo accounts</div><p>Choose a role to fill in its demo email. All demo accounts use the same password: <code>{demoPassword}</code></p><div className="demo-accounts">{demoAccounts.map((account) => <button key={account.email} type="button" onClick={() => { setEmail(account.email); setPassword(demoPassword) }}><span>{account.label}</span><code>{account.email}</code></button>)}</div></section>}
        </div>
      </section>
    </main>
  )
}
