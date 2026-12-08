import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { AdminGuard, AuthModule } from '../auth/auth.module.js';
import { Database, DatabaseModule } from '../database/database.module.js';
import { ResourceType } from '../generated/prisma/client.js';
import { periodSchema, uuid } from '../reservations/period.js';
import type { Period } from '../reservations/period.js';

const fields = {
  name: z.string().trim().min(1).max(120),
  type: z.enum(ResourceType),
};
const createSchema = z.strictObject(fields);
const updateSchema = z
  .strictObject({ ...fields, active: z.boolean() })
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    'Provide at least one field',
  );
const resourceFields = {
  id: true,
  name: true,
  type: true,
  active: true,
} as const;

@Injectable()
class ResourcesService {
  constructor(private readonly db: Database) {}

  list(includeInactive = false) {
    return this.db.resource.findMany({
      where: includeInactive ? undefined : { active: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: resourceFields,
    });
  }

  create(data: z.infer<typeof createSchema>) {
    return this.db.resource.create({ data, select: resourceFields });
  }

  async update(id: string, data: z.infer<typeof updateSchema>) {
    const [resource] = await this.db.resource.updateManyAndReturn({
      where: { id },
      data,
      select: resourceFields,
    });
    if (!resource) throw new NotFoundException('Resource not found');
    return resource;
  }

  async availability(id: string, { startsAt, endsAt }: Period) {
    const resource = await this.db.resource.findUnique({
      where: { id },
      select: {
        active: true,
        _count: {
          select: {
            reservations: {
              where: {
                cancelledAt: null,
                startsAt: { lt: endsAt },
                endsAt: { gt: startsAt },
              },
            },
          },
        },
      },
    });
    if (!resource) throw new NotFoundException('Resource not found');
    return { available: resource.active && resource._count.reservations === 0 };
  }
}

@Controller('resources')
class ResourcesController {
  constructor(private readonly resources: ResourcesService) {}

  @Get()
  list() {
    return this.resources.list();
  }

  @Get('manage')
  @UseGuards(AdminGuard)
  catalogue() {
    return this.resources.list(true);
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body({ schema: createSchema }) body: z.infer<typeof createSchema>) {
    return this.resources.create(body);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  update(
    @Param('id', { schema: uuid }) id: string,
    @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>,
  ) {
    return this.resources.update(id, body);
  }

  @Get(':id/availability')
  availability(
    @Param('id', { schema: uuid }) id: string,
    @Query({ schema: periodSchema }) period: Period,
  ) {
    return this.resources.availability(id, period);
  }
}

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ResourcesController],
  providers: [ResourcesService],
})
export class ResourcesModule {}
