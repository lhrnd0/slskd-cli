import { readFileSync } from "node:fs";
import { load } from "js-yaml";

const path = `${process.env.SLSKD_SERVER_DIR}/slskd.yml`;
let soulseek;
try {
  soulseek = load(readFileSync(path, "utf8"))?.soulseek;
} catch {
  console.error(`Cannot read Soulseek settings from ${path}.`);
  process.exit(1);
}

const { address, port, username, password } = soulseek ?? {};
if (
  typeof address !== "string" ||
  !/^[a-z0-9.:[\]-]+$/i.test(address) ||
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535 ||
  typeof username !== "string" ||
  !username.trim() ||
  typeof password !== "string" ||
  !password.trim()
) {
  console.error(`Set a Soulseek address, port, username, and password in ${path}.`);
  process.exit(1);
}
console.log(JSON.stringify({ address, port, username }));
