-- Restore the operational owner account to Admin without touching member data,
-- auth links, passwords, wallet balances, or the separate Developer identity.
-- The legacy migration incorrectly promoted username "edrick" to Developer.
update public.fc_members
set role = 'Admin'
where lower(trim(username)) = 'edrick'
  and role <> 'Admin';
