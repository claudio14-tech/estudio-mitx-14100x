const main = document.querySelector('#main');
const key = 'mitx-cuaderno-2026-v1';
const blank = () => ({checks:{}, notes:[], dates:{}, answers:{}});
let state;
try { state = JSON.parse(localStorage.getItem(key)) || blank(); } catch { state = blank(); }
const save = () => localStorage.setItem(key, JSON.stringify(state));
const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const week = n => n === 12 ? 'Repaso final' : 'Semana ' + n;
const tabNames = ['Ideas y conceptos','Guion de audio','Práctica guiada','Material original'];
const steps = ['Lee el resumen y explica la idea con tus palabras','Lee o escucha el guion y consulta el original','Resuelve la práctica guiada y revisa la retroalimentación','Consulta los ejercicios de MIT Learn y anota qué repasar'];
const types = ['Duda','Concepto difícil','Repaso pendiente'];
const current = () => location.hash.slice(1).split('/');
const idx = () => Math.min(12, Math.max(1, Number(current()[1]) || 1));
const unitOptions = (n, all = false) => (all ? '<option value="0">Todas las unidades</option>' : '') + lessons.map((l,i) => '<option value="'+(i+1)+'" '+(i+1===n?'selected':'')+'>'+week(i+1)+' · '+esc(l[0])+'</option>').join('');
const check = (id, label) => '<label class="check"><input type="checkbox" data-check="'+id+'" '+(state.checks[id]?'checked':'')+'> '+label+'</label>';
const link = (url, name) => '<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(name)+' ↗</a>';
const dl = (name, content, type) => {
 const url = URL.createObjectURL(new Blob([content],{type}));
 const a = document.createElement('a');
 a.href = url;
 a.download = name;
 a.click();
 setTimeout(() => URL.revokeObjectURL(url),1000);
};
function sidebar() {
 const [view] = current();
 const count = lessons.filter((_,i) => state.checks['u'+(i+1)]).length;
 document.querySelector('#sidebar').innerHTML = '<div class="progress"><strong>Tu avance</strong><progress value="'+count+'" max="12" aria-label="Unidades estudiadas"></progress><span>'+count+' de 12 unidades marcadas como estudiadas</span></div><details class="unit-menu" '+(innerWidth>640?'open':'')+'><summary>Ir a una unidad</summary><h2>Unidades</h2><div class="unit-list">'+lessons.map((l,i) => '<a class="unit-link" href="#unidad/'+(i+1)+'" '+((!view||view==='unidad')&&idx()===i+1?'aria-current="page"':'')+'><span>'+(state.checks['u'+(i+1)]?'✓':String(i+1).padStart(2,'0'))+'</span><span>'+esc(l[0])+'</span></a>').join('')+'</div></details>';
 document.querySelectorAll('[data-view]').forEach(a => {
  if(a.dataset.view===(view||'unidad'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
}
function materials({n=0,kind='',query='',local=false}={}) {
 const matches = [];
 archive.forEach((group,g) => {
  const m = group.title.match(/^Semana (\d+)/);
  const unit = m ? Number(m[1]) : /repaso|simulacro/i.test(group.title) ? 12 : 0;
  if(n && unit!==n)return;
  group.rows.forEach((r,i) => {
   const hasLocal = r.links.some(([,url]) => url.startsWith('originales/'));
   if((kind && r.kind!==kind)||(local&&!hasLocal)||!norm(r.name+' '+r.group+' '+group.title).includes(norm(query)))return;
   matches.push('<div class="row"><div><strong>'+esc(r.name)+'</strong><small class="quiet">'+esc(r.kind+' · '+(r.group||group.title))+'</small><div class="links">'+r.links.filter(([,url])=>!local||url.startsWith('originales/')).map(([label,url],j)=>link(url,j===0&&label===r.name?'Abrir original':label)).join('')+'</div></div>'+check('m'+g+'-'+i,'Estudiado')+'</div>');
  });
 });
 return '<p class="quiet">'+matches.length+' materiales</p>'+(matches.join('')||'<p>Sin resultados para estos filtros.</p>');
}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()}
function unit() {
 const n = idx();
 const tab = Math.min(3,Math.max(0,Number(current()[2])||0));
 const [title,source,summary,explain,example,script,questions] = lessons[n-1];
 const exampleCard = '<section class="card example"><h2>Ejemplo resuelto</h2><p>'+esc(example)+'</p></section>';
 const panels = [
  '<div class="cards"><section class="card"><h2>Resumen</h2><p>'+esc(summary)+'</p></section><section class="card"><h2>Explicación</h2><p>'+esc(explain)+'</p></section></div>'+exampleCard+'<div class="actions"><a class="button primary" href="#unidad/'+n+'/1">Seguir al guion de audio →</a></div>',
  '<section class="card"><h2>Guion en español</h2><p class="quiet">Síntesis narrada a partir de los materiales de la unidad.</p><p id="script">'+esc(script)+'</p><div class="actions"><button class="primary" data-audio="play">Escuchar</button><button data-audio="stop">Detener</button><button data-audio="download">Descargar texto</button></div><p id="audio-status" class="quiet" role="status"></p></section><a class="button" href="#unidad/'+n+'/2">Ir a práctica guiada →</a>',
  exampleCard+questions.map(([q,...rest],i)=>{
   const order = [0,1,2].map((_,j)=>(j+n+i)%3);
   const id='q'+n+'-'+i;
   return '<form class="card quiz" data-q="'+i+'"><fieldset><legend>'+esc(q)+'</legend>'+order.map(j=>'<label class="option"><input required type="radio" name="option" value="'+j+'" '+(state.answers[id]===j?'checked':'')+'> '+esc(rest[j])+'</label>').join('')+'</fieldset><button>Comprobar</button> <button type="button" data-hint="'+i+'">Ver pista</button><p role="status" class="feedback">'+(Object.hasOwn(state.answers,id)?(state.answers[id]===0?'Correcto. ':'Revisa tu respuesta. ')+esc(rest[3]):'')+'</p></form>';
  }).join('')+'<a class="button" href="#unidad/'+n+'/3">Ver ejercicios de MIT Learn →</a>',
  '<section class="card"><div class="filters"><label>Tipo <select id="unit-kind"><option value="">Todos</option><option>Lecturas</option><option>Videos</option><option>Ejercicios</option><option>MIT Learn</option></select></label></div><div id="results">'+materials({n})+'</div></section>'
 ];
 main.innerHTML = '<section class="hero"><div class="hero-graphic" aria-hidden="true"></div><div class="eyebrow">'+week(n)+'</div><h1>'+esc(title)+'</h1><p>'+esc(source)+'</p><a class="button" href="#registro/'+n+'">Anotar duda o repaso</a></section><nav class="tabs" aria-label="Estudio de la unidad">'+tabNames.map((t,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+t+'</button>').join('')+'</nav>'+ (tab!==3?'<p class="source">Contenido generado para estudiar · Base de MITx: '+esc(source)+'</p>':'') + panels[tab] + '<div class="card">'+check('u'+n,'Marcar unidad como estudiada')+'</div><div class="actions">'+(n>1?'<a class="button" href="#unidad/'+(n-1)+'">← Unidad anterior</a>':'')+(n<12?'<a class="button" href="#unidad/'+(n+1)+'">Siguiente unidad →</a>':'')+'</div>';
}
function library(){
 main.innerHTML = '<section class="hero"><div class="hero-graphic" aria-hidden="true"></div><div class="eyebrow">MITx · Material original</div><h1>Biblioteca</h1><p>Apuntes, transcripciones, videos y actividades de la edición 2T2026.</p></section><section class="card"><div class="filters"><label>Buscar <input id="query" type="search" placeholder="Ej. elasticidad, monopoly"></label><label>Unidad <select id="lib-unit">'+unitOptions(0,true)+'</select></label><label>Tipo <select id="lib-kind"><option value="">Todos</option><option>Lecturas</option><option>Videos</option><option>Ejercicios</option><option>MIT Learn</option></select></label><label class="check"><input type="checkbox" id="lib-local"> Solo archivos descargados</label></div><p class="quiet">Los enlaces a MIT Learn pueden requerir sesión. Los videos se abren desde la fuente original.</p><details><summary>Bibliografía del programa</summary><p>Jeffrey M. Perloff, <em>Microeconomics</em>, 7.ª edición, Pearson, 2016. El programa lo indica como texto opcional.</p>'+link('originales/Documentos_del_curso/PDF/Programa_Syllabus.pdf#page=4','Consultar programa, pág. 4')+'</details><div id="results">'+materials()+'</div></section>';
}
function plan(){
 const n=idx();
 main.innerHTML = '<section class="hero"><div class="eyebrow">Plan reutilizable</div><h1>Plan de estudio</h1><p>Repite la secuencia en cada unidad. El programa oficial estima unas 12 horas semanales para el conjunto de clases, lecturas y tareas.</p></section><section class="card"><h2>Preparar una semana</h2><div class="filters"><label>Unidad <select id="plan-unit">'+unitOptions(n)+'</select></label><label>Fecha prevista <input id="plan-date" type="date" value="'+esc(state.dates[n]||'')+'"></label></div><ol>'+steps.map((s,i)=>'<li class="row">'+check('p'+n+'-'+i,s)+'</li>').join('')+'</ol><div class="actions"><a class="button primary" href="#unidad/'+n+'">Abrir unidad</a><a class="button" href="#registro/'+n+'">Registrar un repaso</a></div></section><section class="card"><h2>Fechas planificadas</h2>'+Object.entries(state.dates).filter(([,d])=>d).sort((a,b)=>a[1].localeCompare(b[1])).map(([u,d])=>'<div class="row"><a href="#plan/'+u+'">'+week(Number(u))+'</a><time>'+esc(d)+'</time></div>').join('')+(Object.values(state.dates).some(Boolean)?'':'<p>Agrega una fecha para incluir la unidad aquí.</p>')+'</section>';
}
function register(){
 const n=idx();
 main.innerHTML = '<section class="hero"><div class="eyebrow">Cuaderno personal</div><h1>Registro de estudio</h1><p>Guarda dudas, conceptos difíciles y repasos con la unidad a la que corresponden.</p></section><form id="note-form" class="card"><h2>Nueva anotación</h2><div class="filters"><label>Unidad <select name="unit">'+unitOptions(n)+'</select></label><label>Tipo <select name="type">'+types.map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Fecha de repaso <input type="date" name="date"></label></div><label for="note-text">Anotación</label><textarea id="note-text" name="text" rows="3" maxlength="2500" required></textarea><div class="actions"><button class="primary">Guardar anotación</button></div></form><section class="card"><h2>Anotaciones</h2><label class="check"><input type="checkbox" id="pending"> Mostrar solo pendientes</label><div id="notes"></div></section><section class="card"><h2>Respaldo</h2><p>El registro se guarda en este navegador. Exporta una copia para llevar tu avance a otro dispositivo.</p><div class="actions"><button id="export">Exportar progreso</button><label>Importar copia <input id="import" type="file" accept=".json,application/json"></label></div><p id="import-status" role="status"></p></section>';
 renderNotes();
}
function renderNotes(){
 const pending=document.querySelector('#pending').checked;
 document.querySelector('#notes').innerHTML=state.notes.filter(n=>!pending||!n.done).map(n=>'<article class="row"><div><strong>'+esc(n.type)+' · <a href="#unidad/'+n.unit+'">'+week(n.unit)+'</a></strong><p class="note">'+esc(n.text)+'</p><span class="quiet">'+(n.date?'Repasar el '+esc(n.date):'Sin fecha de repaso')+'</span></div><div><label class="check"><input type="checkbox" data-done="'+esc(n.id)+'" '+(n.done?'checked':'')+'> Resuelto</label><button type="button" data-delete="'+esc(n.id)+'">Eliminar</button></div></article>').join('')||'<p class="notice">Sin anotaciones en esta vista.</p>';
}
function render(){
 window.speechSynthesis?.cancel();
 sidebar();
 const [view]=current();
 if(view==='biblioteca')library();
 else if(view==='plan')plan();
 else if(view==='registro')register();
 else unit();
}
function filterLibrary(){
 document.querySelector('#results').innerHTML=materials({query:document.querySelector('#query').value,n:Number(document.querySelector('#lib-unit').value),kind:document.querySelector('#lib-kind').value,local:document.querySelector('#lib-local').checked});
}
function importState(data){
 const clean=blank();
 for(const field of ['checks','dates','answers']){
  if(!data[field]||typeof data[field]!=='object'||Array.isArray(data[field]))throw Error();
 }
 if(!Array.isArray(data.notes))throw Error();
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
 for(const [k,v] of Object.entries(data.checks)) if(/^(u\d+|[mp]\d+-\d+)$/.test(k)&&typeof v==='boolean')clean.checks[k]=v;
 for(const [k,v] of Object.entries(data.dates)) if(/^(?:[1-9]|1[0-2])$/.test(k)&&validDate(v))clean.dates[k]=v;
 for(const [k,v] of Object.entries(data.answers)) if(/^q\d+-\d+$/.test(k)&&[0,1,2].includes(v))clean.answers[k]=v;
 clean.notes=data.notes.filter(n=>n&&types.includes(n.type)&&Number.isInteger(n.unit)&&n.unit>=1&&n.unit<=12&&typeof n.text==='string').map(n=>({id:crypto.randomUUID(),type:n.type,unit:n.unit,text:n.text.slice(0,2500),date:validDate(n.date)?n.date:'',done:n.done===true}));
 return clean;
}
main.addEventListener('input',e=>{if(e.target.id==='query')filterLibrary()});
main.addEventListener('change',async e=>{
 const t=e.target;
 if(t.dataset.check){state.checks[t.dataset.check]=t.checked;save();if(t.dataset.check.startsWith('u'))sidebar()}
 else if(t.dataset.done){state.notes.find(n=>n.id===t.dataset.done).done=t.checked;save();renderNotes()}
 else if(t.id==='pending')renderNotes();
 else if(t.id==='plan-unit')location.hash='plan/'+t.value;
 else if(t.id==='plan-date'){state.dates[idx()]=t.value;save();plan()}
 else if(t.id==='unit-kind')document.querySelector('#results').innerHTML=materials({n:idx(),kind:t.value});
 else if(['lib-unit','lib-kind','lib-local'].includes(t.id))filterLibrary();
 else if(t.id==='import'&&t.files[0]){
  const status=document.querySelector('#import-status');
  try{
   const next=importState(JSON.parse(await t.files[0].text()));
   if(!confirm('¿Reemplazar el progreso de este navegador con la copia seleccionada?')){t.value='';return}
   state=next;save();sidebar();renderNotes();status.textContent='Copia importada.';
  }catch{status.textContent='El archivo no es un respaldo válido.'}
  t.value='';
 }
});
main.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab!==undefined)location.hash='unidad/'+idx()+'/'+b.dataset.tab;
 if(b.dataset.audio){
  const script=lessons[idx()-1][5];
  const status=document.querySelector('#audio-status');
  if(b.dataset.audio==='download'){dl('MITx-guion-'+idx()+'.txt',lessons[idx()-1][0]+'\n\n'+script,'text/plain;charset=utf-8');return}
  if(!window.speechSynthesis){status.textContent='La reproducción requiere un navegador con síntesis de voz.';return}
  speechSynthesis.cancel();
  if(b.dataset.audio==='stop'){status.textContent='Reproducción detenida.';return}
  const u=new SpeechSynthesisUtterance(script);
  u.lang='es-CL';
  const voices=speechSynthesis.getVoices();
  u.voice=voices.find(v=>v.lang==='es-CL')||voices.find(v=>v.lang.startsWith('es'))||null;
  u.onend=()=>status.textContent='Guion finalizado.';
  u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))status.textContent='La voz no está disponible. Puedes descargar el guion.'};
  status.textContent='Reproduciendo…';
  speechSynthesis.speak(u);
 }
 if(b.dataset.hint!==undefined)b.closest('form').querySelector('.feedback').textContent='Pista: '+lessons[idx()-1][3];
 if(b.dataset.delete&&confirm('¿Eliminar esta anotación?')){state.notes=state.notes.filter(n=>n.id!==b.dataset.delete);save();renderNotes()}
 if(b.id==='export')dl('MITx-progreso.json',JSON.stringify(state,null,2),'application/json');
});
main.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target;
 const fields=new FormData(f);
 if(f.id==='note-form'){
  const text=fields.get('text').trim();
  if(!text){f.querySelector('textarea').focus();return}
  state.notes.unshift({id:crypto.randomUUID(),unit:Number(fields.get('unit')),type:fields.get('type'),date:fields.get('date'),text,done:false});
  save();f.querySelector('textarea').value='';renderNotes();
 }else if(f.matches('.quiz')){
  const i=Number(f.dataset.q), selected=Number(fields.get('option'));
  state.answers['q'+idx()+'-'+i]=selected;save();
  f.querySelector('.feedback').textContent=(selected===0?'Correcto. ':'Revisa tu respuesta. ')+lessons[idx()-1][6][i][4];
 }
});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
render();
