import { Controller, Get } from '@nestjs/common';
import { Publico } from './common/roles';

@Controller()
export class AppController {
  @Publico()
  @Get(['health', 'healt', 'api/health'])
  health() {
    return { status: 'ok' };
  }
}
