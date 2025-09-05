import { 
  Controller, 
  Post, 
  Body, 
  UseGuards, 
  Request, 
  Res, 
  Get, 
  Query,
  BadRequestException 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';

import { AiService } from './ai.service';
import { ChatCompletionDto, ChatResponseDto, EmbeddingDto, EmbeddingResponseDto, AIProvider } from '../../common/dto/ai.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BaseResponseDto } from '../../common/dto/base.dto';

@ApiTags('AI')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @ApiOperation({ summary: 'Create chat completion with any AI provider' })
  @ApiResponse({ status: 200, description: 'Chat completion successful', type: ChatResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createChatCompletion(
    @Body() chatDto: ChatCompletionDto,
    @Request() req,
  ): Promise<ChatResponseDto> {
    return this.aiService.createChatCompletion(chatDto, req.user.sub);
  }

  @Post('chat/stream')
  @ApiOperation({ summary: 'Create streaming chat completion' })
  @ApiResponse({ status: 200, description: 'Streaming chat completion started' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createStreamingChatCompletion(
    @Body() chatDto: ChatCompletionDto,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const stream = await this.aiService.createStreamingChatCompletion(chatDto, req.user.sub);
      
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

      const reader = stream.getReader();
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          res.write(chunk);
        }
      } finally {
        reader.releaseLock();
        res.end();
      }
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }

  @Post('embedding')
  @ApiOperation({ summary: 'Create text embedding' })
  @ApiResponse({ status: 200, description: 'Embedding created successfully', type: EmbeddingResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createEmbedding(
    @Body() embeddingDto: EmbeddingDto,
    @Request() req,
  ): Promise<EmbeddingResponseDto> {
    return this.aiService.createEmbedding(embeddingDto, req.user.sub);
  }

  @Get('providers')
  @ApiOperation({ summary: 'Get available AI providers' })
  @ApiResponse({ status: 200, description: 'Providers retrieved successfully' })
  async getProviders(): Promise<BaseResponseDto> {
    const providers = this.aiService.getAvailableProviders();
    return {
      success: true,
      message: 'Providers retrieved successfully',
      data: providers,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('models')
  @ApiOperation({ summary: 'Get available models for a provider' })
  @ApiQuery({ name: 'provider', enum: AIProvider, description: 'AI provider' })
  @ApiResponse({ status: 200, description: 'Models retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async getModels(@Query('provider') provider: AIProvider): Promise<BaseResponseDto> {
    if (!provider) {
      throw new BadRequestException('Provider parameter is required');
    }

    const models = this.aiService.getAvailableModels(provider);
    return {
      success: true,
      message: 'Models retrieved successfully',
      data: { provider, models },
      timestamp: new Date().toISOString(),
    };
  }
}
