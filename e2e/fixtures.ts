import { spawnSync } from "node:child_process";
import path from "node:path";

export function resetE2EDatabase(): void {
  const root = path.resolve(__dirname, "..");
  const python = path.join(root, "backend", ".venv", "Scripts", "python.exe");
  const seed = path.join(root, "e2e", "seed-db.py");
  const result = spawnSync(python, [seed], {
    cwd: path.join(root, "backend"),
    encoding: "utf8",
    env: {
      ...process.env,
      PYTHONPATH: path.join(root, "backend", "src"),
    },
  });
  if (result.status !== 0) {
    throw new Error(`E2E seed failed:\n${result.stdout}\n${result.stderr}`);
  }
}

export async function login(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForLoadState("networkidle");
}
