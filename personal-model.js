export const DEFAULT_TASKS = ['GS APERTURA','GS LANCI','TALK','RVM','AUDIO LIBRI','CHIUSURA','TAGLI','CAMERE','SIGLA + TITOLO PT','GFX CAPITOLI','GFX SOTTOPANCIA','GFX SOCIAL','GFX LIBRI','GFX LUMINOSA','GFX RULLO','FOTO'];
export const FINAL_TASKS = ['VISIONE','DCP','SCARICO','CLEAN','CARICATA VMOVER'];
export const DELETION_COLUMNS = [['carico','CARICO T3'],['onair','ANDATA IN ONDA'],['clean','COPIA CLEAN'],['rvm','RVM ELIMINATI'],['edition','EDIZIONE ELIMINATI'],['support','APPOGGIO ELIMINATI']];
export function makeTemplate(main = DEFAULT_TASKS, final = FINAL_TASKS) {
  return {main:main.map(label=>({id:crypto.randomUUID(),label})),final:final.map(label=>({id:crypto.randomUUID(),label}))};
}
export function makeSheet(template) {
  return {title:'Nuova puntata',subtitle:'',number:'',broadcast:'',rx:'',duration:'',fps:25,
    template:structuredClone(template),checks:{},freeTasks:[{text:'',done:false},{text:'',done:false}],audioDone:false,audioSent:false,ingest:false,loudness:false,
    timecodes:Array.from({length:3},()=>({in:'',out:''})),notes:''};
}
export function freeTasks(payload) {
  return Array.from({length:Math.max(2,payload.freeTasks?.length||0)},(_,i)=>({text:payload.freeTasks?.[i]?.text||'',done:!!payload.freeTasks?.[i]?.done}));
}
export function isInProgress(payload) { return String(payload.number??'').trim().length>0; }
export function missingSheetTasks(payload) {
  const tasks=[];
  for(const group of ['main','final'])for(const task of payload.template?.[group]||[]){
    const label=String(task.label||'').trim();
    if(label&&!payload.checks?.[task.id])tasks.push(label);
  }
  for(const task of freeTasks(payload))if(task.text.trim()&&!task.done)tasks.push(task.text.trim());
  for(const [key,label] of [['audioDone','AUDIO AUTORE'],['audioSent','AUDIO AUTORE INVIATO'],['loudness','LOUDNESS'],['ingest','INGEST']])if(!payload[key])tasks.push(label);
  return tasks;
}
export function timecodeParts(value) {const parts=String(value||'').split(':');return Array.from({length:4},(_,i)=>parts[i]||'');}
export function sheetExclusions(payload) {
  const fps=payload.fps||25;
  const frames=tc=>tc.split(':').reduce((n,v,i)=>i===3?n*fps+Number(v):n*60+Number(v),0);
  return (payload.timecodes||[]).flatMap((tc,i)=>{
    const from=String(tc.in||'').trim(),to=String(tc.out||'').trim();
    if(!from&&!to)return [];
    if(!validateTimecode(from,fps)||!validateTimecode(to,fps)||!from||!to||frames(to)<=frames(from))throw new Error(`Controlla IN/OUT ${i+1}: servono due timecode validi, con OUT successivo a IN.`);
    return [{from,to}];
  });
}
export function joinTimecodeParts(parts) {return parts.every(p=>!p.trim())?'':parts.map(p=>p.trim()?p.trim().padStart(2,'0'):'').join(':');}
export function sortSheetRows(rows) {
  return [...rows].sort((a,b)=>{
    const an=String(a.payload.number??'').trim(),bn=String(b.payload.number??'').trim();
    if(Boolean(an)!==Boolean(bn))return an?-1:1;
    return an.localeCompare(bn,'it',{numeric:true})||String(a.payload.title||'').localeCompare(String(b.payload.title||''),'it');
  });
}
export function validateImport(data) {
  if(data?.format!=='dvs-utility-deletions-v1'||!Array.isArray(data.rows)||!data.rows.length||data.rows.length>1000)throw new Error('File elenco non valido. Seleziona il JSON di importazione fornito.');
  const keys=['number','title','broadcast',...DELETION_COLUMNS.map(([key])=>key)];
  const seen=new Set();
  return data.rows.map(row=>{
    if(typeof row.number!=='string'||!row.number.trim()||typeof row.title!=='string'||typeof row.broadcast!=='string'||(row.broadcast&&!/^\d{4}-\d{2}-\d{2}$/.test(row.broadcast)))throw new Error('Dati puntata non validi nel file.');
    for(const [key] of DELETION_COLUMNS)if(typeof row[key]!=='boolean')throw new Error('Spunte non valide nel file.');
    const number=normalizedNumber(row.number);if(seen.has(number))throw new Error('Numero puntata duplicato nel file.');seen.add(number);
    return Object.fromEntries(keys.map(key=>[key,row[key]]));
  });
}
export function normalizedNumber(value) {const s=String(value??'').trim().toUpperCase();return /^\d+$/.test(s)?s.replace(/^0+(?=\d)/,''):s;}
export function missingImportRows(imported,existing){const numbers=new Set(existing.map(r=>normalizedNumber(r.payload.number)));return imported.filter(r=>!numbers.has(normalizedNumber(r.number)));}
export async function importRowId(owner,program,number){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(['dvs-deletions-import-v1',owner,program,normalizedNumber(number)]))));
  bytes[6]=(bytes[6]&15)|0x50;bytes[8]=(bytes[8]&63)|0x80;
  const h=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export function validateTimecode(value,fps) {
  if (!value) return true;
  const m=/^(\d{2}):([0-5]\d):([0-5]\d):(\d{2})$/.exec(value);
  return Boolean(m && Number(m[4]) < fps);
}
