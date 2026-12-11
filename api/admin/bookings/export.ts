import { mapSupabaseBookingRow } from '../../../src/shared/mappers.ts';
import { escapeCsvCell, requireVercelAdmin } from '../../_lib/auth.ts';
import { setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  let query = supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });

  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  if (['new', 'contacted', 'confirmed', 'cancelled'].includes(status)) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  const items = (data || []).map((row) => mapSupabaseBookingRow(row as Record<string, unknown>));
  const headers = [
    'Booking Code',
    'Status',
    'Customer Name',
    'Phone Number',
    'Customer Email',
    'Country',
    'Tour ID',
    'Hotel / Package',
    'Adults',
    'Children',
    'Total Travelers',
    'Departure Date',
    'Message',
    'Created At',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...items.map((b) =>
      [
        b.bookingCode,
        b.status,
        b.customerName,
        b.phoneNumber,
        b.customerEmail || '',
        b.countrySnapshot,
        b.tourId,
        b.hotelSnapshot || b.tourTitleSnapshot,
        b.adultsCount,
        b.childrenCount,
        b.travelersCount,
        b.departureDate,
        b.message,
        b.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="imperiya-bookings.csv"');
  res.status(200).send('\uFEFF' + lines.join('\r\n'));
}
