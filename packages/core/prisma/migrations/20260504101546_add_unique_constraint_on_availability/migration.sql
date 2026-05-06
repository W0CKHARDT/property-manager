/*
  Warnings:

  - A unique constraint covering the columns `[propertyId,startDate]` on the table `availability_blocks` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "availability_blocks_propertyId_startDate_key" ON "availability_blocks"("propertyId", "startDate");
