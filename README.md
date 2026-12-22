# NexoMarket AI

Marketplace multi-vendedor con órdenes divididas automáticas, recomendaciones personalizadas con IA, gestión de envíos por provincia/ciudad en Ecuador y despliegue SSR en **AWS Amplify** conectado a **Amazon RDS PostgreSQL**, **Amazon Bedrock** y un microservicio **ML en EC2**.

---

## Arquitectura y Stack Tecnológico

* **Frontend & Backend (SSR / Route Handlers):** Next.js 16 (App Router, Turbopack, `cacheComponents`), React, TypeScript, Tailwind CSS, Lucide Icons.
* **Base de Datos & ORM:** Amazon RDS (PostgreSQL) + Prisma ORM (`apps/web/prisma/schema.prisma`).
* **Autenticación & Seguridad:** Amazon Cognito (User Pool & App Client) + sesiones JWT firmadas con `JWT_SECRET` en cookies `HttpOnly`.
* **Inteligencia Artificial:** Amazon Bedrock (`amazon.nova-lite-v1:0`) para chat/asistencia y copy de vendedores + microservicio ML en EC2 (`ML_SERVICE_URL`).
* **Despliegue:** AWS Amplify Hosting (`amplify.yml` con `appRoot: apps/web`).

---

## Funcionalidades Principales

* **Catálogo y Búsqueda en Tiempo Real:** Filtrado por categoría, búsqueda por texto y vistas de detalle (`/products/[slug]`) con control estricto de stock.
* **Recomendaciones Personalizadas (`UserEvent`):** Registro de búsquedas (`SEARCH`), clics en productos (`VIEW_PRODUCT`) y adiciones al carrito (`ADD_TO_CART`) en PostgreSQL (con respaldo en `localStorage` para visitantes sin sesión). Endpoint `GET /api/recommendations`.
* **Carrito & Órdenes Divididas (`POST /api/orders`):** Transacción atómica en Prisma (`$transaction`) que descuenta stock, divide la compra en sub-órdenes por vendedor con cálculo de comisiones, genera número de pedido y código de seguimiento único (`NX-XXXXXX`).
* **Envíos Nacionales (Solo Ecuador):** Cálculo automático de tarifas y tiempos estimados por provincia y ciudad (ej. desde `$2.50` en Ambato, Tungurahua). Validación estricta tanto en cliente como en servidor.
* **Libreta de Direcciones y Sincronización Perfil ↔ Carrito:** Gestión de múltiples direcciones en `/profile` con opción de **Establecer como predeterminada**. La dirección predeterminada se sincroniza y **queda bloqueada en `/cart`** para garantizar coherencia en las tarifas de envío.
* **Pagos Enmascarados (PCI-safe):** Permite ingresar tarjeta (`CARD`) o transferencia bancaria (`BANK_TRANSFER`) en `/profile`, pero **solo almacena y muestra los últimos 4 dígitos** (`cardLast4` / `bankAccountLast4`). El número completo de tarjeta, el número completo de cuenta y el CVV **nunca se guardan** en la base de datos.
* **Paneles por Rol:**
  * Cliente: `/dashboard/customer`
  * Vendedor: `/dashboard/vendor`
  * Soporte: `/dashboard/support`
  * Administrador: `/dashboard/admin`

---

## Estructura del Repositorio

