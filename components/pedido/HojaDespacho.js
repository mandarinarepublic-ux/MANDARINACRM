'use client'
// La hoja IMPRESA de despacho (A4). Sin fondos, salvo la barra de arriba con el color de la tienda.
//   · Mitad de arriba: la etiqueta que se corta o se dobla y se pega en el paquete.
//   · Mitad de abajo: se queda en despacho y sirve para armar la funda.
import {
  paginarDespacho, medidaEtiqueta, direccionCorta, enlaceMapa, retiroDe, detalleRetiro, pagoDe, plata,
  prendasDe, unidadesDe, cantidadDe, limpiarInstrucciones, MITAD_DESPACHO,
} from '@/lib/hojasPedido'
import { imagenAncho, fotoPrincipal } from '@/lib/imagenes'
import { entregadaEnTienda } from '@/lib/prenda-se-fabrica'
import { qrDataUrl } from '@/lib/qr'
import { marcaDe, FotoHoja } from './hojaComun'
import TextoLineas from './TextoLineas'

const NEGRO = '#1a1a1a'
const HOJA = { width:'794px', height:'1123px', position:'relative', overflow:'hidden', boxSizing:'border-box', backgroundColor:'#fff', color:NEGRO, fontFamily:"'Helvetica Neue',Arial,sans-serif" }

/** El recuadro de las instrucciones, igual en despacho y en confección. */
export function RecuadroInstrucciones({ texto }) {
  const t = limpiarInstrucciones(texto)
  if (!t) return null
  return (
    <div style={{ color:NEGRO, border:`3px solid ${NEGRO}`, borderRadius:'10px', padding:'8px 14px 9px', marginBottom:'10px' }}>
      <div style={{ fontSize:'11px', lineHeight:'14px', fontWeight:900, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:'3px' }}>⚠️ Instrucciones del pedido</div>
      <TextoLineas texto={t} style={{ fontSize:'16px', lineHeight:'22px', fontWeight:800 }} />
    </div>
  )
}

