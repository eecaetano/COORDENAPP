import { randomBytes } from "node:crypto";

for (const name of ["SESSION_SECRET", "GOOGLE_SCRIPT_SECRET"]) {
  console.log(`${name}=${randomBytes(32).toString("base64url")}`);
}