```text
ecommerce-ai-marketplace/
├── amplify.yml                        # Pipeline de build y variables SSR para AWS Amplify
├── README.md
└── apps/
    └── web/                           # Aplicación principal Next.js 16
        ├── prisma/
        │   └── schema.prisma          # Modelos: User, Address, Product, Order, SubOrder, UserEvent, etc.
        ├── src/
        │   ├── app/
        │   │   ├── api/
        │   │   │   ├── admin/users/   # Gestión de usuarios (admin)
        │   │   │   ├── ai/            # Chat y copy con Amazon Bedrock
        │   │   │   ├── auth/          # login, logout, register, me
        │   │   │   ├── checkout/      # Procesamiento de checkout
        │   │   │   ├── events/        # POST tracking de búsquedas y clics
        │   │   │   ├── orders/        # GET/POST órdenes y sub-órdenes con \$transaction
        │   │   │   ├── products/      # Catálogo y búsqueda
        │   │   │   ├── profile/       # GET/PATCH perfil + /addresses (CRUD y predeterminada)
        │   │   │   ├── recommendations/ # Recomendaciones personalizadas (req.nextUrl)
        │   │   │   ├── reviews/       # Reseñas de productos
        │   │   │   ├── support/       # Tickets y restablecimiento de contraseñas
        │   │   │   └── vendor/suborders/ # Sub-órdenes del vendedor
        │   │   ├── cart/              # Carrito sincronizado y checkout
        │   │   ├── dashboard/         # Paneles por rol (customer, vendor, support, admin)
        │   │   ├── login/             # Inicio de sesión
        │   │   ├── products/[slug]/   # Detalle de producto
        │   │   ├── profile/           # Perfil, libreta de direcciones y pagos enmascarados
        │   │   ├── register/          # Registro de usuario
        │   │   ├── unauthorized/      # Página de acceso no autorizado
        │   │   └── page.tsx           # Home con buscador, categorías y recomendaciones
        │   ├── components/            # CartContext, RecommendedProducts, ProductDetailClient, UiFeedbackProvider
        │   └── lib/                   # prisma, auth, shipping (Ecuador), tracking
        └── package.json


```markdown
# NexoMarket AI

Marketplace multi-vendedor con órdenes divididas automáticas, recomendaciones personalizadas con IA, gestión de envíos por provincia/ciudad en Ecuador y despliegue SSR en **AWS Amplify** conectado a **Amazon RDS PostgreSQL**, **Amazon Bedrock** y un microservicio **ML en EC2**.

---

## Arquitectura y Stack Tecnológico

* **Frontend & Backend (SSR / Route Handlers):** Next.js 16 (App Router, Turbopack, `cacheComponents`), React, TypeScript, Tailwind CSS, Lucide Icons.
* **Base de Datos & ORM:** Amazon RDS (PostgreSQL) + Prisma ORM (`apps/web/prisma/schema.prisma`).
* **Autenticación & Seguridad:** Amazon Cognito (User Pool & App Client) + sesiones JWT firmadas con `JWT_SECRET` en cookies `HttpOnly`.
* **Inteligencia Artificial:** Amazon Bedrock (`amazon.nova-lite-v1:0`) para chat/asistencia y copy de vendedores + microservicio ML en EC2 (`ML_SERVICE_URL`).
* **Despliegue:** AWS Amplify Hosting (`amplify.yml` con `appRoot: apps/web`).

---

## Funcionalidades Principales

* **Catálogo y Búsqueda en Tiempo Real:** Filtrado por categoría, búsqueda por texto y vistas de detalle (`/products/[slug]`) con control estricto de stock.
* **Recomendaciones Personalizadas (`UserEvent`):** Registro de búsquedas (`SEARCH`), clics en productos (`VIEW_PRODUCT`) y adiciones al carrito (`ADD_TO_CART`) en PostgreSQL (con respaldo en `localStorage` para visitantes sin sesión). Endpoint `GET /api/recommendations`.
* **Carrito & Órdenes Divididas (`POST /api/orders`):** Transacción atómica en Prisma (`$transaction`) que descuenta stock, divide la compra en sub-órdenes por vendedor con cálculo de comisiones, genera número de pedido y código de seguimiento único (`NX-XXXXXX`).
* **Envíos Nacionales (Solo Ecuador):** Cálculo automático de tarifas y tiempos estimados por provincia y ciudad (ej. desde `$2.50` en Ambato, Tungurahua). Validación estricta tanto en cliente como en servidor.
* **Libreta de Direcciones y Sincronización Perfil ↔ Carrito:** Gestión de múltiples direcciones en `/profile` con opción de **Establecer como predeterminada**. La dirección predeterminada se sincroniza y **queda bloqueada en `/cart`** para garantizar coherencia en las tarifas de envío.
* **Pagos Enmascarados (PCI-safe):** Permite ingresar tarjeta (`CARD`) o transferencia bancaria (`BANK_TRANSFER`) en `/profile`, pero **solo almacena y muestra los últimos 4 dígitos** (`cardLast4` / `bankAccountLast4`). El número completo de tarjeta, el número completo de cuenta y el CVV **nunca se guardan** en la base de datos.
* **Paneles por Rol:**
  * Cliente: `/dashboard/customer`
  * Vendedor: `/dashboard/vendor`
  * Soporte: `/dashboard/support`
  * Administrador: `/dashboard/admin`

