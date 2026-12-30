// src/token-pool/download-failure.spec.ts
import { jest } from '@jest/globals';
import { ContractSchema } from '@6529-collections/allowlist-lib/app-types';
import { TokenPoolDownloaderService } from './token-pool-downloader.service';

it.each(['FAST', 'SLOW'])(
  'records one execution failure on the %s path',
  async (path) => {
    const changeStatusToError = jest.fn();
    const error = new Error('ownership calculation failed');
    const execute = jest.fn().mockRejectedValue(error);
    const service = new TokenPoolDownloaderService(
      { updateProgress: jest.fn(), changeStatusToError } as any,
      null,
      {
        execute,
        etherscanService: {
          getContractSchema: async () => ContractSchema.ERC721,
        },
      } as any,
      { getLatestTransferBlockNo: async () => 1 } as any,
      null,
      null,
    );
    jest.spyOn(service as any, 'claimEntity').mockResolvedValue({
      token_pool_id: 'pool',
      block_no: 2,
      contract: 'contract',
    });
    jest
      .spyOn(service as any, 'attemptThroughAlchemy')
      .mockResolvedValue(path === 'FAST');
    jest
      .spyOn(service as any, 'doTransferType')
      .mockResolvedValue({ continue: false });
    const result = service.start({
      config: {
        tokenPoolId: 'pool',
        allowlistId: 'list',
        blockNo: 2,
        contract: 'contract',
        consolidateBlockNo: null,
      },
      state: { runsCount: 1, startingBlocks: [] },
    });
    if (path === 'FAST') await expect(result).rejects.toBe(error);
    else
      await expect(result).resolves.toMatchObject({
        continue: false,
        error: expect.stringContaining(error.message),
      });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(changeStatusToError).toHaveBeenCalledTimes(1);
  },
);
