/**
 * End-to-end tests against a real Postgres + Redis. Supabase Auth is simulated: tokens are signed
 * locally with SUPABASE_JWT_SECRET (the HS256 path of the verifier) and the admin client is faked.
 * Each run uses fresh random users, so it is safe to run repeatedly on a dev database.
 */
import 'reflect-metadata';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { SignJWT } from 'jose';
import { TenantScopeError } from '@orbitly/db';
import { AppModule } from '../src/app.module';
import { env } from '../src/config/env';
import { PrismaService } from '../src/prisma/prisma.service';
import { SupabaseAdminService } from '../src/supabase/supabase-admin.service';

const run = randomBytes(4).toString('hex');
const email = (n: string) => `${n}-${run}@test.local`;
const createdIds: string[] = [];

async function tokenFor(sub: string, mail: string, opts: { secret?: string; exp?: string } = {}) {
  const secret = new TextEncoder().encode(opts.secret ?? env().SUPABASE_JWT_SECRET);
  return new SignJWT({ email: mail, role: 'authenticated' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setIssuer(`${env().SUPABASE_URL}/auth/v1`)
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? '5m')
    .sign(secret);
}

const fakeSupabase = {
  invited: [] as string[],
  async inviteUser(mail: string) {
    this.invited.push(mail);
    const id = randomUUID();
    createdIds.push(id);
    return id;
  },
  async createSignedUploadUrl(path: string) {
    return { path, signedUrl: `https://storage.test/${path}?token=t`, token: 't' };
  },
};

describe('auth + multi-tenancy', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let prisma: PrismaService;
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  /** A Supabase-signed-in user who has completed onboarding. */
  const onboard = async (n: string) => {
    const sub = randomUUID();
    createdIds.push(sub);
    const token = await tokenFor(sub, email(n));
    const me = await http.post('/onboarding').set(auth(token)).send({ name: n, agencyName: `${n} Agency` }).expect(201);
    return { sub, token, me: me.body, agencyId: me.body.agencies[0].id, locationId: me.body.locations[0].id };
  };

  before(async () => {
    assert.ok(env().SUPABASE_JWT_SECRET, 'Tests need SUPABASE_JWT_SECRET (any 32+ char string) in .env');
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SupabaseAdminService).useValue(fakeSupabase)
      .compile();
    app = mod.createNestApplication();
    await app.init();
    http = request(app.getHttpServer());
    prisma = app.get(PrismaService);
  });
  after(async () => {
    await prisma.client.agency.deleteMany({ where: { members: { some: { userId: { in: createdIds } } } } });
    await prisma.client.user.deleteMany({ where: { id: { in: createdIds } } });
    await app.close();
  });

  it('rejects missing, forged and expired tokens', async () => {
    const sub = randomUUID();
    await http.get('/me').expect(401);
    await http.get('/me').set(auth(await tokenFor(sub, 'x@test.local', { secret: 'x'.repeat(40) }))).expect(401);
    await http.get('/me').set(auth(await tokenFor(sub, 'x@test.local', { exp: '-1m' }))).expect(401);
  });

  it('a new Supabase user is not onboarded until POST /onboarding', async () => {
    const sub = randomUUID();
    createdIds.push(sub);
    const token = await tokenFor(sub, email('new'));
    const before = await http.get('/me').set(auth(token)).expect(200);
    assert.equal(before.body.onboarded, false);

    await http.post('/onboarding').set(auth(token)).send({ name: 'x' }).expect(400);
    const me = await http.post('/onboarding').set(auth(token)).send({ name: 'New', agencyName: 'New Co' }).expect(201);
    assert.equal(me.body.onboarded, true);
    assert.equal(me.body.agencies[0].role, 'OWNER');
    assert.equal(me.body.locations.length, 1);
    assert.equal(me.body.locations[0].role, 'ADMIN');
    await http.post('/onboarding').set(auth(token)).send({ name: 'New', agencyName: 'Again' }).expect(409);
  });

  it('isolates tenants: another agency gets 404 on every tenant route', async () => {
    const a = await onboard('alice');
    const b = await onboard('bob');
    await http.get(`/locations/${a.locationId}`).set(auth(b.token)).expect(404);
    await http.patch(`/locations/${a.locationId}`).set(auth(b.token)).send({ name: 'pwned' }).expect(404);
    await http.get(`/locations/${a.locationId}/activity`).set(auth(b.token)).expect(404);
    await http.post(`/locations/${a.locationId}/media/upload-url`).set(auth(b.token)).send({ fileName: 'x.png' }).expect(404);
    await http.get(`/agencies/${a.agencyId}`).set(auth(b.token)).expect(404);
    await http.get(`/agencies/${a.agencyId}/locations`).set(auth(b.token)).expect(404);
    await http.get(`/locations/${b.locationId}`).set(auth(b.token)).expect(200);
  });

  it('enforces roles: location-only users cannot manage the agency or other locations', async () => {
    const owner = await onboard('carol');
    const second = await http.post(`/agencies/${owner.agencyId}/locations`).set(auth(owner.token))
      .send({ name: 'Second Location' }).expect(201);

    const invited = await http.post(`/agencies/${owner.agencyId}/members`).set(auth(owner.token)).send({
      email: email('dave'), name: 'Dave', locationRoles: [{ locationId: owner.locationId, role: 'USER' }],
    }).expect(201);
    assert.ok(fakeSupabase.invited.includes(email('dave')));
    const t = await tokenFor(invited.body.id, email('dave'));

    const me = await http.get('/me').set(auth(t)).expect(200);
    assert.deepEqual(me.body.locations.map((l: any) => l.id), [owner.locationId]);
    assert.equal(me.body.agencies[0].role, null);

    await http.get(`/locations/${owner.locationId}`).set(auth(t)).expect(200);
    await http.patch(`/locations/${owner.locationId}`).set(auth(t)).send({ name: 'x' }).expect(403);
    await http.get(`/locations/${second.body.id}`).set(auth(t)).expect(404);
    await http.get(`/agencies/${owner.agencyId}/locations`).set(auth(t)).expect(404);

    // Agency owner reaches every location as admin.
    await http.patch(`/locations/${second.body.id}`).set(auth(owner.token)).send({ timezone: 'Europe/London' }).expect(200);
    // Members cannot be given locations of another agency.
    const other = await onboard('eve');
    await http.post(`/agencies/${owner.agencyId}/members`).set(auth(owner.token)).send({
      email: email('mallory'), name: 'M', locationRoles: [{ locationId: other.locationId, role: 'ADMIN' }],
    }).expect(400);
  });

  it('media upload paths are partitioned by agency and location', async () => {
    const a = await onboard('gina');
    const res = await http.post(`/locations/${a.locationId}/media/upload-url`).set(auth(a.token))
      .send({ fileName: '../../etc/passwd logo.png' }).expect(201);
    assert.ok(res.body.path.startsWith(`${a.agencyId}/${a.locationId}/`));
    assert.ok(!res.body.path.slice(`${a.agencyId}/${a.locationId}/`.length).includes('/'));
  });

  it('scoped Prisma client cannot read or write another location', async () => {
    const x = await onboard('erin');
    const y = await onboard('frank');
    const scoped = prisma.forLocation(x.locationId);
    const rows = await scoped.auditLog.findMany({ where: { locationId: y.locationId } });
    assert.equal(rows.length, 0);
    const own = await scoped.auditLog.findMany();
    assert.ok(own.length > 0 && own.every((r) => r.locationId === x.locationId));
    await assert.rejects(
      scoped.auditLog.create({ data: { agencyId: y.agencyId, locationId: y.locationId, action: 'x' } }),
      TenantScopeError,
    );
  });
});
