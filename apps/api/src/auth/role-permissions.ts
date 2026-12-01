export const demoRoles = [
  { code: 'manager', name: 'Society Manager' },
  { code: 'owner', name: 'Owner' },
  { code: 'tenant', name: 'Tenant' },
  { code: 'security_guard', name: 'Security Guard' },
  { code: 'treasurer', name: 'Treasurer' },
  { code: 'maintenance_manager', name: 'Maintenance Manager' },
] as const;

export const demoRolePermissions: Record<(typeof demoRoles)[number]['code'], readonly string[]> = {
  manager: [
    'people.manage',
    'society.read', 'society.structure.manage', 'household.read', 'household.member.add',
    'announcement.read', 'announcement.create', 'complaint.submit', 'complaint.read',
    'complaint.manage', 'work_order.read', 'work_order.manage', 'finance.summary.read',
    'finance.ledger.read', 'finance.ledger.manage', 'finance.visibility.manage', 'visitor.pass.manage', 'visitor.pass.manage.own', 'visitor.validate', 'amenity.read',
    'amenity.manage', 'amenity.book', 'audit.read',
  ],
  owner: [
    'society.read', 'household.read', 'household.member.add', 'announcement.read',
    'complaint.submit', 'complaint.read', 'work_order.read', 'finance.summary.read',
    'finance.ledger.read.own', 'visitor.pass.manage.own', 'amenity.read', 'amenity.book',
  ],
  tenant: [
    'society.read', 'household.read', 'household.member.add', 'announcement.read',
    'complaint.submit', 'complaint.read', 'work_order.read', 'finance.summary.read',
    'visitor.pass.manage.own', 'amenity.read', 'amenity.book',
  ],
  security_guard: ['society.read', 'announcement.read', 'visitor.validate', 'visitor.contact.read'],
  treasurer: ['society.read', 'announcement.read', 'finance.summary.read', 'finance.ledger.read', 'finance.ledger.manage', 'audit.read'],
  maintenance_manager: [
    'society.read', 'announcement.read', 'complaint.read', 'complaint.read.assigned', 'work_order.read',
    'complaint.manage.assigned', 'work_order.manage', 'amenity.read',
  ],
};

export const demoSocieties = [
  { slug: 'lakeview-residency', name: 'Lakeview Residency' },
  { slug: 'cedar-gardens', name: 'Cedar Gardens' },
] as const;
