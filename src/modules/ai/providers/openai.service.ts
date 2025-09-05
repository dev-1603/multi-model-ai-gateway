import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

import { ChatCompletionDto, ChatResponseDto, EmbeddingDto, EmbeddingResponseDto } from '../../../common/dto/ai.dto';

@Injectable()
export class OpenaiService {
  private openai: OpenAI | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    } else {
      console.warn('OpenAI API key not configured. OpenAI services will not be available.');
    }
  }

  async createChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ChatResponseDto> {
    try {
      if (!this.openai && !userApiKey) {
        throw new BadRequestException('OpenAI API key not configured');
      }
      const client = userApiKey ? new OpenAI({ apiKey: userApiKey }) : this.openai;
      
      const response = await client.chat.completions.create({
        model: chatDto.model || 'gpt-4',
        messages: chatDto.messages.map(msg => ({
          role: msg.role as 'system' | 'user' | 'assistant',
          content: msg.content,
        })),
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        stream: false, // Explicitly set to false to avoid type ambiguity
      });

      // Type assertion to ensure we get the non-streaming response
      const completion = response as OpenAI.Chat.Completions.ChatCompletion;

      return {
        response: completion.choices[0]?.message?.content || '',
        usage: {
          promptTokens: completion.usage?.prompt_tokens || 0,
          completionTokens: completion.usage?.completion_tokens || 0,
          totalTokens: completion.usage?.total_tokens || 0,
        },
        model: completion.model,
        provider: 'openai',
      };
    } catch (error: any) {
      throw new BadRequestException(`OpenAI API error: ${error.message}`);
    }
  }

  async createEmbedding(embeddingDto: EmbeddingDto, userApiKey?: string): Promise<EmbeddingResponseDto> {
    try {
      if (!this.openai && !userApiKey) {
        throw new BadRequestException('OpenAI API key not configured');
      }
      const client = userApiKey ? new OpenAI({ apiKey: userApiKey }) : this.openai;
      
      const response = await client.embeddings.create({
        model: embeddingDto.model || 'text-embedding-ada-002',
        input: embeddingDto.text,
      });

      return {
        embedding: response.data[0]?.embedding || [],
        model: response.model,
        provider: 'openai',
      };
    } catch (error: any) {
      throw new BadRequestException(`OpenAI Embedding API error: ${error.message}`);
    }
  }

  async createStreamingChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ReadableStream> {
    try {
      if (!this.openai && !userApiKey) {
        throw new BadRequestException('OpenAI API key not configured');
      }
      const client = userApiKey ? new OpenAI({ apiKey: userApiKey }) : this.openai;
      
      const stream = await client.chat.completions.create({
        model: chatDto.model || 'gpt-4',
        messages: chatDto.messages.map(msg => ({
          role: msg.role as 'system' | 'user' | 'assistant',
          content: msg.content,
        })),
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        stream: true,
      });

      return new ReadableStream({
        start(controller) {
          const processStream = async () => {
            try {
              for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content;
                if (content) {
                  controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ content })}\n\n`));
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
      throw new BadRequestException(`OpenAI Streaming API error: ${error.message}`);
    }
  }
}