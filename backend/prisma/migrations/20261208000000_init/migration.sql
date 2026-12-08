BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "Role" AS ENUM ('EMPLOYEE', 'ADMIN');
CREATE TYPE "ResourceType" AS ENUM ('ROOM', 'EQUIPMENT', 'WORKSTATION');

CREATE TABLE "User" (
  "id" UUID PRIMARY KEY,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'EMPLOYEE'
);

CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE TABLE "Resource" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "type" "ResourceType" NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "Reservation" (
  "id" UUID PRIMARY KEY,
  "resourceId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "cancelledAt" TIMESTAMPTZ(3),
  CONSTRAINT "Reservation_resourceId_fkey" FOREIGN KEY ("resourceId")
    REFERENCES "Resource" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Reservation_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Reservation_valid_period" CHECK ("endsAt" > "startsAt"),
  CONSTRAINT "Reservation_no_overlap" EXCLUDE USING gist (
    "resourceId" WITH =,
    tstzrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE ("cancelledAt" IS NULL)
);

CREATE INDEX "Reservation_resource_start_idx" ON "Reservation" ("resourceId", "startsAt");

COMMIT;
