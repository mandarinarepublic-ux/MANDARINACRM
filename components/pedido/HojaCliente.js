'use client'
// La hoja VIRTUAL del cliente: fotos 9:16 (540×960, se capturan al doble) hechas
// para verse llenas en la pantalla de un celular. NO se imprime: lo que va pegado
// al paquete es components/pedido/HojaDespacho.js.
//
// Cuántas fotos salen y qué lleva cada una lo decide `fotosCliente` (lib/hojasPedido).
// Sin cédula, sin área ni instrucciones de fábrica: eso no es del cliente.
import {
  fotosCliente, frase, recorte, plata, pagoDe, pasoDe, retiroDe, detalleRetiro, retiraEnOtroLugar, direccionCorta,
  prendasDe, unidadesDe, cantidadDe, FOTO_CLIENTE,
} from '@/lib/hojasPedido'
import { imagenAncho, fotoPrincipal } from '@/lib/imagenes'
import { marcaDe, FotoHoja } from './hojaComun'
import TextoLineas from './TextoLineas'

const LETRA = "var(--font-hoja), Archivo, 'Helvetica Neue', Arial, sans-serif"
const H2 = { fontSize:'22px', lineHeight:'26px', fontWeight:800, margin:'0 0 10px' }
const plural = (n) => `${n} ${n === 1 ? 'prenda' : 'prendas'}`
const corto = (n) => n.replace(/^ugly sweater navideño /i, 'Ugly ')

function Foto({ item, lado, alto, marca }) {
  return <FotoHoja url={imagenAncho(fotoPrincipal(item), 600)} lado={lado} alto={alto}
    style={{ borderRadius:'12px', backgroundColor: marca.fondoFoto }} />
}

function Pasos({ paso, ultimo, marca }) {
  return (
    <div style={{ display:'flex' }}>
      {['Recibido', 'En producción', ultimo].map((t, i) => (
        <div key={t} style={{ flex:1, position:'relative', textAlign:'center', fontSize:'16px', lineHeight:'20px', fontWeight: i <= paso ? 800 : 500 }}>
          {i > 0 && <div style={{ position:'absolute', top:'11px', right:'50%', width:'100%', height:'4px', backgroundColor: i <= paso ? marca.color : '#d9c9bb' }} />}
          <div style={{ position:'relative', zIndex:1, width:'26px', height:'26px', boxSizing:'border-box', borderRadius:'50%', margin:'0 auto 7px', backgroundColor: i <= paso ? marca.color : '#fff', border:`4px solid ${i <= paso ? marca.color : '#d9c9bb'}` }} />
          {t}
        </div>
      ))}
    </div>
  )
}

const REVISA = <><b style={{ fontWeight:800 }}>Revisa talla, color y diseño.</b> Si algo no está bien, escríbenos por este chat.</>

function Prendas({ pagina, unidades, siguientes, marca }) {
  const { modo, prendas } = pagina
  if (modo === 'vacio') return null
  if (modo === 'detalle') {
    const { item, nombre } = prendas[0]
    const n = cantidadDe(item)
    return (
      <div>
        <div style={{ display:'flex', gap:'16px', alignItems:'center' }}>
          <Foto item={item} lado={190} marca={marca} />
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:'20px', lineHeight:'24px', fontWeight:800 }}>{recorte(frase(nombre), 70)}</div>
            <div style={{ fontSize:'17px', lineHeight:'23px', marginTop:'6px' }}>
              {[item.COLOR && recorte(frase(item.COLOR), 40), item.TALLA && `talla ${item.TALLA}`].filter(Boolean).join(', ')}
              {n > 1 && <b style={{ fontWeight:800 }}> x{n}</b>}
            </div>
            {/* Detalle de tu prenda: lo que el cliente pidió, no una orden de fábrica. */}
            {item.DETALLE_PERSONALIZADO && (
              <div style={{ fontSize:'16px', lineHeight:'21px', marginTop:'6px', overflowWrap:'anywhere' }}>{recorte(item.DETALLE_PERSONALIZADO, 170)}</div>
            )}
          </div>
        </div>
        <div style={{ marginTop:'10px' }}>{REVISA}</div>
      </div>
    )
  }
  if (modo === 'fila') {
    return (
      <div>
        <div style={H2}>Tus {plural(unidades)}</div>
        <div style={{ display:'flex', gap:'13px' }}>
          {prendas.map(({ item, nombre }, i) => (
            <div key={i} style={{ width:'150px' }}><Celda item={item} nombre={nombre} lado={150} max={42} maxColor={30} marca={marca} /></div>
          ))}
        </div>
        <div style={{ marginTop:'10px' }}>{REVISA}</div>
      </div>
    )
  }
  return (
    <div>
      <div style={H2}>Tus {plural(unidades)}</div>
      <div>Están en {siguientes > 1 ? `las siguientes ${siguientes} fotos` : 'la siguiente foto'}.</div>
      <div style={{ marginTop:'6px' }}><b style={{ fontWeight:800 }}>Revisa la talla y el diseño de cada una.</b> Si algo no está bien, escríbenos por este chat.</div>
    </div>
  )
}

