(function(root,factory){const api=factory(typeof module==="object"&&module.exports?require("./engine.js"):root.Endpoint);if(typeof module==="object"&&module.exports)module.exports=api;else root.PracticeTickets=api;})(globalThis,function(E){
"use strict";
const names=["printer","slow","network","updates","linux","missing"];
function pair(name){if(!names.includes(name))throw Error("Unknown practice ticket");const before=E.sample("before"),after=E.sample("after"),id=10+names.indexOf(name);for(const [i,r] of [before,after].entries()){r.device="LAB-"+id;r.snapshot_id=name+"-"+(i?"after":"before");r.metrics={...E.sample("after").metrics,dns_resolved:true};}
if(name==="printer")before.metrics.spooler="Stopped";
if(name==="slow")Object.assign(before.metrics,{storage_free:14000,memory_free:1500,cpu_percent:92});
if(name==="network")before.metrics.dns_resolved=false;
if(name==="updates")before.metrics.reboot_indicator=true;
if(name==="linux")for(const r of [before,after]){r.platform="linux";for(const k of ["eventlog","spooler","firewall_enabled","defender_enabled","reboot_indicator","system_errors_sample","machine_apps_count"])r.metrics[k]=null;}if(name==="linux")before.metrics.storage_free=8000;
if(name==="missing")for(const k of Object.keys(before.metrics))before.metrics[k]=null;
return [E.validate(before),E.validate(after)];}
function fleet(){const rows=[];for(let d=1;d<=100;d++){const p=pair(names[(d-1)%names.length]);for(let t=0;t<10;t++){const r=JSON.parse(JSON.stringify(p[t<5?0:1]));r.device="LAB-"+(1000+d);r.snapshot_id="fleet-"+d+"-"+t;r.captured_at=new Date(Date.UTC(2026,0,12,0,t*30)).toISOString();rows.push(E.validate(r));}}return rows;}
function get(name){if(name==="fleet")return fleet().map(r=>JSON.stringify(r)).join("\n")+"\n";const m=/^(printer|slow|network|updates|linux|missing)-(before|after)$/.exec(name);if(!m)throw Error("Unknown file");return JSON.stringify(pair(m[1])[m[2]==="before"?0:1],null,2)+"\n";}
return {names,pair,fleet,get};});
