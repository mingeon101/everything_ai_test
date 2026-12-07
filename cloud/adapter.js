(()=>{
  const unsupported=async()=>{throw new Error('This AI feature is not supported by the Gemini adapter yet.');};
  const chat=async(prompt,...args)=>{
    const opts=Object.assign({},...args.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)&&!(x instanceof Blob)));
    if(args.some(x=>typeof x==='string'||x instanceof Blob)) throw new Error('Attachments are not supported yet');
    const messages=typeof prompt==='string'?[{role:'user',content:prompt}]:prompt;
    if(!Array.isArray(messages)) throw new Error('Unsupported prompt');
    const r=await fetch('/api/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,tools:opts.tools,max_tokens:opts.max_tokens}),signal:opts.signal});
    const data=await r.json(); if(!r.ok) throw new Error(data.error?.message||'Gemini request failed');
    const choice=data.choices?.[0]; if(!choice) throw new Error('Empty Gemini response');
    const message=choice.message;
    if(opts.stream) return (async function*(){if(message.content) yield {type:'text',text:message.content}; for(const t of message.tool_calls||[]) yield {type:'tool_use',id:t.id,name:t.function.name,input:JSON.parse(t.function.arguments)};})();
    return {message,finish_reason:choice.finish_reason,usage:data.usage,toString(){return message.content||'';}};
  };
  function patch(){const ai=window.puter?.ai;if(!ai)return;try{ai.chat=chat;for(const k of ['txt2img','img2txt','txt2speech','speech2txt','txt2vid'])ai[k]=unsupported;}catch(e){console.error('Gemini adapter failed',e);}}
  document.addEventListener('load',patch,true);window.addEventListener('puter-loaded',patch);patch();setInterval(patch,100);
})();
