import { HttpService } from '@nestjs/axios';
import { AlchemyApiClient } from '../../alchemy-api/alchemy-api.client';
import { AlchemyApiService } from '../../alchemy-api/alchemy-api.service';
import { AlchemyConfig } from '../../alchemy-api/alchemy.config';
import { UpstreamProviderError } from '../../common/upstream-provider.error';
import { TransposeApiService } from '../../transpose-api/transpose-api.service';
import { OtherService } from './other.service';

// Fake Alchemy serves token IDs 1..size in pages of the requested size.
const createService = (size: number) => {
  const http = {
    axiosRef: {
      get: async (_: string, { params }) => {
        const after = Number(params.startToken ?? 0);
        const last = Math.min(after + params.limit, size);
        const nfts = Array.from({ length: last - after }, (_, i) => ({
          tokenId: String(after + i + 1),
        }));
        const pageKey = last < size ? String(last) : undefined;
        return { data: { nfts, pageKey } };
      },
    },
  } as unknown as HttpService;
  const transpose = {
    getContractTokenIds: async () => {
      throw new UpstreamProviderError('Transpose', 'unavailable', 503);
    },
  } as unknown as TransposeApiService;
  return new OtherService(
    new AlchemyApiService(
      new AlchemyApiClient(
        new AlchemyConfig({ key: 'test-key' }),
        http,
        {} as any,
      ),
    ),
    transpose,
    {} as any,
    {} as any,
  );
};

describe('contract token IDs from the Alchemy fallback', () => {
  it.each([10_000, 10_001])('returns all of %i tokens', async (size) => {
    await expect(
      createService(size).getContractTokenIdsAsString(
        '0x1111111111111111111111111111111111111111',
      ),
    ).resolves.toEqual({ tokenIds: `1-${size}` });
  });
});
