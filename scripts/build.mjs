import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
execFileSync("tsc", [], { stdio: "inherit" });
cpSync("public", "dist", { recursive: true });
for (const name of ["golos-text", "unbounded"]) {
  const root = `node_modules/@fontsource-variable/${name}`;
  for (const subset of ["cyrillic", "latin"]) {
    cpSync(`${root}/files/${name}-${subset}-wght-normal.woff2`, `dist/${name}-${subset}.woff2`);
  }
  cpSync(`${root}/LICENSE`, `dist/${name}-LICENSE.txt`);
}
