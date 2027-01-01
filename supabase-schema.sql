-- Pickle Pop Season 4 auction schema. Run once in Supabase SQL Editor.
-- Registration category 'Never played before' is normalised to 'Beginner' in players.json.
create extension if not exists pgcrypto;

create table if not exists public.picklepop_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.picklepop_teams (
  id uuid primary key default gen_random_uuid(),
  team_no int unique not null,
  name text not null,
  budget numeric(8,2) not null default 50 check (budget >= 0)
);
create table if not exists public.picklepop_players (
  serial int primary key,
  name text not null,
  gender text not null,
  category text not null,
  role text not null default 'Player',
  photo text not null
);
create table if not exists public.picklepop_sales (
  id uuid primary key default gen_random_uuid(),
  player_serial int not null unique references public.picklepop_players(serial),
  team_id uuid not null references public.picklepop_teams(id),
  amount numeric(8,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.picklepop_unsold (
  id uuid primary key default gen_random_uuid(),
  player_serial int not null references public.picklepop_players(serial),
  created_at timestamptz not null default now()
);
create table if not exists public.picklepop_auction_state (
  id int primary key check (id=1),
  current_player_serial int references public.picklepop_players(serial),
  base_price numeric(8,2),
  current_bid numeric(8,2),
  leading_team_id uuid references public.picklepop_teams(id),
  status text not null default 'WAITING',
  updated_at timestamptz not null default now()
);

insert into public.picklepop_teams(team_no,name,budget) values
(1,'Team 1',50),(2,'Team 2',50),(3,'Team 3',50),
(4,'Team 4',50),(5,'Team 5',50),(6,'Team 6',50)
on conflict(team_no) do nothing;

insert into public.picklepop_players(serial,name,gender,category,role,photo) values
(1, 'Dhiyaan Kunal Shah', 'Male', 'Intermediate', 'Player', 'assets/player-01.jpg'),
(2, 'Parth kamlesh rita', 'Male', 'Intermediate', 'Captain', 'assets/player-02.jpeg'),
(3, 'Rishi Faria', 'Male', 'Intermediate', 'Captain', 'assets/player-03.jpg'),
(4, 'Rajiiv satra', 'Male', 'Beginner', 'Player', 'assets/player-04.jpg'),
(5, 'Pratik jayesh gada', 'Male', 'Intermediate', 'Player', 'assets/player-05.png'),
(6, 'Kaksharaj Satra', 'Male', 'Intermediate', 'Captain', 'assets/player-06.jpeg'),
(7, 'Devarya satra', 'Male', 'Beginner', 'Captain', 'assets/player-07.jpg'),
(8, 'Manthan Bhavesh shah', 'Male', 'Intermediate', 'Player', 'assets/player-08.jpg'),
(9, 'Hiren Kariya', 'Male', 'Beginner', 'Player', 'assets/player-09.png'),
(10, 'Rutva Shah', 'Male', 'Beginner', 'Player', 'assets/player-10.jpeg'),
(11, 'DARSHAN  GALA', 'Male', 'Beginner', 'Player', 'assets/player-11.jpeg'),
(12, 'heet dharmesh chheda', 'Male', 'Beginner', 'Player', 'assets/player-12.jpg'),
(13, 'Jay Dagha', 'Male', 'Intermediate', 'Player', 'assets/player-13.jpeg'),
(14, 'Hiren Gala', 'Male', 'Intermediate', 'Player', 'assets/player-14.jpeg'),
(15, 'Aaryan Kantilal Satra', 'Male', 'Beginner', 'Player', 'assets/player-15.jpg'),
(16, 'Jainam', 'Male', 'Intermediate', 'Captain', 'assets/player-16.jpeg'),
(17, 'Meet gada', 'Male', 'Beginner', 'Captain', 'assets/player-17.png'),
(18, 'Rajesh Mansukh Vadhan', 'Male', 'Intermediate', 'Player', 'assets/player-18.jpeg'),
(19, 'Riya parth rita', 'Female', 'Intermediate', 'Player', 'assets/player-19.jpeg'),
(20, 'Hriti Satra', 'Female', 'Intermediate', 'Player', 'assets/player-20.jpeg'),
(21, 'Esha', 'Female', 'Beginner', 'Player', 'assets/player-21.jpeg'),
(22, 'Prachi', 'Female', 'Beginner', 'Player', 'assets/player-22.jpeg'),
(23, 'Heli aadesh shah', 'Female', 'Beginner', 'Player', 'assets/player-23.jpeg'),
(24, 'Tirtha shah', 'Female', 'Beginner', 'Player', 'assets/player-24.jpeg'),
(25, 'Jiiya gala', 'Female', 'Intermediate', 'Player', 'assets/player-25.jpg'),
(26, 'Kripa Kunal Shah', 'Female', 'Beginner', 'Player', 'assets/player-26.png'),
(27, 'Prachi Satra', 'Female', 'Intermediate', 'Player', 'assets/player-27.jpg'),
(28, 'Sweta karia', 'Female', 'Beginner', 'Player', 'assets/player-28.jpeg'),
(29, 'juhi nishar', 'Female', 'Intermediate', 'Player', 'assets/player-29.jpg'),
(30, 'Jaini hansraj gala', 'Female', 'Beginner', 'Player', 'assets/player-30.jpg'),
(31, 'Drashti gada', 'Female', 'Beginner', 'Player', 'assets/player-31.jpeg'),
(32, 'Kriya Shah', 'Female', 'Beginner', 'Player', 'assets/player-32.jpeg'),
(33, 'Jiya Chheda', 'Female', 'Intermediate', 'Player', 'assets/player-33.jpeg'),
(34, 'Tanisha Gala', 'Female', 'Beginner', 'Player', 'assets/player-34.jpeg'),
(35, 'Hemi Chheda', 'Female', 'Beginner', 'Player', 'assets/player-35.jpeg')
on conflict(serial) do update set name=excluded.name, gender=excluded.gender,
 category=excluded.category, role=excluded.role, photo=excluded.photo;

insert into public.picklepop_auction_state(id,status) values(1,'WAITING')
on conflict(id) do nothing;

alter table public.picklepop_admins enable row level security;
alter table public.picklepop_teams enable row level security;
alter table public.picklepop_players enable row level security;
alter table public.picklepop_sales enable row level security;
alter table public.picklepop_unsold enable row level security;
alter table public.picklepop_auction_state enable row level security;

drop policy if exists "Public can view admin membership" on public.picklepop_admins;
create policy "Admin can view own membership" on public.picklepop_admins
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Public read teams" on public.picklepop_teams;
create policy "Public read teams" on public.picklepop_teams for select to anon, authenticated using (true);
drop policy if exists "Admin update teams" on public.picklepop_teams;
create policy "Admin update teams" on public.picklepop_teams for update to authenticated
using (exists(select 1 from public.picklepop_admins a where a.user_id=auth.uid()))
with check (exists(select 1 from public.picklepop_admins a where a.user_id=auth.uid()));

drop policy if exists "Public read players" on public.picklepop_players;
create policy "Public read players" on public.picklepop_players for select to anon, authenticated using (true);
drop policy if exists "Public read sales" on public.picklepop_sales;
create policy "Public read sales" on public.picklepop_sales for select to anon, authenticated using (true);
drop policy if exists "Public read unsold" on public.picklepop_unsold;
create policy "Public read unsold" on public.picklepop_unsold for select to anon, authenticated using (true);
drop policy if exists "Public read auction state" on public.picklepop_auction_state;
create policy "Public read auction state" on public.picklepop_auction_state for select to anon, authenticated using (true);
drop policy if exists "Admin update auction state" on public.picklepop_auction_state;
create policy "Admin update auction state" on public.picklepop_auction_state for update to authenticated
using (exists(select 1 from public.picklepop_admins a where a.user_id=auth.uid()))
with check (exists(select 1 from public.picklepop_admins a where a.user_id=auth.uid()));
drop policy if exists "Admin insert unsold" on public.picklepop_unsold;
create policy "Admin insert unsold" on public.picklepop_unsold for insert to authenticated
with check (exists(select 1 from public.picklepop_admins a where a.user_id=auth.uid()));

create or replace function public.picklepop_record_sale(
 p_player_serial int, p_team_id uuid, p_amount numeric
) returns void
language plpgsql security definer set search_path=public
as $$
declare
  p public.picklepop_players%rowtype;
  st public.picklepop_auction_state%rowtype;
  t public.picklepop_teams%rowtype;
  spent numeric(8,2);
  n int;
  mbi int; mb int; fi int; fb int;
  reserve numeric(8,2);
  player_base numeric(8,2);
begin
  if not exists(select 1 from public.picklepop_admins where user_id=auth.uid()) then
    raise exception 'Admin permission required';
  end if;
  select * into st from public.picklepop_auction_state where id=1 for update;
  if st.status <> 'LIVE' or st.current_player_serial <> p_player_serial then
    raise exception 'This player is not currently on the auction block';
  end if;
  select * into p from public.picklepop_players where serial=p_player_serial;
  select * into t from public.picklepop_teams where id=p_team_id;
  if t.id is null then raise exception 'Invalid team'; end if;
  if p.category not in ('Intermediate','Beginner') then
    raise exception 'Player category needs an auction base-price and roster rule before sale';
  end if;
  player_base := case when p.category='Intermediate' then 5 else 3 end;
  if p_amount < greatest(coalesce(st.current_bid,st.base_price,player_base),player_base) then
    raise exception 'Winning amount cannot be below the current bid or category base price';
  end if;
  select coalesce(sum(amount),0), count(*) into spent,n from public.picklepop_sales where team_id=p_team_id;
  if n >= 6 then raise exception 'This team already has six players'; end if;
  select
    count(*) filter(where pl.gender='Male' and pl.category='Intermediate'),
    count(*) filter(where pl.gender='Male' and pl.category='Beginner'),
    count(*) filter(where pl.gender='Female' and pl.category='Intermediate'),
    count(*) filter(where pl.gender='Female' and pl.category='Beginner')
  into mbi,mb,fi,fb
  from public.picklepop_sales s join public.picklepop_players pl on pl.serial=s.player_serial
  where s.team_id=p_team_id;
  if p.gender='Male' and p.category='Intermediate' then mbi:=mbi+1;
  elsif p.gender='Male' and p.category='Beginner' then mb:=mb+1;
  elsif p.gender='Female' and p.category='Intermediate' then fi:=fi+1;
  elsif p.gender='Female' and p.category='Beginner' then fb:=fb+1;
  else raise exception 'Player does not fit a required team slot'; end if;
  if mbi>2 or mb>1 or fi>1 or fb>2 then raise exception 'This team has already filled that category slot'; end if;
  reserve := greatest(0,2-mbi)*5 + greatest(0,1-mb)*3 + greatest(0,1-fi)*5 + greatest(0,2-fb)*3;
  if p_amount > t.budget-spent-reserve then
    raise exception 'Bid exceeds the maximum allowed after reserving base prices for remaining slots';
  end if;
  insert into public.picklepop_sales(player_serial,team_id,amount) values(p_player_serial,p_team_id,p_amount);
  update public.picklepop_auction_state set current_player_serial=null,base_price=null,current_bid=null,
    leading_team_id=null,status='SOLD',updated_at=now() where id=1;
end; $$;

revoke all on function public.picklepop_record_sale(int,uuid,numeric) from public;
grant execute on function public.picklepop_record_sale(int,uuid,numeric) to authenticated;

-- Add the tables to Supabase Realtime (skip if already published).
do $$
begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='picklepop_teams') then
    alter publication supabase_realtime add table public.picklepop_teams;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='picklepop_sales') then
    alter publication supabase_realtime add table public.picklepop_sales;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='picklepop_auction_state') then
    alter publication supabase_realtime add table public.picklepop_auction_state;
  end if;
end $$;

-- After creating an admin in Supabase Authentication, add their auth.users UUID:
-- insert into public.picklepop_admins(user_id) values ('PASTE-ADMIN-USER-UUID');
