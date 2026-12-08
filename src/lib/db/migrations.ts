/**
 * Migrasi schema. Jangan ubah entri lama; tambahkan entri baru di akhir.
 * Setiap pernyataan diakhiri `;` di akhir baris.
 */
export const MIGRATIONS: string[] = [
  `
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  agent text not null,
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','awaiting_approval','cancelled')),
  priority int not null default 0,
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error text,
  attempts int not null default 0,
  max_attempts int not null default 3,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  locked_by text,
  dedupe_key text unique,
  parent_id uuid,
  pipeline_id uuid,
  cost_usd numeric not null default 0,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists tasks_runnable on tasks (status, run_after, priority);
create index if not exists tasks_pipeline on tasks (pipeline_id);
create table if not exists audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  entity_type text,
  entity_id text,
  detail jsonb
);
create index if not exists audit_at on audit_log (at desc);
create table if not exists costs (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  task_id uuid,
  kind text not null check (kind in ('ai','hosting','service')),
  provider text,
  model text,
  input_tokens int,
  output_tokens int,
  usd numeric not null default 0,
  estimated boolean not null default false,
  note text
);
create index if not exists costs_at on costs (at);
create table if not exists memory (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  keyword text not null,
  title text not null,
  cluster text,
  intent text,
  score numeric not null default 0,
  score_detail jsonb,
  source jsonb,
  risk text not null default 'medium',
  status text not null default 'discovered' check (status in ('discovered','selected','in_pipeline','drafted','rejected','skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  locale text not null default 'id',
  topic_id uuid,
  title text not null,
  summary text not null default '',
  status text not null default 'draft' check (status in ('draft','needs_changes','in_review','approved','published','rejected','unpublished')),
  risk_level text check (risk_level in ('low','medium','high')),
  body jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  research jsonb,
  factcheck jsonb,
  seo jsonb,
  image jsonb,
  ai jsonb,
  origin jsonb,
  reviewer_name text,
  reviewer_credential text,
  reviewed_at timestamptz,
  review_note text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  unique (locale, slug)
);
create index if not exists articles_status on articles (status);
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null,
  reviewer_name text not null,
  reviewer_credential text,
  decision text not null check (decision in ('approve','request_changes','reject','unpublish')),
  note text,
  article_version int,
  at timestamptz not null default now()
);
create table if not exists metrics_daily (
  date date not null,
  source text not null,
  metric text not null,
  dimension text not null default '',
  value numeric not null,
  fetched_at timestamptz not null default now(),
  primary key (date, source, metric, dimension)
);
create table if not exists revenue (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  source text not null,
  amount numeric not null,
  currency text not null default 'IDR',
  verified boolean not null default false,
  reference text not null default '',
  note text,
  created_at timestamptz not null default now(),
  unique (date, source, reference)
);
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  kind text not null default 'daily',
  body text not null,
  data jsonb,
  channel text,
  status text not null default 'generated',
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
`,
  // 2: klik afiliasi (hanya hitungan per hari, tanpa data pribadi)
  `
create table if not exists affiliate_clicks (
  date date not null,
  affiliate_id text not null,
  clicks int not null default 0,
  primary key (date, affiliate_id)
);
`,
];