function Etiqueta({ pedido, cliente, marca }) {
  const retiro = retiroDe(pedido)
  const ciudad = String(pedido?.CIUDAD_PEDIDO || cliente?.CIUDAD || '').trim().toUpperCase()
  const mapa = retiro ? '' : enlaceMapa(pedido)
  const direccion = direccionCorta(pedido)
  const extra = retiro === 'TIENDA' ? detalleRetiro(pedido) : retiro ? direccion : ''
  const m = medidaEtiqueta({ nombre: cliente?.NOMBRE, direccion: retiro ? '' : direccion, hayMapa: !!mapa, promo: !!marca.qr })
  const cedula = String(cliente?.CEDULA || '').trim()
  const chica = m.franja === 'chica'
  const dato = (titulo, valor, px) => valor && (
    <div style={{ fontSize:`${px}px`, lineHeight:`${Math.round(px * 1.15)}px`, fontWeight:900 }}>
      <span style={{ fontSize:'14px', fontWeight:700 }}>{titulo}</span> {valor}
    </div>
  )
  return (
    <div style={{ height:`${MITAD_DESPACHO}px`, boxSizing:'border-box', padding:'20px 48px 40px', display:'flex', flexDirection:'column' }}>
      {/* Barra del color de la tienda, de borde a borde. Ocupa los 20px del relleno + los 46px de
          antes: el alto de la etiqueta está medido y no puede crecer. */}
      <div style={{ flex:'none', display:'flex', justifyContent:'space-between', alignItems:'center', height:'66px', boxSizing:'border-box', margin:'-20px -48px 0', padding:'0 48px', backgroundColor:marca.color, color:marca.sobreColor, fontSize:'15px', fontWeight:800 }}>
        <span style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          {marca.logo && <img src={marca.logo} alt="" style={{ width:'46px', height:'46px' }} />}Envía: {marca.nombre}
        </span>
        <span style={{ fontSize:'24px', lineHeight:'28px', fontWeight:900, fontFamily:'monospace' }}>{pedido?.PEDIDO_ID}</span>
      </div>
      <div style={{ flex:'none', fontSize:'13px', lineHeight:'16px', fontWeight:700, marginTop:'8px' }}>Para</div>
      <div style={{ flex:'none', fontSize:`${m.nombrePx}px`, lineHeight:`${Math.round(m.nombrePx * 1.1)}px`, fontWeight:900, margin:'2px 0 10px', overflowWrap:'anywhere' }}>{String(cliente?.NOMBRE || '⚠️ FALTA EL NOMBRE').trim().toUpperCase()}</div>
      <div style={{ flex:1, display:'flex', gap:'24px', marginBottom:'12px', minHeight:0 }}>
        <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', justifyContent:'space-between', alignItems:'flex-start' }}>
          {retiro ? (
            <>
              <div style={{ border:`4px solid ${NEGRO}`, borderRadius:'8px', fontSize:'54px', lineHeight:'60px', fontWeight:900, padding:'10px 22px' }}>RETIRA EN {retiro === 'TIENDA' ? 'TIENDA' : 'FÁBRICA'}</div>
              {extra && <TextoLineas texto={extra} style={{ fontSize: extra.length > 90 ? '16px' : '22px', lineHeight: extra.length > 90 ? '20px' : '28px', fontWeight:700 }} />}
            </>
          ) : (
            <>
              <div style={{ border:`4px solid ${NEGRO}`, borderRadius:'8px', fontSize: ciudad.length > 20 ? '24px' : '34px', lineHeight:'40px', fontWeight:900, padding:'4px 16px' }}>{ciudad || '⚠️ FALTA LA CIUDAD'}</div>
              {direccion
                ? <TextoLineas texto={direccion} style={{ fontSize:`${m.dirPx}px`, lineHeight:`${Math.round(m.dirPx * 1.3)}px`, fontWeight:700, width:'100%' }} />
                : <div style={{ fontSize:'30px', lineHeight:'36px', fontWeight:900 }}>⚠️ FALTA LA DIRECCIÓN</div>}
            </>
          )}
          {dato('Celular', cliente?.CELULAR || '⚠️ FALTA', retiro ? 36 : 30)}
          {dato(/^\d{13}$/.test(cedula) ? 'RUC' : 'Cédula', cedula, 22)}
        </div>
        {mapa && (
          <div data-link-mapa={mapa} style={{ flex:'none', width:'130px', textAlign:'center', fontSize:'11px', lineHeight:'14px', fontWeight:700 }}>
            <img src={qrDataUrl(mapa)} alt="QR de la ubicación" style={{ width:'130px', height:'130px', display:'block', marginBottom:'4px' }} />Ver en Google Maps
          </div>
        )}
      </div>
      {marca.qr && (
        <div style={{ flex:'none', height: chica ? '64px' : '96px', boxSizing:'border-box', borderTop:`3px solid ${NEGRO}`, paddingTop: chica ? '5px' : '10px', display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center', gap:'22px', fontSize: chica ? '13px' : '15px', lineHeight: chica ? '17px' : '20px', fontWeight:700 }}>
          <img src={qrDataUrl(marca.qr)} alt="QR de la tienda" style={{ width: chica ? '56px' : '83px', height: chica ? '56px' : '83px', flex:'none' }} />
          <div>
            <div style={{ fontSize: chica ? '18px' : '24px', lineHeight: chica ? '22px' : '28px', fontWeight:900 }}>¡Llegó tu pedido! 10% en el próximo</div>
            Escanea o entra a {marca.web} con el cupón {marca.cupon}
          </div>
        </div>
      )}
    </div>
  )
}

function Lista({ lineas }) {
  return (
    <div style={{ display:'flex', flexWrap:'wrap', gap:'8px 12px' }}>
      {lineas.map((l, i) => {
        const n = cantidadDe(l.item)
        return (
          <div key={i} style={{ width:'343px', height:`${Math.max(l.alto, lineas[i ^ 1]?.alto || 0)}px`, boxSizing:'border-box', border:`1.5px solid ${NEGRO}`, borderRadius:'8px', padding:'0 8px', display:'flex', gap:'8px', alignItems:'center' }}>
            {/* Lo que ya se llevó de la tienda no se empaca: sin casilla, con su visto. */}
            <div style={{ width:'24px', height:'24px', boxSizing:'border-box', flex:'none', textAlign:'center', fontSize:'18px', lineHeight:'22px', fontWeight:900, border: l.yaSalio ? 'none' : `3px solid ${NEGRO}`, borderRadius:'4px' }}>{l.yaSalio ? '✓' : ''}</div>
            <FotoHoja url={imagenAncho(fotoPrincipal(l.item), 200)} lado={62} style={{ border:`1px solid ${NEGRO}`, borderRadius:'6px' }} />
            <div style={{ flex:1, minWidth:0, fontSize:'10px', lineHeight:'13px', fontWeight:600, overflowWrap:'anywhere' }}>
              <div style={{ fontSize:'12px', lineHeight:'14px', fontWeight:900, marginBottom:'2px' }}>{l.nombre}</div>
              {l.color}
              {l.detalle && <div style={{ lineHeight:'12px', marginTop:'2px' }}>{l.detalle}</div>}
              {l.sticker && <div style={{ fontWeight:900 }}>{l.sticker}</div>}
              {l.yaSalio && <div style={{ fontWeight:900 }}>YA ENTREGADA EN TIENDA</div>}
            </div>
            <div style={{ flex:'none', minWidth:'40px', maxWidth:'74px', textAlign:'center', fontWeight:900 }}>
              <div style={{ fontSize: String(l.item.TALLA || '').length > 4 ? '15px' : '26px', lineHeight: String(l.item.TALLA || '').length > 4 ? '17px' : '28px' }}>{l.item.TALLA || '—'}</div>
              <div style={{ fontSize: n > 1 ? '22px' : '15px', lineHeight: n > 1 ? '24px' : '18px' }}>x{n}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function HojaDespachoPagina({ pedido, items, cliente, hoja, paginaActual = 1, totalPaginas = 1 }) {
  const marca = marcaDe(pedido?.TIENDA_ID)
  const lista = prendasDe(items)
  const porEmpacar = lista.filter((i) => !entregadaEnTienda({ subestado: i.SUBESTADO }))
  const unidades = unidadesDe(porEmpacar)
  // El conteo de la BASE: si llegó una lista cortada, el papel lo delata.
  const disenos = pedido?.PRENDAS_TOTAL != null ? pedido.PRENDAS_TOTAL - ((items || []).length - lista.length) : lista.length
  const { saldo, pagado } = pagoDe(pedido)
  const primera = paginaActual === 1
  const van = [
    `${unidades === 1 ? 'Va 1 prenda' : `Van ${unidades} prendas`}${disenos !== unidades ? ` · ${disenos} ${disenos === 1 ? 'diseño' : 'diseños'}` : ''}`,
    porEmpacar.length < lista.length && `✓ ${lista.length - porEmpacar.length} ya entregado${lista.length - porEmpacar.length > 1 ? 's' : ''} en tienda`,
    totalPaginas > 1 && `aquí la línea ${hoja.offset + 1} a la ${hoja.offset + hoja.lineas.length} de ${lista.length}${primera ? ', el resto en la hoja 2' : ''}`,
  ].filter(Boolean).join(' · ')
  const titulo = (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:'20px', lineHeight:'24px', fontWeight:900, marginBottom:'8px' }}>
      Para armar la funda
      <span style={{ fontSize:'18px', fontFamily:'monospace' }}>{pedido?.PEDIDO_ID}{totalPaginas > 1 && ` · Hoja ${paginaActual} de ${totalPaginas}`}</span>
    </div>
  )
  return (
    <div style={HOJA}>
      {primera && (
        <>
          <Etiqueta pedido={pedido} cliente={cliente} marca={marca} />
          <div style={{ borderTop:`2px dashed ${NEGRO}`, position:'relative', height:0 }}>
            <span style={{ position:'absolute', top:'-10px', left:'48px', backgroundColor:'#fff', padding:'0 8px', fontSize:'12px', lineHeight:'18px', fontWeight:700 }}>✂ Corta o dobla aquí. Lo de abajo es para despacho</span>
          </div>
        </>
      )}
      <div style={{ padding: primera ? '14px 48px 0' : '28px 48px 0' }}>
        {titulo}
        {primera
          ? <>
              <div style={{ border:`3px solid ${NEGRO}`, borderRadius:'10px', padding:'7px 14px', marginBottom:'8px', display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:'18px', lineHeight:'24px', fontWeight:900 }}>
                {pagado ? '✓ PAGO COMPLETO' : <>SALDO PENDIENTE {plata(saldo)}<span style={{ fontSize:'12px', fontWeight:700 }}>Cobrar antes de despachar</span></>}
              </div>
              <RecuadroInstrucciones texto={pedido?.INSTRUCCIONES} />
            </>
          : <div style={{ fontSize:'14px', lineHeight:'18px', fontWeight:900 }}>{String(cliente?.NOMBRE || '').toUpperCase()}</div>}
        <div style={{ fontSize:'14px', lineHeight:'18px', fontWeight:900, margin:'4px 0 8px' }}>{van}</div>
        <Lista lineas={hoja.lineas} />
      </div>
    </div>
  )
}

/** Todas las hojas de despacho, para verlas en pantalla. */
export function HojaDespacho({ pedido, items, cliente }) {
  const hojas = paginarDespacho(items, pedido?.INSTRUCCIONES)
  return hojas.map((hoja, i) => (
    <HojaDespachoPagina key={i} pedido={pedido} items={items} cliente={cliente} hoja={hoja} paginaActual={i + 1} totalPaginas={hojas.length} />
  ))
}
