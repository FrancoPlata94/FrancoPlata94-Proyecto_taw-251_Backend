import { Controller, Get, NotFoundException } from '@nestjs/common';
import { Publico } from './common/roles';
import { hostname } from 'os';

@Controller()
export class AppController {
  @Publico()
  @Get(['health', 'healt', 'api/health'])
  health() {
    return { status: 'ok' ,pod: hostname()};
  }
  @Get("crash")
  crash(){
    if (process.env.DEMO !=="true"){
      throw new NotFoundException();
    }
    setTimeout(()=> process.exit(1),1000);
    return { mensaje:`Apagando ${hostname()}`}
  }
}
