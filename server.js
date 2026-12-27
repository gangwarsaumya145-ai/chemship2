const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const reactions = {
  'silver nitrate|sodium chloride': {
    equation: 'AgNO₃(aq) + NaCl(aq) → AgCl(s)↓ + NaNO₃(aq)', type: 'Double displacement · precipitation',
    observation: 'A white, curdy precipitate of silver chloride forms.', explanation: 'Ag⁺ and Cl⁻ ions combine to form sparingly soluble AgCl; Na⁺ and NO₃⁻ remain in solution.', safety: 'Silver nitrate can stain and irritate skin. Wear eye protection; collect silver waste separately.'
  },
  'barium chloride|sodium sulfate': {
    equation: 'BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s)↓ + 2NaCl(aq)', type: 'Double displacement · precipitation',
    observation: 'A dense white precipitate of barium sulfate forms.', explanation: 'Ba²⁺ combines with SO₄²⁻ to form insoluble BaSO₄.', safety: 'Barium salts can be toxic if swallowed. Handle only in a supervised lab and avoid contact.'
  },
  'hydrochloric acid|sodium hydroxide': {
    equation: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)', type: 'Acid–base neutralization',
    observation: 'The solution warms; with indicator, its colour changes near the endpoint.', explanation: 'H⁺ and OH⁻ combine to form water; Na⁺ and Cl⁻ are spectator ions.', safety: 'Both solutions can irritate or burn. Use dilute solutions, goggles, and teacher supervision.'
  },
  'copper sulfate|sodium hydroxide': {
    equation: 'CuSO₄(aq) + 2NaOH(aq) → Cu(OH)₂(s)↓ + Na₂SO₄(aq)', type: 'Double displacement · precipitation',
    observation: 'A pale blue precipitate of copper(II) hydroxide appears.', explanation: 'Cu²⁺ ions react with OH⁻ ions to form insoluble Cu(OH)₂.', safety: 'Copper compounds are harmful to aquatic life. Do not pour this mixture down the drain.'
  }
};
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml' };
function send(res, status, data, type='application/json; charset=utf-8') { res.writeHead(status, {'Content-Type':type, 'X-Content-Type-Options':'nosniff', 'Access-Control-Allow-Origin':'https://gangwarsaumya145-ai.github.io', 'Access-Control-Allow-Methods':'POST, OPTIONS', 'Access-Control-Allow-Headers':'Content-Type', 'Vary':'Origin'}); res.end(Buffer.isBuffer(data) ? data : typeof data === 'string' ? data : JSON.stringify(data)); }
function readBody(req) { return new Promise((resolve,reject)=>{ let s=''; req.on('data',c=>{s+=c; if(s.length>30000) reject(new Error('Request too large'));}); req.on('end',()=>{try{resolve(JSON.parse(s||'{}'));}catch{reject(new Error('Invalid JSON'));}}); req.on('error',reject); }); }
const safeChat = (q) => {
  const s=String(q||'').toLowerCase();
  if(s.includes('hybrid')) return 'Hybridisation is the mixing of atomic orbitals on one atom to make equivalent bonding orbitals. sp³ is tetrahedral (about 109.5°), sp² is trigonal planar (about 120°), and sp is linear (180°). Example: carbon is sp³ in CH₄ and sp² in C₂H₄.';
  if(s.includes('pbi')||s.includes('lead iodide')||s.includes('yellow precipitate')) return 'Lead(II) iodide, PbI₂, is yellow because its solid absorbs some violet-blue light and reflects the remaining yellow light. In solution, Pb²⁺ and I⁻ ions can form this sparingly soluble solid. Lead compounds are toxic, so this is a theory explanation, not a home experiment.';
  if(s.includes('periodic trend')||s.includes('atomic radius')||s.includes('ionization enthalpy')||s.includes('electronegativity')) return 'Across a period, effective nuclear charge generally increases, so atomic radius decreases while ionisation enthalpy and electronegativity tend to increase. Down a group, added electron shells make atoms larger and shielding usually lowers ionisation enthalpy and electronegativity.';
  if(s.includes('equilibrium')) return 'Chemical equilibrium is dynamic: the forward and reverse reactions continue, but at equilibrium their rates are equal, so concentrations stay constant. The equilibrium constant K describes the product-to-reactant ratio at a fixed temperature.';
  if(s.includes('oxidation')||s.includes('redox')||s.includes('reduction')) return 'Redox reactions transfer electrons. Oxidation is loss of electrons and an increase in oxidation number; reduction is gain of electrons and a decrease in oxidation number. They always happen together.';
  if(s.includes('thermodynamic')||s.includes('enthalpy')||s.includes('entropy')) return 'Thermodynamics tracks energy changes. Enthalpy change, ΔH, is heat transferred at constant pressure: negative ΔH means heat is released by the system, positive ΔH means heat is absorbed. Entropy describes how energy and particles are spread among possible arrangements.';
  if(s.includes('kinetic')||s.includes('reaction rate')) return 'Chemical kinetics studies reaction rates and their mechanisms. Rate can depend on concentration, temperature, surface area, and catalysts. A catalyst provides a lower-activation-energy pathway and is regenerated overall.';
  if(s.includes('electrochem')||s.includes('electrode')||s.includes('anode')||s.includes('cathode')) return 'Electrochemistry connects redox reactions with electrical energy. Oxidation occurs at the anode and reduction at the cathode. In a galvanic cell, electrons travel through the wire from anode to cathode.';
  if(s.includes('molarity')||s.includes('concentration')||s.includes('solution')) return 'Molarity is amount concentration: M = moles of solute ÷ volume of solution in litres. For example, 0.5 mol dissolved to make 1.0 L of solution has concentration 0.5 mol L⁻¹.';
  if(s.includes('organic')||s.includes('functional group')||s.includes('hydrocarbon')) return 'Organic chemistry studies carbon compounds. A functional group is the part of a molecule that largely controls its characteristic reactions: –OH marks alcohols, –COOH carboxylic acids, and –NH₂ amines.';
  if(s.includes('ph')||s.includes('acid')||s.includes('base')) return 'In the Brønsted–Lowry model, an acid donates a proton and a base accepts one. For dilute aqueous solutions, pH = −log₁₀[H₃O⁺]; a lower pH means a higher hydronium-ion concentration.';
  if(s.includes('mole')) return 'A mole is a counting unit: 6.022 × 10²³ specified particles. It links particle counts to measurable amounts. For example, one mole of water contains that many H₂O molecules.';
  if(s.includes('bond')||s.includes('covalent')||s.includes('ionic')) return 'An ionic bond is the electrostatic attraction between oppositely charged ions. A covalent bond forms when atoms share electron pairs. Many real bonds lie between these simple extremes.';
  if(s.includes('balance')) return 'Balance equations by changing coefficients, never subscripts. Count each element on both sides, adjust coefficients, then check atoms and charge. Atoms are conserved.';
  return 'I’m in no-cost answer-bank mode, so I can answer common chemistry topics but may not know every question yet. Try moles, pH, hybridisation, equilibrium, redox, electrochemistry, periodic trends, PbI₂, or reaction rates.';
};
const aiLimits = new Map();
const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url, `http://${req.headers.host||'localhost'}`);
  if(req.method==='GET' && url.pathname==='/api/health') return send(res,200,{ok:true,aiConfigured:Boolean(process.env.OPENAI_API_KEY),provider:process.env.OPENAI_API_KEY?'openai-compatible':'built-in chemistry helper'});
  if(req.method==='POST' && url.pathname==='/api/reaction') {
    try { const b=await readBody(req); const key=[b.a,b.b].map(x=>String(x||'').toLowerCase()).sort().join('|'); const r=reactions[key]; return r?send(res,200,r):send(res,404,{error:'No verified reaction entry for this pair. Choose another pair; this lab will not guess a reaction.'}); } catch(e){return send(res,400,{error:e.message});}
  }
  if(req.method==='POST' && url.pathname==='/api/chat') {
    try { const b=await readBody(req); const q=String(b.message||'').slice(0,5000); if(!q.trim()) return send(res,400,{error:'Write a question first.'});
      if(process.env.OPENAI_API_KEY && process.env.OPENAI_API_URL) {
        try { const r=await fetch(process.env.OPENAI_API_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENAI_API_KEY}`},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'You are Sheepico, a witty but kind chemistry tutor for high-school learners. Be scientifically careful, explain clearly, and say when uncertain.'},{role:'user',content:q}]})}); const data=await r.json(); if(!r.ok) throw Error('AI provider request failed'); return send(res,200,{reply:data.choices?.[0]?.message?.content||'I could not form a reply.'}); } catch { return send(res,502,{error:'The AI service is unavailable. Try again shortly.'}); }
      }
      return send(res,200,{reply:safeChat(q),mode:'built-in'});
    } catch(e){return send(res,400,{error:e.message});}
  }
  if(req.method==='OPTIONS' && url.pathname==='/api/ai') {
    if(req.headers.origin && req.headers.origin!=='https://gangwarsaumya145-ai.github.io') return send(res,403,{error:'Origin not allowed.'});
    res.writeHead(204, {'Access-Control-Allow-Origin':'https://gangwarsaumya145-ai.github.io','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'});
    return res.end();
  }
  if(req.method==='POST' && url.pathname==='/api/ai') {
    const ip=req.socket.remoteAddress||'unknown';
    const now=Date.now();
    if(aiLimits.size>1000) for(const [key,value] of aiLimits) if(now-value.start>=60000) aiLimits.delete(key);
    let limit=aiLimits.get(ip);
    if(!limit || now-limit.start>=60000) { limit={start:now,count:0}; aiLimits.set(ip,limit); }
    if(++limit.count>12) return send(res,429,{error:'Too many requests. Please wait a minute and try again.'});
    try {
      const b=await readBody(req);
      let messages=Array.isArray(b.messages)?b.messages.slice(-12).map(m=>({role:['system','user','assistant'].includes(m.role)?m.role:'user',content:String(m.content||'').slice(0,12000)})):[];
      if(!messages.length && typeof b.prompt==='string') messages=[{role:'user',content:b.prompt.slice(0,12000)}];
      if(!messages.length) return send(res,400,{error:'A prompt or message history is required.'});
      if(b.json) messages.push({role:'user',content:'Return only valid JSON, without Markdown fences or extra text.'});
      const apiKey=process.env.OPENAI_API_KEY;
      const apiUrl=process.env.OPENAI_API_URL||'https://api.openai.com/v1/chat/completions';
      if(!apiKey) { if(b.json) return send(res,503,{error:'AI question generation needs an AI provider key.'}); const q=[...messages].reverse().find(m=>m.role==='user'&&m.content!=='Return only valid JSON, without Markdown fences or extra text.')?.content||''; return send(res,200,{text:safeChat(q),mode:'built-in'}); }
      const r=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages,max_tokens:1200,temperature:0.4})});
      if(!r.ok) return send(res,502,{error:'The AI provider request failed.'});
      const data=await r.json();
      const answer=data.choices?.[0]?.message?.content;
      if(typeof answer!=='string' || !answer.trim()) return send(res,502,{error:'The AI provider returned an empty response.'});
      return send(res,200,{text:answer});
    } catch(e) { return send(res,400,{error:e.message||'Invalid AI request.'}); }
  }
  const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep) && file!==root) return send(res,403,'Forbidden','text/plain');
  fs.readFile(file,(err,data)=> err?send(res,404,'Not found','text/plain'):send(res,200,data,mime[path.extname(file)]||'application/octet-stream'));
});
server.listen(port,()=>console.log(`ChemShip running at http://localhost:${port}`));
