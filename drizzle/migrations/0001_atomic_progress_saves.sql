create or replace function public.save_module_progress(_module_id text, _title text, _percent integer, _quiz_score integer default null, _quiz_total integer default null)
returns void language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  old public.module_progress%rowtype;
  pct integer := least(100, greatest(0, _percent));
  better boolean;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into old from public.module_progress where user_id = uid and module_id = _module_id for update;
  better := _quiz_score is not null and _quiz_total is not null and _quiz_total > 0
            and (old.quiz_score is null or _quiz_score > old.quiz_score);
  insert into public.module_progress (user_id, module_id, percent, quiz_score, quiz_total)
  values (uid, _module_id, pct, case when better then _quiz_score end, case when better then _quiz_total end)
  on conflict (user_id, module_id) do update set
    percent = greatest(public.module_progress.percent, excluded.percent),
    quiz_score = case when better then excluded.quiz_score else public.module_progress.quiz_score end,
    quiz_total = case when better then excluded.quiz_total else public.module_progress.quiz_total end,
    updated_at = now();
  if old.user_id is null then
    insert into public.activity_log (user_id, kind, label) values (uid, 'module', 'Started ' || _title);
  end if;
  if better then
    insert into public.activity_log (user_id, kind, label)
    values (uid, 'quiz', 'Scored ' || _quiz_score || '/' || _quiz_total || ' on the ' || _title || ' quiz');
  end if;
  if pct >= 100 and coalesce(old.percent, 0) < 100 then
    insert into public.activity_log (user_id, kind, label) values (uid, 'module', 'Completed ' || _title);
  end if;
end;
$$;
revoke execute on function public.save_module_progress(text, text, integer, integer, integer) from public, anon;
grant execute on function public.save_module_progress(text, text, integer, integer, integer) to authenticated;

create or replace function public.save_challenge_result(_challenge_id text, _title text, _category text, _score integer, _max_score integer)
returns void language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  old_score integer;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select score into old_score from public.challenge_results where user_id = uid and challenge_id = _challenge_id for update;
  insert into public.challenge_results (user_id, challenge_id, category, score, max_score)
  values (uid, _challenge_id, _category, greatest(0, _score), _max_score)
  on conflict (user_id, challenge_id) do update set
    score = greatest(public.challenge_results.score, excluded.score),
    max_score = excluded.max_score,
    updated_at = now();
  if _score > 0 and coalesce(old_score, 0) = 0 then
    insert into public.activity_log (user_id, kind, label) values (uid, 'challenge', 'Solved the challenge “' || _title || '”');
  end if;
end;
$$;
revoke execute on function public.save_challenge_result(text, text, text, integer, integer) from public, anon;
grant execute on function public.save_challenge_result(text, text, text, integer, integer) to authenticated;