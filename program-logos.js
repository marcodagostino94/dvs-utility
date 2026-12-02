export const LOGO_BUCKET='utility-program-logos';
export const MAX_LOGO_BYTES=2*1024*1024;
export async function validateLogo(file) {
  if(!file||file.size===0||file.size>MAX_LOGO_BYTES)throw new Error('Scegli un PNG non vuoto di massimo 2 MB.');
  const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
  if(![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw new Error('Il file deve essere una vera immagine PNG.');
}
// Store the new file first, then switch the program pointer. On DB failure
// the previous logo remains untouched. Cleanup only targets this logo bucket.
export async function uploadProgramLogo(client,owner,program,file) {
  await validateLogo(file);
  const path=`${owner}/${program.id}/${crypto.randomUUID()}.png`;
  const {error:uploadError}=await client.storage.from(LOGO_BUCKET).upload(path,file,{contentType:'image/png',upsert:false,cacheControl:'0'});
  if(uploadError)throw new Error(`Caricamento logo non riuscito. Verifica di aver eseguito il nuovo SQL 008. ${uploadError.message}`);
  const {error}=await client.from('utility_personal_programs').update({logo_path:path,updated_at:new Date().toISOString()}).eq('id',program.id).eq('owner_id',owner).select('id').single();
  if(error){await client.storage.from(LOGO_BUCKET).remove([path]).catch(()=>{});throw new Error(`Logo non salvato: il precedente resta invariato. Esegui SQL 008 se non lo hai ancora fatto. ${error.message}`);}
  if(program.logo_path)await client.storage.from(LOGO_BUCKET).remove([program.logo_path]).catch(()=>{});
  return path;
}
