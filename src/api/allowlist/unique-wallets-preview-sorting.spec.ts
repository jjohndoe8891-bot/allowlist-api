import { jest } from '@jest/globals';
import { AllowlistCreator } from '@6529-collections/allowlist-lib/allowlist/allowlist-creator';
import { AllowlistOperationCode as Op } from '@6529-collections/allowlist-lib/allowlist/allowlist-operation-code';
import { Pool } from '@6529-collections/allowlist-lib/app-types';
import { AllowlistUniqueWalletsCalculationService } from './allowlist-unique-wallets-calculation.service';

const MEMES = '0x33fd426905f149f8376e227d0c9d3340aad17af1';
const LOW = '0x000000000000000000000000000000000000000a';
const HIGH = '0x000000000000000000000000000000000000000b';
const describable = (id: string) => ({ id, name: id, description: id });

// LOW comes first in storage, HIGH ranks first by every sort.
const poolRows = {
  low: [{ token_id: '1', wallet: LOW, amount: 1 }],
  both: [
    { token_id: '1', wallet: LOW, amount: 1 },
    { token_id: '1', wallet: HIGH, amount: 1 },
    { token_id: '2', wallet: HIGH, amount: 1 },
  ],
};

const createPlan = (sort: Op | null) => [
  ...Object.keys(poolRows).map((id) => ({
    code: Op.CREATE_TOKEN_POOL,
    params: {
      ...describable(id),
      contract: MEMES,
      blockNo: 100,
      consolidateBlockNo: null,
    },
  })),
  { code: Op.ADD_PHASE, params: describable('phase') },
  {
    code: Op.ADD_COMPONENT,
    params: { ...describable('component'), phaseId: 'phase' },
  },
  ...Object.keys(poolRows).map((poolId) => ({
    code: Op.ADD_ITEM,
    params: {
      ...describable(`item-${poolId}`),
      componentId: 'component',
      poolId,
      poolType: Pool.TOKEN_POOL,
    },
  })),
  ...(sort
    ? [{ code: sort, params: { itemId: 'item-both', tdhBlockNumber: 100 } }]
    : []),
  {
    code: Op.ITEM_SELECT_FIRST_N_WALLETS,
    params: { itemId: 'item-both', count: 1 },
  },
];

describe('unique wallets preview with sorted items', () => {
  const creator = AllowlistCreator.getInstance({
    etherscanApiKey: 'unused',
    seizeApiPath: 'https://example.test',
    alchemy: {} as any,
    ofacCheckEnabled: false,
    storage: {
      transfersStorage: {} as any,
      tokenPoolStorage: {
        getTokenPoolTokens: async (id: string) =>
          poolRows[id].map((row) => ({
            id: row.token_id,
            owner: row.wallet,
            contract: MEMES,
          })),
      },
    },
    loggerFactory: {
      create: () => ({ debug() {}, info() {}, warn() {}, error() {} }),
    } as any,
  });
  const service = new AllowlistUniqueWalletsCalculationService(
    { getWinnersByComponentIds: async () => [] } as any,
    {
      getTokenPoolsTokens: async (ids: string[]) =>
        ids.flatMap((id) =>
          poolRows[id].map((row) => ({
            ...row,
            token_pool_id: id,
            contract: MEMES,
          })),
        ),
    } as any,
    creator,
  );

  beforeAll(() => {
    jest
      .spyOn((creator as any).seizeApi, 'getUploadsForBlock')
      .mockResolvedValue([
        { wallet: LOW, boosted_memes_tdh: 1 },
        { wallet: HIGH, boosted_memes_tdh: 10 },
      ] as never);
  });

  const compare = async (sort: Op | null) => {
    const plan = createPlan(sort);
    const state = await creator.execute([
      { code: Op.CREATE_ALLOWLIST, params: describable('allowlist') },
      ...plan,
    ]);
    const items = state.phases.phase.components.component.items;
    return {
      run: new Set(
        Object.values(items).flatMap((i) => i.tokens.map((t) => t.owner)),
      ).size,
      preview: await service.getUniqueWalletsCountFromOperations(plan),
    };
  };

  it.each([
    Op.ITEM_SORT_WALLETS_BY_TOTAL_TOKENS_COUNT,
    Op.ITEM_SORT_WALLETS_BY_UNIQUE_TOKENS_COUNT,
    Op.ITEM_SORT_WALLETS_BY_MEMES_TDH,
  ])('selects the same first wallet as a run after %s', async (sort) => {
    expect(await compare(sort)).toEqual({ run: 2, preview: 2 });
  });

  it('selects the same first wallet as a run without a sort', async () => {
    expect(await compare(null)).toEqual({ run: 1, preview: 1 });
  });
});
