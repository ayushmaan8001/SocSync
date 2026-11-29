import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { hashPassword } from '../auth/password-hasher.js';
import { demoRolePermissions, demoRoles, demoSocieties } from '../auth/role-permissions.js';
import {
  membershipRoleAssignments,
  platformMetadata,
  rolePermissions,
  societies,
  societyMemberships,
  societyRoles,
  floors,
  towers,
  unitOccupancies,
  units,
  users,
} from './schema/index.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The local development seed command cannot run in production.');
}

const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD;
if (!demoPassword || demoPassword === 'replace-with-a-local-demo-password' || demoPassword.length < 12) {
  throw new Error('Set a private DEMO_ACCOUNT_PASSWORD of at least 12 characters in the local .env file before seeding.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgresql://socsync:socsync_local_only@127.0.0.1:5433/socsync_dev',
  connectionTimeoutMillis: 3000,
});
const db = drizzle(pool);

try {
  await db.transaction(async (tx) => {
    await tx.insert(platformMetadata).values({
      key: 'local-development',
      value: { purpose: 'synthetic local development metadata', seedVersion: 3 },
    }).onConflictDoUpdate({
      target: platformMetadata.key,
      set: { value: { purpose: 'synthetic local development metadata', seedVersion: 3 }, updatedAt: new Date() },
    });

    const passwordHash = await hashPassword(demoPassword);
    for (const societyInput of demoSocieties) {
      const [society] = await tx.insert(societies).values(societyInput)
        .onConflictDoUpdate({ target: societies.slug, set: { name: societyInput.name, status: 'active' } })
        .returning({ id: societies.id });
      if (!society) throw new Error(`Unable to seed society ${societyInput.slug}`);

      const roleByCode = new Map<string, string>();
      const membershipByRole = new Map<string, string>();
      for (const roleInput of demoRoles) {
        const [role] = await tx.insert(societyRoles).values({ societyId: society.id, ...roleInput })
          .onConflictDoUpdate({
            target: [societyRoles.societyId, societyRoles.code],
            set: { name: roleInput.name, isSystemRole: true },
          })
          .returning({ id: societyRoles.id });
        if (!role) throw new Error(`Unable to seed ${roleInput.code} role`);
        roleByCode.set(roleInput.code, role.id);

        await tx.insert(rolePermissions).values(demoRolePermissions[roleInput.code].map((permissionCode) => ({
          societyId: society.id,
          roleId: role.id,
          permissionCode,
        }))).onConflictDoNothing();
      }

      for (const roleInput of demoRoles) {
        const email = `${roleInput.code.replaceAll('_', '.')}@${societyInput.slug}.demo.socsync.local`;
        const [user] = await tx.insert(users).values({
          email,
          passwordHash,
          displayName: `${roleInput.name} Demo (${societyInput.name})`,
          phoneNumber: `+91-00000-0000${demoRoles.indexOf(roleInput)}`,
          status: 'active',
        }).onConflictDoUpdate({
          target: users.email,
          set: { passwordHash, displayName: `${roleInput.name} Demo (${societyInput.name})`, phoneNumber: `+91-00000-0000${demoRoles.indexOf(roleInput)}`, status: 'active' },
        }).returning({ id: users.id });
        if (!user) throw new Error(`Unable to seed demo account ${email}`);

        const [membership] = await tx.insert(societyMemberships).values({
          societyId: society.id,
          userId: user.id,
          status: 'active',
          memberType: roleInput.code,
        }).onConflictDoUpdate({
          target: [societyMemberships.societyId, societyMemberships.userId],
          set: { status: 'active', memberType: roleInput.code },
        }).returning({ id: societyMemberships.id });
        if (!membership) throw new Error(`Unable to seed membership for ${email}`);
        membershipByRole.set(roleInput.code, membership.id);

        const roleId = roleByCode.get(roleInput.code);
        if (!roleId) throw new Error(`Unable to resolve role ${roleInput.code}`);
        await tx.insert(membershipRoleAssignments).values({
          societyId: society.id,
          membershipId: membership.id,
          roleId,
          status: 'active',
          scopeType: 'society',
        }).onConflictDoUpdate({
          target: [membershipRoleAssignments.societyId, membershipRoleAssignments.membershipId, membershipRoleAssignments.roleId],
          set: { status: 'active' },
        });
      }

      const [tower] = await tx.insert(towers).values({
        societyId: society.id,
        name: 'Tower A',
        code: 'A',
      }).onConflictDoUpdate({
        target: [towers.societyId, towers.code],
        set: { name: 'Tower A' },
      }).returning({ id: towers.id });
      if (!tower) throw new Error(`Unable to seed tower for ${societyInput.slug}`);

      const floorIds = new Map<string, string>();
      for (const label of ['1', '2']) {
        const [floor] = await tx.insert(floors).values({ societyId: society.id, towerId: tower.id, label, sortOrder: Number(label) })
          .onConflictDoUpdate({
            target: [floors.societyId, floors.towerId, floors.label],
            set: { sortOrder: Number(label) },
          }).returning({ id: floors.id });
        if (!floor) throw new Error(`Unable to seed floor ${label}`);
        floorIds.set(label, floor.id);
      }

      for (const unitInput of [
        { number: 'A-101', floor: '1', memberType: 'owner' },
        { number: 'A-201', floor: '2', memberType: 'tenant' },
      ]) {
        const floorId = floorIds.get(unitInput.floor);
        const membershipId = membershipByRole.get(unitInput.memberType);
        if (!floorId || !membershipId) throw new Error(`Unable to resolve synthetic occupancy ${unitInput.number}`);
        const [unit] = await tx.insert(units).values({
          societyId: society.id,
          towerId: tower.id,
          floorId,
          unitNumber: unitInput.number,
        }).onConflictDoUpdate({
          target: [units.societyId, units.towerId, units.unitNumber],
          set: { floorId },
        }).returning({ id: units.id });
        if (!unit) throw new Error(`Unable to seed unit ${unitInput.number}`);

        await tx.insert(unitOccupancies).values({
          societyId: society.id,
          unitId: unit.id,
          membershipId,
          relationship: unitInput.memberType,
          status: 'active',
        }).onConflictDoUpdate({
          target: [unitOccupancies.societyId, unitOccupancies.unitId, unitOccupancies.membershipId],
          set: { relationship: unitInput.memberType, status: 'active' },
        });
      }
    }
  });
  process.stdout.write('Seeded synthetic accounts and role grants for two societies. Set DEMO_ACCOUNT_PASSWORD locally to sign in.\n');
} finally {
  await pool.end();
}