function Celda({ item, nombre, lado, alto, max, maxColor, marca }) {
  const n = cantidadDe(item)
  return (
    <>
      <Foto item={item} lado={lado} alto={alto} marca={marca} />
      <div style={{ fontSize:'16px', lineHeight:'18px', fontWeight:800, marginTop:'5px', overflowWrap:'anywhere' }}>{recorte(frase(corto(nombre)), max)}</div>
      <div style={{ fontSize:'15px', lineHeight:'18px', overflowWrap:'anywhere' }}>
        {item.TALLA && <>Talla <b style={{ fontWeight:800 }}>{item.TALLA}</b></>}{n > 1 && <b style={{ fontWeight:800 }}> x{n}</b>}
        {item.COLOR && `${item.TALLA ? ', ' : ''}${recorte(item.COLOR, maxColor).toLowerCase()}`}
      </div>
    </>
  )
}

function Resumen({ pedido, cliente, pagina, unidades, siguientes, marca }) {
  const chica = pagina.modo === 'fila'
  const nombre = recorte(frase(String(cliente?.NOMBRE || '').trim().split(/\s+/)[0]), 14)
  const retiro = retiroDe(pedido)
  const { total, envio, abono, saldo, pagado } = pagoDe(pedido)
  const ciudad = String(pedido?.CIUDAD_PEDIDO || cliente?.CIUDAD || '').trim()
  const direccion = direccionCorta(pedido)
  // El que ya se lo llevó no espera ningún aviso.
  const avisamos = pasoDe(pedido) === 2 ? '' : 'Te avisamos por este chat cuando esté listo.'
  const entrega = retiro === 'TIENDA'
    ? [retiraEnOtroLugar(pedido) ? '' : marca.retiro, detalleRetiro(pedido), avisamos].filter(Boolean).join('\n')
    : retiro === 'FABRICA' ? [direccion, avisamos].filter(Boolean).join('\n')
    : direccion ? [ciudad, direccion.replace(/\n/g, '. ')].filter(Boolean).join(', ')
    : 'Nos falta tu dirección. Mándanosla por este chat.'
  const fila = { display:'flex', justifyContent:'space-between' }
  const lado = chica ? 80 : 96
  return (
    <>
      <div style={{ flex:'none', backgroundColor:marca.color, color:marca.sobreColor, padding: chica ? '12px 32px' : '20px 32px', display:'flex', gap:'18px', alignItems:'center' }}>
        {marca.logo
          ? <img src={marca.logo} alt="" style={{ width:`${lado}px`, height:`${lado}px`, flex:'none' }} />
          : <div style={{ fontSize:'40px', fontWeight:800, flex:'none' }}>{marca.nombre}</div>}
        <div>
          <div style={{ fontSize: chica ? '34px' : '42px', lineHeight: chica ? '36px' : '44px', fontWeight:800, marginBottom:'6px' }}>¡Gracias{nombre && `, ${nombre}`}!</div>
          <div>Ya tenemos tu pedido</div>
          <div style={{ fontWeight:800 }}>{pedido?.PEDIDO_ID}</div>
        </div>
      </div>
      <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'space-evenly', padding:'0 32px' }}>
        <div>
          <div style={H2}>Así va tu pedido</div>
          <Pasos paso={pasoDe(pedido)} ultimo={retiro ? 'Listo para retirar' : 'Enviado'} marca={marca} />
          {marca.seguimiento && <div style={{ marginTop:'10px' }}>Síguelo en <b style={{ fontWeight:800 }}>{marca.seguimiento}</b></div>}
        </div>
        <Prendas pagina={pagina} unidades={unidades} siguientes={siguientes} marca={marca} />
        <div style={{ backgroundColor:marca.oscuro, color:'#fff', borderRadius:'16px', padding:'14px 22px' }}>
          {envio > 0 && <div style={fila}><span>Envío</span><span>{plata(envio)}</span></div>}
          <div style={fila}><span>Total</span><span>{plata(total)}</span></div>
          {!pagado && <div style={fila}><span>Tu abono</span><span>{plata(abono)}</span></div>}
          <div style={{ ...fila, fontSize:'26px', lineHeight:'34px', fontWeight:800, borderTop:'2px solid rgba(255,255,255,0.3)', marginTop:'6px', paddingTop:'6px' }}>
            {pagado ? <><span>Pago completo</span><span>Gracias</span></> : <><span>Te falta</span><span>{plata(saldo)}</span></>}
          </div>
        </div>
        <div>
          <div style={{ ...H2, marginBottom:'6px' }}>{retiro === 'TIENDA' ? 'Retiras en tienda' : retiro ? 'Retiras en fábrica' : 'Te lo enviamos a'}</div>
          <TextoLineas texto={entrega} style={entrega.length > 130 ? { fontSize:'16px', lineHeight:'21px' } : { lineHeight:'25px' }} />
        </div>
      </div>
      {marca.cupon && (
        <div style={{ flex:'none', backgroundColor:marca.suave, padding:'14px 32px' }}>
          <b style={{ fontWeight:800 }}>10% en tu próxima compra:</b> cupón <b style={{ fontWeight:800 }}>{marca.cupon}</b>
        </div>
      )}
    </>
  )
}

