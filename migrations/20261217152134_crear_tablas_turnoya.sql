create table public.negocio (
  id                   int primary key default 1 check (id = 1),
  nombre               text not null,
  tipo                 text not null,
  etiqueta_profesional text not null default 'Profesional',
  hora_apertura        time not null,
  hora_cierre          time not null,
  dias_atencion        int[] not null default '{1,2,3,4,5,6}',
  zona_horaria         text not null default 'America/Bogota',
  check (hora_cierre > hora_apertura)
);

create table public.perfiles (
  usuario_id text primary key,
  nombre     text not null,
  telefono   text,
  rol        text not null default 'cliente' check (rol in ('cliente','admin')),
  creado_en  timestamptz not null default now()
);

create table public.servicios (
  id           bigint generated always as identity primary key,
  nombre       text not null unique,
  duracion_min int  not null check (duracion_min between 10 and 240),
  precio       int  not null check (precio > 0),
  activo       boolean not null default true,
  creado_en    timestamptz not null default now()
);

create table public.profesionales (
  id           bigint generated always as identity primary key,
  nombre       text not null,
  especialidad text,
  telefono     text,
  email        text,
  activo       boolean not null default true,
  creado_en    timestamptz not null default now()
);

create table public.citas (
  id             bigint generated always as identity primary key,
  cliente_id     text   not null,
  servicio_id    bigint not null references public.servicios(id),
  profesional_id bigint not null references public.profesionales(id),
  inicio         timestamptz not null,
  fin            timestamptz not null,
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente','atendida','cancelada','no_asistio')),
  notas          text,
  creado_en      timestamptz not null default now(),
  check (fin > inicio)
);

create index citas_profesional_inicio_idx on public.citas (profesional_id, inicio);
create index citas_cliente_idx on public.citas (cliente_id);

alter table public.negocio       enable row level security;
alter table public.perfiles      enable row level security;
alter table public.servicios     enable row level security;
alter table public.profesionales enable row level security;
alter table public.citas         enable row level security;

-- Datos iniciales para la demo (barbería)
insert into public.negocio (nombre, tipo, etiqueta_profesional, hora_apertura, hora_cierre)
values ('TurnoYa Barbería', 'barberia', 'Barbero', '08:00', '19:00');

insert into public.servicios (nombre, duracion_min, precio) values
  ('Corte clásico', 30, 20000),
  ('Corte + barba', 45, 30000),
  ('Arreglo de barba', 20, 12000),
  ('Corte infantil', 30, 15000);

insert into public.profesionales (nombre, especialidad) values
  ('Carlos', 'Cortes clásicos y degradados'),
  ('Andrés', 'Barba y perfilado'),
  ('Julián', 'Cortes modernos');