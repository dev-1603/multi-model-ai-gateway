import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

import { ChatCompletionDto, ChatResponseDto } from '../../../common/dto/ai.dto';

@Injectable()
export class DeepthinkService {
  private httpClient: AxiosInstance;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('DEEPTHINK_API_KEY');
    const apiUrl = this.configService.get<string>('DEEPTHINK_API_URL', 'https://api.deepthink.ai/v1');
    
    if (!apiKey) {
      throw new Error('Deepthink API key not configured');
    }
    
    this.httpClient = axios.create({
      baseURL: apiUrl,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async createChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ChatResponseDto> {
    try {
      const client = userApiKey ? axios.create({
        baseURL: this.configService.get<string>('DEEPTHINK_API_URL', 'https://api.deepthink.ai/v1'),
        headers: {
          'Authorization': `Bearer ${userApiKey}`,
          'Content-Type': 'application/json',
        },
      }) : this.httpClient;

      // Note: This is a placeholder implementation
      // Deepthink API endpoints and models may vary
      const response = await client.post('/chat/completions', {
        model: chatDto.model || 'deepthink-1',
        messages: chatDto.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        stream: false,
      });

      const data = response.data;

      return {
        response: data.choices[0]?.message?.content || '',
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        model: data.model,
        provider: 'deepthink',
      };
    } catch (error) {
      throw new BadRequestException(`Deepthink API error: ${error.response?.data?.error?.message || error.message}`);
    }
  }

  async createStreamingChatCompletion(
    chatDto: ChatCompletionDto,
    userApiKey?: string,
  ): Promise<ReadableStream> {
    try {
      const client = userApiKey ? axios.create({
        baseURL: this.configService.get<string>('DEEPTHINK_API_URL', 'https://api.deepthink.ai/v1'),
        headers: {
          'Authorization': `Bearer ${userApiKey}`,
          'Content-Type': 'application/json',
        },
      }) : this.httpClient;

      const response = await client.post('/chat/completions', {
        model: chatDto.model || 'deepthink-1',
        messages: chatDto.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        max_tokens: chatDto.maxTokens || 1000,
        temperature: chatDto.temperature || 0.7,
        stream: true,
      }, {
        responseType: 'stream',
      });

      return new ReadableStream({
        start(controller) {
          response.data.on('data', (chunk: Buffer) => {
            const lines = chunk.toString().split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  controller.close();
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices[0]?.delta?.content;
                  if (content) {
                    controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ content })}\n\n`));
                  }
                } catch (e) {
                  // Ignore parsing errors
                }
              }
            }
          });

          response.data.on('end', () => {
            controller.close();
          });

          response.data.on('error', (error: Error) => {
            controller.error(error);
          });
        },
      });
    } catch (error) {
      throw new BadRequestException(`Deepthink Streaming API error: ${error.response?.data?.error?.message || error.message}`);
    }
  }
}
