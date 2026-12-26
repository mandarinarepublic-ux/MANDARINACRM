/** @type {import('next').NextConfig} */
// build: 2026-06-26
const nextConfig = {
  // Qué versión trae el código de la pestaña. app/dashboard/layout.js lo compara
  // con /api/auth/yo y, si lo publicado es otro, ofrece «Hay una versión nueva».
  env: { BUILD_CLIENTE: process.env.VERCEL_GIT_COMMIT_SHA || '' },

  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Don't bundle server-only modules on client side
      config.resolve.fallback = {
        ...config.resolve.fallback,
        net: false,
        tls: false,
        fs: false,
        child_process: false,
        'fs/promises': false,
      }
    }
    return config
  },

  // Quién puede meter el CRM dentro de un iframe.
  //
  // Hasta hoy no había ninguna cabecera, o sea que podía enmarcarlo cualquiera
  // (clickjacking: te ponen el CRM invisible encima de otra cosa y haces clics
  // que no querías). Se cierra con lista blanca, no con comodín.
  //
  // ⚠️ Estos valores están repetidos a mano porque next.config.js es CommonJS y
  // lib/origenes.js es ESM. `tests/csp.test.js` compara los dos y falla si se
  // desincronizan — si agregas un inbox, agrégalo en los dos lados.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com",
          },
        ],
      },
      // /pedido es la página PÚBLICA del seguimiento: la tienda la muestra en un
      // marco en mandarinaec.com/pedido. Solo esta ruta; el resto del CRM sigue
      // cerrado a la tienda. Va DESPUÉS de la general porque Next se queda con la
      // última cabecera que coincide. Repetido a mano: ver ORIGENES_TIENDA en
      // lib/origenes.js y tests/csp.test.js.
      {
        source: '/pedido',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com https://www.mandarinaec.com https://mandarinaec.com",
          },
        ],
      },
      // /disenador: solo corre su propio código y el recorte de fondo con IA (esa versión
      // exacta). Nada de scripts sueltos en la página.
      {
        source: '/disenador/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "script-src 'self' blob: 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5 https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5/; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com",
          },
        ],
      },
      // /pagar: el pago (tarjeta Payphone / transferencia) dentro de la tienda, en un
      // recuadro sobre el carrito (11-nov-2026). Orígenes de las DOS tiendas
      // (ORIGENES_TIENDA + ORIGENES_TIENDA_IND), escritos a mano: tests/csp.test.js los compara.
      // También /pagar/respuesta, adonde Payphone devuelve al cliente.
      {
        source: '/pagar',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com https://www.mandarinaec.com https://mandarinaec.com https://indlovers.com https://www.indlovers.com",
          },
        ],
      },
      {
        source: '/pagar/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com https://www.mandarinaec.com https://mandarinaec.com https://indlovers.com https://www.indlovers.com",
          },
        ],
      },
      // /pedido/ind: el seguimiento de IND, enmarcado en indlovers.com/pedido.
      // Solo los orígenes de IND (ORIGENES_TIENDA_IND en lib/origenes.js).
      {
        source: '/pedido/ind',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://inbox.apps.mandarinaec.com https://ind-inbox.apps.mandarinaec.com https://indlovers.com https://www.indlovers.com",
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
