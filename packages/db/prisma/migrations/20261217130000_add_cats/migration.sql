-- CreateEnum
CREATE TYPE "CatGender" AS ENUM ('MALE', 'FEMALE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "VaccinationStatus" AS ENUM ('COMPLETE', 'INCOMPLETE', 'UNVACCINATED', 'UNKNOWN');

-- CreateTable
CREATE TABLE "Cat" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "breed" TEXT,
    "gender" "CatGender" NOT NULL DEFAULT 'UNKNOWN',
    "birthDate" TIMESTAMP(3),
    "weight" DOUBLE PRECISION,
    "isNeutered" BOOLEAN,
    "vaccinationStatus" "VaccinationStatus" NOT NULL DEFAULT 'UNKNOWN',
    "medicalHistory" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Cat_userId_idx" ON "Cat"("userId");

-- AddForeignKey
ALTER TABLE "Cat" ADD CONSTRAINT "Cat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
