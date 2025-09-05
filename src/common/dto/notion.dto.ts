import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsEnum } from 'class-validator';

export enum NotionAction {
  READ = 'read',
  WRITE = 'write',
  UPDATE = 'update',
  DELETE = 'delete',
}

export class NotionPageDto {
  @ApiProperty({ description: 'Notion page ID' })
  @IsString()
  pageId: string;

  @ApiProperty({ description: 'Page title', required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ description: 'Page content', required: false })
  @IsOptional()
  @IsString()
  content?: string;
}

export class NotionDatabaseDto {
  @ApiProperty({ description: 'Notion database ID' })
  @IsString()
  databaseId: string;

  @ApiProperty({ description: 'Database title', required: false })
  @IsOptional()
  @IsString()
  title?: string;
}

export class NotionQueryDto {
  @ApiProperty({ description: 'Notion page or database ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Action to perform', enum: NotionAction })
  @IsEnum(NotionAction)
  action: NotionAction;

  @ApiProperty({ description: 'Content to write/update', required: false })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiProperty({ description: 'Title for new content', required: false })
  @IsOptional()
  @IsString()
  title?: string;
}

export class NotionSummarizeDto {
  @ApiProperty({ description: 'Notion page ID to summarize' })
  @IsString()
  pageId: string;

  @ApiProperty({ description: 'AI provider to use for summarization', enum: ['openai', 'anthropic', 'perplexity'] })
  @IsString()
  provider: string;

  @ApiProperty({ description: 'Model to use', required: false })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ description: 'Summary length', required: false })
  @IsOptional()
  @IsString()
  length?: 'short' | 'medium' | 'long';

  @ApiProperty({ description: 'User API key for the provider', required: false })
  @IsOptional()
  @IsString()
  userApiKey?: string;
}

export class NotionAITaskDto {
  @ApiProperty({ description: 'Notion page ID' })
  @IsString()
  pageId: string;

  @ApiProperty({ description: 'AI task to perform' })
  @IsString()
  task: string;

  @ApiProperty({ description: 'AI provider to use', enum: ['openai', 'anthropic', 'perplexity'] })
  @IsString()
  provider: string;

  @ApiProperty({ description: 'Model to use', required: false })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiProperty({ description: 'User API key for the provider', required: false })
  @IsOptional()
  @IsString()
  userApiKey?: string;
}

export class NotionResponseDto {
  @ApiProperty({ description: 'Notion page/database data' })
  data: any;

  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}
