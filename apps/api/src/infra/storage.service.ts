import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ENV, type Env } from '../config/env.js';

@Injectable()
export class StorageService implements OnModuleDestroy {
  readonly enabled: boolean;
  readonly client: S3Client;
  private readonly buckets: string[];

  constructor(@Inject(ENV) env: Env) {
    this.enabled = env.S3_ENDPOINT !== '';
    this.buckets = [env.S3_BUCKET_RAW, env.S3_BUCKET_MEDIA];
    this.client = new S3Client({
      endpoint: env.S3_ENDPOINT || undefined,
      region: env.S3_REGION,
      forcePathStyle: true,
      credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
    });
  }

  /** Throws unless every bucket exists and our credentials can reach it. */
  async checkBuckets(signal?: AbortSignal): Promise<void> {
    await Promise.all(
      this.buckets.map((Bucket) =>
        this.client.send(new HeadBucketCommand({ Bucket }), { abortSignal: signal }),
      ),
    );
  }

  onModuleDestroy(): void {
    this.client.destroy();
  }
}
