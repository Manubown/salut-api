import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { WaitlistModule } from './waitlist/waitlist.module';

@Module({
  imports: [PrismaModule, WaitlistModule],
  controllers: [HealthController],
})
export class AppModule {}
