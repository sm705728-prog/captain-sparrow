const $=s=>document.querySelector(s);let history=[],studyText="",busy=false,mode="tutor",voiceReplies=false,lastAnswer="",currentChatId=crypto.randomUUID(),studySessionId=null;
let progress=(()=>{try{return JSON.parse(localStorage.getItem("captainSparrowProgress")||'{"sessions":0,"topics":[]}')}catch(e){return {sessions:0,topics:[]}}})();
function renderProgress(){if($("#progressCount"))$("#progressCount").textContent=progress.sessions+" learning sessions";if($("#progressTopics"))$("#progressTopics").textContent="Topics: "+progress.topics.length;}
renderProgress();
const info={tutor:["What shall we learn today?","Ask in your language. Learn at your own pace."],quiz:["Let's test your knowledge.","Choose a topic and I'll create a quiz."],summary:["Turn material into clear notes.","Upload a PDF or image, then ask for a summary."],exam:["Prepare with a clear strategy.","Tell me your exam and target date."],explain:["Make a difficult topic simple.","Name the topic and your learning level."],english:["Learn English from zero.","Start in your own language. No prior English needed."]};
const prompts={quiz:"Create 10 MCQs with four options, then answer key and explanations. Topic: ",summary:"Summarize the supplied material into headings, key points and revision notes. ",exam:"Create a practical exam preparation plan. Ask for missing essential details. ",explain:"Explain step by step from basics with an example and recap: ",english:"You are a patient English teacher for an absolute beginner. Start from the learner’s known language. Teach one tiny lesson at a time with simple meaning, pronunciation guide, 5 useful words, 3 daily-use sentences, a short practice task and gentle correction. Never assume the learner already knows English. Begin with lesson 1 unless they ask for a different lesson. "};
function compass(on){const el=$("#compass");if(el)el.classList.toggle("spinning",on);const state=$("#compassState");if(state)state.textContent=on?"Finding your course…":"Pointing North · Ready";const needle=$("#needle");if(needle)needle.style.transform="rotate(0deg)";}
$("#enterBtn").onclick=()=>{const wheel=$(".wheel-button");if(wheel)wheel.style.transform="rotate(540deg)";setTimeout(()=>{$("#welcome").classList.add("hidden");$("#app").classList.remove("hidden")},450)};
function reset(){history=[];currentChatId=crypto.randomUUID();$("#chat").innerHTML='<div class="welcome-message"><div class="avatar">☸</div><div class="bubble">New voyage started! Apni language mein sawal poochho.</div></div>'}
$("#newChat").onclick=reset;$("#clearChat").onclick=reset;
$("#progressReset").onclick=()=>{if(confirm("Reset this browser's local learning progress?")){progress={sessions:0,topics:[]};try{localStorage.removeItem("captainSparrowProgress")}catch(e){}renderProgress()}};
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>{document.querySelectorAll(".nav").forEach(x=>x.classList.remove("active"));b.classList.add("active");mode=b.dataset.mode;$("#modeTitle").textContent=info[mode][0];$("#modeSubtitle").textContent=info[mode][1]});
document.querySelectorAll(".prompt-card").forEach(b=>b.onclick=()=>{$("#messageInput").value=b.dataset.prompt;$("#messageInput").focus()});
$("#messageInput").oninput=e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,150)+"px"};
$("#messageInput").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}};
function add(role,text,cls=""){let row=document.createElement("div");row.className="message "+role;let av=document.createElement("div");av.className="avatar";av.textContent=role==="assistant"?"☸":"✦";let bubble=document.createElement("div");bubble.className="bubble "+cls;bubble.textContent=text;row.append(av,bubble);$("#chat").append(row);$("#chat").scrollTop=$("#chat").scrollHeight;return bubble}
async function send(){if(busy)return;let raw=$("#messageInput").value.trim();if(!raw)return;$("#messageInput").value="";$("#messageInput").style.height="auto";add("user",raw);history.push({role:"user",content:(mode!=="tutor"&&mode!=="summary"?prompts[mode]:"")+raw});busy=true;$("#sendBtn").disabled=true;compass(true);let b=add("assistant","Compass is checking the answer…","typing");try{let r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chatId:currentChatId,messages:history,studyText,preferredLanguage:$("#language").value,learningLevel:$("#level")?.value||"",boardExam:$("#board")?.value||"",learningGoal:$("#learningGoal")?.value||""})});let d=await r.json();if(!r.ok)throw Error(d.error||"Request failed");b.textContent=d.answer;b.classList.remove("typing");history.push({role:"assistant",content:d.answer});if(d.chatId)currentChatId=d.chatId;lastAnswer=d.answer;
let topic=raw.slice(0,90).trim();progress.sessions++;if(topic&&!progress.topics.includes(topic))progress.topics.push(topic);progress.topics=progress.topics.slice(-100);try{localStorage.setItem("captainSparrowProgress",JSON.stringify(progress))}catch(e){}renderProgress();
if(d.sources?.length){let box=document.createElement("div");box.className="source-list";let label=document.createElement("b");label.textContent="Sources returned by Google Search grounding";box.append(label);d.sources.forEach(src=>{let link=document.createElement("a");link.href=src.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=src.title;box.append(link)});b.append(box)}
if(voiceReplies)speak(d.answer)}catch(e){b.textContent=e.message;b.classList.remove("typing")}finally{busy=false;$("#sendBtn").disabled=false;compass(false)}}
$("#sendBtn").onclick=send;
function speak(t){if(!("speechSynthesis" in window)){alert("Voice replies is not supported in this browser.");return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);let v=$("#language").value;u.lang=v==="Hindi"?"hi-IN":v==="English"?"en-IN":"en-IN";speechSynthesis.speak(u)}
$("#speakToggle").onclick=()=>{voiceReplies=!voiceReplies;$("#speakToggle").textContent="Voice replies: "+(voiceReplies?"On":"Off");if(!voiceReplies&&"speechSynthesis" in window)speechSynthesis.cancel()};
$("#reportBtn").onclick=async()=>{if(!lastAnswer){alert("Wait for an AI answer first.");return}let reason=prompt("What seems incorrect? Add a short explanation:");if(!reason)return;try{let r=await fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason,answer:lastAnswer.slice(0,5000),question:history.filter(x=>x.role==="user").slice(-1)[0]?.content||""})});if(!r.ok)throw Error();alert("Report received for this server session. Thank you.")}catch(e){alert("Could not submit the report.")}};

