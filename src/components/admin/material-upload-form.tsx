'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';

type CategoryOption = {
  id: string;
  name: string;
};

type UploadKind = 'cover' | 'file';

type UploadResult = {
  id: string;
  kind: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: string;
};

type PresignResponse = {
  upload: {
    uploadIntentId: string;
    signedUrl: string;
  };
};

type CompleteResponse = {
  upload: UploadResult;
};

type CreateMaterialResponse = {
  material: {
    id: string;
    title: string;
    slug: string | null;
  };
};

type MaterialUploadFormProps = {
  categories: CategoryOption[];
};

async function uploadFile(kind: UploadKind, file: File) {
  const presignResponse = await fetch('/api/admin/uploads/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind,
      fileName: file.name,
      mimeType: file.type,
      size: file.size,
    }),
  });

  if (!presignResponse.ok) {
    throw new Error('Nao foi possivel preparar o upload.');
  }

  const presign = (await presignResponse.json()) as PresignResponse;
  const uploadResponse = await fetch(presign.upload.signedUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  });

  if (!uploadResponse.ok) {
    throw new Error('Upload recusado pelo storage.');
  }

  const completeResponse = await fetch('/api/admin/uploads/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uploadIntentId: presign.upload.uploadIntentId,
    }),
  });

  if (!completeResponse.ok) {
    throw new Error('Arquivo enviado, mas nao passou na validacao de seguranca.');
  }

  const completed = (await completeResponse.json()) as CompleteResponse;

  return completed.upload;
}

export function MaterialUploadForm({ categories }: MaterialUploadFormProps) {
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setCreatedSlug(null);
    setStatus('Preparando upload...');

    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get('title') ?? '');
    const description = String(formData.get('description') ?? '');
    const categoryId = String(formData.get('categoryId') ?? '') || undefined;
    const tags = String(formData.get('tags') ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const isFeatured = formData.get('isFeatured') === 'on';
    const cover = formData.get('cover');
    const file = formData.get('file');

    try {
      let coverUploadIntentId: string | undefined;
      let fileUploadIntentId: string | undefined;

      if (cover instanceof File && cover.size > 0) {
        setStatus('Enviando capa...');
        const upload = await uploadFile('cover', cover);
        coverUploadIntentId = upload.id;
      }

      if (file instanceof File && file.size > 0) {
        setStatus('Enviando arquivo principal...');
        const upload = await uploadFile('file', file);
        fileUploadIntentId = upload.id;
      }

      setStatus('Criando material...');
      const response = await fetch('/api/admin/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          categoryId,
          tags,
          isFeatured,
          coverUploadIntentId,
          fileUploadIntentId,
        }),
      });

      if (!response.ok) {
        throw new Error('Nao foi possivel criar o material.');
      }

      const data = (await response.json()) as CreateMaterialResponse;

      form.reset();
      setStatus('Material criado com sucesso.');
      setCreatedSlug(data.material.slug);
    } catch (caughtError) {
      setStatus('');
      setError(caughtError instanceof Error ? caughtError.message : 'Falha no upload.');
    }
  }

  return (
    <form
      className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={handleSubmit}
    >
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Titulo</span>
        <input
          className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          maxLength={120}
          name="title"
          required
          type="text"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Descricao</span>
        <textarea
          className="mt-2 block min-h-28 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          maxLength={2000}
          name="description"
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Categoria</span>
          <select
            className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            name="categoryId"
          >
            <option value="">Sem categoria</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Tags</span>
          <input
            className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            name="tags"
            placeholder="ebook, vendas, checklist"
            type="text"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Capa</span>
          <input
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-600"
            name="cover"
            type="file"
          />
          <span className="mt-2 block text-xs text-slate-500">JPG, PNG ou WEBP ate 5 MB.</span>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Arquivo principal</span>
          <input
            accept=".pdf,application/pdf"
            className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-600"
            name="file"
            type="file"
          />
          <span className="mt-2 block text-xs text-slate-500">PDF ate 25 MB.</span>
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input className="h-4 w-4 accent-brand-600" name="isFeatured" type="checkbox" />
        Marcar como destaque
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit">Criar material</Button>
        {status ? <p className="text-sm text-brand-600">{status}</p> : null}
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {createdSlug ? (
          <a className="text-sm font-semibold text-brand-600" href={`/biblioteca/${createdSlug}`}>
            Ver material
          </a>
        ) : null}
      </div>
    </form>
  );
}
