'use client';

import { useEffect } from 'react';

type MaterialViewTrackerProps = {
  slug: string;
};

export function MaterialViewTracker({ slug }: MaterialViewTrackerProps) {
  useEffect(() => {
    void fetch(`/api/materials/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => null);
  }, [slug]);

  return null;
}
