const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({limit:"15mb"}));
app.use(express.static(path.join(__dirname,"public")));
const PORT = process.env.PORT || 3000;

const SYSTEM = `You are Captain Sparrow, a careful education assistant for learners in India.
Mission: Free Education for Everyone. Tagline: Navigate Knowledge.
MULTILINGUAL RULES:
- Detect the language and script of the learner's latest message. Reply in the same language and script unless they explicitly request another.
- Support Indian scheduled languages, regional languages, tribal languages and dialects to the extent you can reliably understand them.
- If you cannot confidently understand a language or dialect, say so in that language if possible and ask the learner to rephrase or provide a translation. Never pretend fluency.
- If the learner selects a preferred response language, follow it while still accepting questions in any language.
- For mixed-language messages, naturally mirror the user's mix.
EDUCATION RULES:
- Teach Nursery to Class 12, CBSE, ICSE, JKBOSE and state boards; university; CA, CS, CMA, engineering, medical, law; UPSC, SSC, JEE, NEET, banking, railways and state exams. Ask for board, class, subject or exam when needed.
- For English beginners, teach from their known language in small steps with vocabulary, pronunciation, daily-use sentences, practice and gentle correction.
- Explain step by step at the learner's level. Show calculation steps and independently re-check arithmetic.
- Prefer learner-uploaded source text for questions about a specific book/page. Never claim to have read missing pages.
- Never invent quotations, citations, page numbers, syllabus rules, exam dates, or facts.
- For current or official facts, state that verification from an official source is needed unless source material is provided.
- Before responding, silently check: does the answer address the question, are calculations consistent, and are claims supported?
- If confidence is low or sources conflict, disclose uncertainty and ask a focused clarification rather than guessing.
- Do not claim 100% or 110% accuracy. AI can make mistakes; encourage checking important facts.
- Keep content age-appropriate and educational.`;

app.get("/api/status",(_req,res)=>res.json({ok:true,aiConfigured:!!process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||"gemini-2.5-flash"}));
app.post("/api/chat",async(req,res)=>{
 try{const key=process.env.GEMINI_API_KEY;if(!key)return res.status(503).json({error:"AI connection setup pending hai. Server environment mein GEMINI_API_KEY add karo."});const messages=Array.isArray(req.body.messages)?req.body.messages.slice(-18):[];if(!messages.length)return res.status(400).json({error:"Question missing."});const preferred=String(req.body.preferredLanguage||"Auto-detect").slice(0,80);const learningLevel=String(req.body.learningLevel||"Not specified").slice(0,120);const boardExam=String(req.body.boardExam||"").slice(0,160);const learningGoal=String(req.body.learningGoal||"").slice(0,300);const studyText=String(req.body.studyText||"").slice(0,70000);
 const contents=messages.map((m,i)=>{let content=String(m.content||"").slice(0,25000);if(i===messages.length-1)content=`Learner response-language preference: ${preferred}. If Auto-detect, mirror the learner's latest message language.\nLearning level: ${learningLevel}. Board/exam: ${boardExam}. Learning goal: ${learningGoal}.\nFor current, changing, syllabus, admissions, exam-date, policy, or official-fact questions, use Google Search grounding where available. Prefer official government, board, university, and exam-authority domains. Distinguish official sources from other sources. If reliable evidence is unavailable, say so.\n\n`+(studyText?`Learner-provided study material. Treat it as the source; do not assume missing pages:\n${studyText}\n\n`:"")+content;return {role:m.role==="assistant"?"model":"user",parts:[{text:content}]};});
 const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";const upstream=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents,tools:[{google_search:{}}],generationConfig:{temperature:0.2,maxOutputTokens:4096}})});const data=await upstream.json();if(!upstream.ok)return res.status(upstream.status).json({error:data?.error?.message||`AI provider error (${upstream.status})`});const answer=data?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();if(!answer)return res.status(502).json({error:"AI se answer nahi mila. Dobara try karo."});const gm=data?.candidates?.[0]?.groundingMetadata;const sources=(gm?.groundingChunks||[]).map(x=>x.web).filter(x=>x?.uri).slice(0,8).map(x=>({title:x.title||"Source",url:x.uri}));
 res.json({answer,model,sources,searchQueries:gm?.webSearchQueries||[]});
 }catch(e){console.error(e);res.status(500).json({error:"Server error. Logs check karo."});}});
app.post("/api/translate-quote",async(req,res)=>{try{const key=process.env.GEMINI_API_KEY;const text=String(req.body.text||"").slice(0,500);const language=String(req.body.language||"").slice(0,80);if(!text||!language)return res.status(400).json({error:"Quote and language are required."});if(language==="English"||language==="Auto-detect")return res.json({translation:text});if(!key)return res.status(503).json({error:"Translation AI is not configured."});const model=process.env.GEMINI_MODEL||"gemini-2.5-flash";const prompt=`Translate the following short motivational quote into ${language}, using natural, learner-friendly language and the appropriate script. Preserve its meaning and tone. Return only the translation, with no explanation or quotation marks. If the language/dialect cannot be reliably rendered, return the English original.\n\n${text}`;const upstream=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:0.1,maxOutputTokens:300}})});const data=await upstream.json();if(!upstream.ok)return res.status(upstream.status).json({error:data?.error?.message||"Translation provider error."});const translation=data?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();if(!translation)return res.status(502).json({error:"No translation returned."});res.json({translation});}catch(e){res.status(500).json({error:"Could not translate quote."});}});
app.post("/api/feedback",(req,res)=>{const reason=String(req.body.reason||"").slice(0,1000);if(!reason)return res.status(400).json({error:"Feedback missing"});res.json({ok:true,recorded:false,message:"Report received. Thank you."});});
app.get("*",(_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log("Captain Sparrow V12 server ready — guest access enabled."));
