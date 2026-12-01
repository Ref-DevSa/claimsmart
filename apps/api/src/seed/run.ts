import mongoose from "mongoose";
import { assertSafeToSeed, seedDatabase } from "./seed";

// `npm run seed`: loads the fictional demo data into the database in MONGODB_URI.
// When MONGODB_URI=memory, `npm run dev` seeds automatically, so this isn't needed.
const uri = process.env.MONGODB_URI;
if (!uri || uri === "memory") {
  console.error(
    "Set MONGODB_URI to a real database to seed it. (With MONGODB_URI=memory, `npm run dev` seeds automatically.)",
  );
  process.exit(1);
}

try {
  assertSafeToSeed(uri, process.argv.slice(2));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  await seedDatabase();
  console.log(`Seeded the "${mongoose.connection.name}" database with fictional demo data.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
