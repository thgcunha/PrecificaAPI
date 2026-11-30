import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Publico } from './modules/auth/acesso.guard';

@ApiTags('Saúde da API')
@Controller('health')
export class HealthController {
  @Get()
  @Publico()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