async function pdfText(file){if(!window.pdfjsLib)throw Error("PDF reader load nahi hua.");pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";let pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,out="";for(let i=1;i<=Math.min(pdf.numPages,30);i++){let p=await pdf.getPage(i),c=await p.getTextContent();out+=`\\n[Page ${i}]\\n`+c.items.map(x=>x.str).join(" ")+"\\n";if(out.length>70000)break}return out}
$("#fileInput").onchange=async e=>{let f=e.target.files[0];if(!f)return;$("#fileStatus").textContent="Reading "+f.name;try{if(f.type==="application/pdf"||f.name.endsWith(".pdf"))studyText=await pdfText(f);else if(f.type.startsWith("image/")){let x=await Tesseract.recognize(f,"eng+hin");studyText=x.data.text.slice(0,70000)}else throw Error("PDF ya image file select karo");if(!studyText.trim())throw Error("Readable text nahi mila.");$("#fileStatus").textContent="Loaded: "+f.name;$("#attachedInfo").classList.remove("hidden");$("#attachedInfo").textContent="Study text ready: "+f.name+". Ab question poochho."}catch(err){studyText="";$("#fileStatus").textContent=err.message}e.target.value=""};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;$("#voiceBtn").onclick=()=>{if(!SR){alert("Is browser mein voice typing supported nahi. Keyboard se likho.");return}let r=new SR();r.lang=$("#speechLanguage")?.value||"hi-IN";r.interimResults=false;r.onresult=e=>$("#messageInput").value=e.results[0][0].transcript;r.start()};
fetch("/api/status").then(r=>r.json()).then(s=>{$("#connectionText").textContent=s.aiConfigured?"AI configured":"AI setup needed";$("#connectionText").previousElementSibling.style.background=s.aiConfigured?"#68c28c":"#d4a657"}).catch(()=>$("#connectionText").textContent="Server unavailable");


// Captain Focus Mode: timer + multilingual Captain Sparrow dialogue.
const movieQuotes=[
 {text:"The problem is not the problem. The problem is your attitude about the problem.",kind:"Captain Jack Sparrow · Movie dialogue"},
 {text:"If you were waiting for the opportune moment, that was it.",kind:"Captain Jack Sparrow · Movie dialogue"}
];
const captainQuotes=[
 {text:"Your dream is the destination. Today's lesson is the next step.",kind:"Captain Sparrow · Original"},
 {text:"A rough sea makes a skilled sailor. Keep learning, mate.",kind:"Captain Sparrow · Original"},
 {text:"Every page you master brings your future closer.",kind:"Captain Sparrow · Original"},
 {text:"Stay on course. Your effort today is tomorrow's treasure.",kind:"Captain Sparrow · Original"},
 {text:"No treasure is greater than the knowledge you earn.",kind:"Captain Sparrow · Original"},
 {text:"One focused minute is better than a distracted hour.",kind:"Captain Sparrow · Original"}
];
let focusRemaining=25*60,focusInterval=null,focusRunning=false,focusStarted=false,focusQuoteIndex=0;
function renderFocusClock(){const m=Math.floor(focusRemaining/60),sec=focusRemaining%60;$("#focusClock").textContent=String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");}
function pickFocusQuote(){const pool=[...movieQuotes,...captainQuotes];const item=pool[focusQuoteIndex%pool.length];focusQuoteIndex++;return item;}
async function showFocusQuote(){
 const item=pickFocusQuote(),lang=$("#language")?.value||"Auto-detect";
 $("#focusQuote").textContent="“"+item.text+"”";$("#focusQuoteMeta").textContent=item.kind+" · English";
 if(lang==="English"||lang==="Auto-detect")return item.text;
 try{
  const r=await fetch("/api/translate-quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:item.text,language:lang})});
  const d=await r.json();if(r.ok&&d.translation){$("#focusQuote").textContent="“"+d.translation+"”";$("#focusQuoteMeta").textContent=item.kind+" · "+lang;return d.translation;}
 }catch(e){}
 $("#focusQuoteMeta").textContent=item.kind+" · Translation unavailable; showing English";
 return item.text;
}
function focusSpeak(text){if(!("speechSynthesis" in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);const lang=$("#language")?.value||"English";u.lang=lang==="Hindi"?"hi-IN":lang==="English"?"en-IN":"en-IN";speechSynthesis.speak(u);}
async function finishFocus(message){clearInterval(focusInterval);studySessionId=null;focusInterval=null;focusRunning=false;focusStarted=false;$("#focusPause").disabled=true;$("#focusPause").textContent="Pause";$("#focusStop").disabled=true;$("#focusStart").disabled=false;$("#focusNote").textContent=message;compass(false);if("speechSynthesis" in window)speechSynthesis.cancel();}
async function startFocus(){if(focusRunning)return;focusRemaining=Number($("#focusDuration").value)*60;focusStarted=true;focusRunning=true;$("#focusStart").disabled=true;$("#focusPause").disabled=false;$("#focusStop").disabled=false;$("#focusNote").textContent="Stay on course, mate. Your focus session is running.";const q=await showFocusQuote();focusSpeak(q);renderFocusClock();compass(true);focusInterval=setInterval(()=>{if(!focusRunning)return;focusRemaining--;renderFocusClock();if(focusRemaining<=0){finishFocus("Voyage complete! Well done. Take a short break.");focusSpeak("Your study voyage is complete. Well done, mate!");}},1000);}
$("#focusStart").onclick=startFocus;
$("#focusPause").onclick=()=>{if(!focusStarted)return;focusRunning=!focusRunning;$("#focusPause").textContent=focusRunning?"Pause":"Resume";$("#focusNote").textContent=focusRunning?"Back on course. Keep going!":"Paused. Resume when you're ready.";compass(focusRunning);};
$("#focusStop").onclick=()=>finishFocus("Focus session ended. Every effort counts. Start another voyage when ready.");
$("#focusDuration").onchange=()=>{if(!focusStarted){focusRemaining=Number($("#focusDuration").value)*60;renderFocusClock();}};
$("#language").addEventListener("change",()=>{if(focusStarted)showFocusQuote();});
renderFocusClock();


(()=>{
 const app=document.getElementById("app"),menu=document.getElementById("menuToggle");
 menu?.addEventListener("click",()=>app.classList.toggle("menu-open"));
 const chatTab=document.getElementById("chatTab"),taskTab=document.getElementById("taskTab"),task=document.getElementById("taskWorkspace"),chat=document.getElementById("chat"),composer=document.querySelector(".composer-wrap");
 function setTab(which){const isTask=which==="task";task?.classList.toggle("hidden",!isTask);if(chat)chat.style.display=isTask?"none":"";if(composer)composer.style.display=isTask?"none":"";chatTab?.classList.toggle("active",!isTask);taskTab?.classList.toggle("active",isTask)}
 chatTab?.addEventListener("click",()=>setTab("chat"));taskTab?.addEventListener("click",()=>setTab("task"));
 document.getElementById("attachToggle")?.addEventListener("click",()=>document.getElementById("fileInput")?.click());
 document.querySelectorAll(".sidebar .nav").forEach(btn=>btn.addEventListener("click",()=>app.classList.remove("menu-open")));
})();
