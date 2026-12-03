-- AlterTable
ALTER TABLE "Review" ADD COLUMN "orderNumber" TEXT,
ADD COLUMN "customerEmail" TEXT;

-- CreateIndex: one review per product per order
CREATE UNIQUE INDEX "Review_orderNumber_productId_key" ON "Review"("orderNumber", "productId");
