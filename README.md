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
los protegen las políticas de cada tabla. La clave secreta no se usa en este proyecto y nunca debe subirse al repo.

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

Van al bucket público `fotos` de Storage, una carpeta por fundación. El navegador las recorta en cuadrado a 512 px
antes de subirlas, y así también se borran los datos ocultos de la foto, como la ubicación.

## Administrar (Table Editor de Supabase)

- **Verificar una organización:** tabla `fundaciones`, columna `verificada`. Desde la app nadie puede cambiarla,
  y se pierde si la organización cambia de nombre. Sólo las verificadas ven los datos de los emprendimientos.
- **Cargar una organización sin cuenta:** agregá una fila con `usuario_id` vacío, con su permiso.
- Los celulares van con 10 dígitos, sin 0 ni 15.

## Páginas

- `/`: inicio, explica qué es Convidá (`app/page.tsx`).
- `/mapa`: la plataforma, con el mapa y la lista (`app/mapa/page.tsx`).
- `/fundacion/[id]`: ficha con el contacto. `/emprendimientos`: quiénes donan. `/mis-datos`: datos y foto.

## Quién ve qué

- Las fichas activas de fundaciones, con su contacto, las ve cualquiera.
- Un emprendimiento sólo aparece ante fundaciones verificadas, y sólo si marcó que quiere que le escriban.

Las teselas públicas de OpenStreetMap sirven para poco tráfico. Si crece, cambiá la URL en `components/Mapa.tsx`
por la de un proveedor como MapTiler o Stadia.
