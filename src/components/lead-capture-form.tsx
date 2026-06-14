'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';

type FormState = 'idle' | 'submitting' | 'error';

export function LeadCaptureForm() {
  const [state, setState] = useState<FormState>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('submitting');
    setMessage('');

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      companyWebsite: String(formData.get('companyWebsite') ?? ''),
      origin: window.location.pathname,
      referrer: document.referrer,
    };

    const response = await fetch(`/api/leads${window.location.search}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }).catch(() => null);

    if (!response) {
      setState('error');
      setMessage('Nao foi possivel liberar o acesso agora. Tente novamente.');
      return;
    }

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      setState('error');
      setMessage(data?.error ?? 'Nao foi possivel liberar o acesso agora. Tente novamente.');
      return;
    }

    window.location.assign(`/biblioteca${window.location.search}`);
  }

  return (
    <form
      className="grid w-full gap-4 rounded-md border border-slate-200 bg-white p-5 text-left shadow-sm sm:p-6"
      onSubmit={handleSubmit}
    >
      <div>
        <p className="text-sm font-semibold uppercase text-brand-600">Acesso gratuito</p>
        <h2 className="mt-2 text-2xl font-bold text-slate-950">Receba os materiais</h2>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Nome</span>
        <input
          autoComplete="name"
          className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-3 text-base text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          maxLength={80}
          minLength={2}
          name="name"
          required
          type="text"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Email</span>
        <input
          autoComplete="email"
          className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-3 text-base text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">WhatsApp</span>
        <input
          autoComplete="tel"
          className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-3 text-base text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          inputMode="tel"
          maxLength={20}
          name="phone"
          pattern="^[+\d\s().-]{8,20}$"
          required
          type="tel"
        />
      </label>

      <label className="flex gap-3 rounded-md bg-slate-50 p-3 text-sm leading-6 text-slate-600">
        <input className="mt-1 h-4 w-4 accent-brand-600" name="consent" required type="checkbox" />
        <span>
          Concordo em receber acesso aos materiais e comunicações relacionadas, conforme a LGPD.
        </span>
      </label>

      <label aria-hidden="true" className="hidden">
        Site da empresa
        <input autoComplete="off" name="companyWebsite" tabIndex={-1} type="text" />
      </label>

      <Button className="w-full text-sm uppercase" disabled={state === 'submitting'} type="submit">
        {state === 'submitting' ? 'Liberando acesso...' : 'LIBERAR ACESSO GRATUITO'}
      </Button>

      {message ? (
        <p className="text-sm text-red-700" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
