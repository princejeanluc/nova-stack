import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.$use(async (params, next) => {
      // Soft-delete middleware: filter out deleted users
      if (params.model === 'User') {
        if (params.action === 'findFirst' || params.action === 'findMany') {
          params.args.where = { ...params.args.where, deletedAt: null };
        }
        if (params.action === 'findUnique') {
          params.action = 'findFirst';
          params.args.where = { ...params.args.where, deletedAt: null };
        }
      }
      return next(params);
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
