let ENT_ACT="",PWD_ACT="",DATA_ACT=null,CACHE=[],INDICE=0,FILAS_VIS=8,ANIO_SEL="2027",ES_LOCAL=(location.hostname==="localhost");
const QS=new URLSearchParams(location.search),CLI_Q=(QS.get("c")||QS.get("u")||"").trim().toUpperCase();
if(CLI_Q){document.getElementById("entInput").value=CLI_Q;document.getElementById("lockSub").textContent="PORTAL CIFRADO AES-256 // "+CLI_Q}
document.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("keydown",e=>{if(e.key==="F12"||(e.ctrlKey&&["u","U","s","S","i","I","j","J"].includes(e.key))){e.preventDefault();expulsarSeguridad()}});
setInterval(()=>{if(!ES_LOCAL&&(window.outerWidth-window.innerWidth>190||window.outerHeight-window.innerHeight>190))expulsarSeguridad()},1500);
function expulsarSeguridad(){sessionStorage.clear();DATA_ACT=null;CACHE=[];document.body.innerHTML='<div style="display:flex;height:100vh;align-items:center;justify-content:center;background:#03050a;color:#FF0000;font-family:Segoe UI,sans-serif;font-size:20px;font-weight:900;">SESI&Oacute;N CERRADA POR SEGURIDAD</div>'}
function tickReloj(){const n=new Date();document.getElementById("reloj").textContent=n.toLocaleTimeString("es-MX",{hour12:false});document.getElementById("fechaHoy").textContent=n.toLocaleDateString("es-MX",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}
setInterval(tickReloj,1000);tickReloj();
async function sha256Hex(txt){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(txt));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}
function b64ToBuf(b64){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
async function descifrarVault(v,ent,pwd){
  const km=await crypto.subtle.importKey("raw",new TextEncoder().encode(ent+":"+pwd),{name:"PBKDF2"},false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:b64ToBuf(v.s),iterations:15000,hash:"SHA-256"},km,{name:"AES-GCM",length:256},false,["decrypt"]);
  const dec=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64ToBuf(v.i)},key,b64ToBuf(v.c));
  return JSON.parse(new TextDecoder().decode(dec));
}
async function desbloquearPortal(){
  const ent=(document.getElementById("entInput").value||"").trim().toUpperCase(),pwd=(document.getElementById("pinInput").value||"").trim();
  if(!ent||!pwd){document.getElementById("pinErr").textContent="INGRESA USUARIO/CLIENTE Y CONTRASEÑA";return}
  const vid=(await sha256Hex("VAULT|"+ent+"|"+pwd)).slice(0,24);
  cargarVault(vid,ent,pwd,ok=>{
    if(ok){sessionStorage.removeItem("ALCOM_LOCK");ENT_ACT=ent;PWD_ACT=pwd;(document.getElementById('chkRem')&&document.getElementById('chkRem').checked?localStorage:sessionStorage).setItem("ALCOM_ENT",ent);(document.getElementById('chkRem')&&document.getElementById('chkRem').checked?localStorage:sessionStorage).setItem("ALCOM_PWD",pwd);document.getElementById("lockScreen").style.display="none";document.getElementById("hdrTit").textContent="ALCOM INTERNACIONAL // "+ent;if(ES_LOCAL&&ent==="INTERNO_ALCOM")document.querySelectorAll(".loc-only").forEach(b=>b.style.display="inline-block");setInterval(()=>cargarVault(vid,ENT_ACT,PWD_ACT),20000)}
    else{document.getElementById("pinErr").textContent="CREDENCIALES INVÁLIDAS O BÓVEDA NO SINCRONIZADA"}
  });
}
function cargarVault(vid,ent,pwd,cb){
  const old=document.getElementById("scrVault");if(old)old.remove();window.VAULT_ENC=null;
  const s=document.createElement("script");s.id="scrVault";s.src="vault_"+vid+".js?t="+Date.now();
  s.onload=async()=>{try{if(window.VAULT_ENC){const d=await descifrarVault(window.VAULT_ENC,ent,pwd);renderTodo(d);if(cb)cb(true)}else if(cb)cb(false)}catch(e){if(cb)cb(false)}};
  s.onerror=()=>{if(cb)cb(false)};document.body.appendChild(s);
}
window.addEventListener("load",()=>{const se=(localStorage.getItem("ALCOM_ENT")||sessionStorage.getItem("ALCOM_ENT")),sp=(localStorage.getItem("ALCOM_PWD")||sessionStorage.getItem("ALCOM_PWD"));if(se&&sp){document.getElementById("entInput").value=se;document.getElementById("pinInput").value=sp;desbloquearPortal()}});
function renderTodo(d){
  DATA_ACT=d;const k=d.kpis||{};document.getElementById("kpiTotal").textContent=k.total||0;document.getElementById("kpiVerde").textContent=k.verdes||0;
  document.getElementById("kpiVerdePct").textContent=(k.pctVerde||100)+"% efectividad verde hoy";document.getElementById("kpiRojo").textContent=k.rojosTotal||0;
  document.getElementById("kpiRojoSub").textContent=(k.enRojo||0)+" adentro de rojo \u2022 "+(k.rojosSalidos||0)+" liberados hoy";
  document.getElementById("kpiProc").textContent=k.enProceso||0;document.getElementById("lblSync").textContent="B\u00d3VEDA CIFRADA: "+(d.actualizado||"--:--:--");
  const tk=document.getElementById("tickerTexto");if(tk&&d.ticker&&tk.textContent!==d.ticker)tk.textContent=d.ticker;
  const nf=d.filas||[];if(JSON.stringify(nf)!==JSON.stringify(CACHE)){CACHE=nf;INDICE=0;pintarTabla(true)}
  renderFact();initExpSelector();
}
function pintarTabla(reset){
  const tb=document.getElementById("tablaCuerpo"),q=(document.getElementById("buscador").value||"").trim().toUpperCase(),ad=document.getElementById("filtroAduana").value;
  const fil=CACHE.filter(f=>(!ad||f.aduana===ad)&&(!q||(f.trafico+f.pedimento+f.cliente+f.aduana).toUpperCase().includes(q)));
  const tot=fil.length;if(reset)INDICE=0;
  if(!tot){tb.innerHTML='<tr><td colspan="10" style="text-align:center;color:#94a3b8;padding:24px;">Sin operaciones activas en filtro</td></tr>';document.getElementById("lblPag").textContent="0 OPERACIONES";return}
  let vis=[];if(tot<=FILAS_VIS||q||ad){vis=fil;document.getElementById("lblPag").textContent="VISTA COMPLETA ("+tot+")"}else{for(let i=0;i<FILAS_VIS;i++)vis.push(fil[(INDICE+i)%tot]);document.getElementById("lblPag").textContent="CADENA ("+(INDICE+1)+"-"+(((INDICE+FILAS_VIS-1)%tot)+1)+" DE "+tot+")"}
  tb.innerHTML=vis.map(f=>{
    const gi=CACHE.indexOf(f),docs=(f.cuenta_gastos?"CG ":"")+(f.expediente_comercio?"EXP ":"")+(f.url_qr?"QR":"");
    return '<tr class="'+f.claseFila+'" onclick="abrirExpediente('+gi+')"><td><b>'+f.aduana+'</b></td><td style="color:#38bdf8;font-weight:800">'+f.trafico+'</td><td>'+f.pedimento+'</td><td>'+f.cliente+'</td><td style="font-size:11.5px">'+f.pagado+'</td><td>'+f.reconocimiento+'</td><td>'+f.desaduanado+'</td><td style="font-size:11.5px">'+f.ejecutivo+'</td><td style="color:#00E676;font-size:11px;font-weight:800">'+(docs||"-")+'</td><td><span class="pill '+f.clasePill+'">'+f.estatus+'</span></td></tr>';
  }).join("");
}
setInterval(()=>{const q=(document.getElementById("buscador").value||"").trim(),ad=document.getElementById("filtroAduana").value;if(!q&&!ad&&CACHE.length>FILAS_VIS){INDICE=(INDICE+1)%CACHE.length;pintarTabla(false)}},3500);
function abrirExpediente(idx){
  const f=CACHE[idx];if(!f)return;
  const qrU=f.doda_int?("https://pecem.mat.sat.gob.mx/app/qr/ce/faces/pages/mobile/validadorqr.jsf?D1=16&D2=1&D3="+encodeURIComponent(f.doda_int)):f.url_qr;const qrBtn=qrU?'<a href="'+qrU+'" target="_blank" class="tab-btn act" style="text-decoration:none;">VALIDADOR QR SAT &rarr;</a>':"";
  const movs=(f.movimientos||[]).map(m=>'<tr><td style="padding:5px;border-bottom:1px solid #1e293b;">'+m.Situacion+'</td><td style="padding:5px;border-bottom:1px solid #1e293b;">'+m.Detalle+'</td><td style="padding:5px;border-bottom:1px solid #1e293b;">'+m.Fecha+'</td></tr>').join("");
  document.getElementById("modalBody").innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:10px;margin-bottom:12px;"><h2 style="color:#38bdf8;font-size:17px;">EXPEDIENTE DIGITAL 360 // '+f.trafico+' (3614-'+f.pedimento+')</h2><button class="tab-btn" onclick="document.getElementById(\'modalExp\').style.display=\'none\'">CERRAR X</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px;margin-bottom:12px;"><div><b>Cliente:</b> '+f.cliente+' ('+f.rfc+')</div><div><b>Aduana:</b> '+f.aduana+'</div><div><b>Firma Validaci&oacute;n:</b> '+(f.firma_val||"PENDIENTE")+'</div><div><b>Transacci&oacute;n SAT:</b> '+(f.tran_sat||"PENDIENTE")+'</div><div><b>DODA N&uacute;mero de Integraci&oacute;n:</b> '+(f.doda_int||"-")+'</div><div><b>Aviso de Cruce (AVC):</b> '+(f.avc_num||"-")+'</div><div><b>Reconocimiento:</b> '+f.reconocimiento+'</div><div><b>Desaduanado:</b> '+f.desaduanado+'</div></div><div id="box360" style="margin-bottom:12px;color:#38bdf8;font-size:12px;">Consultando COVE, Mercanc&iacute;as USD e Impuestos MXN en vivo...</div><table><thead><tr><th>Situaci&oacute;n SAT</th><th>Detalle</th><th>Fecha</th></tr></thead><tbody>'+(movs||'<tr><td colspan="3">En espera de movimientos SAT</td></tr>')+'</tbody></table><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;"><button class="tab-btn act" onclick="window.print()">DESCARGAR / IMPRIMIR PDF OFICIAL</button>'+qrBtn+'</div>';
  document.getElementById("modalExp").style.display="flex";
  if(ES_LOCAL){fetch("/api/detalle_pedimento?ped="+encodeURIComponent(f.pedimento)+"&traf="+encodeURIComponent(f.trafico)).then(r=>r.json()).then(d=>{
    if(!d.ok){document.getElementById("box360").innerHTML="";return}
    const mc=(d.mercancias||[]).map(x=>'<tr><td style="padding:4px;border-bottom:1px solid #1e293b;"><button type="button" onclick="copiarCove(this)" data-c="'+x.EDOC+'" data-f="'+(x.FAC||"-")+'" data-i="'+(x.INC||"-")+'" style="background:none;border:none;color:#00FF00;font-weight:800;text-decoration:underline;cursor:pointer;padding:0;">'+x.EDOC+'</button></td><td style="padding:4px;border-bottom:1px solid #1e293b;">'+(x.FAC||"-")+'</td><td style="padding:4px;border-bottom:1px solid #1e293b;">'+x.M605DSCMCIA+'</td><td style="padding:4px;border-bottom:1px solid #1e293b;">'+x.F605CANUMC+' '+x.C605UNIUMC+'</td><td style="padding:4px;border-bottom:1px solid #1e293b;font-weight:800;">$'+x.F605VALDOL+' USD</td></tr>').join("");
    const im=(d.impuestos||[]).map(x=>'<span style="background:#0f172a;border:1px solid #38bdf8;padding:3px 8px;border-radius:8px;margin-right:6px;"><b>'+x.C008CVECON+':</b> $'+x.N008IMPCON+' MXN</span>').join("");
    document.getElementById("box360").innerHTML='<h3 style="font-size:12px;color:#00E676;margin-bottom:6px;">COVE VUCEM &amp; MERCANC&Iacute;AS DECLARADAS</h3><table style="margin-bottom:8px;"><thead><tr><th>COVE e-Document</th><th>Factura</th><th>Descripci&oacute;n Mercanc&iacute;a</th><th>Cantidad</th><th>Valor USD</th></tr></thead><tbody>'+(mc||'<tr><td colspan="5">Sin mercanc&iacute;as COVE vinculadas a&uacute;n</td></tr>')+'</tbody></table><div style="margin-top:6px;">'+im+'</div>';
  })}
}
function initExpSelector(){const ex=DATA_ACT.expedientes_anuales||{},ks=Object.keys(ex),s=document.getElementById("selCliExp");if(ks.length&&s.options.length!==ks.length){s.innerHTML=ks.map(k=>'<option value="'+k+'">'+k+'</option>').join("");renderExpAnual()}}
function renderExpAnual(){
  const cli=document.getElementById("selCliExp").value,mapa=(DATA_ACT.expedientes_anuales||{})[cli]||{},anios=Object.keys(mapa).sort().reverse();
  if(!anios.length)return;if(!anios.includes(ANIO_SEL))ANIO_SEL=anios[0];
  document.getElementById("subAnios").innerHTML=anios.map(y=>'<button class="tab-btn '+(y===ANIO_SEL?"act":"")+'" onclick="ANIO_SEL=\''+y+'\';renderExpAnual()">A&Ntilde;O '+y+'</button>').join("");
  const lst=mapa[ANIO_SEL]||[];
  document.getElementById("cuerpoExpAnual").innerHTML='<table><thead><tr><th>#</th><th>Documento Requerido (Regla 1.4.14)</th><th>Tipo</th><th>Estatus</th></tr></thead><tbody>'+lst.map(x=>'<tr><td><b>'+x.num+'</b></td><td>'+x.doc+'</td><td>'+x.tipo+'</td><td style="color:'+(x.estado==="COMPLETO"?"#00FF00":"#FF0000")+';font-weight:800;">'+x.estado+'</td></tr>').join("")+'</tbody></table>';
}
function renderFact(){document.getElementById("listaFactCli").innerHTML='<table><thead><tr><th>Tr&aacute;fico</th><th>Pedimento</th><th>Cliente</th><th>Cuenta de Gastos</th><th>Expediente Comercio</th></tr></thead><tbody>'+CACHE.map(f=>'<tr><td>'+f.trafico+'</td><td>'+f.pedimento+'</td><td>'+f.cliente+'</td><td style="color:'+(f.cuenta_gastos?"#00FF00":"#94a3b8")+'">'+(f.cuenta_gastos?"DISPONIBLE":"PENDIENTE")+'</td><td style="color:'+(f.expediente_comercio?"#00FF00":"#94a3b8")+'">'+(f.expediente_comercio?"DISPONIBLE":"PENDIENTE")+'</td></tr>').join("")+'</tbody></table>'}
function exportarCsv(){const csv=["Aduana,Trafico,Pedimento,Cliente,Pagado,Reconocimiento,Desaduanado,Estatus"].concat(CACHE.map(f=>[f.aduana,f.trafico,f.pedimento,'"'+f.cliente+'"',f.pagado,f.reconocimiento,f.desaduanado,f.estatus].join(","))).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="ALCOM_Reporte_"+new Date().toISOString().slice(0,10)+".csv";a.click()}
function abrirTab(id,btn){document.querySelectorAll("#tabsMain .tab-btn").forEach(b=>b.classList.remove("act"));if(btn)btn.classList.add("act");["tabCruces","tabExpAnual","tabFact","tabDir","tabBuzonFac","tabGestorExp","tabSeguridad"].forEach(t=>document.getElementById(t).style.display="none");document.getElementById(id).style.display="block";if(id==="tabDir"||id==="tabSeguridad")cargarLocal()}
function cargarLocal(){fetch("/api/estado").then(r=>r.json()).then(d=>{document.getElementById("dirDump").textContent=JSON.stringify({direccion:d.direccion_kpis,aduanet_m3:d.m3_stats,hw:d.hw,ultimo_sync:d.ultimo_sync},null,2);document.getElementById("segDump").textContent=JSON.stringify({accesos:d.accesos,nube_proveedor:d.nube.proveedor_activo},null,2)})}
function guardarPass(){fetch("/api/accesos/guardar",{method:"POST",body:JSON.stringify({rol:document.getElementById("accRol").value,clave:document.getElementById("accPass").value})}).then(r=>r.json()).then(d=>{alert(d.ok?"Contrasena actualizada":"Error: "+d.error);cargarLocal()})}
function expMig(){const c=prompt("Define una Llave Maestra temporal para exportar a otra PC:");if(c)fetch("/api/migracion/exportar",{method:"POST",body:JSON.stringify({clave:c})}).then(r=>r.json()).then(d=>alert("Archivo generado: "+d.archivo))}
function crearSnap(){fetch("/api/respaldos/crear",{method:"POST",body:JSON.stringify({etiqueta:"MANUAL"})}).then(()=>alert("Snapshot sellado"))}
function subirDocFact(){const fi=document.getElementById("fArch").files[0];if(!fi)return;const rd=new FileReader();rd.onload=()=>{const b64=rd.result.split(",")[1];fetch("/api/facturacion/subir",{method:"POST",body:JSON.stringify({trafico:document.getElementById("fTraf").value,cliente:document.getElementById("fCli").value,tipo:document.getElementById("fTipo").value,nombre:fi.name,b64:b64})}).then(r=>r.json()).then(d=>{document.getElementById("msgFact").textContent="Subido: "+d.archivo})};rd.readAsDataURL(fi)}
function cargarGestor(){const c=document.getElementById("gCli").value,y=document.getElementById("gAnio").value;fetch("/api/expediente?cli="+encodeURIComponent(c)+"&anio="+y).then(r=>r.json()).then(d=>{window._GITEMS=d.items;document.getElementById("gestorLista").innerHTML=d.items.map((x,i)=>'<div style="display:flex;justify-content:space-between;padding:6px;border-bottom:1px solid #1e293b;"><span><b>'+x.num+'</b> '+x.doc+'</span><select class="inp" onchange="window._GITEMS['+i+'].estado=this.value;guardarGestor()"><option '+(x.estado==="PENDIENTE"?"selected":"")+'>PENDIENTE</option><option '+(x.estado==="EN_REVISION"?"selected":"")+'>EN_REVISION</option><option '+(x.estado==="APROBADO_DIGITAL"?"selected":"")+'>APROBADO_DIGITAL</option><option '+(x.estado==="COMPLETO"?"selected":"")+'>COMPLETO</option></select></div>').join("")})}
function guardarGestor(){fetch("/api/expediente/guardar",{method:"POST",body:JSON.stringify({cli:document.getElementById("gCli").value,anio:document.getElementById("gAnio").value,items:window._GITEMS})})}
function enviarRecExp(){fetch("/api/expediente/recordatorio",{method:"POST",body:JSON.stringify({cli:document.getElementById("gCli").value,anio:document.getElementById("gAnio").value})}).then(r=>r.json()).then(d=>alert(d.ok?"Recordatorio enviado ("+d.pendientes+" pendientes)":"Sin pendientes o sin correos"))}
function guardarM3(){fetch('/api/m3/guardar',{method:'POST',body:JSON.stringify({usuario:document.getElementById('m3Usr').value,clave:document.getElementById('m3Pwd').value,idra:document.getElementById('m3Idra').value})}).then(r=>r.json()).then(d=>{alert(d.ok?'Credenciales AM3 cifradas con DPAPI':'Error')})}
function syncM3(){fetch('/api/m3/sync',{method:'POST'}).then(r=>r.json()).then(d=>{alert('AM3 Sincronizado: '+d.total+' operaciones AC-');cargarLocal()})}
function copiarCove(b){const c=b.dataset.c,f=b.dataset.f,i=b.dataset.i;if(navigator.clipboard)navigator.clipboard.writeText(c);alert("COVE e-Document: "+c+" | Factura: "+f+" | Incoterm: "+i+" (Copiado)");}

