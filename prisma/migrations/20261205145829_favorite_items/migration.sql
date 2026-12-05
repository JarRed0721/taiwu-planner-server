-- CreateTable
CREATE TABLE "favorite_items" (
    "user_id" INTEGER NOT NULL,
    "item_ref" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_items_pkey" PRIMARY KEY ("user_id","item_ref")
);

-- CreateIndex
CREATE INDEX "favorite_items_item_ref_idx" ON "favorite_items"("item_ref");

-- AddForeignKey
ALTER TABLE "favorite_items" ADD CONSTRAINT "favorite_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
