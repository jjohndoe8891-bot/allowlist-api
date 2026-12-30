import { jest } from '@jest/globals';
import { AllowlistCreator } from '@6529-collections/allowlist-lib/allowlist/allowlist-creator';
import { AllowlistOperationCode } from '@6529-collections/allowlist-lib/allowlist/allowlist-operation-code';
import { AllowlistOperationService } from './allowlist-operation.service';

describe('adding an operation', () => {
  // The library's own validation. Nothing is run or downloaded.
  const creator = AllowlistCreator.getInstance({
    seizeApiPath: '',
    seizeApiKey: '',
    etherscanApiKey: 'unused',
    alchemy: {} as any,
    storage: { transfersStorage: {} as any, tokenPoolStorage: {} as any },
  });

  async function addPhase(id: string) {
    const save = jest.fn(async (entity: any) => entity);
    const nothing = jest.fn(async () => undefined);
    const service = new AllowlistOperationService(
      { findById: async () => ({ id: 'list' }) } as any,
      {
        save,
        getLatestOrderForAllowlist: async () => 0,
        incOrdersForAllowlistSinceOrder: nothing,
        getAllRanForAllowlistSinceOrder: async () => [],
        getAllowlistOperationsByCode: async () => [],
      } as any,
      creator,
      {} as any,
      {
        getConnection: async () => ({
          beginTransaction: nothing,
          commit: nothing,
          rollback: nothing,
          end: nothing,
        }),
      } as any,
    );
    const error = await service
      .addBatch([
        {
          allowlistId: 'list',
          code: AllowlistOperationCode.ADD_PHASE,
          params: { id, name: 'Phase', description: 'First phase' },
        },
      ])
      .then(
        () => null,
        (e: Error) => e.message,
      );
    return { error, saved: save.mock.calls.length };
  }

  it('control: saves a phase with id phase-1', async () => {
    expect(await addPhase('phase-1')).toEqual({ error: null, saved: 1 });
  });
  it('does not save a phase with id "Phase 1"', async () => {
    expect(await addPhase('Phase 1')).toMatchObject({ saved: 0 });
  });
});