---

## Estructura del Repositorio

```text
ecommerce-ai-marketplace/
├── amplify.yml                        # Pipeline de build y variables SSR para AWS Amplify
├── README.md
└── apps/
    └── web/                           # Aplicación principal Next.js 16
        ├── prisma/
        │   └── schema.prisma          # Modelos: User, Address, Product, Order, SubOrder, UserEvent, etc.
        ├── src/
        │   ├── app/
        │   │   ├── api/
        │   │   │   ├── admin/users/   # Gestión de usuarios (admin)
        │   │   │   ├── ai/            # Chat y copy con Amazon Bedrock
        │   │   │   ├── auth/          # login, logout, register, me
        │   │   │   ├── checkout/      # Procesamiento de checkout
        │   │   │   ├── events/        # POST tracking de búsquedas y clics
        │   │   │   ├── orders/        # GET/POST órdenes y sub-órdenes con $transaction
        │   │   │   ├── products/      # Catálogo y búsqueda
        │   │   │   ├── profile/       # GET/PATCH perfil + /addresses (CRUD y predeterminada)
        │   │   │   ├── recommendations/ # Recomendaciones personalizadas (req.nextUrl)
        │   │   │   ├── reviews/       # Reseñas de productos
        │   │   │   ├── support/       # Tickets y restablecimiento de contraseñas
        │   │   │   └── vendor/suborders/ # Sub-órdenes del vendedor
        │   │   ├── cart/              # Carrito sincronizado y checkout
        │   │   ├── dashboard/         # Paneles por rol (customer, vendor, support, admin)
        │   │   ├── login/             # Inicio de sesión
        │   │   ├── products/[slug]/   # Detalle de producto
        │   │   ├── profile/           # Perfil, libreta de direcciones y pagos enmascarados
        │   │   ├── register/          # Registro de usuario
        │   │   ├── unauthorized/      # Página de acceso no autorizado
        │   │   └── page.tsx           # Home con buscador, categorías y recomendaciones
        │   ├── components/            # CartContext, RecommendedProducts, ProductDetailClient, UiFeedbackProvider
        │   └── lib/                   # prisma, auth, shipping (Ecuador), tracking
        └── package.json
```

---

## Endpoints API

| Método | Ruta | Autenticación | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Pública | Registro de usuario |
| `POST` | `/api/auth/login` | Pública | Inicio de sesión y emisión de cookie `id_token` |
| `POST` | `/api/auth/logout` | Sesión | Cierre de sesión |
| `GET` | `/api/auth/me` | Sesión | Datos del usuario autenticado |
| `GET` | `/api/products` | Pública | Lista y búsqueda de productos (`?q=`) |
| `POST` | `/api/events` | Opcional | Registro de `SEARCH`, `VIEW_PRODUCT`, `ADD_TO_CART` |
| `GET` | `/api/recommendations` | Opcional | Productos recomendados según historial en DB o `?q=`/`?viewed=` |
| `GET` / `PATCH` | `/api/profile` | Sesión | Consulta y actualización de perfil, facturación y pago enmascarado |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/profile/addresses` | Sesión | CRUD de direcciones en Ecuador y selección de predeterminada |
| `GET` / `POST` | `/api/orders` | Sesión | Historial y creación atómica de órdenes y sub-órdenes por vendedor |
| `POST` | `/api/checkout` | Sesión | Endpoint de checkout |
| `GET` / `POST` | `/api/reviews` | Mixta | Consulta y creación de reseñas |
| `POST` | `/api/ai/chat` | Sesión | Asistente de compras con Amazon Bedrock |
| `POST` | `/api/ai/vendor-copy` | Vendedor | Generación de descripciones con Amazon Bedrock |
| `GET` / `PATCH` | `/api/vendor/suborders` | Vendedor | Gestión de sub-órdenes de la tienda |
| `GET` / `POST` | `/api/support/tickets` | Soporte | Gestión de tickets |
| `POST` | `/api/support/reset-customer-password` | Soporte | Restablecimiento de contraseña de cliente |
| `GET` / `PATCH` / `DELETE` | `/api/admin/users` | Admin | Administración de usuarios |

---

## Variables de Entorno

Crea un archivo `.env` dentro de `apps/web/` (nunca lo subas a Git). En **AWS Amplify Console**, configura estas mismas variables en **Hosting → Environment variables** (sin comillas):

# Base de datos Amazon RDS PostgreSQL
DATABASE_URL="postgresql://USUARIO:CONTRASENA@tu-instancia.us-east-2.rds.amazonaws.com:5432/postgres?sslmode=require"

# Amazon Cognito (Cliente)
NEXT_PUBLIC_AWS_REGION="us-east-2"
NEXT_PUBLIC_COGNITO_USER_POOL_ID="us-east-2_XXXXXXXXX"
NEXT_PUBLIC_COGNITO_CLIENT_ID="tu_cognito_client_id"

# Amazon Bedrock (Servidor)
AWS_REGION="us-east-2"
AWS_ACCESS_KEY_ID="TU_ACCESS_KEY_ID"
AWS_SECRET_ACCESS_KEY="TU_SECRET_ACCESS_KEY"
BEDROCK_MODEL_ID="amazon.nova-lite-v1:0"

# Microservicio ML en EC2 (Solo llamadas server-side desde Route Handlers)
ML_SERVICE_URL="http://TU_IP_EC2:8000"

# Firma de sesiones JWT
JWT_SECRET="genera_un_texto_largo_aleatorio_con_openssl_o_node"

# Admin inicial (solo usado en seed local, no requerido en Amplify)
ADMIN_EMAIL="admin@nexomarket.ai"
ADMIN_PASSWORD="TuPasswordSegura"
ADMIN_FULL_NAME="Admin NexoMarket"
```

