// Pure Git command normalization and validation helpers for GitQuest games.

/**
 * Normalizes a typed Git command for fair comparison:
 * - trims leading/trailing whitespace
 * - collapses multiple spaces outside quoted strings
 * - normalizes single-quoted commit messages to double quotes
 */
export function normalizeCommand(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const tokens = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = regex.exec(trimmed)) !== null) {
    if (match[1] !== undefined) {
      tokens.push(`"${match[1]}"`);
    } else if (match[2] !== undefined) {
      tokens.push(`"${match[2]}"`);
    } else {
      tokens.push(match[3]);
    }
  }
  return tokens.join(" ");
}

/**
 * Validates user input against an array of accepted command patterns.
 * Exact token matches (after normalization) succeed; case-sensitive for flags like -A / -D.
 */
export function validateCommandInput(rawInput, acceptedCommands = []) {
  const normalizedInput = normalizeCommand(rawInput);
  if (!normalizedInput) {
    return { valid: false, normalizedInput: "", matchedCommand: null };
  }

  for (const candidate of acceptedCommands) {
    const normalizedCandidate = normalizeCommand(candidate);
    if (normalizedInput === normalizedCandidate) {
      return { valid: true, normalizedInput, matchedCommand: candidate };
    }
  }

  return { valid: false, normalizedInput, matchedCommand: null };
}
