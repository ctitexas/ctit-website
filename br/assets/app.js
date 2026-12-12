"use strict";
const config=window.CTIT_CONFIG;
const form=document.querySelector("#lead"), submit=document.querySelector("#submit"), label=document.querySelector("#submit-label");
const feedback=document.querySelector("#form-status"), partner=document.querySelector("#partner-fields"), intro=document.querySelector("#form-intro");
const details=document.querySelector("#dados"), state=document.body.dataset;
const paths=new URLSearchParams(location.search);
const allowed=["utm_source","utm_medium","utm_campaign","utm_content","utm_term"];
const labels={
 student:["Receba por e-mail informações sobre o projeto e seu primeiro bacharelado. A lista não é matrícula nem reserva de vaga.","Receber informações do CTIT"],
 partner:["Receba por e-mail informações sobre o papel de Agente Educacional Local, as condições propostas e os próximos passos.","Receber informações para agentes"]
};
let endpoint=null;
try{const url=new URL(config.webhookUrl); if(url.protocol==="https:"&&!url.username&&!url.password) endpoint=url.href;}catch{}
const privacyEmail=String(config.privacyEmail||"").trim();
const privacyReady=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(privacyEmail);
const liveDomain=location.protocol==="https:" && config.liveHosts.includes(location.hostname);
const live=liveDomain&&endpoint&&privacyReady&&config.privacyApproved===true;
const rights=document.querySelector("#rights-channel");
if(privacyReady){
 const a=document.createElement("a");
 a.href="mailto:"+encodeURIComponent(privacyEmail).replace("%40","@");
 a.textContent=privacyEmail;
 rights.replaceChildren(a);
}
let busy=false;
let requestId="", selectedIntent="";
function say(message,state){feedback.textContent=message; feedback.dataset.state=state||"";}
function select(intent){
 if(!Object.hasOwn(labels,intent))return;
 if(selectedIntent&&selectedIntent!==intent){form.elements.consent.checked=false;requestId="";}
 selectedIntent=intent;
 form.elements.intent.value=intent;
 const agent=intent==="partner";
 partner.hidden=!agent;
 for(const el of partner.querySelectorAll("input,select"))el.disabled=!agent;
 label.textContent=labels[intent][1];
 intro.textContent=labels[intent][0];
 document.querySelector("#consent-copy").textContent=agent
   ?"Concordo que o CTIT use meu nome e e-mail para enviar informações sobre o papel de Agente Educacional Local e responder a este cadastro."
   :"Concordo que o CTIT use meu nome e e-mail para enviar informações sobre o programa e responder a este cadastro.";
 say("");
}
document.querySelectorAll("[data-path]").forEach(a=>a.addEventListener("click",()=>{if(!busy)select(a.dataset.path);}));
form.addEventListener("change",e=>{if(e.target.name==="intent"&&!busy)select(e.target.value);});
document.querySelector('a[href="#dados"]').addEventListener("click",()=>{details.open=true;});
form.addEventListener("input",()=>{if(!busy)requestId="";});
form.addEventListener("submit",async event=>{
 event.preventDefault();
 if(busy||!form.reportValidity()||form.elements.website.value)return;
 if(!live){
   say(liveDomain ? "O cadastro ainda não foi ativado. Nenhum dado foi enviado." : "Prévia local: nenhum dado foi enviado.","info");
   return;
 }
 const f=new FormData(form);
 const intent=f.get("intent"), agent=intent==="partner";
 const name=String(f.get("name")||"").trim(), email=String(f.get("email")||"").trim();
 if(!name||f.get("consent")!=="yes") {say("Informe seu nome e confirme a autorização para receber as informações.","error");return;}
 if(!requestId)requestId=crypto.randomUUID();
 const sent=new Date().toISOString();
 const organization=String(f.get("organization")||"").trim();
 const data={
   request_id:requestId,
   source:"ctit-local-br",
   form:agent?"local-education-agent":"founding-list",
   intent:agent?"agent":"student",
   name,email,...(agent&&organization?{organization}:{}),
   city:state.city,uf:state.uf,ibge:state.ibge,slug:state.slug,
   consent:{requested_information:true,marketing_opt_in:f.get("marketing")==="yes",policy_version:config.privacyVersion,recorded_at_client:sent},
   submitted_at:sent,
   page_url:location.origin+location.pathname,
   campaign:Object.fromEntries(allowed.filter(k=>paths.has(k)).map(k=>[k,paths.get(k).slice(0,100)]))
 };
 busy=true;
 form.querySelectorAll("input, select, button").forEach(el=>el.disabled=true);
 label.textContent="Enviando…";say("");
 try{
   const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw new Error("HTTP "+r.status);
   const confirmation=await r.json();
   if(confirmation.accepted!==true)throw new Error("Cadastro não confirmado");
   form.reset();requestId="";
   say("Cadastro registrado. O CTIT usará o e-mail informado para enviar os detalhes. Confira também a caixa de spam.","ok");
 }catch(e){say("Não foi possível confirmar o cadastro. Tente novamente; use o mesmo formulário para evitar duplicidade.","error");}
 finally{
   form.querySelectorAll("input, select, button").forEach(el=>el.disabled=false);
   partner.querySelectorAll("input,select").forEach(el=>el.disabled=!agent);
   form.elements.intent.value=intent;
   label.textContent=labels[intent][1];busy=false;
 }
});
select("student");
submit.disabled=false;
