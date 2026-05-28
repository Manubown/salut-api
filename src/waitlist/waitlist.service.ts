import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SubscribeDto } from './dto/subscribe.dto';

export interface SubscribeResult {
  ok: true;
  position: number;
  alreadySubscribed?: boolean;
}

@Injectable()
export class WaitlistService {
  constructor(private readonly prisma: PrismaService) {}

  async subscribe(dto: SubscribeDto, userAgent?: string): Promise<SubscribeResult> {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.waitlistSubscriber.findUnique({
      where: { email },
    });
    if (existing) {
      return { ok: true, position: existing.id, alreadySubscribed: true };
    }

    try {
      const created = await this.prisma.waitlistSubscriber.create({
        data: {
          email,
          ref: dto.ref ?? null,
          locale: dto.locale ?? null,
          userAgent: userAgent ? userAgent.slice(0, 256) : null,
        },
      });
      return { ok: true, position: created.id };
    } catch (e) {
      // Two concurrent sign-ups of the same email race past the findUnique
      // check; the unique constraint rejects the loser (P2002). Re-read and
      // treat it as an existing subscriber.
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        const row = await this.prisma.waitlistSubscriber.findUnique({
          where: { email },
        });
        if (row) {
          return { ok: true, position: row.id, alreadySubscribed: true };
        }
      }
      throw e;
    }
  }

  async count(): Promise<{ ok: true; count: number }> {
    const count = await this.prisma.waitlistSubscriber.count();
    return { ok: true, count };
  }
}
