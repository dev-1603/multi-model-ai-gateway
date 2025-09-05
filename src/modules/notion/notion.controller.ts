import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { NotionService } from './notion.service';
import { 
  NotionQueryDto, 
  NotionSummarizeDto, 
  NotionAITaskDto, 
  NotionResponseDto 
} from '../../common/dto/notion.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Notion')
@Controller('notion')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotionController {
  constructor(private readonly notionService: NotionService) {}

  @Post('query')
  @ApiOperation({ summary: 'Query Notion page or database' })
  @ApiResponse({ status: 200, description: 'Notion query successful', type: NotionResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async queryNotion(
    @Body() queryDto: NotionQueryDto,
    @Request() req,
  ): Promise<NotionResponseDto> {
    const userNotionKey = await this.notionService['authService'].getApiKey(req.user.sub, 'notion');
    return this.notionService.queryNotion(queryDto, userNotionKey);
  }

  @Post('summarize')
  @ApiOperation({ summary: 'Summarize a Notion page using AI' })
  @ApiResponse({ status: 200, description: 'Page summarized successfully', type: NotionResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async summarizePage(
    @Body() summarizeDto: NotionSummarizeDto,
    @Request() req,
  ): Promise<NotionResponseDto> {
    return this.notionService.summarizePage(summarizeDto, req.user.sub);
  }

  @Post('ai-task')
  @ApiOperation({ summary: 'Perform AI task on Notion page content' })
  @ApiResponse({ status: 200, description: 'AI task completed successfully', type: NotionResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async performAITask(
    @Body() taskDto: NotionAITaskDto,
    @Request() req,
  ): Promise<NotionResponseDto> {
    return this.notionService.performAITask(taskDto, req.user.sub);
  }
}
