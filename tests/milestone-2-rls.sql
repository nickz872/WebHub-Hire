-- Intended for an isolated test database after 0001_profiles.sql.
-- The synthetic fixtures and changes roll back.
begin;

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000001', 'seeker@example.invalid'),
  ('10000000-0000-4000-8000-000000000002', 'employer@example.invalid');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","email":"seeker@example.invalid","role":"authenticated"}', true);

do $$
begin
  begin
    insert into public.profiles(id,email,role)
      values ('10000000-0000-4000-8000-000000000001','seeker@example.invalid','admin');
    raise exception 'Admin self-assignment unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.profiles(id,email,role)
      values ('10000000-0000-4000-8000-000000000002','seeker@example.invalid','job_seeker');
    raise exception 'Cross-user insert unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

insert into public.profiles(id,email,role,full_name)
  values ('10000000-0000-4000-8000-000000000001','seeker@example.invalid','job_seeker','Test seeker');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000002","email":"employer@example.invalid","role":"authenticated"}', true);
insert into public.profiles(id,email,role)
  values ('10000000-0000-4000-8000-000000000002','employer@example.invalid','employer');

do $$
declare
  visible_rows integer;
  edited_rows integer;
begin
  select count(*) into visible_rows from public.profiles;
  if visible_rows <> 1 then raise exception 'Own-row select isolation failed'; end if;
  update public.profiles set full_name = 'Changed'
    where id = '10000000-0000-4000-8000-000000000001';
  get diagnostics edited_rows = row_count;
  if edited_rows <> 0 then raise exception 'Cross-user update succeeded'; end if;
  begin
    update public.profiles set role = 'admin'
      where id = '10000000-0000-4000-8000-000000000002';
    raise exception 'Role escalation unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set status = 'suspended'
      where id = '10000000-0000-4000-8000-000000000002';
    raise exception 'Status mutation unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  update public.profiles set full_name = 'Test employer'
    where id = '10000000-0000-4000-8000-000000000002';
  get diagnostics edited_rows = row_count;
  if edited_rows <> 1 then raise exception 'Own-row profile edit failed'; end if;
end;
$$;

reset role;
delete from auth.users where id = '10000000-0000-4000-8000-000000000002';
do $$
begin
  if exists (select 1 from public.profiles where id = '10000000-0000-4000-8000-000000000002') then
    raise exception 'Foreign-key cascade failed';
  end if;
end;
$$;

rollback;
