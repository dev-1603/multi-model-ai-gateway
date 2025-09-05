import { Injectable, BadRequestException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

import { OpenaiService } from './providers/openai.service';
import { AnthropicService } from './providers/anthropic.service';
import { PerplexityService } from './providers/perplexity.service';
import { GrokService } from './providers/grok.service';
import { DeepthinkService } from './providers/deepthink.service';

import { ChatCompletionDto, ChatResponseDto, EmbeddingDto, EmbeddingResponseDto, AIProvider } from '../../common/dto/ai.dto';

@Injectable()
export class AiService {
  constructor(
    private openaiService: OpenaiService,
    // private anthropicService: AnthropicService,
    private perplexityService: PerplexityService,
    private grokService: GrokService,
    private deepthinkService: DeepthinkService,
    private authService: AuthService,
  ) {}

  async createChatCompletion(
    chatDto: ChatCompletionDto,
    userId: string,
  ): Promise<ChatResponseDto> {
    // Get user's API key for the provider if available
    const userApiKey = await this.authService.getApiKey(userId, chatDto.provider);
    const apiKey = chatDto.userApiKey || userApiKey;

    switch (chatDto.provider) {
      case AIProvider.OPENAI:
        return this.openaiService.createChatCompletion(chatDto, apiKey);
      
      // case AIProvider.ANTHROPIC:
      //   return this.anthropicService.createChatCompletion(chatDto, apiKey);
      
      case AIProvider.PERPLEXITY:
        return this.perplexityService.createChatCompletion(chatDto, apiKey);
      
      case AIProvider.GROK:
        return this.grokService.createChatCompletion(chatDto, apiKey);
      
      case AIProvider.DEEPTHINK:
        return this.deepthinkService.createChatCompletion(chatDto, apiKey);
      
      default:
        throw new BadRequestException(`Unsupported AI provider: ${chatDto.provider}`);
    }
  }

  async createEmbedding(
    embeddingDto: EmbeddingDto,
    userId: string,
  ): Promise<EmbeddingResponseDto> {
    // Get user's API key for the provider if available
    const userApiKey = await this.authService.getApiKey(userId, embeddingDto.provider);
    const apiKey = embeddingDto.userApiKey || userApiKey;

    switch (embeddingDto.provider) {
      case AIProvider.OPENAI:
        return this.openaiService.createEmbedding(embeddingDto, apiKey);
      
      default:
        throw new BadRequestException(`Embedding not supported for provider: ${embeddingDto.provider}`);
    }
  }

  async createStreamingChatCompletion(
    chatDto: ChatCompletionDto,
    userId: string,
  ): Promise<ReadableStream> {
    // Get user's API key for the provider if available
    const userApiKey = await this.authService.getApiKey(userId, chatDto.provider);
    const apiKey = chatDto.userApiKey || userApiKey;

    switch (chatDto.provider) {
      case AIProvider.OPENAI:
        return this.openaiService.createStreamingChatCompletion(chatDto, apiKey);
      
      // case AIProvider.ANTHROPIC:
      //   return this.anthropicService.createStreamingChatCompletion(chatDto, apiKey);
      
      case AIProvider.PERPLEXITY:
        return this.perplexityService.createStreamingChatCompletion(chatDto, apiKey);
      
      case AIProvider.GROK:
        return this.grokService.createStreamingChatCompletion(chatDto, apiKey);
      
      case AIProvider.DEEPTHINK:
        return this.deepthinkService.createStreamingChatCompletion(chatDto, apiKey);
      
      default:
        throw new BadRequestException(`Streaming not supported for provider: ${chatDto.provider}`);
    }
  }

  getAvailableProviders(): AIProvider[] {
    return Object.values(AIProvider);
  }

  getAvailableModels(provider: AIProvider): string[] {
    switch (provider) {
      case AIProvider.OPENAI:
        return Object.values(require('../../common/dto/ai.dto').OpenAIModel);
      // case AIProvider.ANTHROPIC:
      //   return Object.values(require('../../common/dto/ai.dto').AnthropicModel);
      case AIProvider.PERPLEXITY:
        return Object.values(require('../../common/dto/ai.dto').PerplexityModel);
      case AIProvider.GROK:
        return ['grok-beta', 'grok-1'];
      case AIProvider.DEEPTHINK:
        return ['deepthink-1', 'deepthink-2'];
      default:
        return [];
    }
  }
}
