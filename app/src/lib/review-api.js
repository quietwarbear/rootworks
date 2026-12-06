// This URL is public configuration only. Never put tokens or draft content in Vite variables.
export const REVIEW_API = (import.meta.env.VITE_REVIEW_API_URL || '').replace(/\/$/,'');
export async function reviewRequest(path, {token, method='GET', body, signal}={}) {
  if(!REVIEW_API) throw new Error('Private review is not connected yet.');
  const response=await fetch(`${REVIEW_API}/api${path}`,{method,signal,cache:'no-store',credentials:'omit',headers:{...(token?{Authorization:`Bearer ${token}`} : {}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json().catch(()=>null);
  if(!response.ok) throw Object.assign(new Error(data?.error||'The review service is unavailable. Please try again.'),{status:response.status});
  return data;
}
