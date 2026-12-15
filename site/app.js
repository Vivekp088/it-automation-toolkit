"use strict";
const $=id=>document.getElementById(id);
let current=null,baseline=null,rows=[],comparison=[],generation=0;
const playbooks={general:{checks:[],text:"Confirm the symptom, collection scope and any unavailable checks."},slow:{checks:["Storage","Memory","CPU sample","System error sample"],text:"Confirm when the slowdown occurs. Compare repeated CPU and memory observations; inspect workload and storage pressure before making changes."},network:{checks:["DNS observation","Windows firewall profiles"],text:"Confirm whether one application or all connectivity is affected. Check the intended DNS name and approved connectivity separately; this tool does not test throughput."},printer:{checks:["Spooler","EventLog","System error sample"],text:"Confirm the queue and device, inspect the service policy and dependencies, then reproduce the symptom with authorization."},updates:{checks:["Reboot indicators","Storage","System error sample"],text:"Check update history, free capacity and the approved maintenance window. Selected reboot indicators are not a complete update assessment."},security:{checks:["Windows firewall profiles","Defender antivirus","EventLog"],text:"Review the authorized security baseline. A disabled or unavailable check is not a confirmed security incident."}};function chosen(){return document.querySelector('input[name=symptom]:checked').value;}function updateTriage(){$("triage").textContent=playbooks[chosen()].text;draw();}function hasNotes(){return !!($("ticket").value.trim()||$("notes").value.trim()||$("disposition").value!=="Investigating");}function permitReplacement(){return !hasNotes()||confirm("Replace observations and clear the current handoff? Export it first if needed.");}function printSummary(){$("handoff-summary").textContent="Ticket: "+($("ticket").value||"—")+" | "+$("disposition").value+" | Symptom: "+chosen()+" | Notes: "+($("notes").value||"—");}

function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
function message(text,error=false){$("status").textContent=text;$("status").className=error?"error":"";}
function resetNotes(){$("ticket").value="";$("notes").value="";$("disposition").value="Investigating";}
function visible(){return rows.filter(r=>$("filter").value==="all"||$("filter").value==="changed"&&r.changed||r.status===$("filter").value);}
function draw(){comparison=[];rows=[];let notice="";if(current){rows=Endpoint.assess(current);if(baseline&&$("confirm").checked){try{comparison=Endpoint.compare(current,baseline);rows=comparison;}catch(e){notice=e.message;}}}
const sums=Endpoint.summary(rows);for(const [id,n] of Object.entries({total:rows.length,ok:sums.OK,review:sums.Review,unknown:sums.Unknown+sums.Skipped,info:sums.Info}))$(id).textContent=current?String(n):"—";
$("origin").textContent=current?(current.provenance==="native"?"Native (self-reported)":"Synthetic sample"):"No snapshot";$("scope").textContent=current?[current.device,current.platform,current.captured_at].join(" · "):"Import a valid snapshot or select a scenario.";
$("priorities").replaceChildren();const focus=playbooks[chosen()].checks;for(const r of rows.filter(x=>focus.length?focus.includes(x.name):x.status==="Review"))$("priorities").append(el("li",r.name+" ["+r.status+"] — "+r.next));$("priority-title").textContent=focus.length?"Checks relevant to this symptom":"Review priorities";
$("comparison").textContent=comparison.length?comparison.filter(x=>x.changed).length+" changed states · baseline "+baseline.captured_at:baseline?notice||"Confirm the endpoint and volume to compare.":"No baseline selected.";
for(const id of ["json","csv","print"])$(id).disabled=!current;
renderTable();if(notice)message(notice,true);else message(current?"Observation assessed locally.":"No current observation.");}
function renderTable(){$("findings").replaceChildren();for(const r of visible()){const tr=el("tr");tr.setAttribute("role","row");const cells=[el("td",r.name),el("td",r.status,"state "+r.status),el("td",r.detail),el("td",r.next),el("td",r.before||"—")];for(const [i,td] of cells.entries()){td.dataset.label=["Check","Status","Evidence","Next step","Baseline"][i];td.setAttribute("role","cell");tr.append(td);}$("findings").append(tr);}}
function sample(){generation++;current=Endpoint.sample($("scenario").value);baseline=$("scenario").value==="after"?Endpoint.sample("before"):null;$("confirm").checked=!!baseline;$("current").value="";$("baseline").value="";$("filter").value="all";resetNotes();draw();}
async function importFile(which){const file=$(which).files[0];if(!file)return;if(which==="current"&&!permitReplacement()){$(which).value="";return;}const epoch=++generation;try{if(file.size>65536)throw Error("Snapshot exceeds 64 KiB");const value=Endpoint.parse(await file.text());if(epoch!==generation)return;if(which==="current"){current=value;baseline=null;$("baseline").value="";resetNotes();}else baseline=value;$("confirm").checked=false;$("filter").value="all";draw();message("Imported "+which+" snapshot. Review the source and scope.");}catch(e){if(epoch!==generation)return;if(which==="current"){current=null;baseline=null;resetNotes();}else baseline=null;$("confirm").checked=false;draw();message("Import rejected: "+e.message,true);}}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
let previousScenario="before";$("scenario").addEventListener("change",()=>{if(!permitReplacement()){$("scenario").value=previousScenario;return;}previousScenario=$("scenario").value;sample();});$("current").addEventListener("change",()=>importFile("current"));$("baseline").addEventListener("change",()=>importFile("baseline"));$("confirm").addEventListener("change",draw);$("filter").addEventListener("change",renderTable);$("clearBaseline").addEventListener("click",()=>{generation++;baseline=null;$("baseline").value="";$("confirm").checked=false;draw();});
$("json").addEventListener("click",()=>{if(!current)return;const ticket=$("ticket").value.trim();if(ticket&&!/^[A-Za-z0-9_-]{1,40}$/.test(ticket)){message("Use only letters, numbers, underscore or hyphen for the ticket.",true);return;}download("endpoint-handoff.json",JSON.stringify({schema:1,ticket:ticket||null,device:current.device,platform:current.platform,provenance:current.provenance,captured_at:current.captured_at,snapshot_id:current.snapshot_id,baseline_id:comparison.length?baseline.snapshot_id:null,symptom:chosen(),disposition:$("disposition").value,notes:$("notes").value,counts:Endpoint.summary(rows),findings:rows,scope:"Read-only observations; not proof of repair."},null,2),"application/json");message("Handoff prepared for download.");});
$("csv").addEventListener("click",()=>{if(current)download("endpoint-findings.csv",Endpoint.csv(rows),"text/csv");});$("print").addEventListener("click",()=>{printSummary();const filter=$("filter").value;$("filter").value="all";renderTable();window.addEventListener("afterprint",()=>{$("filter").value=filter;renderTable();},{once:true});window.print();});
for(const e of document.querySelectorAll('input[name=symptom]'))e.addEventListener("change",updateTriage);$("triage").textContent=playbooks[chosen()].text;sample();


