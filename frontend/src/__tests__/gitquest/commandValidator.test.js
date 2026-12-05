import { normalizeCommand, validateCommandInput } from "@/utils/gitQuest/commandValidator";

describe("commandValidator", () => {
  test("normalizes whitespace and quotes", () => {
    expect(normalizeCommand("  git   status  ")).toBe("git status");
    expect(normalizeCommand("git commit -m 'Initial commit'")).toBe('git commit -m "Initial commit"');
  });

  test("validates exact commands and accepted aliases", () => {
    const accepted = ["git switch -c feature", "git checkout -b feature"];
    expect(validateCommandInput("git switch -c feature", accepted).valid).toBe(true);
    expect(validateCommandInput("  git   checkout  -b   feature ", accepted).valid).toBe(true);
    expect(validateCommandInput("git branch feature", accepted).valid).toBe(false);
    expect(validateCommandInput("   ", accepted).valid).toBe(false);
  });
});
