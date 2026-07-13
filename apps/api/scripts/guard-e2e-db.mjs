const allowDestructiveSetup = process.env.E2E_ALLOW_DESTRUCTIVE_SETUP === '1';
const e2eDatabaseUrl = process.env.E2E_DATABASE_URL;
const isLocalhost = (url) => {
  try {
    const u = new URL(url);
    return ['localhost', '127.0.0.1', '::1'].includes(u.hostname);
  } catch {
    return false;
  }
};
const hasDefaultDbName = (url) => {
  try {
    const u = new URL(url);
    return u.pathname.endsWith('/ice_db') || u.pathname.endsWith('/ice_db?');
  } catch {
    return false;
  }
};

if (!allowDestructiveSetup) {
  console.error(
    'Refusing destructive E2E database setup. Set E2E_ALLOW_DESTRUCTIVE_SETUP=1 only when targeting a disposable test database.',
  );
  process.exit(1);
}

if (!e2eDatabaseUrl) {
  console.error(
    'Refusing destructive E2E database setup. E2E_DATABASE_URL must be set to a dedicated disposable test database URL.',
  );
  process.exit(1);
}

if (process.env.DATABASE_URL && process.env.DATABASE_URL === e2eDatabaseUrl) {
  console.error(
    'Refusing destructive E2E database setup. E2E_DATABASE_URL must not be the same value as DATABASE_URL.',
  );
  process.exit(1);
}

// Safety pattern: reject remote/non-default DB URLs unless explicitly overridden
const isOverridden = process.env.E2E_DATABASE_URL_ALLOW_REMOTE === '1';
if (!isOverridden && !isLocalhost(e2eDatabaseUrl)) {
  console.error(
    'Refusing destructive E2E database setup. E2E_DATABASE_URL must target localhost unless E2E_DATABASE_URL_ALLOW_REMOTE=1.',
  );
  process.exit(1);
}
