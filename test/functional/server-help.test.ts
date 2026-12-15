import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";

test("slskd-server lists its commands without a Docker daemon", () => {
  const help = execFileSync("pnpm", ["slskd-server", "--help"], {
    encoding: "utf8",
    env: { ...process.env, DOCKER_HOST: "unix:///unavailable" },
  });
  expect(help).toContain("pnpm slskd-server");
  for (const command of ["setup", "up", "check", "stop", "down", "logs", "share", "unshare"]) {
    expect(help).toMatch(new RegExp(`^  ${command}\\s`, "m"));
  }
});
