import { createServer } from 'vite';

async function main() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent'
  });

  try {
    const mod = await vite.ssrLoadModule('/src/ui/uiComponents.test.mjs');
    if (mod.passed !== mod.total) {
      process.exitCode = 1;
    }
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
