/*
  Warnings:

  - You are about to drop the column `cleaningFee` on the `bookings` table. All the data in the column will be lost.
  - You are about to drop the column `platformFee` on the `bookings` table. All the data in the column will be lost.
  - You are about to drop the column `taxAmount` on the `bookings` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "availability_blocks" DROP CONSTRAINT "availability_blocks_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "bookings" DROP CONSTRAINT "bookings_propertyId_fkey";

-- DropIndex
DROP INDEX "availability_blocks_propertyId_startDate_endDate_idx";

-- DropIndex
DROP INDEX "availability_blocks_propertyId_startDate_key";

-- DropIndex
DROP INDEX "bookings_checkInDate_checkOutDate_idx";

-- DropIndex
DROP INDEX "bookings_platform_platformBookingId_key";

-- DropIndex
DROP INDEX "bookings_propertyId_checkInDate_idx";

-- AlterTable
ALTER TABLE "availability_blocks" ALTER COLUMN "status" DROP DEFAULT;

-- AlterTable
ALTER TABLE "bookings" DROP COLUMN "cleaningFee",
DROP COLUMN "platformFee",
DROP COLUMN "taxAmount",
ALTER COLUMN "platform" DROP NOT NULL,
ALTER COLUMN "currency" SET DEFAULT 'EUR',
ALTER COLUMN "sourceData" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "availability_blocks" ADD CONSTRAINT "availability_blocks_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
