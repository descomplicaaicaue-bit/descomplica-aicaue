import type { LeadInput } from '@/lib/lead-validation';
import { prisma } from '@/lib/prisma';

export async function captureLead(input: LeadInput) {
  await prisma.lead.upsert({
    where: { email: input.email },
    update: {
      name: input.name,
      phone: input.phone,
      origin: input.origin,
      referrer: input.referrer,
      userAgent: input.userAgent,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      utmContent: input.utmContent,
      utmTerm: input.utmTerm,
    },
    create: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      origin: input.origin,
      referrer: input.referrer,
      userAgent: input.userAgent,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      utmContent: input.utmContent,
      utmTerm: input.utmTerm,
    },
  });
}
