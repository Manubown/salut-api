import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SubscribeDto } from './dto/subscribe.dto';
import { WaitlistService } from './waitlist.service';

@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly waitlist: WaitlistService) {}

  @Post()
  subscribe(
    @Body() dto: SubscribeDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.waitlist.subscribe(dto, userAgent);
  }

  @Get('count')
  count() {
    return this.waitlist.count();
  }
}