function Barra({ pedido, unidades, extra, marca }) {
  return (
    <div style={{ flex:'none', backgroundColor:marca.color, color:marca.sobreColor, padding:'14px 28px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
      <span style={{ fontSize:'28px', lineHeight:'32px', fontWeight:800 }}>Tus {plural(unidades)}</span>
      <span style={{ fontSize:'15px', lineHeight:'20px', fontWeight:800 }}>{pedido?.PEDIDO_ID}{extra}</span>
    </div>
  )
}

function Cuadricula({ pagina, marca }) {
  const tres = pagina.columnas === 3
  const filas = Math.ceil(pagina.prendas.length / pagina.columnas)
  const lado = tres ? 150 : 222
  const alto = tres ? (filas > 3 ? 126 : 142) : 205
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'space-evenly', padding:'6px 28px' }}>
      {Array.from({ length: filas }, (_, f) => (
        <div key={f} style={{ display:'flex', gap: tres ? '17px' : '40px' }}>
          {pagina.prendas.slice(f * pagina.columnas, (f + 1) * pagina.columnas).map(({ item, nombre }, i) => (
            <div key={i} style={{ width:`${lado}px` }}>
              <Celda item={item} nombre={nombre} lado={lado} alto={alto} max={tres ? 32 : 46} maxColor={tres ? 22 : 34} marca={marca} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function Agrupada({ pagina, marca }) {
  const { item, nombre, grupos } = pagina
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'space-evenly', padding:'10px 28px' }}>
      <div style={{ display:'flex', gap:'18px', alignItems:'center' }}>
        <Foto item={item} lado={300} marca={marca} />
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:'24px', lineHeight:'28px', fontWeight:800, overflowWrap:'anywhere' }}>{recorte(frase(nombre), 60)}</div>
          <div style={{ fontSize:'18px', lineHeight:'24px', marginTop:'10px' }}>{grupos.length > 1 ? `El mismo diseño en ${grupos.length} colores.` : 'El mismo diseño en todas.'}</div>
        </div>
      </div>
      {grupos.map((g) => (
        <div key={g.color} style={{ borderTop:`2px solid ${marca.raya}`, paddingTop:'8px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:'20px', lineHeight:'26px' }}>
            <b style={{ fontWeight:800 }}>{recorte(g.color, 34)}</b><span style={{ fontSize:'17px' }}>{plural(g.total)}</span>
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'6px', marginTop:'6px' }}>
            {g.tallas.map((t) => (
              <span key={t.talla} style={{ fontSize:'18px', lineHeight:'24px', backgroundColor:marca.fondoFoto, borderRadius:'8px', padding:'4px 10px' }}>
                <b style={{ fontWeight:800 }}>{t.talla}</b> x{t.n}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** UNA foto. Cada una es un div aparte para que html2canvas la capture sola. */
export function HojaClientePagina({ pedido, items, cliente, pagina, siguientes = 0 }) {
  const marca = marcaDe(pedido?.TIENDA_ID)
  const unidades = unidadesDe(prendasDe(items))
  return (
    <div style={{ width:`${FOTO_CLIENTE.ancho}px`, height:`${FOTO_CLIENTE.alto}px`, overflow:'hidden', boxSizing:'border-box', display:'flex', flexDirection:'column', backgroundColor:'#fff', color:marca.oscuro, fontFamily:LETRA, fontSize:'19px', lineHeight:'26px', fontWeight:500 }}>
      {pagina.tipo === 'resumen'
        ? <Resumen pedido={pedido} cliente={cliente} pagina={pagina} unidades={unidades} siguientes={siguientes} marca={marca} />
        : <>
            <Barra pedido={pedido} unidades={unidades} extra={pagina.n > 1 ? ` · foto ${pagina.k} de ${pagina.n}` : ''} marca={marca} />
            {pagina.tipo === 'agrupada' ? <Agrupada pagina={pagina} marca={marca} /> : <Cuadricula pagina={pagina} marca={marca} />}
          </>}
    </div>
  )
}

/** Todas las fotos, una debajo de otra, para verlas en pantalla. */
export function HojaCliente({ pedido, items, cliente }) {
  const paginas = fotosCliente(items)
  return paginas.map((pagina, i) => (
    <div key={i} style={{ marginBottom: i < paginas.length - 1 ? '12px' : 0 }}>
      <HojaClientePagina pedido={pedido} items={items} cliente={cliente} pagina={pagina} siguientes={paginas.length - 1} />
    </div>
  ))
}
