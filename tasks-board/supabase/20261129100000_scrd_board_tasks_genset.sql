-- Tasks can name the genset they are about (id from the Utility Manager's assets, plus a readable label)
alter table public.scrd_board_tasks add column if not exists genset_id uuid, add column if not exists genset_label text;
