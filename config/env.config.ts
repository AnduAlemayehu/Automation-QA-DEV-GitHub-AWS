// Load a local .env file when running on a developer laptop.
// In GitHub Actions and Azure DevOps, values are supplied as environment variables.
const dotenv = require("dotenv") as typeof import("dotenv");
dotenv.config();

const ENV_NAME = (process.env.TEST_ENV || "dev").toLowerCase();

function getEnv(name: string): string {
  const value = process.env[name];
  // Ignore unresolved Azure DevOps macro strings such as $(DEV_USERNAME).
  if (!value || value.includes("$(")) {
    return "";
  }
  return value;
}

type EnvConfig = {
  desktopBaseUrl: string;
  mobileBaseUrl: string;
  username: string;
  password: string;
  newpassword: string;
};

type UrlConfig = {
  desktopBaseUrl: string;
  mobileBaseUrl: string;
};

// Keep the environment URLs from the existing project.
// DEV is the selected environment for the new GitHub Actions workflow.
const urls: Record<string, UrlConfig> = {
  dev: {
    desktopBaseUrl: "https://dev-desktop.freedemokit.com/login",
    mobileBaseUrl: "https://dev-mobile.freedemokit.com/login",
  },
  sit: {
    desktopBaseUrl: "https://sit-desktop.freedemokit.com/login",
    mobileBaseUrl: "https://sit-mobile.freedemokit.com/login",
  },
  prod: {
    desktopBaseUrl: "http://D.freedemokit.com/login",
    mobileBaseUrl: "https://m.freedemokit.com/login",
  },
  idp: {
    desktopBaseUrl: "https://d.shivajiexchange.com/",
    mobileBaseUrl: "https://m.shivajiexchange.com/",
  },
};

const selectedUrls = urls[ENV_NAME];

if (!selectedUrls) {
  throw new Error(
    `Unsupported TEST_ENV "${ENV_NAME}". Expected one of: ${Object.keys(urls).join(", ")}`
  );
}

const prefix = ENV_NAME.toUpperCase();

export const ENV: EnvConfig = {
  desktopBaseUrl:
    getEnv(`${prefix}_DESKTOP_BASE_URL`) || selectedUrls.desktopBaseUrl,
  mobileBaseUrl:
    getEnv(`${prefix}_MOBILE_BASE_URL`) || selectedUrls.mobileBaseUrl,
  // Credentials must come from .env locally or protected pipeline secrets.
  // No usernames/passwords are embedded in source code.
  username: getEnv(`${prefix}_USERNAME`),
  password: getEnv(`${prefix}_PASSWORD`),
  newpassword: getEnv(`${prefix}_NEWPASSWORD`),
};

console.log(`🌍 TEST_ENV: ${ENV_NAME}`);
console.log(`👤 Username configured: ${Boolean(ENV.username)}`);
console.log(`🔑 Password configured: ${Boolean(ENV.password)}`);
