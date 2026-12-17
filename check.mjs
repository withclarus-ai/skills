// Checks the skills folder before it is copied to github.com/withclarus-ai/skills: every reference file SKILL.md
// names exists and every file in references/ is named somewhere, the frontmatter has name/description/version, the
// marketplace's skill paths exist, and no file holds something shaped like a Clarus key. Run: node skills/check.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const problems = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

const market = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin/marketplace.json"), "utf8"));
for (const plugin of market.plugins) for (const rel of plugin.skills ?? []) {
  const dir = path.join(root, rel);
  const skillFile = path.join(dir, "SKILL.md");
  if (!fs.existsSync(skillFile)) { problems.push(`${rel}: no SKILL.md`); continue; }
  const text = fs.readFileSync(skillFile, "utf8");
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  if (!/^name: [a-z0-9-]+$/m.test(fm)) problems.push(`${rel}/SKILL.md: frontmatter needs name`);
  if (!/^description: .{20,}$/m.test(fm)) problems.push(`${rel}/SKILL.md: frontmatter needs a description`);
  if (!/^ {2}version: \d+\.\d+\.\d+$/m.test(fm)) problems.push(`${rel}/SKILL.md: frontmatter needs metadata.version`);
  if (text.split("\n").length > 500) problems.push(`${rel}/SKILL.md: over 500 lines`);
  const refDir = path.join(dir, "references");
  const refs = fs.existsSync(refDir) ? fs.readdirSync(refDir).filter((f) => f.endsWith(".md")) : [];
  const all = [text, ...refs.map((f) => fs.readFileSync(path.join(refDir, f), "utf8"))].join("\n");
  for (const m of all.matchAll(/`([a-z0-9-]+\.md)`/g)) if (!refs.includes(m[1])) problems.push(`${rel}: names ${m[1]}, which isn't in references/`);
  for (const f of refs) if (!text.includes(`\`${f}\``)) problems.push(`${rel}/SKILL.md: references/${f} is never named`);
}
for (const f of walk(root)) {
  if (/clk_[A-Za-z0-9_-]{49}/.test(fs.readFileSync(f, "utf8"))) problems.push(`${path.relative(root, f)}: holds a Clarus API key`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log("skills: ok");
