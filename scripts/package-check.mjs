import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("..", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "slskd-cli-package-"));
const registry = "https://registry.npmjs.org/";

try {
  const packed = await exec(
    "npm",
    ["pack", "--json", "--ignore-scripts", "--pack-destination", temporary],
    { cwd: root, timeout: 30000 },
  );
  const [archive] = JSON.parse(packed.stdout);
  const paths = archive.files.map((file) => file.path);
  for (const required of ["package.json", "README.md", "LICENSE", "dist/cli.js"]) {
    assert.ok(paths.includes(required), `Package is missing ${required}`);
  }
  for (const path of paths) {
    assert.ok(
      ["package.json", "README.md", "LICENSE"].includes(path) ||
        /^dist\/[\w-]+\.(?:js|js\.map|d\.ts)$/.test(path),
      `Unexpected package file: ${path}`,
    );
  }
  const prefix = join(temporary, "installed");
  await exec(
    "npm",
    [
      "install",
      "--global",
      "--prefix",
      prefix,
      "--omit=dev",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--registry",
      registry,
      "--fetch-retries=0",
      "--fetch-timeout=30000",
      join(temporary, archive.filename),
    ],
    { cwd: temporary, timeout: 60000 },
  );
  const installed = join(prefix, "lib", "node_modules", "slskd-cli");
  const manifest = JSON.parse(await readFile(join(installed, "package.json"), "utf8"));
  assert.equal(manifest.version, archive.version);
  assert.equal(manifest.license, "MIT");
  const dependencyNames = await readdir(join(installed, "node_modules"));
  assert.deepEqual(dependencyNames.sort(), [
    "@effect",
    "@redis",
    "@types",
    "effect",
    "redis",
    "smol-toml",
    "undici",
    "undici-types",
    "ws",
  ]);
  assert.deepEqual((await readdir(join(installed, "node_modules", "@effect"))).sort(), [
    "platform-node",
    "platform-node-shared",
  ]);
  assert.deepEqual((await readdir(join(installed, "node_modules", "@redis"))).sort(), [
    "bloom",
    "client",
    "json",
    "search",
    "time-series",
  ]);
  assert.deepEqual((await readdir(join(installed, "node_modules", "@types"))).sort(), [
    "node",
    "ws",
  ]);
  assert.equal(manifest.dependencies["@effect/platform-node"], "4.2.1");
  assert.equal(manifest.dependencies.effect, "4.2.1");
  const platformManifest = JSON.parse(
    await readFile(
      join(installed, "node_modules", "@effect", "platform-node", "package.json"),
      "utf8",
    ),
  );
  assert.equal(platformManifest.version, "4.2.1");
  const effectManifest = JSON.parse(
    await readFile(join(installed, "node_modules", "effect", "package.json"), "utf8"),
  );
  assert.equal(effectManifest.version, "4.2.1");
  assert.deepEqual(effectManifest.dependencies ?? {}, {});
  const executable = join(prefix, "bin", "slskd");
  const env = {
    ...process.env,
    SLSKD_CLI_CONFIG: join(temporary, "missing-config.toml"),
    SLSKD_CLI_API_URL: "",
    SLSKD_CLI_API_KEY: "",
    SLSKD_CLI_TIMEOUT_MS: "5000",
  };
  const help = await exec(executable, ["--help"], { cwd: temporary, env, timeout: 10000 });
  assert.match(help.stdout, /slskd/);
  assert.equal(help.stderr, "");
  const artifactDirectory = process.env.SLSKD_PACKAGE_ARTIFACT_DIR;
  if (artifactDirectory) {
    await mkdir(artifactDirectory, { recursive: true });
    await copyFile(join(temporary, archive.filename), join(artifactDirectory, archive.filename));
  }
  console.log(`Package installation passed: ${archive.name}@${archive.version}`);
  console.log(`Package integrity: ${archive.integrity}`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
