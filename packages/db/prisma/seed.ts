/**
 * Demo data: one agency, two sub-accounts and one user per role.
 * Users are created in Supabase Auth (already confirmed) with the password "password123",
 * so this needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env. Safe to run twice.
 */
import path from 'node:path';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { createPrismaClient } from '../src/client';

config({ path: path.resolve(__dirname, '../../../.env'), quiet: true });
const prisma = createPrismaClient();
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function authUserId(email: string, name: string): Promise<string> {
  const created = await supabase.auth.admin.createUser({
    email, password: 'password123', email_confirm: true, user_metadata: { name },
  });
  if (created.data.user) return created.data.user.id;
  // Already exists: find it.
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const found = data?.users.find((u) => u.email === email);
  if (!found) throw new Error(`Could not create or find ${email}: ${created.error?.message ?? error?.message}`);
  return found.id;
}

async function main() {
  const agency = await prisma.agency.upsert({
    where: { slug: 'demo-agency' },
    update: {},
    create: { name: 'Demo Agency', slug: 'demo-agency' },
  });
  const [downtown, uptown] = await Promise.all(
    ['Downtown Dental', 'Uptown Fitness'].map(async (name) =>
      (await prisma.location.findFirst({ where: { agencyId: agency.id, name } })) ??
      prisma.location.create({ data: { agencyId: agency.id, name, timezone: 'America/New_York' } }),
    ),
  );

  const users = [
    { email: 'owner@demo.test', name: 'Olivia Owner', agencyRole: 'OWNER' as const },
    { email: 'admin@demo.test', name: 'Adam Admin', agencyRole: 'ADMIN' as const },
    { email: 'staff@demo.test', name: 'Sam Staff', agencyRole: 'USER' as const, locationId: downtown.id },
    { email: 'client@demo.test', name: 'Cara Client', locationId: uptown.id },
  ];
  for (const u of users) {
    const id = await authUserId(u.email, u.name);
    await prisma.user.upsert({ where: { id }, update: {}, create: { id, email: u.email, name: u.name } });
    if (u.agencyRole) {
      await prisma.agencyMember.upsert({
        where: { agencyId_userId: { agencyId: agency.id, userId: id } },
        update: { role: u.agencyRole },
        create: { agencyId: agency.id, userId: id, role: u.agencyRole },
      });
    }
    if (u.locationId) {
      await prisma.locationMember.upsert({
        where: { locationId_userId: { locationId: u.locationId, userId: id } },
        update: {},
        create: { locationId: u.locationId, userId: id, role: 'USER' },
      });
    }
  }
  console.log('Seeded: owner@ / admin@ / staff@ / client@demo.test (password: password123)');
}

main().finally(() => prisma.$disconnect());
