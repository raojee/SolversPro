interface Env {
  WEB3FORMS_ACCESS_KEY?: string;
  RESEND_API_KEY?: string;
  CONTACT_WEBHOOK_URL?: string;
}

interface ContactPayload {
  name?: string;
  email?: string;
  topic?: string;
  message?: string;
  botcheck?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;

  try {
    const contentType = request.headers.get('content-type') || '';
    let data: ContactPayload = {};

    if (contentType.includes('application/json')) {
      data = await request.json();
    } else {
      const formData = await request.formData();
      data = {
        name: String(formData.get('name') || ''),
        email: String(formData.get('email') || ''),
        topic: String(formData.get('topic') || 'General Inquiry'),
        message: String(formData.get('message') || ''),
        botcheck: String(formData.get('botcheck') || ''),
      };
    }

    // Honeypot check
    if (data.botcheck && data.botcheck.trim() !== '') {
      return Response.json({ success: true, delivered: true }, { status: 200 });
    }

    const name = (data.name || '').trim();
    const email = (data.email || '').trim();
    const topic = (data.topic || 'General Inquiry').trim();
    const message = (data.message || '').trim();

    if (!name || name.length < 2) {
      return Response.json({ success: false, error: 'Please enter your name.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return Response.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!message || message.length < 10) {
      return Response.json({ success: false, error: 'Please provide a message of at least 10 characters.' }, { status: 400 });
    }

    // 1. Deliver via Web3Forms
    const web3Key = env.WEB3FORMS_ACCESS_KEY || '659c8998-2aaa-46fd-8d0f-d11cbed64517';
    if (web3Key) {
      const upstream = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: web3Key,
          subject: `[SolversPro ${topic}] Message from ${name}`,
          from_name: 'SolversPro Contact Form',
          name,
          email,
          topic,
          message,
        }),
      });
      const resJson: any = await upstream.json().catch(() => ({}));
      if (upstream.ok && resJson.success) {
        return Response.json({ success: true, delivered: true, mode: 'api' }, { status: 200 });
      }
    }

    // 2. Deliver via Resend API if configured in Cloudflare environment
    if (env.RESEND_API_KEY) {
      const upstream = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SolversPro Contact <noreply@solverspro.com>',
          to: ['support@solverspro.com'],
          reply_to: email,
          subject: `[SolversPro ${topic}] Message from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}`,
        }),
      });
      if (upstream.ok) {
        return Response.json({ success: true, delivered: true, mode: 'resend' }, { status: 200 });
      }
    }

    // 3. Deliver via custom webhook if configured
    if (env.CONTACT_WEBHOOK_URL) {
      const upstream = await fetch(env.CONTACT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message, timestamp: new Date().toISOString() }),
      });
      if (upstream.ok) {
        return Response.json({ success: true, delivered: true, mode: 'webhook' }, { status: 200 });
      }
    }

    // 4. Clean fallback: instruct client to dispatch via verified direct mailto without throwing 4xx/5xx error
    return Response.json(
      {
        success: true,
        delivered: false,
        mode: 'mailto',
        recipient: 'support@solverspro.com',
      },
      { status: 200 }
    );
  } catch {
    return Response.json(
      {
        success: false,
        error: 'Unable to process request right now. Please email support@solverspro.com directly.',
      },
      { status: 500 }
    );
  }
}
