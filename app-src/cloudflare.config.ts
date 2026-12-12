import { bindings, defineConfig, triggers } from 'cf/config';

export default defineConfig(({ isPreview }) => ({
  accountId: '29efb36ac147c63263a884c7da9ab832',
  worker: {
    name: 'arina-global-sourcing',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-04',
    compatibilityFlags: ['nodejs_compat', 'fetch_redirect_error'],
    workersDev: true,
    triggers: isPreview ? [] : [triggers.scheduled({ schedule: '0 3 * * TUE,FRI' })],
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
      ACCESS_TEAM_DOMAIN: bindings.text('https://arina-technologies.cloudflareaccess.com'),
      ACCESS_AUD: bindings.text('b8c48b6de440d6fcbe6b949e305b01255b5b4c70f7905f1cbccd67a4a504e2e2'),
      ACCESS_ADMIN_EMAILS: bindings.text('shahanul.islam@gmail.com,arinaglobaladmin@gmail.com'),
    },
  },
}));
