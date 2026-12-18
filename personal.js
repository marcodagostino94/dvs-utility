import { DEFAULT_TASKS, FINAL_TASKS, DELETION_COLUMNS, makeTemplate, makeSheet, validateTimecode, freeTasks, isInProgress, validateImport, missingImportRows, importRowId, timecodeParts, joinTimecodeParts, sortSheetRows, sheetExclusions, missingSheetTasks } from './personal-model.js';
import { LOGO_BUCKET, uploadProgramLogo, validateLogo } from './program-logos.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TABLE = {programs:'utility_personal_programs',sheets:'utility_personal_sheets',deletions:'utility_personal_deletions'};
const button = (action,label,cls='',attrs='') => `<button type="button" class="pa-button ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const tick = (action,label,on,attrs='') => `<button type="button" class="pa-check ${on?'checked':''}" data-action="${action}" aria-pressed="${!!on}" ${attrs}><span class="pa-square">${on?'X':''}</span><span>${esc(label)}</span></button>`;
const dateLabel = value => value ? value.split('-').reverse().join('/') : '—';

export function initPersonalArea({showView,toast,openEpisodeFromSheet,openLoudnessFromSheet}) {
  const root=document.querySelector('#personalRoot');
  const nav=document.querySelector('#openPersonalNav');
  let client,user=null,allowed=false,program=null,sheet=null,rows=[],programs=[],template=null;
  let route='login',archived=false,pendingNew=false,recovery=false,search='',queue=Promise.resolve(),pending=0,failed=null,loadToken=0,importing=false;
  const drafts=new Map();
  const logoUrls=new Map();let logoBusy=false;
  function clearLogoUrls(){for(const url of logoUrls.values())URL.revokeObjectURL(url);logoUrls.clear();}
  const memory=new Map();
  const rememberKey='dvs-personal-remember';
  // Separate client/storage key: public DCP/PDF requests never acquire this session.
  const storage={
    getItem(key){try{return localStorage.getItem(rememberKey)==='yes'?localStorage.getItem(key):sessionStorage.getItem(key);}catch{return memory.get(key)||null;}},
    setItem(key,value){try{const keep=localStorage.getItem(rememberKey)==='yes';(keep?localStorage:sessionStorage).setItem(key,value);(keep?sessionStorage:localStorage).removeItem(key);}catch{memory.set(key,value);}},
    removeItem(key){try{localStorage.removeItem(key);sessionStorage.removeItem(key);}catch{}memory.delete(key);}
  };
  if(window.DVS_SUPABASE?.url && window.supabase) client=window.supabase.createClient(window.DVS_SUPABASE.url,window.DVS_SUPABASE.publishableKey,{auth:{storageKey:'dvs-utility-personal-auth',storage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

  function status(text,error=false) {
    root.querySelectorAll('.pa-save-status').forEach(el=>{el.textContent=text;el.classList.toggle('error',error);});
    const retry=root.querySelector('[data-action="retry"]');if(retry)retry.hidden=!error;
  }
  function errorMessage(error) {
    if(['42P01','PGRST205'].includes(error?.code))return 'Area personale non attivata: esegui il nuovo SQL 007 su Supabase.';
    return error?.message || 'Operazione non riuscita. Controlla la connessione e riprova.';
  }
  function fail(error){status(errorMessage(error),true);toast(errorMessage(error));}
  async function result(query){const {data,error}=await query;if(error)throw error;return data;}
  function save(table,record) {
    const key=`${table}:${record.id}`;if(drafts.has(key)){clearTimeout(drafts.get(key).timer);drafts.delete(key);}
    const snapshot=structuredClone(record);
    pending++;status('Salvataggio…');
    queue=queue.then(async()=>{
      try {
        await result(client.from(TABLE[table]).update({payload:snapshot.payload,archived:snapshot.archived,updated_at:new Date().toISOString()}).eq('id',snapshot.id).eq('owner_id',user.id).select('id').single());
        if(failed?.id===snapshot.id)failed=null;
      } catch(error){failed={table,record,error};}
      finally{pending--;status(failed?'Salvataggio non riuscito — premi Riprova':pending||drafts.size?'Salvataggio…':'Salvato',!!failed);}
    });
    return queue;
  }
  function scheduleSave(table,record){
    const key=`${table}:${record.id}`;clearTimeout(drafts.get(key)?.timer);
    drafts.set(key,{table,record,timer:setTimeout(()=>save(table,record),450)});status('Salvataggio…');
  }
  async function flush(){for(const draft of [...drafts.values()])save(draft.table,draft.record);await queue;if(failed){fail(failed.error);return false;}return true;}
  window.addEventListener('beforeunload',event=>{if(pending||drafts.size||failed||importing||logoBusy){event.preventDefault();event.returnValue='';}});
  function shell(title,body,back='programs',eyebrow='AREA PERSONALE') {
    root.innerHTML=`<div class="pa-toolbar"><div>${back?button('back','‹ Indietro','',`data-to="${back}"`):''}</div><div class="pa-toolbar-right"><span class="pa-save-status" role="status" aria-live="polite">${pending?'Salvataggio…':failed?'Salvataggio non riuscito':user?'Salvato':''}</span>${button('retry','Riprova','',failed?'':'hidden')}${user?button('logout','Esci'):''}</div></div><div class="module-heading"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1></div>${body}`;
  }
  function activate(){showView('personal');document.querySelector('#iphoneSectionTitle').textContent='AREA PERSONALE';}
  async function open(){if(importing||logoBusy)return toast('Attendi il completamento dell’operazione.');activate();if(recovery)return renderRecovery();if(user&&allowed)return navigate('programs');renderLogin();}
  nav.addEventListener('click',()=>guard(open));
  // Mobile entry is discreet and sits in the existing information page.
  const info=document.querySelector('#infoView');
  const mobile=document.createElement('button');mobile.type='button';mobile.className='pa-button pa-mobile-entry';mobile.textContent='Accedi all’area personale';mobile.addEventListener('click',()=>guard(open));info.append(mobile);

  function renderLogin(){route='login';shell('Accedi',`<form id="paLogin" class="pa-panel pa-login"><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><label class="pa-inline"><input name="remember" type="checkbox"> Rimani connesso</label><button class="pa-button primary" type="submit">Accedi</button>${button('recover','Password dimenticata?')}<p class="pa-message" role="status"></p></form>`,'','ACCESSO PERSONALE');}
  function renderRecovery(){route='recovery';activate();shell('Nuova password',`<form id="paRecovery" class="pa-panel pa-login"><label>Nuova password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><label>Ripeti password<input name="confirm" type="password" autocomplete="new-password" minlength="8" required></label><button class="pa-button primary">Salva password</button><p class="pa-message" role="status"></p></form>`,'');}
  async function authorize(){
    const member=await result(client.from('utility_personal_members').select('user_id').eq('user_id',user.id).maybeSingle());
    allowed=!!member;if(!allowed)throw new Error('Account non abilitato. Inserisci il tuo UUID nella tabella utility_personal_members come indicato nella guida.');
    document.querySelector('.personal-nav-label').textContent='Area personale';mobile.textContent='Apri area personale';
  }
  async function navigate(next){
    if(!await flush())return;
    const token=++loadToken;
    try{
      if(!user||!allowed)return renderLogin();
      route=next;search='';
      if(next==='programs'){
        programs=await result(client.from(TABLE.programs).select('*').order('name'));
        const currentPaths=new Set(programs.map(p=>p.logo_path).filter(Boolean));for(const [path,url] of logoUrls)if(!currentPaths.has(path)){URL.revokeObjectURL(url);logoUrls.delete(path);}
        await Promise.all(programs.map(async p=>{
          if(!p.logo_path)return;
          if(logoUrls.has(p.logo_path)){p.logoUrl=logoUrls.get(p.logo_path);return;}
          try{const blob=await result(client.storage.from(LOGO_BUCKET).download(p.logo_path));const url=URL.createObjectURL(blob);logoUrls.set(p.logo_path,url);p.logoUrl=url;}catch{p.logoError=true;}
        }));
        if(token!==loadToken)return;renderPrograms();
      }
      else if(next==='program'){
        const fresh=await result(client.from(TABLE.programs).select('*').eq('id',program.id).single());
        if(token!==loadToken)return;
        program={...fresh};
        const index=programs.findIndex(p=>p.id===program.id);if(index>=0)programs[index]=program;
        renderProgram();
      }
      else if(next==='sheets'||next==='deletions'){
        rows=await result(client.from(TABLE[next]).select('*').eq('program_id',program.id).order('created_at'));if(token!==loadToken)return;
        next==='sheets'?renderSheets():renderDeletions();
      }
    }catch(error){fail(error);}
  }
  function renderPrograms(){shell('I tuoi programmi',`<div class="pa-actions">${button('add-program','+ Nuovo programma','primary')}</div><div class="pa-grid">${programs.map(p=>`<div class="pa-program pa-program-card"><button type="button" class="pa-program-open" data-action="program" data-id="${p.id}"><strong>${esc(p.name)}</strong>${p.logoUrl?`<img class="pa-program-logo" src="${esc(p.logoUrl)}" alt="" aria-hidden="true">`:''}</button>${p.logoError?'<p class="pa-logo-error">Logo non disponibile: riprova riaprendo questa pagina.</p>':''}</div>`).join('')||'<p class="pa-empty">Crea il tuo primo programma.</p>'}</div>`,'');}
  function renderProgram(){shell(program.name,`<div class="pa-grid"><button class="pa-program pa-module" data-action="mount"><strong>Montaggio puntate</strong><span>Schede e avanzamento lavorazioni</span></button><button class="pa-program pa-module" data-action="deletions"><strong>PT e RVM eliminati</strong><span>Elenco operativo indipendente</span></button></div>`);
    const heading=root.querySelector('.module-heading');heading.classList.add('pa-program-heading');
    heading.insertAdjacentHTML('beforeend',`<div class="pa-program-controls">${button('rename-program','Rinomina programma','small',`data-id="${program.id}"`)}${button('upload-logo',program.logo_path?'Sostituisci logo':'Aggiungi logo PNG','small',`data-id="${program.id}"`)}${program.logo_path?button('remove-logo','Rimuovi logo','small',`data-id="${program.id}"`):''}</div><input id="paProgramLogoFile" type="file" accept="image/png,.png" hidden>`);
  }
  function listHead(){return `<div class="pa-actions">${button(route==='sheets'?'new-sheet':'new-row',route==='sheets'?'+ Nuova scheda':'+ Nuova puntata','primary')}${route==='sheets'?button('configure','Configura scheda'):''}${route==='sheets'?button('archives',archived?'In lavorazione':'Archiviate'):''}</div><label class="pa-search">Cerca puntata<input id="paSearch" type="search" value="${esc(search)}" placeholder="Numero o titolo"></label>`;}
  function matched(row){return `${row.payload.number||''} ${row.payload.title||''}`.toLocaleLowerCase('it').includes(search.toLocaleLowerCase('it'));}
  function sorted(list){return route==='sheets'?sortSheetRows(list):[...list].sort((a,b)=>String(a.payload.number||'').localeCompare(String(b.payload.number||''),'it',{numeric:true})||String(a.payload.title||'').localeCompare(String(b.payload.title||''),'it'));}
  function sheetRows(){return sorted(rows.filter(r=>r.archived===archived&&matched(r))).map(r=>`<div class="pa-sheet-row"><button class="pa-sheet-open" data-action="sheet" data-id="${r.id}"><strong class="pa-pt">${esc(r.payload.number||'—')}</strong><span><strong>${esc(r.payload.title)}</strong><small>${esc(r.payload.subtitle)}</small>${r.payload.ingest?'<b class="pa-ingested">INGESTATA</b>':''}</span></button><span class="pa-sheet-status"><strong class="pa-broadcast">M.O. ${esc(dateLabel(r.payload.broadcast))}</strong><span class="pa-progress">${!archived&&isInProgress(r.payload)?'IN LAVORAZIONE':''}</span>${!archived&&isInProgress(r.payload)&&missingSheetTasks(r.payload).length?`<span class="pa-missing-tasks"><b>Mancano:</b> ${missingSheetTasks(r.payload).map(esc).join(' · ')}</span>`:''}</span>${button('archive-sheet',archived?'Ripristina':'Archivia','',`data-id="${r.id}"`)}</div>`).join('')||'<p class="pa-empty">Nessuna puntata presente.</p>';}
  function renderSheets(){shell(archived?'Puntate archiviate':'Montaggio puntate',`<p class="pa-program-name">${esc(program.name)}</p>${listHead()}<div id="paList">${sheetRows()}</div>`,'program');}
  function templateGroup(group,label){return `<section class="pa-panel"><h2>${label}</h2><div class="pa-template-list">${template[group].map((t,i)=>`<div class="pa-template-row"><input aria-label="Nome controllo" data-template="${group}" data-id="${t.id}" value="${esc(t.label)}">${button('up','↑','small',`data-group="${group}" data-index="${i}" aria-label="Sposta sopra"`)}${button('down','↓','small',`data-group="${group}" data-index="${i}" aria-label="Sposta sotto"`)}${button('remove-control','×','danger small',`data-group="${group}" data-index="${i}" aria-label="Rimuovi controllo"`)}</div>`).join('')}</div>${button('add-control','+ Aggiungi controllo','',`data-group="${group}"`)}</section>`;}
  function renderTemplate(){route='template';shell('Configura scheda',`<p class="pa-program-name">${esc(program.name)} · Le modifiche valgono solo per le nuove puntate di questo programma.</p><div class="pa-actions">${button('preset','Usa modello Passato e Presente')}${button('save-template','Salva modello','primary')}</div><div class="pa-template-columns">${templateGroup('main','Lavorazioni')}${templateGroup('final','Controlli finali')}</div><p class="pa-hint">Dati puntata, Audio autore, INGEST, Loudness, timecode e note rimangono disponibili in ogni scheda.</p>`,'sheets');}
  function field(key,label,value,type='text',extra=''){
    if(key.startsWith('tc-')){
      const [,index,side]=key.split('-');const parts=timecodeParts(value);
      return `<fieldset class="pa-tc-editor" data-tc-index="${index}" data-tc-side="${side}"><legend>${esc(label)}</legend><div class="pa-tc-parts">${['H','MM','SS','FR'].map((unit,i)=>`<label>${unit}<input type="text" inputmode="numeric" maxlength="2" pattern="[0-9]{1,2}" data-tc-part="${i}" value="${esc(parts[i])}" placeholder="00" aria-label="${esc(label)} ${unit}" autocomplete="off"></label>`).join('')}</div></fieldset>`;
    }
    return `<label>${label}<input type="${type}" data-field="${key}" value="${esc(value)}" ${extra}></label>`;
  }
  function updateTimecode(editor){
    const values=[...editor.querySelectorAll('[data-tc-part]')].map(el=>el.value);
    const value=joinTimecodeParts(values);
    sheet.payload.timecodes[Number(editor.dataset.tcIndex)][editor.dataset.tcSide]=value;
    scheduleSave('sheets',sheet);
  }
  function growFields(){root.querySelectorAll('.pa-sheet textarea').forEach(el=>{el.style.height='auto';el.style.height=`${el.scrollHeight+2}px`;});}
  function renderSheet(){
    route='sheet';const p=sheet.payload;
    shell('Scheda puntata',`<p class="pa-program-name">${esc(program.name)}</p><article class="pa-panel pa-sheet"><div class="pa-sheet-top"><label>Titolo<textarea rows="2" class="pa-title" data-field="title">${esc(p.title)}</textarea></label><label class="pa-rx">RX · Date registrazione<textarea rows="2" data-field="rx" placeholder="Una o più date">${esc(p.rx)}</textarea></label></div><label>Sottotitolo<textarea rows="2" class="pa-subtitle" data-field="subtitle">${esc(p.subtitle)}</textarea></label><p class="pa-ingested ${p.ingest?'':'hidden'}" id="paIngestBadge">INGESTATA</p><div class="pa-meta-grid">${field('number','PT',p.number,'text','class="pa-number"')}${field('broadcast','M.O. · Data messa in onda',p.broadcast,'date')}${field('duration','Durata · HH:MM:SS:FF',p.duration,'text','placeholder="00:00:00:00"')}<label>Frame rate<select data-field="fps">${[24,25,30,60].map(f=>`<option value="${f}" ${p.fps===f?'selected':''}>${f} fps</option>`).join('')}</select></label></div><h2>Lavorazioni</h2><div class="pa-check-grid">${p.template.main.map(t=>tick('task',t.label,p.checks[t.id],`data-id="${t.id}"`)).join('')}</div><h2>Controlli finali</h2><div class="pa-check-grid">${p.template.final.map(t=>tick('task',t.label,p.checks[t.id],`data-id="${t.id}"`)).join('')}${tick('flag','AUDIO AUTORE',p.audioDone,'data-flag="audioDone"')}${tick('flag','AUDIO AUTORE INVIATO',p.audioSent,'data-flag="audioSent"')}${tick('flag',p.loudness?'LOUDNESS · OK':'LOUDNESS',p.loudness,'data-flag="loudness"')}${tick('flag','INGEST',p.ingest,'data-flag="ingest"')}</div><h2>Timecode</h2><div class="pa-tc-grid">${p.timecodes.map((tc,i)=>`<div>${field(`tc-${i}-in`,`IN ${i+1}`,tc.in,'text','placeholder="00:00:00:00"')}${field(`tc-${i}-out`,`OUT ${i+1}`,tc.out,'text','placeholder="00:00:00:00"')}</div>`).join('')}</div><label>Note e annotazioni<textarea rows="4" data-field="notes">${esc(p.notes)}</textarea></label><div class="pa-actions">${button('print','Stampa / PDF','primary')}${button('archive-current',sheet.archived?'Ripristina':'Archivia')}${button('delete-sheet','Elimina scheda','danger')}</div></article>`,'sheets');
    renderFreeTasks();
    renderToolLinks();
  }
  function renderToolLinks(){
    const dcp=[...sheet.payload.template.main,...sheet.payload.template.final].find(t=>t.label.trim().toUpperCase()==='DCP');
    const attach=(check,action,label)=>{
      const wrapper=document.createElement('div');wrapper.className='pa-check-tool';
      if(check){check.replaceWith(wrapper);wrapper.append(check);}else root.querySelector('.pa-sheet .pa-actions').before(wrapper);
      wrapper.insertAdjacentHTML('beforeend',button(action,label));
    };
    const dcpCheck=dcp?[...root.querySelectorAll('[data-action="task"]')].find(el=>el.dataset.id===dcp.id):null;
    attach(dcpCheck,'generate-dcp','Genera DCP');
    attach(root.querySelector('[data-flag="loudness"]'),'analyze-sheet','Analizza');
  }
  function renderFreeTasks(){
    const markup=`<section class="pa-free-section"><h2>Controlli liberi</h2><div class="pa-free-grid">${freeTasks(sheet.payload).map((t,i)=>`<div class="pa-free-row">${tick('free-task','',t.done,`data-index="${i}" aria-label="Completa controllo libero ${i+1}"`)}<label><span class="sr-only">Testo controllo libero ${i+1}</span><input data-free-field="${i}" value="${esc(t.text)}" placeholder="Scrivi un controllo…" aria-label="Testo controllo libero ${i+1}"></label></div>`).join('')}</div></section>`;
    root.querySelector('.pa-check-grid').insertAdjacentHTML('afterend',markup);
  }
  function validateFields(){
    if(!sheet)return true;let valid=true;const fps=sheet.payload.fps;
    root.querySelectorAll('[data-field="duration"]').forEach(el=>{const ok=validateTimecode(el.value.trim(),fps);el.setAttribute('aria-invalid',String(!ok));if(!ok)valid=false;});
    root.querySelectorAll('.pa-tc-editor').forEach(editor=>{
      const inputs=[...editor.querySelectorAll('[data-tc-part]')];
      const value=joinTimecodeParts(inputs.map(el=>el.value));const ok=validateTimecode(value,fps);
      inputs.forEach(el=>el.setAttribute('aria-invalid',String(!ok)));if(!ok)valid=false;
    });
    if(!valid)toast(`Controlla i timecode: HH:MM:SS:FF, fotogrammi da 00 a ${fps-1}.`);return valid;
  }
  function deletionTable(list,isArchived){return `<div class="pa-table-wrap"><table class="pa-table"><thead><tr><th>Messa in onda</th><th>PT</th><th>Titolo</th>${DELETION_COLUMNS.map(([,label])=>`<th>${label}</th>`).join('')}<th>Azioni</th></tr></thead><tbody>${sorted(list).map(r=>`<tr data-row="${r.id}"><td><input aria-label="Messa in onda" type="date" data-row-field="broadcast" data-id="${r.id}" value="${esc(r.payload.broadcast)}"></td><td><input aria-label="Numero PT" class="pa-row-number" data-row-field="number" data-id="${r.id}" value="${esc(r.payload.number)}"></td><td><input aria-label="Titolo puntata" data-row-field="title" data-id="${r.id}" value="${esc(r.payload.title)}"></td>${DELETION_COLUMNS.map(([key,label])=>`<td>${tick('row-tick','',r.payload[key],`data-id="${r.id}" data-key="${key}" aria-label="${label} · PT ${esc(r.payload.number)}"`)}</td>`).join('')}<td>${button('archive-row',isArchived?'Ripristina':'Archivia','small',`data-id="${r.id}"`)}${button('delete-row','Elimina','danger small',`data-id="${r.id}"`)}</td></tr>`).join('')||'<tr><td colspan="10">Nessuna puntata.</td></tr>'}</tbody></table></div>`;}
  function deletionLists(){return `<div id="paDeletionActive">${deletionTable(rows.filter(r=>!r.archived&&matched(r)),false)}</div><details class="pa-archives" ${archived?'open':''}><summary>Archiviate (${rows.filter(r=>r.archived).length})</summary>${deletionTable(rows.filter(r=>r.archived&&matched(r)),true)}</details>`;}
  function renderDeletions(){shell('PT e RVM eliminati',`<p class="pa-program-name">${esc(program.name)}</p><p class="pa-hint">Le spunte registrano il lavoro svolto. Nessun file viene cancellato. Dati indipendenti dalle schede di montaggio.</p>${listHead()}<div class="pa-actions">${button('import-list','Importa elenco preparato')}<input id="paImportFile" type="file" accept=".json,application/json" hidden></div><div id="paList">${deletionLists()}</div>`,'program');root.querySelector('details').addEventListener('toggle',event=>{archived=event.target.open;});}
  async function insert(table,record){return await result(client.from(TABLE[table]).insert({...record,owner_id:user.id}).select('*').single());}
  async function newSheet(){
    if(!program.template){pendingNew=true;template=makeTemplate(program.name.toUpperCase().includes('PASSATO')?DEFAULT_TASKS:[],FINAL_TASKS);return renderTemplate();}
    sheet=await insert('sheets',{program_id:program.id,payload:makeSheet(program.template)});rows.push(sheet);renderSheet();
  }
  async function archiveRecord(table,record){record.archived=!record.archived;await save(table,record);if(!failed)await navigate(table);}
  async function guard(fn){try{await fn();}catch(error){fail(error);}}
  async function action(name,el){
    if(logoBusy)return toast('Attendi il salvataggio del logo.');
    if(importing)return toast('Attendi il completamento dell’importazione.');
    if(name==='recover'){
      const email=root.querySelector('[name="email"]').value.trim();if(!email)return toast('Inserisci prima la tua email.');
      if(!client)return toast('Supabase non disponibile.');
      const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:new URL('./',location.href).href});if(error)throw error;
      root.querySelector('.pa-message').textContent='Se l’account esiste, riceverai l’email per reimpostare la password.';return;
    }
    if(name==='logout'){
      if(!await flush())return;
      const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;
      clearLogoUrls();user=null;allowed=false;program=null;sheet=null;rows=[];programs=[];root.replaceChildren();nav.querySelector('.personal-nav-label').textContent='Accedi';mobile.textContent='Accedi all’area personale';showView('home');return;
    }
    if(name==='retry'){if(failed){const f=failed;await save(f.table,f.record);}return;}
    if(!user||!allowed)throw new Error('Accedi con il tuo account abilitato.');
    if(name==='back')return navigate(el.dataset.to);
    if(name==='add-program'){
      const value=prompt('Nome del programma');if(!value?.trim())return;
      await insert('programs',{name:value.trim()});return navigate('programs');
    }
    if(name==='rename-program'){
      const p=programs.find(p=>p.id===el.dataset.id);const value=prompt('Nome del programma',p.name);if(!value?.trim())return;
      await result(client.from(TABLE.programs).update({name:value.trim(),updated_at:new Date().toISOString()}).eq('id',p.id));return navigate('program');
    }
    if(name==='upload-logo'){
      const input=root.querySelector('#paProgramLogoFile');input.dataset.programId=el.dataset.id;input.click();return;
    }
    if(name==='remove-logo'){
      const p=programs.find(p=>p.id===el.dataset.id);if(!p?.logo_path)return;
      if(!confirm(`Rimuovere il logo di «${p.name}»? Il programma e le schede rimangono invariati.`))return;
      logoBusy=true;
      try{
        await result(client.from(TABLE.programs).update({logo_path:null,updated_at:new Date().toISOString()}).eq('id',p.id).eq('owner_id',user.id).select('id').single());
        await client.storage.from(LOGO_BUCKET).remove([p.logo_path]).catch(()=>{});
        if(logoUrls.has(p.logo_path)){URL.revokeObjectURL(logoUrls.get(p.logo_path));logoUrls.delete(p.logo_path);}
      }finally{logoBusy=false;}
      return navigate('program');
    }
    if(name==='program'){program=programs.find(p=>p.id===el.dataset.id);return navigate('program');}
    if(name==='mount'){archived=false;return navigate('sheets');}
    if(name==='deletions'){archived=false;return navigate('deletions');}
    if(name==='archives'){archived=!archived;renderSheets();return;}
    if(name==='new-sheet')return newSheet();
    if(name==='sheet'){sheet=rows.find(r=>r.id===el.dataset.id);return renderSheet();}
    if(name==='configure'){pendingNew=false;template=structuredClone(program.template||makeTemplate([],FINAL_TASKS));return renderTemplate();}
    if(name==='preset'){if(confirm('Sostituire le voci del modello in modifica con quelle di Passato e Presente?')){template=makeTemplate();renderTemplate();}return;}
    if(name==='add-control'){template[el.dataset.group].push({id:crypto.randomUUID(),label:''});renderTemplate();return;}
    if(['up','down','remove-control'].includes(name)){
      const group=template[el.dataset.group],i=Number(el.dataset.index),j=i+(name==='up'?-1:1);
      if(name==='remove-control')group.splice(i,1);else if(j>=0&&j<group.length)[group[i],group[j]]=[group[j],group[i]];
      renderTemplate();return;
    }
    if(name==='save-template'){
      const clean=structuredClone(template);for(const group of ['main','final'])clean[group]=clean[group].filter(t=>t.label.trim()).map(t=>({...t,label:t.label.trim()}));
      if(!clean.main.length)return toast('Inserisci almeno una lavorazione.');
      await result(client.from(TABLE.programs).update({template:clean,updated_at:new Date().toISOString()}).eq('id',program.id).select('id').single());
      program.template=clean;toast('Modello salvato. Le schede esistenti non cambiano.');if(pendingNew){pendingNew=false;return newSheet();}return navigate('sheets');
    }
    if(name==='task'||name==='flag'){
      if(name==='task')sheet.payload.checks[el.dataset.id]=!sheet.payload.checks[el.dataset.id];else sheet.payload[el.dataset.flag]=!sheet.payload[el.dataset.flag];
      const on=name==='task'?sheet.payload.checks[el.dataset.id]:sheet.payload[el.dataset.flag];el.classList.toggle('checked',on);el.setAttribute('aria-pressed',String(on));el.querySelector('.pa-square').textContent=on?'X':'';
      if(el.dataset.flag==='ingest')root.querySelector('#paIngestBadge').classList.toggle('hidden',!on);
      if(el.dataset.flag==='loudness')el.lastElementChild.textContent=on?'LOUDNESS · OK':'LOUDNESS';
      save('sheets',sheet);return;
    }
    if(name==='free-task'){
      sheet.payload.freeTasks=freeTasks(sheet.payload);const task=sheet.payload.freeTasks[Number(el.dataset.index)];task.done=!task.done;el.classList.toggle('checked',task.done);el.setAttribute('aria-pressed',String(task.done));el.querySelector('.pa-square').textContent=task.done?'X':'';save('sheets',sheet);return;
    }
    if(name==='generate-dcp'){
      const exclusions=sheetExclusions(sheet.payload);
      if(!await flush())return;
      openEpisodeFromSheet({exclusions:structuredClone(exclusions),fps:sheet.payload.fps||25});return;
    }
    if(name==='analyze-sheet'){
      if(!await flush())return;
      openLoudnessFromSheet();return;
    }
    if(name==='import-list'){root.querySelector('#paImportFile').click();return;}
    if(name==='archive-sheet')return archiveRecord('sheets',rows.find(r=>r.id===el.dataset.id));
    if(name==='archive-current')return archiveRecord('sheets',sheet);
    if(name==='delete-sheet'){
      if(!confirm(`Eliminare definitivamente la scheda PT ${sheet.payload.number||'—'} «${sheet.payload.title}»? Il modello e le altre schede non cambiano.`))return;
      if(!await flush())return;
      await result(client.from(TABLE.sheets).delete().eq('id',sheet.id).select('id').single());sheet=null;return navigate('sheets');
    }
    if(name==='new-row'){
      await insert('deletions',{program_id:program.id,payload:{number:'',title:'',broadcast:''}});return navigate('deletions');
    }
    if(name==='row-tick'){
      const row=rows.find(r=>r.id===el.dataset.id);row.payload[el.dataset.key]=!row.payload[el.dataset.key];const on=row.payload[el.dataset.key];el.classList.toggle('checked',on);el.setAttribute('aria-pressed',String(on));el.querySelector('.pa-square').textContent=on?'X':'';save('deletions',row);return;
    }
    if(name==='archive-row')return archiveRecord('deletions',rows.find(r=>r.id===el.dataset.id));
    if(name==='delete-row'){
      if(!confirm('Eliminare definitivamente questa riga dall’elenco? Nessun file reale verrà cancellato.'))return;
      if(!await flush())return;
      await result(client.from(TABLE.deletions).delete().eq('id',el.dataset.id).select('id').single());return navigate('deletions');
    }
    if(name==='print'){
      if(!validateFields()||!await flush())return;
      buildPrint();appendFreePrint();document.body.dataset.printMode='personal';window.print();return;
    }
  }
  function buildPrint(){
    const p=sheet.payload;const checks=group=>p.template[group].map(t=>`<div><b class="pa-print-box">${p.checks[t.id]?'X':'&nbsp;'}</b>${esc(t.label)}</div>`).join('');
    document.querySelector('#personalPrint').innerHTML=`<header><span>${esc(program.name)}</span><strong>PT ${esc(p.number)}</strong></header><h1>${esc(p.title)}</h1><p class="pa-print-subtitle">${esc(p.subtitle)}</p>${p.ingest?'<p class="pa-ingested">INGESTATA</p>':''}<div class="pa-print-meta"><span><b>RX</b> ${esc(p.rx)}</span><span><b>M.O.</b> ${dateLabel(p.broadcast)}</span><span><b>DURATA</b> ${esc(p.duration)}</span></div><h2>Lavorazioni</h2><div class="pa-print-checks">${checks('main')}</div><h2>Controlli finali</h2><div class="pa-print-checks">${checks('final')}<div><b class="pa-print-box">${p.audioDone?'X':'&nbsp;'}</b>AUDIO AUTORE</div><div><b class="pa-print-box">${p.audioSent?'X':'&nbsp;'}</b>AUDIO AUTORE INVIATO</div><div><b>LOUDNESS</b> ${p.loudness?'OK':'—'}</div><div><b>INGEST</b> ${p.ingest?'INGESTATA':'—'}</div></div><h2>Timecode · ${p.fps} fps</h2><table><thead><tr><th>Parte</th><th>IN</th><th>OUT</th></tr></thead><tbody>${p.timecodes.map((tc,i)=>`<tr><td>${i+1}</td><td>${esc(tc.in)}</td><td>${esc(tc.out)}</td></tr>`).join('')}</tbody></table><h2>Note</h2><p class="pa-print-notes">${esc(p.notes)}</p>`;
  }
  function appendFreePrint(){
    document.querySelector('#personalPrint .pa-print-checks').insertAdjacentHTML('afterend',`<h2>Controlli liberi</h2><div class="pa-print-checks">${freeTasks(sheet.payload).map(t=>`<div><b class="pa-print-box">${t.done?'X':'&nbsp;'}</b><span>${esc(t.text)||'____________________________'}</span></div>`).join('')}</div>`);
  }
  root.addEventListener('change',event=>{
    if(event.target.id==='paProgramLogoFile'){
      const file=event.target.files?.[0],p=programs.find(p=>p.id===event.target.dataset.programId);
      if(!file||!p||logoBusy)return;event.target.value='';
      guard(async()=>{
        if(!user||!allowed||!await flush())return;logoBusy=true;
        try{
          await validateLogo(file);
          const preview=URL.createObjectURL(file);
          try{await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(new Error('Il PNG non è leggibile.'));image.src=preview;});}finally{URL.revokeObjectURL(preview);}
          status('Caricamento logo…');await uploadProgramLogo(client,user.id,p,file);
          toast('Logo salvato.');
        }finally{logoBusy=false;}
        await navigate('program');
      });return;
    }
    if(event.target.id!=='paImportFile')return;
    const file=event.target.files?.[0];if(!file)return;
    guard(async()=>{
      if(importing||!user||!allowed||!program)return;
      if(!await flush())return;
      if(file.size>2_000_000)throw new Error('Il file è troppo grande. Usa l’elenco preparato.');
      const data=JSON.parse(await file.text());const imported=validateImport(data);
      const current=await result(client.from(TABLE.deletions).select('*').eq('program_id',program.id));
      const missing=missingImportRows(imported,current);
      if(!missing.length)return toast('Tutte le puntate del file sono già presenti: nessuna modifica.');
      if(!confirm(`Importare ${missing.length} puntate in «${program.name}»? ${imported.length-missing.length} già presenti saranno saltate, senza cambiare dati o spunte.`))return;
      importing=true;let added=0,skipped=imported.length-missing.length;
      const owner=user.id,programId=program.id;
      try{
        for(const payload of missing){
          const id=await importRowId(owner,programId,payload.number);
          const {error}=await client.from(TABLE.deletions).insert({id,owner_id:owner,program_id:programId,payload,archived:false});
          if(error&&error.code!=='23505')throw error;
          error?skipped++:added++;
          status(`Importazione… ${added+skipped} / ${imported.length}`);
        }
        toast(`Importate ${added} puntate; ${skipped} già presenti saltate.`);
      }catch(error){throw new Error(`Importazione interrotta dopo ${added} inserimenti. Puoi riprovare senza duplicare le righe. ${errorMessage(error)}`);}
      finally{importing=false;await navigate('deletions');}
    });
    event.target.value='';
  });
  root.addEventListener('click',event=>{const el=event.target.closest('[data-action]');if(!el)return;guard(async()=>{el.disabled=true;try{await action(el.dataset.action,el);}finally{el.disabled=false;}});});
  root.addEventListener('input',event=>{
    const el=event.target;
    if(el.dataset.tcPart!==undefined&&sheet){el.value=el.value.replace(/\D/g,'').slice(0,2);updateTimecode(el.closest('.pa-tc-editor'));return;}
    if(el.matches('.pa-sheet textarea'))growFields();
    if(el.id==='paSearch'){search=el.value;root.querySelector('#paList').innerHTML=route==='sheets'?sheetRows():deletionLists();return;}
    if(el.dataset.template){const item=template[el.dataset.template].find(t=>t.id===el.dataset.id);item.label=el.value;return;}
    if(el.dataset.freeField!==undefined&&sheet){sheet.payload.freeTasks=freeTasks(sheet.payload);sheet.payload.freeTasks[Number(el.dataset.freeField)].text=el.value;scheduleSave('sheets',sheet);return;}
    if(el.dataset.field && sheet){
      const key=el.dataset.field;if(key.startsWith('tc-')){const [,i,side]=key.split('-');sheet.payload.timecodes[Number(i)][side]=el.value;}else sheet.payload[key]=key==='fps'?Number(el.value):el.value;
      scheduleSave('sheets',sheet);
    }
    if(el.dataset.rowField){const row=rows.find(r=>r.id===el.dataset.id);row.payload[el.dataset.rowField]=el.value;scheduleSave('deletions',row);}
  });
  root.addEventListener('focusin',event=>{if(event.target.matches('[data-tc-part]'))event.target.select();});
  root.addEventListener('focusout',event=>{
    if(event.target.matches('[data-field="duration"]'))validateFields();
    if(event.target.matches('[data-tc-part]')){
      const el=event.target,editor=el.closest('.pa-tc-editor');
      if(el.value)el.value=el.value.padStart(2,'0');
      if(!editor.contains(event.relatedTarget))validateFields();
    }
  });
  new MutationObserver(()=>{if(route==='sheet')requestAnimationFrame(growFields);}).observe(root,{childList:true,subtree:true});
  window.addEventListener('resize',()=>{if(route==='sheet')growFields();});
  root.addEventListener('toggle',event=>{if(event.target.matches('.pa-archives'))archived=event.target.open;},true);
  root.addEventListener('submit',event=>{event.preventDefault();const form=event.target;guard(async()=>{
    const submit=form.querySelector('button[type="submit"],button:not([type])');if(submit)submit.disabled=true;
    try{
      if(!client)throw new Error('Supabase non disponibile. Controlla la connessione.');
      if(form.id==='paLogin'){
        localStorage.setItem(rememberKey,form.elements.remember.checked?'yes':'no');
        const {data,error}=await client.auth.signInWithPassword({email:form.elements.email.value.trim(),password:form.elements.password.value});if(error)throw error;user=data.user;await authorize();return navigate('programs');
      }
      if(form.id==='paRecovery'){
        if(form.elements.password.value!==form.elements.confirm.value)throw new Error('Le password non coincidono.');
        const {error}=await client.auth.updateUser({password:form.elements.password.value});if(error)throw error;recovery=false;await authorize();toast('Password aggiornata');return navigate('programs');
      }
    }catch(error){const message=form.querySelector('.pa-message');if(message)message.textContent=errorMessage(error);else throw error;}
    finally{if(submit)submit.disabled=false;}
  });});
  window.addEventListener('afterprint',()=>{if(document.body.dataset.printMode==='personal')delete document.body.dataset.printMode;});
  if(client){
    client.auth.onAuthStateChange((event,session)=>{
      if(event==='PASSWORD_RECOVERY'){user=session?.user;recovery=true;setTimeout(renderRecovery,0);}
      if(event==='SIGNED_OUT'){clearLogoUrls();user=null;allowed=false;nav.querySelector('.personal-nav-label').textContent='Accedi';if(route!=='login'&&document.querySelector('#personalView').classList.contains('active'))setTimeout(()=>{root.replaceChildren();renderLogin();},0);}
    });
    client.auth.getSession().then(async({data,error})=>{if(error)return;user=data.session?.user||null;if(user)try{await authorize();}catch{allowed=false;}});
  }
}
