'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ESTADO_LABELS, ESTADO_COLORS } from '@/lib/labels'
import { formatFechaDia } from '@/lib/parseFecha'
import { tieneTableroPropio } from '@/lib/tiendasUsuario'
import GraficosVentas from '@/components/GraficosVentas'
import TableroAdmin from '@/components/inicio/TableroAdmin'
import { etiquetaMesLarga } from '@/lib/grafico'
// La plata se escribe como en el Reporte de pagos (es-EC, con miles): antes
// se armaba a mano con toFixed y daba "$12345"; en YAW ni llevaba el "$".
import { formatoUSD } from '@/lib/dinero'

// Los nombres y colores de las tiendas viven ahora en el tablero de ADMIN
// (components/inicio/TableroAdmin.js), el único panel que las pinta.

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorTexto, setErrorTexto] = useState('')
  // Filtros del panel de ADMIN. NO se guardan a propósito: Inicio es la
  // pantalla que todos miran de reojo, y devolverle a alguien un filtro que él
  // no acaba de poner es fabricar el engaño de que $3.768 son las ventas de la
  // casa. Se limpia solo al recargar.
  const [filtro, setFiltro] = useState({ vendedor: null, tienda: null, mes: null })
  const [refrescando, setRefrescando] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('mp_user')
    if (!stored) { router.push('/'); return }
    setUser(JSON.parse(stored))
  }, [])

  // Una sola puerta de entrada a los datos: la primera carga y cada cambio de
  // filtro pasan por aquí, así no hay dos caminos que puedan desincronizarse.
  useEffect(() => {
    if (!user || user.rol === 'ADMIN' || tieneTableroPropio(user)) return
    loadData(filtro)
  }, [user, filtro])

  async function loadData(f) {
    setErrorTexto('')
    setRefrescando(true)
    try {
      // Los agregados los calcula la BASE. Antes se traian los 690 pedidos con
      // sus cinco tablas y se sumaba aca — y `detalle_pedido` pedia 1314 filas
      // cuando PostgREST devuelve 1000 como mucho: 314 prendas ya se perdian,
      // falseando el conteo por area y pudiendo dar por LISTO un pedido al que
      // solo le faltaban prendas por cargar.
      //
      // Y NO se manda `?rol=`: el alcance sale de la cookie firmada. Lo único
      // que viaja por query son los filtros de ADMIN, que solo ACOTAN — y el
      // servidor los ignora si la cookie no dice ADMIN.
      const qs = new URLSearchParams()
      if (f?.vendedor) qs.set('vendedor', f.vendedor)
      if (f?.tienda) qs.set('tienda', f.tienda)
      if (f?.mes) qs.set('mes', f.mes)
      const cola = qs.toString()
      const res = await fetch(`/api/inicio${cola ? `?${cola}` : ''}`, { cache: 'no-store' })
      if (!res.ok) {
        const detalle = await res.json().catch(() => ({}))
        setErrorTexto(detalle.error || `HTTP ${res.status}`)
        return
      }
      const d = await res.json()
      setData(d.resumen || null)
    } catch (e) {
      // Una respuesta que no es JSON tambien es un fallo, no un panel en cero.
      setErrorTexto(e?.message || 'Error de conexion')
    } finally { setLoading(false); setRefrescando(false) }
  }

  // ADMIN tiene su propio tablero (/api/inicio/tablero, crm.tablero_admin), con
  // su carga y sus filtros: no paga la consulta vieja que ya no usa.
  if (user && user.rol === 'ADMIN') return <TableroAdmin user={user} />
  // Con el permiso MI_TABLERO (por persona, 2-dic-2026) el mismo tablero, con
  // SUS ventas: el recorte lo hace la ruta con el usuario de la base.
  if (user && tieneTableroPropio(user)) return <TableroAdmin user={user} propio />

  // role="status" + texto oculto: sin esto un lector de pantalla no anuncia
  // nada mientras carga y la pantalla parece vacía.
  if (!user || loading) return (
    <div role="status" className="flex items-center justify-center h-64">
      <div aria-hidden="true" className="w-8 h-8 border-2 border-mandarina-500 border-t-transparent rounded-full animate-spin" />
      <span className="sr-only">Cargando…</span>
    </div>
  )

  // Un fallo NO es un panel en cero. Antes cualquier error dejaba `data` en null
  // y la pantalla pintaba ceros, que se leen como "hoy no se vendió nada".
  if (errorTexto || !data) return (
    <div className="max-w-md mx-auto mt-10 card p-8 text-center border-red-500/40">
      <div className="text-4xl mb-3">⚠️</div>
      <div className="font-medium text-white">No se pudo cargar el panel</div>
      <div className="text-sm text-gray-500 mt-1">{errorTexto || 'Sin datos'}</div>
      <div className="text-xs text-gray-600 mt-2">No es que no haya ventas: es que no pudimos leerlas.</div>
      <button onClick={() => { setLoading(true); loadData(filtro) }} className="btn-primary text-sm px-4 py-2 mt-4">
        Reintentar
      </button>
    </div>
  )

  const rol = user.rol
  // CORTE entra aquí a propósito: al no estar contemplado caía en el `return` de
  // abajo y veía el panel de ADMIN completo, con ventas, cobrado y saldo por
  // cobrar. El panel de producción es el que le corresponde.
  if (rol === 'DISEÑO' || rol === 'ESTAMPADO' || rol === 'SUBLIMACION' || rol === 'BORDADO' || rol === 'CORTE') {
    return <DashboardDiseno data={data} user={user} />
  }
  if (rol === 'DESPACHO') return <DashboardDespacho data={data} user={user} />
  if (rol === 'VENDEDOR') return <DashboardVendedor data={data} user={user} filtro={filtro} setFiltro={setFiltro} />
  if (rol === 'VENDEDOR_YAW') return <DashboardYAW data={data} user={user} />
  // Solo ADMIN debería llegar hasta acá. Cualquier rol nuevo que se agregue sin
  // su caso NO debe caer en el panel financiero por descuido.
  // ADMIN ya salió arriba hacia su tablero.
  return <DashboardDiseno data={data} user={user} />
}

