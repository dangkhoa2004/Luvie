/** Input that breaks a rule. Messages are English; the UI translates them (see i18n/common). */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export function requireText(value: string, message: string, max = 120): string {
  const text = value.trim();
  if (!text) throw new ValidationError(message);
  if (text.length > max) throw new ValidationError(`Keep it under ${String(max)} characters.`);
  return text;
}

export function requireAmount(value: number): number {
  if (!Number.isFinite(value) || value <= 0) throw new ValidationError("Enter an amount above 0.");
  if (value > 1e12) throw new ValidationError("That amount is too large.");
  return value;
}

export function newId(): string {
  return crypto.randomUUID();
}
