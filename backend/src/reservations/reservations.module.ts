import { randomUUID } from 'node:crypto';
import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import type { Actor } from '../auth/auth.module.js';
import { Database, DatabaseModule } from '../database/database.module.js';
import type { Reservation } from '../generated/prisma/client.js';
import { bookingSchema, uuid } from './period.js';
import type { Booking } from './period.js';

@Injectable()
class ReservationsService {
  constructor(private readonly db: Database) {}

  list(userId: string) {
    return this.db.reservation.findMany({
      where: { userId },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        resourceId: true,
        startsAt: true,
        endsAt: true,
        cancelledAt: true,
        resource: { select: { name: true } },
      },
    });
  }

  create(userId: string, booking: Booking) {
    const { resourceId, startsAt, endsAt } = booking;
    return this.db.$transaction(async (tx) => {
      // Share the lock with other bookings and block changes to resource availability.
      const [resource] = await tx.$queryRaw<{ active: boolean }[]>`
        SELECT "active" FROM "Resource" WHERE "id" = ${resourceId}::uuid FOR SHARE
      `;
      if (!resource) throw new NotFoundException('Resource not found');
      if (!resource.active)
        throw new ConflictException('Resource is unavailable');

      const [reservation] = await tx.$queryRaw<
        Pick<Reservation, 'id' | 'resourceId' | 'startsAt' | 'endsAt'>[]
      >`
        INSERT INTO "Reservation" ("id", "resourceId", "userId", "startsAt", "endsAt")
        VALUES (${randomUUID()}::uuid, ${resourceId}::uuid, ${userId}::uuid, ${startsAt}, ${endsAt})
        ON CONFLICT ON CONSTRAINT "Reservation_no_overlap" DO NOTHING
        RETURNING "id", "resourceId", "startsAt", "endsAt"
      `;
      if (!reservation)
        throw new ConflictException('Reservation overlaps an existing booking');
      return reservation;
    });
  }

  async cancel(id: string, userId: string) {
    const { count } = await this.db.reservation.updateMany({
      where: { id, userId, cancelledAt: null },
      data: { cancelledAt: new Date() },
    });
    if (!count) throw new NotFoundException('Reservation not found');
  }
}

@Controller('reservations')
class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  list(@CurrentUser() user: Actor) {
    return this.reservations.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: Actor,
    @Body({ schema: bookingSchema }) body: Booking,
  ) {
    return this.reservations.create(user.id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  cancel(
    @CurrentUser() user: Actor,
    @Param('id', { schema: uuid }) id: string,
  ) {
    return this.reservations.cancel(id, user.id);
  }
}

@Module({
  imports: [DatabaseModule],
  controllers: [ReservationsController],
  providers: [ReservationsService],
})
export class ReservationsModule {}
