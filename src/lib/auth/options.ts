// Shared by the production auth instance and the auth lifecycle tests.
export const authOptions = {
  appName: "QuantSignal",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: false },
  },
  advanced: { database: { generateId: "uuid" as const } },
  rateLimit: { enabled: true },
};
