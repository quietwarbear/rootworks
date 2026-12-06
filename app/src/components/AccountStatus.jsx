import { useState } from 'react';
import { useAuth, useClerk, useUser } from '@clerk/react';
import { Link } from 'react-router-dom';

export function AccountBar({ loaded, signedIn, email, onSignOut, busy=false, error='' }) {
  return <section className="account-status" aria-label="Your account">
    <p role="status">{!loaded ? 'Checking sign-in…' : signedIn ? <><span className="account-dot" aria-hidden="true">●</span> <strong>Signed in{email ? ' as' : ''}</strong>{email ? <span className="account-email">{email}</span> : null}</> : 'You are signed out'}</p>
    <div className="account-actions">
      <Link to="/editor">{signedIn ? 'Private review' : 'Sign in for private review'}</Link>
      {signedIn ? <button type="button" disabled={busy} onClick={onSignOut}>{busy ? 'Signing out…' : 'Sign out'}</button> : null}
    </div>
    {error ? <p className="account-error" role="alert">{error}</p> : null}
  </section>;
}

export default function AccountStatus() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function leave() {
    // Dirty editor forms can cancel sign-out before the session is changed.
    if(!window.dispatchEvent(new Event('rootworks:signout-request',{cancelable:true})))return;
    setBusy(true);setError('');
    try { await signOut({redirectUrl:'/'}); }
    catch { setError('Sign-out did not finish. Please try again.'); }
    finally { setBusy(false); }
  }
  return <AccountBar loaded={isLoaded} signedIn={isSignedIn} email={user?.primaryEmailAddress?.emailAddress} onSignOut={leave} busy={busy} error={error}/>;
}
