import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { MongoClient } from "mongodb";

const rawMongoUri = process.env.MONGODB_URI?.trim() || "";
const mongoUri =
  rawMongoUri.startsWith("mongodb://") ||
    rawMongoUri.startsWith("mongodb+srv://")
    ? rawMongoUri
    : "mongodb://127.0.0.1:27017/bodlo";

const globalForMongo = globalThis as unknown as {
  _bodloMongoClient?: MongoClient;
};

const client = globalForMongo._bodloMongoClient ?? new MongoClient(mongoUri);

if (process.env.NODE_ENV !== "production") {
  globalForMongo._bodloMongoClient = client;
}

const db = client.db();

const baseURL =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "http://localhost:3000";

const trustedOrigins = [
  baseURL,
  process.env.NEXT_PUBLIC_APP_URL || "",
  "http://localhost:3000",
].filter(Boolean);

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
    usePlural: true,
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: {
    google: {
      clientId: (process.env.GOOGLE_CLIENT_ID as string) || "",
      clientSecret: (process.env.GOOGLE_CLIENT_SECRET as string) || "",
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
      sellerStatus: {
        type: "string",
        required: false,
        defaultValue: "none",
        input: false,
      },
      isBanned: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      accountType: {
        type: "string",
        required: false,
        defaultValue: "buy",
        input: true,
      },
      profileImage: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      address: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      location: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      businessName: {
        type: "string",
        required: false,
        defaultValue: "",
      },
      businessDescription: {
        type: "string",
        required: false,
        defaultValue: "",
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const password = String(ctx.body?.password ?? "");
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        if (password.length < 6 || !hasUpper || !hasLower) {
          throw new APIError("BAD_REQUEST", {
            message:
              "Password must be at least 6 characters and include both uppercase and lowercase letters.",
          });
        }
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const wantsToSell =
            (user as Record<string, unknown>).accountType === "sell";
          return {
            data: {
              ...user,
              role: wantsToSell ? "seller" : "user",
              sellerStatus: wantsToSell ? "pending" : "none",
              isBanned: false,
              profileImage:
                (user as Record<string, unknown>).profileImage ||
                user.image ||
                "",
            },
          };
        },
      },
    },
  },
  plugins: [
    jwt({
      jwks: {
        keyPairConfig: {
          alg: "EdDSA",
          crv: "Ed25519",
        },
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;