import test from 'node:test';
import assert from 'node:assert/strict';
class FakeStorage {
  #map = new Map();
  get length() {return this.#map.size;}
  key(i) {return [...this.#map.keys()][i] ?? null;}
  getItem(k) {return this.#map.get(k) ?? null;}
  setItem(k,v) {this.#map.set(k,String(v));}
  removeItem(k) {this.#map.delete(k);}
}
test('failed style writes remain pending across refresh and retry without overwriting other modules', async () => {
  const previousFetch=globalThis.fetch;
  const previousStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const localStorage = new FakeStorage();
  Object.defineProperty(globalThis,'localStorage',{value:localStorage,configurable:true});
  globalThis.Storage=FakeStorage;
  globalThis.window={localStorage,setTimeout,clearTimeout,addEventListener(){},removeEventListener(){}};
  const styles='arina_styles_v2', other='arina_orders_v2';
  const records={[styles]:'old styles',[other]:'cloud orders'};
  let reject=true;
  let writes=[];
  globalThis.fetch=async (_url,opts={})=>{
    if(opts.method==='PUT'){
      const change=JSON.parse(opts.body).records;
      writes.push(change);
      if(reject) return new Response('{}',{status:503});
      Object.assign(records,change);
      return Response.json({ok:true,updatedAt:'2026-12-30T14:00:00Z',keyCount:2});
    }
    return Response.json({records,updatedAt:'2026-12-30T13:00:00Z'});
  };
  let stop;
  try {
    const {workspaceSyncService}=await import('../src/services/workspaceSyncService.ts?initial');
    stop=workspaceSyncService.installAutoSync();
    await workspaceSyncService.hydrateFromServer();
    localStorage.setItem(styles,'new styles');
    assert.equal(await workspaceSyncService.flushPending(),false);
    assert.equal(localStorage.getItem(styles),'new styles');
    assert.ok(localStorage.getItem('ags-workspace-pending-v1').includes(styles));
    assert.ok(writes.every(change=>!(other in change)));
    stop();
    const {workspaceSyncService:reopened}=await import('../src/services/workspaceSyncService.ts?reopen');
    stop=reopened.installAutoSync();
    reject=false;
    // Cloud has an older style list but a newer workspace timestamp.
    localStorage.setItem('arina_sync_last_at','2026-12-29T00:00:00Z');
    await reopened.hydrateFromServer();
    assert.equal(localStorage.getItem(styles),'new styles');
    assert.equal(records[styles],'new styles');
    assert.equal(records[other],'cloud orders');
    assert.equal(localStorage.getItem('ags-workspace-pending-v1'),'[]');
  } finally {
    stop?.();
    globalThis.fetch=previousFetch;
    if(previousStorage) Object.defineProperty(globalThis,'localStorage',previousStorage);
    else delete globalThis.localStorage;
    delete globalThis.window;
    delete globalThis.Storage;
  }
});
