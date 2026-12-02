-- Utility 5.1.4. Dopo 007. Solo loghi dei programmi nell'area personale.
-- Non modifica né elimina PDF, storici o altri bucket.
begin;
alter table public.utility_personal_programs add column if not exists logo_path text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('utility-program-logos','utility-program-logos',false,2097152,array['image/png'])
 on conflict(id) do nothing;
drop policy if exists utility_program_logo_select on storage.objects;
drop policy if exists utility_program_logo_insert on storage.objects;
drop policy if exists utility_program_logo_delete on storage.objects;
create policy utility_program_logo_select on storage.objects for select to authenticated
 using(bucket_id='utility-program-logos'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())));
create policy utility_program_logo_insert on storage.objects for insert to authenticated
 with check(bucket_id='utility-program-logos'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid()))
   and exists(select 1 from public.utility_personal_programs p where p.id::text=(storage.foldername(storage.objects.name))[2] and p.owner_id=(select auth.uid())));
create policy utility_program_logo_delete on storage.objects for delete to authenticated
 using(bucket_id='utility-program-logos'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and exists(select 1 from public.utility_personal_members where user_id=(select auth.uid())));
commit;
