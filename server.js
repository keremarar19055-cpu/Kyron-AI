const express=require("express");
const helmet=require("helmet");
const rateLimit=require("express-rate-limit");
const path=require("path");
const app=express(), PORT=process.env.PORT||3000;
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","'unsafe-inline'"],styleSrc:["'self'","'unsafe-inline'"],connectSrc:["'self'"],imgSrc:["'self'","data:"]}}}));
app.use(express.json({limit:"32kb"}));
const limiter=rateLimit({windowMs:60000,limit:10,standardHeaders:"draft-7",legacyHeaders:false});
app.get("/api/health",(_q,s)=>s.json({ok:true,name:"KYRON AI",aiConfigured:!!process.env.OPENAI_API_KEY}));
app.post("/api/chat",limiter,async(req,res)=>{
 try{
  const key=process.env.OPENAI_API_KEY;
  if(!key)return res.status(503).json({error:"OPENAI_API_KEY sunucu ayarlarında bulunamadı."});
  const msgs=Array.isArray(req.body.messages)?req.body.messages.slice(-12):[];
  const input=msgs.map(m=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"").slice(0,4000)})).filter(m=>m.content.trim());
  if(!input.length||input[input.length-1].role!=="user")return res.status(400).json({error:"Geçerli bir kullanıcı mesajı gerekli."});
  const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json"},body:JSON.stringify({
   model:process.env.OPENAI_MODEL||"gpt-4.1-mini",
   instructions:"Sen KYRON AI'sin. KYRON AI, Kerem Studios tarafından geliştirilen bir yapay zekâ asistanıdır. Türkçe ve açık konuş. Bilmediğin bilgileri uydurma, belirsizliği belirt. Yapımcın sorulursa Kerem Studios de.",
   input,max_output_tokens:1200
  })});
  const data=await r.json();
  if(!r.ok){console.error("OpenAI API error",r.status,data);return res.status(502).json({error:"OpenAI yanıt vermedi. API anahtarını, model erişimini ve kullanım/bakiye ayarlarını kontrol et."});}
  let answer=data.output_text;
  if(!answer&&Array.isArray(data.output))answer=data.output.flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
  if(!answer)return res.status(502).json({error:"OpenAI boş yanıt döndürdü."});
  res.json({reply:answer});
 }catch(e){console.error(e);res.status(500).json({error:"Sunucu hatası oluştu."});}
});
app.use(express.static(path.join(__dirname,"public")));
app.get("*",(_q,s)=>s.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,"0.0.0.0",()=>console.log("KYRON AI running on "+PORT));
