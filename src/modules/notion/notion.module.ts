import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { NotionController } from './notion.controller';
import { NotionService } from './notion.service';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ConfigModule, AiModule, AuthModule],
  controllers: [NotionController],
  providers: [NotionService],
  exports: [NotionService],
})
export class NotionModule {}
