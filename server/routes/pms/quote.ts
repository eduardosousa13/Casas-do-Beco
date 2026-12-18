import type { RouteHandler } from '../../types';
import { publicQuote } from '../../../pms/checkout';
import { apiError, json, readJson } from '../../../pms/http';
import { AccessError } from '../../../pms/auth';
import { limitPublicRequest } from '../../../pms/public-limits';
import type { Stay } from '../../../pms/core';

// Público e sem sessão: cada cotação faz várias consultas à base, por isso tem limite por endereço, como o checkout.
export const POST: RouteHandler = async ({ request, clientAddress }) => {
  try {
    await limitPublicRequest(clientAddress, 'quote', 60);
    const payload = await readJson(request) as { stay?: Stay; locale?: 'pt' | 'en' };
    if (!payload || typeof payload !== 'object' || !payload.stay) return json(400, { ok: false, error: 'Pedido inválido.' });
    const quote = await publicQuote(payload.stay, payload.locale === 'en' ? 'en' : 'pt');
    return json(200, { ok: true, quote });
  } catch (error) {
    if (error instanceof AccessError) return json(error.status, { ok: false, error: error.message });
    return apiError(error);
  }
};
