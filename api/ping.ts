import { setNoStore } from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  res.status(200).json({
    ok: true,
    service: 'IMPERIYA TRAVEL.UZ',
    timestamp: new Date().toISOString(),
  });
}
