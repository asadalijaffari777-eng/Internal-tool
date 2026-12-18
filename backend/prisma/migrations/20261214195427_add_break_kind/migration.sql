-- CreateEnum
CREATE TYPE "BreakKind" AS ENUM ('BREAK', 'AWAY');

-- AlterTable
ALTER TABLE "BreakPeriod" ADD COLUMN     "kind" "BreakKind" NOT NULL DEFAULT 'BREAK';
