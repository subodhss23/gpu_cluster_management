import { Client } from "pg";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL is not set. No database seed needed.");
    return;
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const org = await client.query(
      `INSERT INTO orgs (name, slug, plan, seats) VALUES ('Meridian Demo', 'meridian-demo', 'team', 5)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    );
    const user = await client.query(
      `INSERT INTO users (email, name) VALUES ('demo@goodput.local', 'Demo Operator')
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    );
    const orgId = org.rows[0].id as string;
    const userId = user.rows[0].id as string;
    await client.query(`INSERT INTO memberships (user_id, org_id, role) VALUES ($1, $2, 'admin') ON CONFLICT DO NOTHING`, [userId, orgId]);
    await client.query(`INSERT INTO entitlements (user_id, plan, status, seats) VALUES ($1, 'pro', 'active', NULL) ON CONFLICT DO NOTHING`, [userId]);
    console.log("seeded demo org + user");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
