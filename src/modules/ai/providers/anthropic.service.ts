import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

import { ChatCompletionDto, ChatResponseDto } from '../../../common/dto/ai.dto';

@Injectable()
export class AnthropicService {
  private anthropic: Anthropic;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    if (!apiKey) {
      throw new Error('Anthropic API key not configured');
    }
    this.anthropic = new Anthropic({ apiKey });
  }

  async createChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ChatResponseDto> {
    try {
      const client = userApiKey ? new Anthropic({ apiKey: userApiKey }) : this.anthropic;
      
      // Convert messages to Anthropic format
      const systemMessage = chatDto.messages.find(msg => msg.role === 'system');
      const userMessages = chatDto.messages.filter(msg => msg.role !== 'system');

      const response = await client.messages.create({
        model: chatDto.model || 'claude-3-sonnet-20240229',
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        system: systemMessage?.content,
        messages: userMessages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        })),
      });

      return {
        response: response.content[0]?.type === 'text' ? response.content[0].text : '',
        usage: {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        model: response.model,
        provider: 'anthropic',
      };
    } catch (error: any) {
      throw new BadRequestException(`Anthropic API error: ${error.message}`);
    }
  }

  async createStreamingChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ReadableStream> {
    try {
      const client = userApiKey ? new Anthropic({ apiKey: userApiKey }) : this.anthropic;
      
      // Convert messages to Anthropic format
      const systemMessage = chatDto.messages.find(msg => msg.role === 'system');
      const userMessages = chatDto.messages.filter(msg => msg.role !== 'system');

      const stream = await client.messages.create({
        model: chatDto.model || 'claude-3-sonnet-20240229',
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        system: systemMessage?.content,
        messages: userMessages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content,
        })),
        stream: true,
      });

      return new ReadableStream({
        start(controller) {
          const processStream = async () => {
            try {
              for await (const chunk of stream) {
                if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
                  controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ content: chunk.delta.text })}\n\n`));
                }
              }
              controller.close();
            } catch (error) {
              controller.error(error);
            }
          };
          processStream();
        },
      });
    } catch (error: any) {
      throw new BadRequestException(`Anthropic Streaming API error: ${error.message}`);
    }
  }
}