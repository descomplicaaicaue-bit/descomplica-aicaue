-- Lead volume and attribution analytics
CREATE INDEX IF NOT EXISTS "leads_createdAt_idx" ON "leads"("createdAt");
CREATE INDEX IF NOT EXISTS "leads_utmSource_idx" ON "leads"("utmSource");
CREATE INDEX IF NOT EXISTS "leads_utmMedium_idx" ON "leads"("utmMedium");
CREATE INDEX IF NOT EXISTS "leads_utmCampaign_idx" ON "leads"("utmCampaign");

-- Library ordering and filters
CREATE INDEX IF NOT EXISTS "materials_isFeatured_createdAt_idx" ON "materials"("isFeatured", "createdAt");
CREATE INDEX IF NOT EXISTS "materials_viewCount_createdAt_idx" ON "materials"("viewCount", "createdAt");
CREATE INDEX IF NOT EXISTS "materials_tags_gin_idx" ON "materials" USING GIN ("tags");
