import { createClerkClient, verifyToken } from '@clerk/backend';
export function makeAuth(env, dependencies = {}) {
  const origins = (env.ALLOWED_ORIGINS || '').split(',').map(x=>x.trim()).filter(Boolean);
  const emails = (env.REVIEWER_EMAILS || '').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  const configured = Boolean(env.CLERK_SECRET_KEY && env.CLERK_PUBLISHABLE_KEY && env.CLERK_ISSUER && origins.length && emails.length);
  const client = dependencies.client || (configured ? createClerkClient({secretKey:env.CLERK_SECRET_KEY}) : null);
  const verify = dependencies.verify || verifyToken;
  return { configured, origins, async authenticate(req) {
    if (!configured) throw Object.assign(new Error('Private review sign-in is not configured.'),{status:503});
    const token = req.headers.authorization?.match(/^Bearer ([^ ]+)$/)?.[1];
    if (!token) throw Object.assign(new Error('Sign in to review.'),{status:401});
    try {
      const claims = await verify(token, {secretKey:env.CLERK_SECRET_KEY, issuer:env.CLERK_ISSUER, authorizedParties:origins});
      if (claims.iss !== env.CLERK_ISSUER || !origins.includes(claims.azp) || !claims.sub || !claims.sid || claims.sts === 'pending') throw new Error('Invalid session');
      const session = await client.sessions.getSession(claims.sid);
      if (session.status !== 'active' || session.userId !== claims.sub) throw new Error('Inactive session');
      const user = await client.users.getUser(claims.sub);
      const email = user.emailAddresses.find(x=>x.id === user.primaryEmailAddressId && x.verification?.status === 'verified')?.emailAddress?.toLowerCase();
      if (user.banned || user.locked || !email || !emails.includes(email)) throw Object.assign(new Error('This account does not have review access.'),{status:403});
      return {id:claims.sub,email};
    } catch(e) { if (e.status===403) throw e; throw Object.assign(new Error('Your session could not be verified. Sign in again.'),{status:401}); }
  }};
}