> **Seguridad:** Las credenciales `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DATABASE_URL` y `JWT_SECRET` nunca deben exponerse en el repositorio ni en variables `NEXT_PUBLIC_*`. Si se exponen accidentalmente, rótalas inmediatamente en IAM, RDS y Amplify.

---

## Instalación y Desarrollo Local (Windows PowerShell)

### 1. Instalar dependencias


cd apps/web
npm install
```

### 2. Sincronizar esquema de Prisma con PostgreSQL


npx prisma db push
npx prisma generate


### 3. Levantar entorno de desarrollo


npm run dev


Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### 4. Validar build de producción antes de desplegar


npm run build


---

## Despliegue en Producción (AWS Amplify)

El archivo **`amplify.yml`** en la raíz del repositorio está configurado para Next.js SSR en `apps/web` y para inyectar las variables de entorno en `.env.production` durante el build:

```yaml
version: 1
applications:
  - appRoot: apps/web
    frontend:
      phases:
        preBuild:
          commands:
            - npm ci
            - npx prisma generate
        build:
          commands:
            - env | grep -E '^(DATABASE_URL|JWT_SECRET|BEDROCK_MODEL_ID|ML_SERVICE_URL|AWS_|NEXT_PUBLIC_)' >> .env.production || true
            - npm run build
      artifacts:
        baseDirectory: .next
        files:
          - '**/*'
      cache:
        paths:
          - .next/cache/**/*
          - node_modules/**/*
```

### Comandos para publicar cambios en GitHub y disparar el despliegue


cd ../..
git add .
git commit -m "feat: NexoMarket AI production ready"
git push origin main


### Checklist de Producción

* **Amazon RDS Security Group:** Permitir tráfico entrante TCP en el puerto `5432` para las conexiones SSR de Amplify.
* **Microservicio ML en EC2:** Consumir `ML_SERVICE_URL` únicamente desde el servidor (Route Handlers) para evitar bloqueos de *Mixed Content* (HTTPS → HTTP) en el navegador.
* **Recomendaciones:** Verificar en DevTools (`F12 → Network`) que las búsquedas y clics disparen `POST /api/events` y `GET /api/recommendations`.
* **Next.js 16:** No usar `export const dynamic = "force-dynamic"` con `cacheComponents` activo; usar `req.nextUrl.searchParams` y relanzar `NEXT_PRERENDER_INTERRUPTED` en los Route Handlers dinámicos.

---

## Licencia y Autor

Desarrollado por **Andrés Chichande** (`github.com/SeveroGames`) como proyecto de e-commerce multi-vendedor full-stack con IA en AWS.