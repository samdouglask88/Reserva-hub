import { randomBytes, randomUUID } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Database } from '../src/database/database.module.js';

describe('Reserva Hub', () => {
  let app: INestApplication<App>;
  let db: Database;
  const resourceIds: string[] = [];
  const interval = {
    startsAt: '2035-06-01T12:00:00Z',
    endsAt: '2035-06-01T13:00:00Z',
  };
  const password = randomBytes(24).toString('hex');
  const domain = randomUUID() + '.test';
  const adminEmail = 'admin@' + domain;
  const employeeEmail = 'employee@' + domain;
  const otherEmail = 'other@' + domain;

  beforeAll(async () => {
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    db = app.get(Database);
    const passwordHash = await app.get(PasswordHasher).hash(password);
    await db.user.createMany({
      data: [
        { email: adminEmail, passwordHash, role: 'ADMIN' },
        { email: employeeEmail, passwordHash },
        { email: otherEmail, passwordHash },
      ],
    });
  });

  afterAll(async () => {
    try {
      if (db) {
        await db.reservation.deleteMany({
          where: { resourceId: { in: resourceIds } },
        });
        await db.resource.deleteMany({ where: { id: { in: resourceIds } } });
        await db.user.deleteMany({
          where: { email: { in: [adminEmail, employeeEmail, otherEmail] } },
        });
      }
    } finally {
      await app?.close();
    }
  });

  function api() {
    return request(app.getHttpServer());
  }

  async function login(email: string) {
    const response = await api()
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    expect(response.body).toEqual({ accessToken: expect.any(String) });
    return 'Bearer ' + String(response.body.accessToken);
  }

  async function resource(admin: string) {
    const result = await api()
      .post('/resources')
      .set('Authorization', admin)
      .send({ name: 'Sala de reunião', type: 'ROOM' })
      .expect(201);
    const id = String(result.body.id);
    resourceIds.push(id);
    return id;
  }

  function book(token: string, resourceId: string, dates = interval) {
    return api()
      .post('/reservations')
      .set('Authorization', token)
      .send({ resourceId, ...dates });
  }

  it('exige autenticação para reservar', async () => {
    await api().get('/auth/me').expect(401);
    await api().get('/reservations').expect(401);
    await api()
      .post('/reservations')
      .send({ resourceId: randomUUID(), ...interval })
      .expect(401);
    await book('Bearer invalid-token', randomUUID()).expect(401);
  });

  it('rejeita credenciais inválidas sem distinguir contas', async () => {
    const wrong = await api()
      .post('/auth/login')
      .send({ email: employeeEmail, password: 'wrong' })
      .expect(401);
    const unknown = await api()
      .post('/auth/login')
      .send({ email: 'unknown@' + domain, password: 'wrong' })
      .expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('restringe a gestão de recursos a administradores', async () => {
    const token = await login(employeeEmail);
    const profile = await api()
      .get('/auth/me')
      .set('Authorization', token)
      .expect(200);
    expect(profile.body).toEqual({
      id: expect.any(String),
      email: employeeEmail,
      role: 'EMPLOYEE',
    });
    await api()
      .get('/resources/manage')
      .set('Authorization', token)
      .expect(403);
    await api()
      .post('/resources')
      .set('Authorization', token)
      .send({ name: 'Sala', type: 'ROOM' })
      .expect(403);
    await api()
      .patch('/resources/' + randomUUID())
      .set('Authorization', token)
      .send({ active: false })
      .expect(403);
  });

  it('valida campos de gestão e lista somente recursos ativos', async () => {
    const admin = await login(adminEmail);
    const id = await resource(admin);
    const token = await login(employeeEmail);
    const list = () =>
      api().get('/resources').set('Authorization', token).expect(200);
    expect((await list()).body).toContainEqual({
      id,
      name: 'Sala de reunião',
      type: 'ROOM',
      active: true,
    });
    await api()
      .patch('/resources/' + id)
      .set('Authorization', admin)
      .send({ id: randomUUID(), active: false })
      .expect(400);
    await api()
      .patch('/resources/' + id)
      .set('Authorization', admin)
      .send({ name: null })
      .expect(400);
    await api()
      .patch('/resources/' + id)
      .set('Authorization', admin)
      .send({ active: false })
      .expect(200);
    expect((await list()).body).not.toContainEqual(
      expect.objectContaining({ id }),
    );
    const catalogue = await api()
      .get('/resources/manage')
      .set('Authorization', admin)
      .expect(200);
    expect(catalogue.body).toContainEqual({
      id,
      name: 'Sala de reunião',
      type: 'ROOM',
      active: false,
    });
  });

  it('rejeita períodos inválidos e recursos inativos', async () => {
    const id = await resource(await login(adminEmail));
    const token = await login(employeeEmail);
    await book(token, id, { ...interval, endsAt: interval.startsAt }).expect(
      400,
    );
    await book(token, id, {
      ...interval,
      startsAt: '2035-02-30T00:00:00Z',
    }).expect(400);
    await book(token, id, {
      ...interval,
      startsAt: '2035-06-01T12:00:00',
    }).expect(400);
    await api()
      .patch('/resources/' + id)
      .set('Authorization', await login(adminEmail))
      .send({ active: false })
      .expect(200);
    await book(token, id).expect(409);
  });

  it('permite apenas uma reserva concorrente e libera o horário ao cancelar', async () => {
    const id = await resource(await login(adminEmail));
    const owner = await login(employeeEmail);
    const other = await login(otherEmail);
    const availability = () =>
      api()
        .get('/resources/' + id + '/availability')
        .set('Authorization', owner)
        .query(interval)
        .expect(200);

    expect((await availability()).body).toEqual({ available: true });
    const responses = await Promise.all(
      Array.from({ length: 6 }, () => book(owner, id)),
    );
    expect(responses.map(({ status }) => status).sort((a, b) => a - b)).toEqual(
      [201, 409, 409, 409, 409, 409],
    );
    const winner = responses.find(({ status }) => status === 201)!;
    const duplicate = {
      ...interval,
      startsAt: new Date(interval.startsAt),
      endsAt: new Date(interval.endsAt),
      resourceId: id,
      userId: (
        await db.user.findUniqueOrThrow({ where: { email: otherEmail } })
      ).id,
    };
    await expect(db.reservation.create({ data: duplicate })).rejects.toThrow(
      'Reservation_no_overlap',
    );
    const otherResource = await resource(await login(adminEmail));
    await book(other, otherResource).expect(201);
    expect((await availability()).body).toEqual({ available: false });
    await book(other, id, {
      startsAt: interval.endsAt,
      endsAt: '2035-06-01T14:00:00Z',
    }).expect(201);

    const path = '/reservations/' + String(winner.body.id);
    const mine = async (token: string) =>
      (await api().get('/reservations').set('Authorization', token).expect(200))
        .body;
    expect(await mine(owner)).toEqual([
      expect.objectContaining({
        id: winner.body.id,
        resource: { name: 'Sala de reunião' },
        cancelledAt: null,
      }),
    ]);
    expect(await mine(other)).not.toContainEqual(
      expect.objectContaining({ id: winner.body.id }),
    );
    await api().delete(path).set('Authorization', other).expect(404);
    await api().delete(path).set('Authorization', owner).expect(204);
    expect(await mine(owner)).toEqual([
      expect.objectContaining({
        id: winner.body.id,
        cancelledAt: expect.any(String),
      }),
    ]);
    expect((await availability()).body).toEqual({ available: true });
    await book(other, id).expect(201);
  });

  it('limita tentativas de login por IP', async () => {
    let status: number | undefined;
    for (let attempt = 0; attempt < 16; attempt++) {
      const response = await api()
        .post('/auth/login')
        .send({ email: employeeEmail, password: 'wrong' });
      status = response.status;
      if (status === 429) break;
      expect(status).toBe(401);
    }
    expect(status).toBe(429);
  });
});
