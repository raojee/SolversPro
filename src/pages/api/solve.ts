import type { APIRoute } from 'astro';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const prerender = false;

const MAX_PROMPT_CHARS = 12_000;
const MAX_IMAGE_BASE64_CHARS = 6_000_000; // ~4.5 MB decoded
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!body || typeof body !== 'object') {
      return new Response(JSON.stringify({ error: 'Request body must be a JSON object' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { prompt, image } = body as {
      prompt?: unknown;
      image?: { data?: unknown; mimeType?: unknown } | null;
    };

    const promptText = typeof prompt === 'string' ? prompt.trim() : '';
    if (prompt !== undefined && prompt !== null && typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'Prompt must be a string' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (promptText.length > MAX_PROMPT_CHARS) {
      return new Response(JSON.stringify({ error: `Prompt exceeds maximum length of ${MAX_PROMPT_CHARS} characters` }), {
        status: 413,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let validatedImage: { data: string; mimeType: string } | null = null;
    if (image !== undefined && image !== null) {
      if (typeof image !== 'object' || typeof image.data !== 'string' || typeof image.mimeType !== 'string') {
        return new Response(JSON.stringify({ error: 'Image must include string data and mimeType' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (!ALLOWED_IMAGE_MIMES.has(image.mimeType.toLowerCase())) {
        return new Response(JSON.stringify({ error: 'Unsupported image MIME type (allowed: PNG, JPEG, WebP, GIF)' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (image.data.length > MAX_IMAGE_BASE64_CHARS) {
        return new Response(JSON.stringify({ error: 'Image exceeds maximum allowed size (~4.5 MB)' }), {
          status: 413,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      validatedImage = { data: image.data, mimeType: image.mimeType.toLowerCase() };
    }

    if (!promptText && !validatedImage) {
      return new Response(JSON.stringify({ error: 'Prompt or image is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Read runtime secret from Cloudflare Workers bindings first, then Vite/Node fallback
    const runtimeEnv = (locals as { runtime?: { env?: Record<string, string | undefined> } })?.runtime?.env;
    const apiKey =
      runtimeEnv?.GEMINI_API_KEY ||
      import.meta.env.GEMINI_API_KEY ||
      (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined);

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Gemini API Key is not configured' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-flash-latest',
      systemInstruction:
        "You are the SolversPro backend. Solve the user's problem step-by-step. You must format all mathematical formulas and equations using standard LaTeX syntax wrapped in double dollar signs ($$) for block math or single dollar signs ($) for inline math. Do not use standard markdown formatting for math.",
    });

    const contentParts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [
      { text: promptText || 'Please analyze and solve the problem presented in this image.' },
    ];
    if (validatedImage) {
      contentParts.push({ inlineData: validatedImage });
    }

    const result = await model.generateContentStream(contentParts);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            if (chunkText) {
              controller.enqueue(encoder.encode(chunkText));
            }
          }
          controller.close();
        } catch (streamError) {
          console.error('Stream reading error:', streamError);
          controller.error(streamError);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('Solve Endpoint Error:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
