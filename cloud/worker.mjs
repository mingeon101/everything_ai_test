export default {async fetch(req, env) {
  const url = new URL(req.url);
  if (!env.SITE_PASSWORD) return new Response('Set SITE_PASSWORD first', {status:503});
  const expected = 'Basic '+btoa('owner:'+env.SITE_PASSWORD);
  if (req.headers.get('Authorization') !== expected) return new Response('Login required',{status:401,headers:{'WWW-Authenticate':'Basic realm="Everything", charset="UTF-8"','Cache-Control':'no-store'}});
  if(url.pathname !== '/api/gemini') return env.ASSETS.fetch(req);
  if(req.method !== 'POST' || req.headers.get('Origin') !== url.origin) return new Response('Forbidden',{status:403});
  if(!env.GEMINI_API_KEY) return new Response('Missing Gemini key',{status:503});
  const raw=await req.text();
  if(raw.length>1000000) return new Response('Too large',{status:413});
  let body; try {body=JSON.parse(raw)} catch {return new Response('Invalid JSON',{status:400})}
  const payload={model:env.GEMINI_MODEL||'gemini-2.5-flash',messages:body.messages,stream:false};
  if(body.tools) payload.tools=body.tools;
  if(body.max_tokens) payload.max_tokens=body.max_tokens;
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+env.GEMINI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)});
  return new Response(r.body,{status:r.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
}};
