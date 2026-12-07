-- Email + password sign-in replaces Google sign-in.
alter table dadbod.users alter column google_sub drop not null;
alter table dadbod.users add column password_hash text;
create unique index users_email_lower on dadbod.users (lower(email));
