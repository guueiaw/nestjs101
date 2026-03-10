import { Controller, Get, Version } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('example')
  @Version('1')
  getHelloV1(): string {
    return this.appService.getHello();
  }
}
