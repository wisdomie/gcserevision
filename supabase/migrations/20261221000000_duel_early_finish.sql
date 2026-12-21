-- Duel health (PLAN.md Phase 2c): a duel ends as soon as a player runs out of
-- health. Health is worked out by the route handler from the points of closed
-- questions, so next_question only needs to be told to finish early.
-- The default keeps the two-argument call working.
drop function public.next_question(uuid, smallint);

create function public.next_question(p_room_id uuid, p_idx smallint, p_finish boolean default false)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room_id for update;
  if v_room.status <> 'reveal' or v_room.current_index <> p_idx
     or now() < v_room.reveal_started_at + interval '5 seconds' then
    return false;
  end if;
  if p_finish or p_idx + 1 >= v_room.question_count then
    update public.rooms set status = 'finished', last_activity_at = now() where id = p_room_id;
  else
    update public.rooms
    set status = 'question',
        current_index = p_idx + 1,
        question_started_at = now(),
        question_ends_at = now() + make_interval(secs => v_room.seconds_per_question),
        reveal_started_at = null,
        last_activity_at = now()
    where id = p_room_id;
  end if;
  return true;
end;
$$;

revoke all on function public.next_question(uuid, smallint, boolean) from public, anon, authenticated;
grant execute on function public.next_question(uuid, smallint, boolean) to service_role;
