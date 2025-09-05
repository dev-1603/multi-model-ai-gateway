import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNumber, Min, Max, IsArray, IsBoolean } from 'class-validator';

export enum AIProvider {
  OPENAI = 'openai',
  // ANTHROPIC = 'anthropic',
  PERPLEXITY = 'perplexity',
  GROK = 'grok',
  DEEPTHINK = 'deepthink',
}

export enum OpenAIModel {
  GPT_4 = 'gpt-4',
  GPT_4_TURBO = 'gpt-4-turbo-preview',
  GPT_3_5_TURBO = 'gpt-3.5-turbo',
  GPT_4O = 'gpt-4o',
  GPT_4O_MINI = 'gpt-4o-mini',
}

export enum AnthropicModel {
  CLAUDE_3_OPUS = 'claude-3-opus-20240229',
  CLAUDE_3_SONNET = 'claude-3-sonnet-20240229',
  CLAUDE_3_HAIKU = 'claude-3-haiku-20240307',
  CLAUDE_3_5_SONNET = 'claude-3-5-sonnet-20241022',
}

export enum PerplexityModel {
  LLAMA_3_1_SONAR = 'llama-3.1-sonar-small-128k-online',
  LLAMA_3_1_SONAR_LARGE = 'llama-3.1-sonar-large-128k-online',
  LLAMA_3_1_SONAR_HUGE = 'llama-3.1-sonar-huge-128k-online',
  LLAMA_3_1_SONAR_SMALL = 'llama-3.1-sonar-small-128k-chat',
  LLAMA_3_1_SONAR_LARGE_CHAT = 'llama-3.1-sonar-large-128k-chat',
  LLAMA_3_1_SONAR_HUGE_CHAT = 'llama-3.1-sonar-huge-128k-chat',
}

export class ChatMessageDto {
  @ApiProperty({ description: 'Message role', enum: ['system', 'user', 'assistant'] })
  @IsEnum(['system', 'user', 'assistant'])
  role: 'system' | 'user' | 'assistant';

  @ApiProperty({ description: 'Message content' })
  @IsString()
  content: string;
}

export class ChatCompletionDto {
  @ApiProperty({ description: 'AI provider', enum: AIProvider })
  @IsEnum(AIProvider)
  provider: AIProvider;

  @ApiProperty({ description: 'Model name', required: false })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ description: 'Chat messages', type: [ChatMessageDto] })
  @IsArray()
  messages: ChatMessageDto[];

  @ApiProperty({ description: 'Maximum tokens', minimum: 1, maximum: 4000, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(4000)
  maxTokens?: number;

  @ApiProperty({ description: 'Temperature', minimum: 0, maximum: 2, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @ApiProperty({ description: 'Stream response', required: false })
  @IsOptional()
  @IsBoolean()
  stream?: boolean;

  @ApiProperty({ description: 'User API key for the provider', required: false })
  @IsOptional()
  @IsString()
  userApiKey?: string;
}

export class EmbeddingDto {
  @ApiProperty({ description: 'AI provider', enum: AIProvider })
  @IsEnum(AIProvider)
  provider: AIProvider;

  @ApiProperty({ description: 'Text to embed' })
  @IsString()
  text: string;

  @ApiProperty({ description: 'Model name', required: false })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ description: 'User API key for the provider', required: false })
  @IsOptional()
  @IsString()
  userApiKey?: string;
}

export class ChatResponseDto {
  @ApiProperty({ description: 'Generated response' })
  response: string;

  @ApiProperty({ description: 'Usage statistics' })
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };

  @ApiProperty({ description: 'Model used' })
  model: string;

  @ApiProperty({ description: 'Provider used' })
  provider: string;
}

export class EmbeddingResponseDto {
  @ApiProperty({ description: 'Embedding vector' })
  embedding: number[];

  @ApiProperty({ description: 'Model used' })
  model: string;

  @ApiProperty({ description: 'Provider used' })
  provider: string;
}
