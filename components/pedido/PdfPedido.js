'use client'
import { parseFechaCalendario, diasHastaFecha } from '@/lib/parseFecha'
import { paginarItems, ladoFotoConf } from '@/lib/paginarItems'
import { imagenAncho } from '@/lib/imagenes'
import { entregadaEnTienda } from '@/lib/prenda-se-fabrica'
import TextoLineas from './TextoLineas'
import { LOGO_MANDARINA, LOGO_INDSTORE, FotoHoja } from './hojaComun'
import { RecuadroInstrucciones } from './HojaDespacho'

// La hoja de CONFECCIÓN: la usan corte y las costureras. Las otras dos son
// HojaCliente (fotos para WhatsApp) y HojaDespacho (paquete y funda).

// Re-export por compatibilidad: las pantallas ya importaban paginarItems desde aquí.
export { paginarItems, pesoItem } from '@/lib/paginarItems'

const PAGE_W = 794
const PAGE_H = 1123

// Tope de texto por recuadro en la hoja de confección. La hoja tiene alto fijo
// con overflow:hidden, así que un texto sin límite se cortaba a media palabra y
// nadie se enteraba. Por encima de este tope se corta EXPLÍCITAMENTE, avisando a
// quien confecciona que hay más texto en el sistema.
const MAX_TEXTO_HOJA = 900

function recortarTexto(t) {
  const s = String(t || '').replace(/https:\/\/\S+/g, 'ver en el sistema')
  if (s.length <= MAX_TEXTO_HOJA) return { texto: s, recortado: false }
  return { texto: s.slice(0, MAX_TEXTO_HOJA).trimEnd() + '…', recortado: true }
}

// Sin fondo de color: en la hoja de producción es tinta que no dice nada, y en
// una impresora en blanco y negro los tres tonos pastel salían igual de grises.
function BloqueTexto({ valor, titulo }) {
  const { texto, recortado } = recortarTexto(valor)
  return (
    <div style={{ borderRadius:'7px', padding:'7px 9px', border:'1.5px solid #1a1a1a', marginBottom:'6px' }}>
      <div style={{ fontSize:'8px', color:'#1a1a1a', fontWeight:'800', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:'3px' }}>{titulo}</div>
      <TextoLineas texto={texto} style={{ fontSize:'10px', color:'#1a1a1a', lineHeight:1.5, fontWeight:'600' }} />
      {recortado && (
        <div style={{ fontSize:'8px', color:'#b91c1c', fontWeight:'800', marginTop:'3px' }}>
          ⚠️ TEXTO RECORTADO — ver el detalle completo en el sistema
        </div>
      )}
    </div>
  )
}

// ⚠️ SIN FONDOS. La hoja de producción se imprime todos los días y a granel: los
// recuadros grises eran tinta pura sin información. Todo va con borde negro sobre
// papel blanco, que además se lee mejor en una impresora en blanco y negro.
function Ficha({ label, value, color, big }) {
  return (
    <div style={{ borderRadius:'8px', padding:'8px 12px', border:'1.5px solid #1a1a1a', marginBottom:'6px', boxSizing:'border-box' }}>
      <div style={{ fontSize:'9px', color:'#1a1a1a', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:'4px', fontWeight:'600' }}>{label}</div>
      <div style={{ fontSize: big ? '22px' : '13px', fontWeight:'900', color: color || '#1a1a1a', lineHeight:1.2, textAlign:'center' }}>{value}</div>
    </div>
  )
}

