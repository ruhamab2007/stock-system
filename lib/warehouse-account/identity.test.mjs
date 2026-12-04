import assert from "node:assert/strict";
import test from "node:test";
import { authenticateStaff } from "./identity.ts";

const endpoint = "https://identity.example.test/api/v1/identity/authenticate";
const serviceSecret = "synthetic-identity-secret-for-tests-only-32";

async function withIdentityEnvironment(nodeEnv, run) {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    RONALDO_IDENTITY_API_URL: process.env.RONALDO_IDENTITY_API_URL,
    RONALDO_IDENTITY_API_SECRET: process.env.RONALDO_IDENTITY_API_SECRET,
  };
  process.env.NODE_ENV = nodeEnv;
  process.env.RONALDO_IDENTITY_API_URL = endpoint;
  process.env.RONALDO_IDENTITY_API_SECRET = serviceSecret;
  try {
    await run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("authenticates through the service API and returns identity only", async () => {
  await withIdentityEnvironment("production", async () => {
    const identity = await authenticateStaff(
      "staff.login",
      "staff-password",
      async (url, options) => {
        assert.equal(url, endpoint);
        assert.equal(options.method, "POST");
        assert.equal(options.cache, "no-store");
        assert.equal(options.redirect, "error");
        assert.equal(options.headers.Authorization, `Bearer ${serviceSecret}`);
        assert.deepEqual(JSON.parse(options.body), {
          username: "staff.login",
          password: "staff-password",
        });
        assert.ok(options.signal instanceof AbortSignal);
        return Response.json({
          provider: "central",
          identity: {
            staffId: "12345",
            displayName: "Staff Name",
            departmentId: "D-01",
            departmentName: "Department",
          },
        });
      },
    );

    assert.deepEqual(identity, {
      staffId: "12345",
      displayName: "Staff Name",
      departmentId: "D-01",
    });
  });
});

test("treats a 401 response as invalid credentials", async () => {
  await withIdentityEnvironment("production", async () => {
    const identity = await authenticateStaff(
      "staff.login",
      "bad-password",
      async () => new Response(null, { status: 401 }),
    );

    assert.equal(identity, null);
  });
});

test("accepts fake provider only outside production", async () => {
  const fakeResponse = async () =>
    Response.json({
      provider: "fake",
      identity: {
        staffId: "12345",
        displayName: "Test Staff",
        departmentId: "D-01",
      },
    });

  await withIdentityEnvironment("test", async () => {
    assert.deepEqual(
      await authenticateStaff("staff.login", "password", fakeResponse),
      {
        staffId: "12345",
        displayName: "Test Staff",
        departmentId: "D-01",
      },
    );
  });

  await withIdentityEnvironment("production", async () => {
    await assert.rejects(
      authenticateStaff("staff.login", "password", fakeResponse),
      /Identity service returned an invalid response/,
    );
  });
});

test("rejects malformed or unavailable identity responses", async () => {
  await withIdentityEnvironment("production", async () => {
    await assert.rejects(
      authenticateStaff(
        "staff.login",
        "password",
        async () => Response.json({ provider: "central", identity: {} }),
      ),
      /Identity service returned an invalid response/,
    );

    await assert.rejects(
      authenticateStaff(
        "staff.login",
        "password",
        async () => new Response(null, { status: 503 }),
      ),
    );

    await assert.rejects(
      authenticateStaff("staff.login", "password", async () => {
        throw new Error("network details must not be surfaced");
      }),
    );
  });
});

test("requires a configured secret and HTTPS outside loopback development", async () => {
  for (const nodeEnv of ["production", "staging"]) {
    await withIdentityEnvironment(nodeEnv, async () => {
      process.env.RONALDO_IDENTITY_API_URL =
        "http://127.0.0.1:3000/api/v1/identity/authenticate";
      await assert.rejects(
        authenticateStaff("staff.login", "password", async () => {
          throw new Error("fetch must not run");
        }),
        /Identity service configuration is invalid/,
      );
    });
  }

  await withIdentityEnvironment("production", async () => {
    process.env.RONALDO_IDENTITY_API_URL = "http://identity.example.test/authenticate";
    await assert.rejects(
      authenticateStaff("staff.login", "password", async () => {
        throw new Error("fetch must not run");
      }),
      /Identity service configuration is invalid/,
    );

    process.env.RONALDO_IDENTITY_API_URL = endpoint;
    process.env.RONALDO_IDENTITY_API_SECRET = "too-short";
    await assert.rejects(
      authenticateStaff("staff.login", "password", async () => {
        throw new Error("fetch must not run");
      }),
      /Identity service configuration is incomplete/,
    );
  });

  await withIdentityEnvironment("development", async () => {
    process.env.RONALDO_IDENTITY_API_URL =
      "http://127.0.0.1:3000/api/v1/identity/authenticate";
    const identity = await authenticateStaff(
      "staff.login",
      "password",
      async () =>
        Response.json({
          provider: "central",
          identity: {
            staffId: "12345",
            displayName: "Staff Name",
            departmentId: "D-01",
          },
        }),
    );

    assert.equal(identity?.staffId, "12345");
  });
});
