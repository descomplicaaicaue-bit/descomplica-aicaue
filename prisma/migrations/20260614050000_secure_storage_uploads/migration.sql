-- AlterTable
ALTER TABLE "materials" ADD COLUMN "coverBucket" TEXT,
ADD COLUMN "coverKey" TEXT,
ADD COLUMN "coverName" TEXT,
ADD COLUMN "coverMime" TEXT,
ADD COLUMN "coverSize" INTEGER,
ADD COLUMN "fileBucket" TEXT,
ADD COLUMN "fileKey" TEXT,
ADD COLUMN "fileName" TEXT,
ADD COLUMN "fileMime" TEXT,
ADD COLUMN "fileSize" INTEGER;

-- CreateTable
CREATE TABLE "upload_intents" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "upload_intents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "upload_intents_object_key_key" ON "upload_intents"("object_key");

-- CreateIndex
CREATE INDEX "upload_intents_user_id_idx" ON "upload_intents"("user_id");

-- CreateIndex
CREATE INDEX "upload_intents_status_idx" ON "upload_intents"("status");

-- AddForeignKey
ALTER TABLE "upload_intents" ADD CONSTRAINT "upload_intents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
