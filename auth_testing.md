# Testing: Emergent-managed Clerk (web)
On preview the app uses Clerk's development instance. Clerk bot protection blocks sign-up/password sign-in from headless browsers: expected, not a bug.
Backend: create a test user + session token with the dev secret key from the backend process env (never open env files, never print the key):
```python
import os, json, urllib.request
SK = os.environ["CLERK_SECRET_KEY"]
def bapi(path, body):
    req = urllib.request.Request("https://api.clerk.com/v1" + path, data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json", "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))
user = bapi("/users", {"email_address": ["jane+clerk_test@example.com"], "password": "Test-pass-12345!", "skip_password_checks": True})
session = bapi("/sessions", {"user_id": user["id"]})
token = bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"]
```
To get CLERK_SECRET_KEY in a shell: read it from the backend process: `cat /proc/$(pgrep -f "uvicorn.*server" | head -1)/environ | tr '\0' '\n' | grep ^CLERK_SECRET_KEY` (do not print).
Roles: set `role` ("admin"/"member") and `"env": "preview"` directly in the `users` collection (DB from backend env DB_NAME) after the user's first /api/me call.
UI signed-in: ticket = bapi("/sign_in_tokens", {"user_id": user["id"], "expires_in_seconds": 600})["token"]; open <preview_url>/sign-in?__clerk_ticket=<ticket>. If that does not sign in, in page: const si = await window.Clerk.client.signIn.create({strategy:"ticket", ticket}); await window.Clerk.setActive({session: si.createdSessionId});
Checks: member -> admin route 403; no token 401; demoting the only admin 409.