// Export a point-in-time brief from the same values currently displayed.
(() => {
 const trigger = document.createElement('button');
 trigger.type='button';
 trigger.id='brief-download';
 trigger.textContent='Technician handoff · TXT';
 trigger.className='secondary';
 document.getElementById('print').after(trigger);
 const sections=[["origin", "Source"], ["scope", "Coverage"], ["ticket", "Ticket"], ["disposition", "Disposition"], ["total", "Checks"], ["ok", "OK"], ["review", "Review"], ["unknown", "Unknown or skipped"], ["info", "Informational"], ["priorities", "Relevant checks"], ["comparison", "Baseline comparison"], ["notes", "Next steps"]];
 function read(id) {
  const node=document.getElementById(id);
  if(node instanceof HTMLSelectElement)return node.selectedOptions[0]?.textContent;
  if(node.matches('textarea,input'))return node.value;
  if(node.matches('ol,ul'))return Array.from(node.children,li=>'- '+li.textContent).join('\n');
  if(node.matches('tbody'))return Array.from(node.rows,row=>Array.from(row.cells,c=>c.textContent).join(' / ')).join('\n');
  return node.textContent;
 }
 trigger.addEventListener('click',()=>{
  const now=new Date().toISOString();
  const lines=['Technician handoff',now,'Verify unknown checks separately. The report includes current technician notes.'];
  for(const [id,label] of sections)lines.push('',label.toUpperCase(),read(id)?.trim()||'—');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/plain;charset=utf-8'}));
  link.download='tools-'+now.slice(0,10)+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
 });
})();


for(const job of document.querySelectorAll("[data-job]")){
 job.onclick=()=>{
  if((current?.provenance!=="synthetic"||$("current").files.length||$("baseline").files.length||$("notes").value||$("ticket").value)&&!confirm("Replace this ticket with a practice case? Export first to keep your work."))return
  previousScenario=job.dataset.job==="printer"?"before":"after"
  $("scenario").value=previousScenario
  document.querySelector('input[value="'+job.dataset.job+'"]').checked=true
  sample();const pair=PracticeTickets.pair(job.dataset.job);current=job.dataset.job==="printer"?pair[0]:pair[1];baseline=job.dataset.job==="printer"?null:pair[0];$("confirm").checked=!!baseline;updateTriage();message(job.dataset.job==="printer"?"Practice case: investigate the stopped Spooler.":"Practice case: three changed diagnostic states. Review them and prepare a note.");
  $("ticket").value=job.dataset.job==="printer"?"PRINT-014":"PC-027"
  $("triage").scrollIntoView({block:"center"})
 }
}
$("draft-note").onclick=()=>{
 if(!current){message("Load a snapshot first.",true);return}
 if($("notes").value.trim()&&!confirm("Replace your existing note with a draft?"))return
 const tags=playbooks[chosen()].checks
 const focus=rows.filter(r=>!tags.length||tags.includes(r.name))
 const lines=focus.filter(r=>r.changed||r.status!=="OK").map(r=>r.name+": "+(r.changed?r.before+" → ":"")+r.status)
 const note=[current.provenance==="synthetic"?"Practice case":"Local snapshot",chosen()+" · "+current.captured_at,...(lines.length?lines:["No exceptions in the selected checks."]),playbooks[chosen()].text,"Caller confirmation: "].join("\n")
 $("notes").value=note.slice(0,1000);$("notes").focus()
}


{const name=new URLSearchParams(location.search).get("ticket");if(PracticeTickets.names.includes(name)){const pair=PracticeTickets.pair(name);generation++;current=pair[1];baseline=pair[0];$("confirm").checked=false;$("filter").value="all";resetNotes();const symptom=["printer","slow","network","updates"].includes(name)?name:"general";document.querySelector('input[value="'+symptom+'"]').checked=true;updateTriage();message("Loaded practice ticket: "+name+". Confirm same endpoint and volume to compare.");}}