export function PdfConfeccionPagina({ pedido, items, tiendaColor, paginaActual, totalPaginas, offsetIdx }) {
  const esMandarina = pedido?.TIENDA_ID === 'MANDARINA'
  const esYaw       = pedido?.TIENDA_ID === 'YAW'
  const logo = esMandarina ? LOGO_MANDARINA : LOGO_INDSTORE
  // La entrega es una FECHA, no un instante: Supabase la guarda a medianoche UTC
  // y leerla como instante la corría un día hacia atrás en la hoja impresa.
  const entrega = parseFechaCalendario(pedido?.FECHA_ENTREGA_PROMETIDA)
  // Días de calendario completos, no diferencia de instantes (que dependía de la
  // hora a la que se imprimiera la hoja).
  const diasRestantes = diasHastaFecha(entrega)
  const urgente = diasRestantes !== null && diasRestantes <= 2
  const instrucciones = (paginaActual || 1) === 1 ? pedido?.INSTRUCCIONES : ''
  // La foto más grande con la que TODAS las prendas de esta hoja caben.
  const lado = ladoFotoConf(items, instrucciones)
  // Dos números DISTINTOS, y los dos importan:
  //   · lineasPedido   = cuántos DISEÑOS distintos tiene el pedido. Sale del
  //     CONTEO de la base (`PRENDAS_TOTAL`), no de las filas que llegaron, para
  //     que el papel delate una lista recortada aunque el software no se entere.
  //   · unidadesPedido = piezas físicas. El IND-XAV-5641 tenía 3 prendas pero 4
  //     unidades (una iba ×2). Quien despacha cuenta piezas, no líneas.
  const lineasPedido = pedido?.PRENDAS_TOTAL ?? (pedido?.items || []).length
  const unidadesPedido = (pedido?.items||[]).reduce((s,i)=>s+parseInt(i.CANTIDAD||1),0)
  const areas = [...new Set((pedido?.items||[]).map(i=>i.AREA).filter(Boolean))].join(', ') || '—'
  // Las que el cliente ya se llevó de la tienda: salen en la hoja con su visto,
  // pero quien despacha tiene que saber cuántas NO va a empacar.
  const yaEntregadas = (pedido?.items||[]).filter(i => entregadaEnTienda({ subestado: i.SUBESTADO })).length

  return (
    // Color e interlineado propios: heredados del CRM (tema oscuro) cambiaban el alto de
    // la hoja y pintaban texto blanco sobre blanco.
    <div style={{ fontFamily:"'Helvetica Neue',Arial,sans-serif", color:'#1a1a1a', lineHeight:1.2, backgroundColor:'#fff', width:`${PAGE_W}px`, height:`${PAGE_H}px`, overflow:'hidden', position:'relative', boxSizing:'border-box' }}>

      <div style={{ borderBottom:`4px solid ${tiendaColor}`, padding:'10px 48px', overflow:'hidden', boxSizing:'border-box' }}>
        <div style={{ float:'left', overflow:'hidden' }}>
          {esYaw
            ? <div style={{ float:'left', width:'40px', height:'40px', border:'2px solid #1a1a1a', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center', marginRight:'10px', marginTop:'4px', boxSizing:'border-box' }}>
                <span style={{ fontSize:'13px', fontWeight:'900', color:'#1a1a1a', letterSpacing:'-0.5px' }}>YAW</span>
              </div>
            : <img src={logo} style={{ float:'left', width:'40px', height:'40px', objectFit:'contain', marginRight:'10px', marginTop:'4px' }} alt="logo" />
          }
          <div style={{ float:'left' }}>
            <div style={{ fontSize:'8px', color:'#1a1a1a', textTransform:'uppercase', letterSpacing:'2px', marginBottom:'3px', fontWeight:'700' }}>Orden de Producción Interna</div>
            <div style={{ fontSize:'22px', fontWeight:'900', color:'#1a1a1a', fontFamily:'monospace', letterSpacing:'-0.5px', lineHeight:1 }}>{pedido?.PEDIDO_ID}</div>
          </div>
          <div style={{ clear:'both' }} />
        </div>
        <div style={{ float:'right', textAlign:'right' }}>
          {urgente && <div style={{ display:'inline-block', backgroundColor:'#ef4444', color:'#fff', fontSize:'10px', fontWeight:'800', padding:'3px 10px', borderRadius:'20px', marginBottom:'3px', textTransform:'uppercase' }}>🚨 URGENTE</div>}
          {totalPaginas > 1 && <div style={{ display:'inline-block', border:`1.5px solid ${tiendaColor}`, borderRadius:'8px', padding:'3px 12px', marginBottom:'3px', marginLeft:'6px' }}><span style={{ fontSize:'10px', fontWeight:'800', color:tiendaColor }}>Pág. {paginaActual}/{totalPaginas}</span></div>}
          <div style={{ fontSize:'9px', color:'#1a1a1a', marginBottom:'1px', clear:'both', fontWeight:'600' }}>Entrega comprometida</div>
          <div style={{ fontSize:'13px', fontWeight:'700', color:urgente?'#ef4444':'#1a1a1a' }}>
            {entrega ? entrega.toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'}) : '—'}
          </div>
          {diasRestantes !== null && (
            <div style={{ fontSize:'9px', color:urgente?'#ef4444':'#1a1a1a', marginTop:'1px', fontWeight:'600' }}>
              {diasRestantes > 0 ? `${diasRestantes} día(s) restante(s)` : diasRestantes === 0 ? '¡ENTREGA HOY!' : `${Math.abs(diasRestantes)} día(s) de retraso`}
            </div>
          )}
        </div>
        <div style={{ clear:'both' }} />
      </div>

      {/* ☠️ EL CONTROL DE LA HOJA — va en TODAS las páginas, no solo en la primera.
          El 17-ago-2026 el IND-XAV-5641 se imprimió con UNA de sus tres prendas y
          la fábrica produjo de menos: la hoja no llevaba ninguna marca que
          delatara lo que faltaba.
          Quien fabrica y quien despacha cuentan contra estos dos números:
            · DISEÑOS  = líneas del pedido, y sale del CONTEO de la base
              (`PRENDAS_TOTAL`), no de las filas que llegaron. Si faltara alguna,
              el papel lo canta aunque el software falle.
            · UNIDADES = piezas físicas. NO es lo mismo: el 5641 tenía 3 diseños
              pero 4 unidades porque uno iba ×2. Quien despacha cuenta piezas.
          ⚠️ El de arriba se llamó "PRENDAS" hasta el 21-ago-2026 y confundía:
          "3 PRENDAS · 15 UNIDADES" se lee como que hay 3 prendas cuando las
          prendas de verdad son 15. Cada línea es UN DISEÑO; las prendas son las
          unidades. (Antes de eso la franja llegó a decir "PRENDAS" mostrando las
          UNIDADES: dos números distintos con el mismo nombre.) */}
      <div style={{ backgroundColor:'#1a1a1a', padding:'7px 48px', boxSizing:'border-box', overflow:'hidden' }}>
        <div style={{ float:'left' }}>
          <span style={{ fontSize:'10px', color:'#fff', fontWeight:'700', letterSpacing:'1px', marginRight:'10px' }}>TOTAL DEL PEDIDO</span>
          <span style={{ fontSize:'20px', fontWeight:'900', color:'#fff', letterSpacing:'-0.5px' }}>{lineasPedido}</span>
          <span style={{ fontSize:'11px', color:'#fff', fontWeight:'700', marginLeft:'4px', marginRight:'14px' }}>DISEÑOS</span>
          <span style={{ fontSize:'20px', fontWeight:'900', color:tiendaColor, letterSpacing:'-0.5px' }}>{unidadesPedido}</span>
          <span style={{ fontSize:'11px', color:'#fff', fontWeight:'700', marginLeft:'4px' }}>UNIDADES</span>
          {/* ☠️ Cuando el pedido no cabe en una hoja, el papel tiene que decir CUÁL
              hoja es y QUÉ prendas trae. Decía solo "esta hoja: 2 de 6" — igual en
              las tres hojas, así que perder una no se notaba. Con el rango (#1–#2,
              #3–#4, #5–#6) quien fabrica ve el hueco sin contar nada. */}
          {totalPaginas > 1 && (
            <span style={{ fontSize:'11px', color:'#fff', fontWeight:'700', marginLeft:'14px', opacity:0.9 }}>
              · HOJA {paginaActual} DE {totalPaginas}: diseños #{(offsetIdx || 0) + 1}
              {(items?.length || 0) > 1 ? `–#${(offsetIdx || 0) + items.length}` : ''}
            </span>
          )}
          {yaEntregadas > 0 && (
            <span style={{ fontSize:'11px', color:'#fff', fontWeight:'800', marginLeft:'14px' }}>
              · ✓ {yaEntregadas} ENTREGADO{yaEntregadas > 1 ? 'S' : ''} EN TIENDA
            </span>
          )}
        </div>
        <div style={{ float:'right', textAlign:'right', paddingTop:'3px' }}>
          <span style={{ fontSize:'9px', color:'#fff', fontWeight:'700', opacity:0.85 }}>
            VENDEDOR: {pedido?.VENDEDOR_ID || '—'} · ÁREAS: {areas}
          </span>
        </div>
        <div style={{ clear:'both' }} />
      </div>

      <div style={{ padding:'10px 48px 50px', boxSizing:'border-box', overflow:'hidden' }}>
        {/* Del pedido entero, así que van una sola vez: las hojas viajan juntas. */}
        <RecuadroInstrucciones texto={instrucciones} />
        {(items||[]).map((item, idx) => {
          const globalIdx = offsetIdx + idx
          const fotos = [
            { url:item.FOTO_PECHO_URL,   label:'PECHO'   },
            { url:item.FOTO_ESPALDA_URL, label:'ESPALDA' },
            { url:item.FOTO_MANGA_D_URL, label:'M.DER'   },
            { url:item.FOTO_MANGA_I_URL, label:'M.IZQ'   },
          ].filter(f => f.url)

          const FOTO_SIZES = { 1:lado, 2:Math.min(lado, 175), 3:148, 4:134 }
          const fotoSizePx = FOTO_SIZES[fotos.length] || 134
          const fotoRows = fotos.length <= 2 ? [fotos] : fotos.length === 3 ? [fotos.slice(0,2), fotos.slice(2)] : [fotos.slice(0,2), fotos.slice(2,4)]

          // El cliente ya se llevó esta prenda de la tienda: no hay nada que
          // fabricar ni que empacar. Sale igual en la hoja — si se ocultara, el
          // total de la franja no cuadraría con lo impreso — pero con el ✓ bien
          // visible para que nadie la vuelva a producir.
          const yaSalio = entregadaEnTienda({ subestado: item.SUBESTADO })

          return (
            <div key={idx} data-prenda style={{ marginBottom:'7px', border:'2px solid #1a1a1a', borderRadius:'12px', overflow:'hidden' }}>

              <div style={{ borderBottom:`3px solid ${tiendaColor}`, padding:'7px 14px', overflow:'hidden' }}>
                <span style={{ float:'left' }}>
                  <span style={{ display:'inline-block', border:`2px solid ${tiendaColor}`, color:tiendaColor, fontSize:'11px', fontWeight:'900', padding:'2px 10px', borderRadius:'20px', marginRight:'10px', fontFamily:'monospace' }}>#{globalIdx+1}</span>
                  <span style={{ fontSize:'14px', fontWeight:'800', color:'#1a1a1a' }}>{item.PRODUCTO_NOMBRE}</span>
                  {/* Chip corto a proposito: el aviso completo va en la barra de
                      abajo. Con el texto largo, el chip del area se caia a una
                      segunda linea y descuadraba la cabecera de la prenda. */}
                  {yaSalio && (
                    <span style={{ display:'inline-block', marginLeft:'10px', border:'2px solid #1a1a1a', borderRadius:'20px', padding:'2px 12px', fontSize:'11px', fontWeight:'900', color:'#1a1a1a', textTransform:'uppercase' }}>
                      ✓ Entregada
                    </span>
                  )}
                </span>
                {item.AREA && <span style={{ float:'right', display:'inline-block', border:`2px solid ${tiendaColor}`, color:tiendaColor, fontSize:'11px', fontWeight:'800', padding:'3px 16px', borderRadius:'20px', textTransform:'uppercase', textAlign:'center' }}>{item.AREA}</span>}
                <div style={{ clear:'both' }} />
              </div>

              <div style={{ padding:'8px 14px', overflow:'hidden', boxSizing:'border-box' }}>
                <div style={{ float:'left', marginRight:'14px' }}>
                  {fotos.length > 0 ? (
                    <div>
                      {fotoRows.map((row, ri) => (
                        <div key={ri} style={{ overflow:'hidden', marginBottom:ri < fotoRows.length-1 ? '5px' : '0' }}>
                          {row.map((f, fi) => (
                            <div key={fi} style={{ float:'left', textAlign:'center', marginRight:fi < row.length-1 ? '5px' : '0' }}>
                              <FotoHoja url={imagenAncho(f.url, 600)} lado={fotoSizePx} style={{ border:'1.5px solid #1a1a1a' }} />
                              <div style={{ fontSize:'8px', color:'#1a1a1a', marginTop:'3px', textTransform:'uppercase', letterSpacing:'0.5px', fontWeight:'700' }}>{f.label}</div>
                            </div>
                          ))}
                          <div style={{ clear:'both' }} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ width:'160px', height:'160px', borderRadius:'10px', border:'2px dashed #1a1a1a', textAlign:'center', paddingTop:'45px', boxSizing:'border-box' }}>
                      <div style={{ fontSize:'24px', marginBottom:'5px' }}>✏️</div>
                      <div style={{ fontSize:'9px', color:'#1a1a1a', fontWeight:'600' }}>Sin imágenes</div>
                    </div>
                  )}
                </div>

                <div style={{ overflow:'hidden' }}>
                  <div style={{ overflow:'hidden', marginBottom:'2px' }}>
                    <div style={{ float:'left', width:'48%', paddingRight:'4px', boxSizing:'border-box' }}>
                      <Ficha label="COLOR" value={item.COLOR||'—'} />
                    </div>
                    <div style={{ float:'right', width:'48%' }}>
                      <Ficha label="TALLA" value={item.TALLA||'—'} />
                    </div>
                    <div style={{ clear:'both' }} />
                    <div style={{ float:'left', width:'48%', paddingRight:'4px', boxSizing:'border-box' }}>
                      <Ficha label="CANTIDAD" value={item.CANTIDAD} color={tiendaColor} big />
                    </div>
                    <div style={{ float:'right', width:'48%' }}>
                      <Ficha label="ESTADO" value={item.SUBESTADO||'SOLICITADO'} />
                    </div>
                    <div style={{ clear:'both' }} />
                  </div>

                  {item.DETALLE_PERSONALIZADO && (
                    <BloqueTexto valor={item.DETALLE_PERSONALIZADO} titulo="📋 Instrucciones" />
                  )}
                  {item.NOTAS_AREA && (
                    <BloqueTexto valor={item.NOTAS_AREA} titulo="📝 Nota de área" />
                  )}
                  {item.ARCHIVO_DISENO_URL && (
                    <div style={{ borderRadius:'7px', padding:'7px 9px', border:'1.5px solid #1a1a1a' }}>
                      <div style={{ fontSize:'8px', color:'#1a1a1a', fontWeight:'800', marginBottom:'2px' }}>📎 Archivo AI/PSD</div>
                      <div style={{ fontSize:'8px', color:'#1a1a1a', wordBreak:'break-all', lineHeight:1.4, fontWeight:'600' }}>{item.ARCHIVO_DISENO_URL.split('/').pop()}</div>
                    </div>
                  )}
                </div>

                <div style={{ clear:'both' }} />
              </div>

              {/* Una prenda que ya salió de la tienda no se confecciona ni se
                  revisa: dejarle las casillas en blanco invita a producirla. */}
              <div style={{ padding:'6px 14px', borderTop:'1.5px solid #1a1a1a', overflow:'hidden' }}>
                {yaSalio ? (
                  <span style={{ float:'left', fontSize:'11px', color:'#1a1a1a', fontWeight:'900', lineHeight:'16px', textTransform:'uppercase', letterSpacing:'0.5px' }}>
                    ✓✓✓ Ya entregada en tienda — nada que confeccionar ni que despachar
                  </span>
                ) : (
                  <>
                    <span style={{ float:'left', fontSize:'7px', color:'#1a1a1a', fontWeight:'800', textTransform:'uppercase', lineHeight:'16px', marginRight:'12px' }}>Control</span>
                    {['Confeccionado','Diseño aplicado','Revisado','Listo para despacho'].map(step => (
                      <span key={step} style={{ float:'left', marginRight:'14px', overflow:'hidden' }}>
                        <span style={{ float:'left', width:'13px', height:'13px', border:'2px solid #1a1a1a', borderRadius:'3px', marginRight:'4px', marginTop:'1px', display:'block', boxSizing:'border-box' }} />
                        <span style={{ float:'left', fontSize:'8px', color:'#1a1a1a', lineHeight:'15px', fontWeight:'600' }}>{step}</span>
                      </span>
                    ))}
                  </>
                )}
                <div style={{ clear:'both' }} />
              </div>

            </div>
          )
        })}
      </div>

      <div data-pie style={{ position:'absolute', bottom:0, left:0, right:0, padding:'8px 48px', borderTop:'1.5px solid #1a1a1a', overflow:'hidden', boxSizing:'border-box' }}>
        <div style={{ float:'left', overflow:'hidden' }}>
          {esYaw
            ? <span style={{ float:'left', fontSize:'8px', color:'#1a1a1a', lineHeight:'22px', fontWeight:'900' }}>YAW</span>
            : <><img src={logo} style={{ float:'left', width:'18px', height:'18px', objectFit:'contain', opacity:0.6, marginRight:'7px', marginTop:'2px' }} alt="logo" />
               <span style={{ float:'left', fontSize:'8px', color:'#1a1a1a', lineHeight:'22px', fontWeight:'600' }}>{esMandarina?'MANDARINA REPUBLIC':'INDSTORE'}</span></>
          }
        </div>
        <span style={{ float:'right', fontSize:'8px', color:'#1a1a1a', lineHeight:'22px', fontWeight:'600' }}>
          {pedido?.PEDIDO_ID}{totalPaginas > 1 && <span style={{ marginLeft:'7px', color:tiendaColor, fontWeight:'700' }}>p.{paginaActual}/{totalPaginas}</span>}
        </span>
        <span style={{ display:'block', textAlign:'center', fontSize:'8px', color:'#1a1a1a', fontWeight:'700', textTransform:'uppercase', letterSpacing:'0.5px', lineHeight:'22px' }}>USO INTERNO — NO INCLUYE PRECIOS</span>
        <div style={{ clear:'both' }} />
      </div>

    </div>
  )
}

export function PdfConfeccion({ pedido, items, tiendaColor }) {
  const paginas = paginarItems(items, pedido?.INSTRUCCIONES)
  const total = paginas.length
  return (
    <>
      {paginas.map((pag, pIdx) => (
        <PdfConfeccionPagina key={pIdx} pedido={pedido} items={pag.items} tiendaColor={tiendaColor}
          paginaActual={pIdx+1} totalPaginas={total} offsetIdx={pag.offset} />
      ))}
    </>
  )
}
