import bcrypt from "bcrypt";
import fs from "fs";
import path from "path";
import { db } from "@workspace/db";
import { usersTable, stampsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function seedAdmin() {
  try {
    const phone = "07819090033";
    const password = "Taha@1999";

    const [existing] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));
    if (!existing) {
      const passwordHash = await bcrypt.hash(password, 12);
      await db.insert(usersTable).values({ phone, passwordHash });
      console.log("✅ Admin user created:", phone);
    }
  } catch (err) {
    console.error("Error seeding admin:", err);
  }
}

export async function seedStamp() {
  try {
    const stampSrc = path.resolve(process.cwd(), "uploads", "stamp-official.png");
    if (!fs.existsSync(stampSrc)) {
      console.warn("⚠️ stamp-official.png not found in uploads, skipping stamp seed");
      return;
    }

    // Read the PNG file and encode as Base64 data URL so the stamp is
    // self-contained in the DB — no file-system path, no proxy dependency,
    // works in print/PDF/deployed environments.
    const buffer = fs.readFileSync(stampSrc);
    const imageUrl = `data:image/png;base64,${buffer.toString("base64")}`;

    const [existing] = await db.select().from(stampsTable).limit(1);

    if (!existing) {
      await db.insert(stampsTable).values({ name: "ختم مكتب اليقظة", imageUrl, version: 1 });
      console.log("✅ Company stamp seeded");
    } else if (!existing.imageUrl.startsWith("data:")) {
      // Upgrade old server-path URL to embedded Base64
      await db.update(stampsTable)
        .set({ imageUrl, version: existing.version + 1, updatedAt: new Date() })
        .where(eq(stampsTable.id, existing.id));
      console.log("✅ Company stamp upgraded to Base64");
    }
  } catch (err) {
    console.error("Error seeding stamp:", err);
  }
}
