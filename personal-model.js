export const DEFAULT_TASKS = ['GS APERTURA','GS LANCI','TALK','RVM','AUDIO LIBRI','CHIUSURA','TAGLI','CAMERE','SIGLA + TITOLO PT','GFX CAPITOLI','GFX SOTTOPANCIA','GFX SOCIAL','GFX LIBRI','GFX LUMINOSA','GFX RULLO','FOTO'];
export const FINAL_TASKS = ['VISIONE','DCP','SCARICO','CLEAN','CARICATA VMOVER'];
export const DELETION_COLUMNS = [['carico','CARICO T3'],['onair','ANDATA IN ONDA'],['clean','COPIA CLEAN'],['rvm','RVM ELIMINATI'],['edition','EDIZIONE ELIMINATI'],['support','APPOGGIO ELIMINATI']];
export function makeTemplate(main = DEFAULT_TASKS, final = FINAL_TASKS) {
  return {main:main.map(label=>({id:crypto.randomUUID(),label})),final:final.map(label=>({id:crypto.randomUUID(),label}))};
}
export function makeSheet(template) {
  return {title:'Nuova puntata',subtitle:'',number:'',broadcast:'',rx:'',duration:'',fps:25,
    template:structuredClone(template),checks:{},audioDone:false,audioSent:false,ingest:false,loudness:false,
    timecodes:Array.from({length:3},()=>({in:'',out:''})),notes:''};
}
export function validateTimecode(value,fps) {
  if (!value) return true;
  const m=/^(\d{2}):([0-5]\d):([0-5]\d):(\d{2})$/.exec(value);
  return Boolean(m && Number(m[4]) < fps);
}
