-- Separate operational Admin Edrick from the technical Developer account.
-- Preserve the existing member row, Auth link, password, PIN hash, wallets and all other data.
update public.fc_members
set role = 'Admin'
where lower(trim(username)) = 'edrick'
  and lower(trim(role)) = 'developer';

comment on column public.fc_members.role is
  'Operational role. The reserved username edrick is Admin; Developer access is a separate member account authenticated by PIN.';
