"use client";

import { createAuthClient } from "better-auth/react";

// Same-origin requests; no secrets or deployment URLs enter the browser bundle.
export const authClient = createAuthClient();
