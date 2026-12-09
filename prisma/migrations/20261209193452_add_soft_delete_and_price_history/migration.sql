-- AlterTable
ALTER TABLE "client" ADD COLUMN     "deleted_at" TIMESTAMP(6);

-- AlterTable
ALTER TABLE "game" ADD COLUMN     "deleted_at" TIMESTAMP(6);

-- CreateTable
CREATE TABLE "tariff_price_history" (
    "history_id" SERIAL NOT NULL,
    "tariff_id" INTEGER NOT NULL,
    "old_price" DECIMAL(8,2) NOT NULL,
    "new_price" DECIMAL(8,2) NOT NULL,
    "changed_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tariff_price_history_pkey" PRIMARY KEY ("history_id")
);

-- AddForeignKey
ALTER TABLE "tariff_price_history" ADD CONSTRAINT "tariff_price_history_tariff_id_fkey" FOREIGN KEY ("tariff_id") REFERENCES "tariff"("tariff_id") ON DELETE CASCADE ON UPDATE CASCADE;
