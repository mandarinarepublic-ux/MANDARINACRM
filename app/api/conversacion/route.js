import { getConversacion, getConversacionRedes } from '@/lib/inbox-supabase';

export const dynamic = 'force-dynamic';

// GET /api/conversacion?celular=09xxxxxxxx[&pedido=MAN-AND-6949]
// Devuelve la conversación del cliente: WhatsApp en ambas cuentas y los DMs de
// Instagram/Facebook atados a ese celular o a ese pedido (inbox.social_vinculos):
//   { MANDI: [...], IND: [...], IG: [...], FB: [...], total }
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const celular = searchParams.get('celular') || searchParams.get('telefono') || '';
    const pedido = searchParams.get('pedido') || '';
    if (!celular && !pedido) return Response.json({ error: 'falta celular' }, { status: 400 });

    const [wa, redes] = await Promise.all([
      celular ? getConversacion(celular) : { MANDI: [], IND: [] },
      getConversacionRedes(celular, pedido),
    ]);
    const conv = { ...wa, ...redes };
    const total = ['MANDI', 'IND', 'IG', 'FB'].reduce((s, k) => s + (conv[k]?.length || 0), 0);
    return Response.json({ ...conv, total });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
