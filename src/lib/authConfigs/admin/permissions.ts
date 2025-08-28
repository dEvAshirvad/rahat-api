import { createAccessControl } from 'better-auth/plugins/access';
import { defaultStatements, adminAc } from 'better-auth/plugins/admin/access';

const projectStatements = {};

const statement = {
  ...defaultStatements,
  ...projectStatements,
} as const;

const ac = createAccessControl(statement);

// Admin role: Full access to all resources
const admin = ac.newRole({
  ...adminAc.statements,
  ...projectStatements,
});

export { ac, admin };
