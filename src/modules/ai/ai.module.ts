import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { OpenaiService } from './providers/openai.service';
// import { AnthropicService } from './providers/anthropic.service';
import { PerplexityService } from './providers/perplexity.service';
import { GrokService } from './providers/grok.service';
import { DeepthinkService } from './providers/deepthink.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [ConfigModule, AuthModule],
  controllers: [AiController],
  providers: [
    AiService,
    OpenaiService,
    // AnthropicService,
    PerplexityService,
    GrokService,
    DeepthinkService,
  ],
  exports: [AiService],
})
export class AiModule {}
