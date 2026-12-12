import type { APIRoute } from 'astro';

export const prerender = false;

function resolveCountryName(code: string | null): string | null {
  if (!code || code === 'XX' || code === 'T1') return null;
  try {
    const displayNames = new Intl.DisplayNames(['en'], { type: 'region' });
    return displayNames.of(code.toUpperCase()) || code;
  } catch {
    return code;
  }
}

export const GET: APIRoute = async ({ request, locals }) => {
  const cf = (request as any).cf || (locals as any)?.runtime?.cf || {};

  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    null;

  const countryCode: string | null = cf.country || request.headers.get('cf-ipcountry') || null;
  const countryName = resolveCountryName(countryCode);
  const region: string | null = cf.region || null;
  const city: string | null = cf.city || null;
  const timezone: string | null = cf.timezone || null;

  const asn = cf.asn ? `AS${cf.asn}` : '';
  const asOrg = cf.asOrganization || '';
  const org = [asn, asOrg].filter(Boolean).join(' ') || null;

  const latNum = cf.latitude != null ? Number(cf.latitude) : NaN;
  const lonNum = cf.longitude != null ? Number(cf.longitude) : NaN;
  const latitude = Number.isFinite(latNum) ? latNum : null;
  const longitude = Number.isFinite(lonNum) ? lonNum : null;

  return new Response(
    JSON.stringify({
      ip,
      country_code: countryCode,
      country_name: countryName,
      region,
      city,
      org,
      timezone,
      latitude,
      longitude,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
};