function cerrarSesion(){sessionStorage.setItem("ALCOM_LOCK","1");localStorage.removeItem("ALCOM_ENT");localStorage.removeItem("ALCOM_PWD");sessionStorage.removeItem("ALCOM_ENT");sessionStorage.removeItem("ALCOM_PWD");location.reload();}
window.addEventListener("DOMContentLoaded",()=>{const fh=document.getElementById("fechaHoy");if(fh&&!document.getElementById("btnOutTop")){const b=document.createElement("button");b.id="btnOutTop";b.className="tab-btn";b.textContent="CERRAR SESION";b.style.cssText="margin-top:6px;padding:3px 10px;font-size:10.5px;border-color:#FF1744;color:#FF1744;cursor:pointer;display:inline-block;";b.onclick=cerrarSesion;fh.parentElement.appendChild(b);}const u=localStorage.getItem("ALCOM_ENT")||sessionStorage.getItem("ALCOM_ENT"),p=localStorage.getItem("ALCOM_PWD")||sessionStorage.getItem("ALCOM_PWD");if(u&&p){document.getElementById("entInput").value=u;document.getElementById("pinInput").value=p;desbloquearPortal();}else if(ES_LOCAL&&!sessionStorage.getItem("ALCOM_LOCK")){fetch("/api/auto_sesion").then(r=>r.json()).then(d=>{if(d.ok){localStorage.setItem("ALCOM_ENT",d.u);localStorage.setItem("ALCOM_PWD",d.p);document.getElementById("entInput").value=d.u;document.getElementById("pinInput").value=d.p;desbloquearPortal();}});}});