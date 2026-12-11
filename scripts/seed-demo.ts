// Load the same local environment before importing services that open the database.
import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
async function main() {
  const { seedDemo } = await import("./demo-data");
  const { getDb } = await import("../src/lib/db");
  try {
    const result = seedDemo(process.env.DEMO_PASSWORD ?? "");
    console.log(
      JSON.stringify(
        { created: result.created, counts: result.counts, accounts: result.accounts },
        null,
        2,
      ),
    );
  } finally {
    getDb().close();
  }
}
main().catch(() => {
  console.error(
    "Não foi possível cadastrar os dados de teste. Confira DEMO_PASSWORD e possíveis e-mails já existentes; nenhuma conta existente é alterada.",
  );
  process.exitCode = 1;
});
