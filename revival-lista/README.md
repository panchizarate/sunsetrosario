# REVIVAL · Lista de invitados

Página para anotarse (`/`) y panel con clave para ver la lista (`/panel`).

- HTML, CSS y JS sin build. Vercel publica esta carpeta tal cual.
- Los datos están en Supabase, proyecto "Revival lista", esquema `privado`, que la API no expone. La página solo puede llamar a las funciones `revival_*`; las del panel piden la clave.
- La clave del panel no está en este repositorio. Para cambiarla, en el editor SQL de Supabase:

```sql
update privado.config set clave_hash = extensions.crypt('CLAVE-NUEVA', extensions.gen_salt('bf', 8)) where id;
```

Usá una clave larga y al azar: es lo único que protege los teléfonos de los invitados.
