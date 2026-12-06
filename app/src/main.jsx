import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ClerkProvider } from '@clerk/react';
// Public client identifier, not a server credential. The shared provider preserves session state across routes.
const clerkPublishableKey=import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsucm9vdHdvcmtlcnMudGVjaCQ';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ClerkProvider publishableKey={clerkPublishableKey} signInForceRedirectUrl="/editor" signUpForceRedirectUrl="/editor" afterSignOutUrl="/">
        <App />
      </ClerkProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
