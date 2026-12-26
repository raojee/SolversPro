/**
 * Cloudflare Pages Middleware for:
 *  1. Permanent 301 Trailing-Slash & Legacy Route Normalization (avoiding 301 -> 404 chains)
 *  2. AI Agent Markdown Negotiation (Accept: text/markdown)
 */

const LEGACY_REDIRECTS: Record<string, string> = {
  '/developer-solver-tools': '/developer/',
  '/math-solver-tools': '/math/',
  '/health/bmi-calculator': '/health/bmi-calculator-adult/',
  '/blog/50-free-online-tools-in-one-place': '/blog/80-free-online-tools-in-one-place/',
  '/blog/70-free-online-tools-in-one-place': '/blog/80-free-online-tools-in-one-place/',
  '/blog/ip-subnet-calculator-beginners-guide': '/blog/essential-network-tools-ip-subnet-calculator/',
  '/solve': '/free-ai-solver/',
  '/search': '/free-ai-solver/',
  '/solver': '/free-ai-solver/',
  '/ai-solver': '/free-ai-solver/',
  '/finance/compound-interest-calculator': '/finance/compound-interest/',
  '/finance/investment-return-calculator': '/finance/roi-calculator/',
  '/finance/loan-calculator': '/finance/mortgage-calculator/',
  '/developer/json-formatter': '/developer/json-tools/',
  '/developer/base64-encode-decode': '/developer/base64-converter/',
  '/tools': '/pdf/',
  '/qr': '/qr/qr-generator/',
};

const VALID_PDF_TOOLS = new Set([
  'images-to-pdf',
  'pdf-compose',
  'pdf-flatten',
  'pdf-merger',
  'pdf-preflight',
  'pdf-protect',
  'pdf-remove-password',
  'pdf-split-pages',
  'pdf-split-range',
  'pdf-to-html',
  'pdf-to-images',
  'pdf-to-text',
]);

function simpleHtmlToMarkdown(html: string, url: string): string {
  let clean = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : 'SolversPro';

  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i);
  const description = descMatch ? descMatch[1].trim() : '';

  const mainMatch = clean.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  let bodyContent = mainMatch ? mainMatch[1] : (clean.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || clean);

  bodyContent = bodyContent.replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n');
  bodyContent = bodyContent.replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n');
  bodyContent = bodyContent.replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n');
  bodyContent = bodyContent.replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n');
  bodyContent = bodyContent.replace(/<h5\b[^>]*>([\s\S]*?)<\/h5>/gi, '\n\n##### $1\n\n');
  bodyContent = bodyContent.replace(/<h6\b[^>]*>([\s\S]*?)<\/h6>/gi, '\n\n###### $1\n\n');

  bodyContent = bodyContent.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n');
  bodyContent = bodyContent.replace(/<br\s*\/?>/gi, '\n');

  bodyContent = bodyContent.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1');
  bodyContent = bodyContent.replace(/<\/?(ul|ol)\b[^>]*>/gi, '\n');

  bodyContent = bodyContent.replace(/<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');

  bodyContent = bodyContent.replace(/<pre\b[^>]*><code\b[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '\n```\n$1\n```\n');
  bodyContent = bodyContent.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');

  bodyContent = bodyContent.replace(/<[^>]+>/g, '');

  bodyContent = bodyContent
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  bodyContent = bodyContent.replace(/\n{3,}/g, '\n\n').trim();

  let header = `# ${title}\n\n`;
  if (description) {
    header += `> ${description}\n\n`;
  }
  header += `Source: ${url}\n\n---\n\n`;

  return header + bodyContent;
}

export async function onRequest(context: any) {
  const request: Request = context.request;
  const url = new URL(request.url);
  const { pathname, search } = url;

  // 1. Canonical 301 normalization for known legacy routes
  if (request.method === 'GET' || request.method === 'HEAD') {
    const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    if (LEGACY_REDIRECTS[trimmed]) {
      return Response.redirect(`${url.origin}${LEGACY_REDIRECTS[trimmed]}${search}`, 301);
    }
    if (trimmed.startsWith('/tools/')) {
      const rest = trimmed.slice('/tools/'.length);
      if (VALID_PDF_TOOLS.has(rest)) {
        return Response.redirect(`${url.origin}/pdf/${rest}/${search}`, 301);
      }
    }

    const isSpecialEndpoint =
      pathname === '/' ||
      pathname.startsWith('/api/') ||
      pathname.startsWith('/.well-known/') ||
      pathname.startsWith('/_astro/') ||
      pathname.startsWith('/cdn-cgi/') ||
      /\.[a-z0-9]+$/i.test(pathname);

    // Only redirect /path -> /path/ if /path/ actually exists (prevents 301 -> 404 Redirect Errors in GSC)
    if (!isSpecialEndpoint && !pathname.endsWith('/')) {
      if (context.env?.ASSETS) {
        const probeUrl = new URL(`${pathname}/`, url.origin);
        const probeResp = await context.env.ASSETS.fetch(new Request(probeUrl.toString(), { method: 'HEAD' }));
        if (probeResp.status >= 200 && probeResp.status < 400) {
          return Response.redirect(`${url.origin}${pathname}/${search}`, 301);
        }
      }
    }
  }

  const acceptHeader = request.headers.get('accept') || '';
  const response: Response = await context.next();

  // Safety net: upgrade any downstream 307/308 canonical trailing-slash redirect to 301
  if (response.status === 307 || response.status === 308) {
    const loc = response.headers.get('location');
    if (loc) {
      const target = loc.startsWith('http') ? loc : `${url.origin}${loc.startsWith('/') ? '' : '/'}${loc}`;
      return Response.redirect(target, 301);
    }
  }

  if (acceptHeader.includes('text/markdown')) {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      try {
        const html = await response.text();
        const markdown = simpleHtmlToMarkdown(html, request.url);
        const tokens = Math.ceil(markdown.length / 4);

        const newHeaders = new Headers(response.headers);
        newHeaders.set('Content-Type', 'text/markdown; charset=utf-8');
        newHeaders.set('x-markdown-tokens', String(tokens));
        newHeaders.set('Vary', 'Accept');
        newHeaders.set('Access-Control-Allow-Origin', '*');

        return new Response(markdown, {
          status: response.status,
          statusText: response.statusText,
          headers: newHeaders,
        });
      } catch {
        return response;
      }
    }
  }

  return response;
}
