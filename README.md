# Convidá

Mapa que pone en contacto a emprendimientos gastronómicos de Mendoza con fundaciones, comedores y merenderos.
La plataforma sólo facilita el contacto: no maneja dinero, ofertas ni entregas.
Next.js + Supabase + Leaflet (OpenStreetMap).

Sitio: https://convida-psi.vercel.app

## Correrla

    npm install
    cp .env.example .env.local   # y completá las dos variables
    npm run dev      # conectada a Supabase, http://localhost:3000
    npm run demo     # con organizaciones ficticias, sin tocar Supabase, http://localhost:3001

En la demo podés ingresar con `ejemplo1@example.org` (fundación verificada) o `emprendimiento1@example.org`,
con cualquier contraseña.

## Supabase

Las dos variables están en Project Settings > API Keys. Usá la clave publicable, pensada para el navegador: los datos
los protegen las políticas de cada tabla. La clave secreta la usa sólo el servidor, para los mails de donaciones, y nunca debe subirse al repo.

Para empezar con un proyecto de Supabase nuevo, ejecutá en orden los archivos de `supabase/migrations/`.

Antes de publicar el sitio:

1. En Authentication > URL Configuration, poné la dirección del sitio como Site URL y agregá
   `https://tu-sitio/mis-datos` y `https://tu-sitio/recuperar?nueva=1` a Redirect URLs.
   Para probar en tu máquina, agregá también las mismas rutas con `http://localhost:3000`.
2. Configurá un SMTP propio: el correo de prueba de Supabase manda muy pocos mensajes.
3. En Vercel, cargá las dos variables de `.env.local`.

## Mail de confirmación

El diseño está en `supabase/templates/confirmar-cuenta.html`. En el plan gratuito, Supabase sólo deja cambiar los mails
si el proyecto usa un servicio de correo propio, así que hay dos pasos:

1. Authentication > Emails > SMTP Settings: activá el SMTP propio con los datos de tu servicio (Brevo, Resend u otro).
2. Authentication > Emails > Templates > Confirm sign up: asunto `Confirmá tu cuenta en Convidá`, y en el cuerpo
   pegá todo el archivo.

A quien se registra como individual, salvo con el rubro Particular, ese mismo mail le suma el cartel "Acá convidamos".
A las fundaciones les suma la story de Instagram "Acá recibimos".
Las imágenes y el PDF están en `public/cartel/`. Publicá el sitio antes de pegar el mail en Supabase, para que ya existan.
Si cambia el dominio, hay que cambiar esos enlaces en el mail y también el QR del cartel.

## Fotos

El navegador las redibuja antes de subirlas, y así también se borran los datos ocultos, como la ubicación.

- **De perfil** (organizaciones y locales): bucket público `fotos`, una carpeta por cuenta, en cuadrado a 512 px.
- **Galería** (sólo organizaciones): bucket público `galeria`, una carpeta por ficha. Los únicos nombres permitidos son
  `1.jpg` a `6.jpg`, así Supabase no deja pasar de 6. No hay tabla: lo que se borra en Storage deja de verse en la ficha.

## Contraseña

Se cambia en Mis datos, con la contraseña actual. Para que Supabase también la exija, activá "Require current password"
en la configuración de Authentication. El enlace de "Olvidé mi contraseña" sigue funcionando igual.

## Administrar (Table Editor de Supabase)

- **Verificar una organización:** tabla `fundaciones`, columna `verificada`. Desde la app nadie puede cambiarla,
  y se pierde si la organización cambia de nombre. Sólo las verificadas ven los datos de los emprendimientos.
- **Cargar una organización sin cuenta:** agregá una fila con `usuario_id` vacío, con su permiso.
- **Borrar una foto de una galería:** abrí la ficha en el sitio y copiá el código del final de la dirección
  (`/fundacion/CÓDIGO`). En Supabase entrá a Storage > `galeria` > la carpeta con ese código, elegí la foto y borrala.
- Los celulares van con 10 dígitos, sin 0 ni 15.

## Puntos y podio

El local toca "Doné" en Mis datos, elige la organización y suma una foto. La organización que la recibió recibe un mail
y la confirma o la rechaza en `/donaciones`. Cada confirmada vale 10 puntos. Las reglas están en la base (`0005_donaciones_y_podio.sql`), no sólo en las pantallas:

- Sólo contesta la organización elegida, y sólo si está verificada. El local no puede confirmar ni cambiar lo que cargó.
- Una donación por día entre el mismo local y la misma organización, cargada hasta 7 días después.
- La organización tiene 30 días para contestar o corregir su respuesta. Lo que no se contesta no suma.
- Cada local puede ocultarse del podio en Mis datos. Los registrados antes de esta función arrancan ocultos.
- Las fotos van al bucket privado `donaciones`: las ven el local, la organización y quien administra.
- **Anular puntos:** borrá la fila en la tabla `donaciones`. Quitarle la verificación a una organización no borra lo que ya confirmó.

Los mails salen de `app/api/avisos` con Gmail: a la organización cuando se carga una donación, y a `AVISOS_A` con la foto
adjunta cuando se confirma. Cada uno sale una sola vez; si falla, se reintenta cuando alguna de las partes abre Donaciones.
Necesitan cuatro variables del servidor (`.env.example`), cargadas en Vercel. Sin ellas todo lo demás funciona.

Aplicá la migración antes de publicar el código.

## Páginas

- `/`: inicio, explica qué es Convidá (`app/page.tsx`).
- `/mapa`: la plataforma, con el mapa y la lista (`app/mapa/page.tsx`).
- `/fundacion/[id]`: ficha con el contacto. `/emprendimientos`: quiénes donan. `/mis-datos`: datos y foto.
- `/donaciones`: cargarlas o confirmarlas. `/podio`: los locales con más puntos, del mes e histórico.

## Quién ve qué

- Una donación sólo la ven el local que la cargó y la organización que la recibió. El podio no dice quién recibió.
- Las fichas activas de fundaciones, con su contacto, las ve cualquiera.
- Los locales que eligieron aparecer en el mapa: cualquiera ve nombre del local, rubro, ubicación, foto y qué comida
  suelen tener. Salen de la función `locales_en_mapa`, que no incluye el nombre de la persona, el celular ni la nota.
- El contacto de un emprendimiento sólo lo ven las fundaciones verificadas, y sólo si marcó que quiere que le escriban.

Las teselas públicas de OpenStreetMap sirven para poco tráfico. Si crece, cambiá la URL en `components/Mapa.tsx`
por la de un proveedor como MapTiler o Stadia.