// ─── VENDEDOR ─────────────────────────────────────────────────────────────────
function DashboardVendedor({ data, user, filtro, setFiltro }) {
  // Un vendedor también puede mirar su propio agosto: el mes es una ventana de
  // tiempo dentro de LO SUYO, nunca una forma de ver lo de otro.
  const elegirMes = (mes) =>
    setFiltro((f) => ({ ...f, mes: (f.mes || data.hoyEcuador?.slice(0, 7)) === mes ? null : mes }))

  // ☠️ Sus cuatro cajas TAMBIEN siguen al mes elegido, porque la base acota
  // todo. Si se quedaran con las etiquetas fijas («Mes actual», «Mis ventas
  // hoy») estarían poniéndole a los números de agosto el nombre de septiembre.
  const mesElegido = Boolean(data.filtro?.mesElegido)
  const claveHoy = String(data.hoyEcuador || '').slice(0, 7)
  const mesVisto = etiquetaMesLarga(data.filtro?.mes || claveHoy)
  const esMesEnCurso = (data.filtro?.mes || claveHoy) === claveHoy
  const diasDelMes = data.ventasPorDia?.length || 0
  const promedioDia = diasDelMes > 0 ? data.ventasMes / diasDelMes : 0

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="mb-6 pt-2">
        <h1 className="text-2xl font-display font-bold text-white">Hola, {user.nombre.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 text-sm">{new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})}</p>
      </div>
      <Link href="/dashboard/nuevo-pedido" className="flex items-center gap-4 card p-5 mb-6 border-mandarina-500/30 hover:border-mandarina-500/60 transition-colors group">
        <div className="w-12 h-12 bg-mandarina-500 rounded-xl flex items-center justify-center text-xl motion-safe:group-hover:scale-105 motion-safe:transition-transform">➕</div>
        <div><div className="font-semibold text-white">Nueva Venta</div><div className="text-gray-500 text-sm">Registrar un pedido nuevo</div></div>
        <div className="ml-auto text-gray-600 group-hover:text-mandarina-400 text-xl">→</div>
      </Link>
      {/* Link de pago Payphone, justo debajo de Nueva Venta (10-nov-2026). */}
      <Link href="/dashboard/link-pago" className="flex items-center gap-4 card p-4 -mt-3 mb-6 border-emerald-500/30 hover:border-emerald-500/60 transition-colors group">
        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-lg motion-safe:group-hover:scale-105 motion-safe:transition-transform">💳</div>
        <div><div className="font-semibold text-white">Link de pago</div><div className="text-gray-500 text-sm">Cobrar con tarjeta por WhatsApp</div></div>
        <div className="ml-auto text-gray-600 group-hover:text-emerald-400 text-xl">→</div>
      </Link>
      {user.accesos?.includes('CAJA') && (
        <Link href="/dashboard/compras-tienda" className="flex items-center gap-4 card p-4 -mt-3 mb-6 hover:border-gray-600 transition-colors">
          <div className="w-10 h-10 bg-gray-700 rounded-xl flex items-center justify-center text-lg">🛒</div>
          <div><div className="font-semibold text-white">Compras de la tienda</div><div className="text-gray-500 text-sm">Cobrar y entregar lo de la tablet</div></div>
        </Link>
      )}
      <TarjetaBiblioteca />
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          (mesElegido && !esMesEnCurso)
            ? {label:'Promedio por día', value:formatoUSD(promedioDia, { decimales: 0 }),     sub:`${diasDelMes} días`,           color:'text-mandarina-400'}
            : {label:'Mis ventas hoy',   value:formatoUSD(data.ventasHoy, { decimales: 0 }),  sub:`${data.pedidosHoy} pedidos`,   color:'text-mandarina-400'},
          {label: mesElegido ? `Mis ventas de ${mesVisto}` : 'Mes actual', value:formatoUSD(data.ventasMes, { decimales: 0 }),
           sub: mesElegido ? `${data.pedidosMes ?? 0} pedidos` : `${data.totalPedidos} pedidos`, color:'text-white'},
          {label:'Cobrado', value:formatoUSD(data.cobradoMes, { decimales: 0 }),
           sub: mesElegido ? `en ${mesVisto}` : 'este mes', color:'text-green-400'},
          {label:'Por cobrar', value:formatoUSD(data.pendienteTotal, { decimales: 0 }),
           sub: mesElegido ? 'de ese mes' : 'saldo pendiente', color:data.pendienteTotal>0?'text-yellow-400':'text-green-400'},
        ].map(k=>(
          <div key={k.label} className="card p-4">
            <div className={`text-xl font-bold font-display tabular-nums ${k.color}`}>{k.value}</div>
            <div className="text-xs text-gray-500 mt-1">{k.label}</div>
            <div className="text-xs text-gray-600">{k.sub}</div>
          </div>
        ))}
      </div>
      {/* Un VENDEDOR ve SOLO lo suyo. El recorte no lo hace esta pantalla: la
          base filtra por `vendedor_id` a partir de la cookie firmada, igual que
          las cuatro tarjetas de arriba. Por eso las barras y las tarjetas
          cuentan siempre lo mismo. */}
      <GraficosVentas data={data} mias onMes={elegirMes} />

      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h2 className="font-semibold text-white text-sm">Mis pedidos recientes</h2>
          <Link href="/dashboard/historial" className="text-mandarina-400 text-xs hover:underline">Ver todos →</Link>
        </div>
        {data.misRecientes.length === 0
          ? <div className="p-8 text-center text-gray-600 text-sm">No hay pedidos aún</div>
          : <div className="divide-y divide-gray-800">
              {data.misRecientes.map(p=>(
                <Link key={p.PEDIDO_ID} href={`/dashboard/pedido/${p.PEDIDO_ID}`} className="px-5 py-3 flex items-center justify-between hover:bg-gray-800/30 transition-colors block">
                  <div>
                    <div className="font-mono text-sm text-white">{p.PEDIDO_ID}</div>
                    <div className="text-xs text-gray-500">{formatFechaDia(p.FECHA_PEDIDO)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_COLORS[p.ESTADO_PEDIDO]||'text-gray-400 bg-gray-800'}`}>{ESTADO_LABELS[p.ESTADO_PEDIDO]||p.ESTADO_PEDIDO}</span>
                    <span className="text-white text-sm font-medium">{formatoUSD(p.MONTO_TOTAL, { decimales: 0 })}</span>
                  </div>
                </Link>
              ))}
            </div>
        }
      </div>
    </div>
  )
}

// Acceso a la Biblioteca de diseños (2-dic-2026), para los roles que no ven la rejilla del admin.
function TarjetaBiblioteca() {
  return (
    <Link href="/dashboard/biblioteca" className="card p-4 mb-3 flex items-center gap-3 hover:border-gray-600 transition-colors">
      <span className="text-2xl">🎨</span>
      <div className="flex-1"><div className="text-white font-semibold text-sm">Biblioteca de diseños</div><div className="text-xs text-gray-500">Busca y descarga el archivo de un diseño</div></div>
      <span className="text-gray-600">→</span>
    </Link>
  )
}

// ─── DESPACHO ─────────────────────────────────────────────────────────────────
function DashboardDespacho({ data, user }) {
  // Ahora son NÚMEROS, no arreglos: la base los cuenta y manda el conteo.
  //
  // ☠️ `listos` se calcula con NOT EXISTS sobre la tabla completa. En el
  // navegador dependía de que las prendas hubieran llegado, y con el tope de
  // 1000 de PostgREST podían faltar: un pedido incompleto parecía tenerlo todo
  // LISTO y aparecía como listo para despachar sin estarlo.
  const listos = data.listos || 0
  const enDespacho = data.enDespacho || 0
  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-6">
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-white">Hola, {user.nombre.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 text-sm capitalize">{new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="card p-4 text-center"><div className="text-3xl font-bold text-yellow-400">{listos}</div><div className="text-xs text-gray-500 mt-1">Listos para despacho</div></div>
        <div className="card p-4 text-center"><div className="text-3xl font-bold text-purple-400">{enDespacho}</div><div className="text-xs text-gray-500 mt-1">En despacho</div></div>
      </div>
      <Link href="/dashboard/despacho" className="card p-4 flex items-center justify-between hover:border-gray-700 transition-colors block mb-3">
        <div className="flex items-center gap-3"><span className="text-2xl">🚚</span><div><div className="text-white font-semibold text-sm">Módulo de despacho</div><div className="text-xs text-gray-500">Gestionar guías y entregas</div></div></div>
        <span className="text-gray-600">→</span>
      </Link>
      <TarjetaBiblioteca />
      <Link href="/dashboard/historial" className="card p-4 flex items-center justify-between hover:border-gray-700 transition-colors block">
        <div className="flex items-center gap-3"><span className="text-2xl">📋</span><div><div className="text-white font-semibold text-sm">Historial</div><div className="text-xs text-gray-500">Ver todos los pedidos</div></div></div>
        <span className="text-gray-600">→</span>
      </Link>
    </div>
  )
}

// ─── YAW ─────────────────────────────────────────────────────────────────────
function DashboardYAW({ data, user }) {
  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="mb-6 pt-2">
        <h1 className="text-2xl font-display font-bold text-white">YAW</h1>
        <p className="text-gray-500 text-sm capitalize">{new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
      </div>
      <Link href="/dashboard/nuevo-pedido" className="flex items-center gap-4 card p-5 mb-6 border-purple-500/30 hover:border-purple-500/60 transition-colors group">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl motion-safe:group-hover:scale-105 motion-safe:transition-transform" style={{backgroundColor:'#6C3FC5'}}>➕</div>
        <div><div className="font-semibold text-white">Nueva Venta</div><div className="text-gray-500 text-sm">Registrar un pedido nuevo</div></div>
        <div className="ml-auto text-gray-600 group-hover:text-purple-400 text-xl">→</div>
      </Link>
      <Link href="/dashboard/link-pago" className="flex items-center gap-4 card p-4 -mt-3 mb-6 border-emerald-500/30 hover:border-emerald-500/60 transition-colors group">
        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-lg motion-safe:group-hover:scale-105 motion-safe:transition-transform">💳</div>
        <div><div className="font-semibold text-white">Link de pago</div><div className="text-gray-500 text-sm">Cobrar con tarjeta por WhatsApp</div></div>
        <div className="ml-auto text-gray-600 group-hover:text-emerald-400 text-xl">→</div>
      </Link>
      <TarjetaBiblioteca />
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          {label:'Ventas hoy',    value:formatoUSD(data.ventasHoy, { decimales: 0 }),       sub:`${data.pedidosHoy} pedidos`,   color:'text-purple-400'},
          {label:'Mes actual',    value:formatoUSD(data.ventasMes, { decimales: 0 }),        sub:`${data.totalPedidos} pedidos`, color:'text-white'},
          {label:'Cobrado',       value:formatoUSD(data.cobradoMes, { decimales: 0 }),       sub:'este mes',                     color:'text-green-400'},
          {label:'Por cobrar',    value:formatoUSD(data.pendienteTotal, { decimales: 0 }),   sub:'saldo pendiente',              color:data.pendienteTotal>0?'text-yellow-400':'text-green-400'},
        ].map(k=>(
          <div key={k.label} className="card p-4">
            <div className={`text-xl font-bold font-display tabular-nums ${k.color}`}>{k.value}</div>
            <div className="text-xs text-gray-500 mt-1">{k.label}</div>
            <div className="text-xs text-gray-600">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="card p-4 mb-4">
        <h3 className="font-semibold text-white mb-3 text-sm">📊 Estado de pedidos YAW</h3>
        <div className="space-y-2">
          {[
            { label:'En producción', key:'EN_FABRICA',        color:'bg-blue-500'   },
            { label:'Para despacho', key:'DESPACHO',          color:'bg-purple-500' },
            { label:'Entregados',    key:'ENTREGADO',         color:'bg-green-500'  },
          ].map(e=>(
            <div key={e.key} className="flex items-center gap-3 px-2 py-1.5 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${e.color}`} />
              <span className="text-gray-400 text-xs flex-1">{e.label}</span>
              <span className="text-white font-bold">{data.porEstado[e.key] || 0}</span>
            </div>
          ))}
        </div>
        {data.atrasados.length > 0 && (
          <div className="mt-3 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">
            <div className="text-red-400 text-xs font-medium">🚨 {data.atrasados.length} pedido(s) atrasado(s)</div>
          </div>
        )}
      </div>
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h2 className="font-semibold text-white text-sm">Pedidos recientes</h2>
          <Link href="/dashboard/historial" className="text-purple-400 text-xs hover:underline">Ver todos →</Link>
        </div>
        {data.misRecientes.length === 0
          ? <div className="p-8 text-center text-gray-600 text-sm">No hay pedidos aún</div>
          : <div className="divide-y divide-gray-800">
              {data.misRecientes.map(p=>(
                <Link key={p.PEDIDO_ID} href={`/dashboard/pedido/${p.PEDIDO_ID}`} className="px-5 py-3 flex items-center justify-between hover:bg-gray-800/30 transition-colors block">
                  <div>
                    <div className="font-mono text-sm text-white">{p.PEDIDO_ID}</div>
                    <div className="text-xs text-gray-500">{formatFechaDia(p.FECHA_PEDIDO)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_COLORS[p.ESTADO_PEDIDO]||'text-gray-400 bg-gray-800'}`}>{ESTADO_LABELS[p.ESTADO_PEDIDO]||p.ESTADO_PEDIDO}</span>
                    <span className="text-white text-sm font-medium">{formatoUSD(p.MONTO_TOTAL, { decimales: 0 })}</span>
                  </div>
                </Link>
              ))}
            </div>
        }
      </div>
    </div>
  )
}
function DashboardDiseno({ data, user }) {
  // Suma las prendas pendientes de las áreas de este usuario.
  //
  // Antes se filtraba `data.allItems`, que traía TODAS las prendas del CRM al
  // navegador — y ademas venían recortadas por el tope de 1000 de PostgREST.
  // Ahora la base entrega los conteos ya agrupados por área.
  const sumaDeMisAreas = (mapa) => {
    const areas = (user.areas || [])
    const todas = areas.length === 0 || (areas.length === 1 && areas[0] === 'TODAS')
    return Object.entries(mapa || {}).reduce((total, [area, n]) => {
      if (todas) return total + n
      return areas.some(a => String(area).toUpperCase().includes(String(a).toUpperCase()))
        ? total + n : total
    }, 0)
  }
  const totalPendientes = sumaDeMisAreas(data.porArea)
  // ☠️ Los urgentes salen de `porAreaUrgente`, calculado en la base con la fecha
  // de entrega del PEDIDO. Antes se leía `i.fechaEntrega` de cada prenda — un
  // campo que los ítems NO tienen —, así que este número era SIEMPRE 0.
  const urgentes = sumaDeMisAreas(data.porAreaUrgente)
  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="mb-6 pt-2">
        <h1 className="text-2xl font-display font-bold text-white">Hola, {user.nombre.split(' ')[0]} 👋</h1>
        <p className="text-gray-500 text-sm">{new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="card p-5"><div className={`text-4xl font-bold font-display ${totalPendientes>0?'text-yellow-400':'text-green-400'}`}>{totalPendientes}</div><div className="text-sm text-gray-400 mt-1">Prendas pendientes</div><div className="text-xs text-gray-600">por producir</div></div>
        <div className="card p-5"><div className={`text-4xl font-bold font-display ${urgentes>0?'text-red-400':'text-green-400'}`}>{urgentes}</div><div className="text-sm text-gray-400 mt-1">Urgentes</div><div className="text-xs text-gray-600">entrega en ≤2 días</div></div>
      </div>
      {Object.keys(data.porArea).length > 0 && (
        <div className="card p-4 mb-4">
          <h3 className="font-semibold text-white mb-3 text-sm">📊 Pendientes por área</h3>
          <div className="space-y-2">
            {Object.entries(data.porArea).sort((a,b)=>b[1]-a[1]).map(([area,count])=>{
              const isMyArea = user.areas?.some(a=>area.includes(a))
              return (
                <div key={area} className={`flex items-center justify-between px-3 py-2 rounded-xl ${isMyArea?'bg-mandarina-500/10 border border-mandarina-500/30':'bg-gray-800/50'}`}>
                  <div><span className={`text-sm font-medium ${isMyArea?'text-mandarina-400':'text-gray-300'}`}>{area}</span>{isMyArea&&<span className="ml-2 text-xs text-mandarina-500">← tu área</span>}</div>
                  <span className={`text-lg font-bold ${isMyArea?'text-mandarina-400':'text-gray-400'}`}>{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
      {totalPendientes===0 && <div className="card p-8 text-center"><div className="text-4xl mb-3">✅</div><div className="font-semibold text-white mb-1">¡Todo al día!</div><div className="text-gray-500 text-sm">No hay prendas pendientes</div></div>}
      <TarjetaBiblioteca />
      <Link href="/dashboard/produccion" className="flex items-center gap-4 card p-5 mt-4 hover:border-gray-600 transition-colors group">
        <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center text-xl">🏭</div>
        <div><div className="font-semibold text-white">Ver producción</div><div className="text-gray-500 text-sm">Gestionar prendas pendientes</div></div>
        <div className="ml-auto text-gray-600 group-hover:text-white text-xl">→</div>
      </Link>
    </div>
  )
}
