import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '29efb36ac147c63263a884c7da9ab832',
  worker: {
    name: 'arina-global-sourcing',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-04',
    compatibilityFlags: ['nodejs_compat'],
    workersDev: true,
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: {
        enabled: true,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        persist: true,
      },
    },
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      ARINA_KV: bindings.kv({ id: 'a40681f95c234332b609d1ab1b5b0e1c' }),
      NODE_ENV: bindings.text('production'),
    },
  },
});
