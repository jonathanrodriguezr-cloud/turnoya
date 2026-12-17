-- Convierte en administrador al usuario con este correo.
-- El usuario debe haberse registrado antes en /login.
insert into public.perfiles (usuario_id, nombre, rol)
select id::text, coalesce(nullif(name, ''), email), 'admin'
from auth."user"
where email = 'admin@turnoya.com'
on conflict (usuario_id) do update set rol = 'admin';