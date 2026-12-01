// Small reusable validators for Mongoose schemas.

/** Money is stored as whole cents (plan, CLAUDE.md): no fractions, never negative. */
export const wholeCents = {
  validator: (value: number) => Number.isInteger(value) && value >= 0,
  message: "must be a whole number of cents, zero or more",
};

/** Like wholeCents, but must be more than R0. */
export const positiveCents = {
  validator: (value: number) => Number.isInteger(value) && value > 0,
  message: "must be a whole number of cents above zero",
};

export const values = <T extends Record<string, string>>(e: T) => Object.values(e) as T[keyof T][];
