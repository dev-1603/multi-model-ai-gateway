import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@notionhq/client';
import { AiService } from '../ai/ai.service';
import { AuthService } from '../auth/auth.service';

import { 
  NotionQueryDto, 
  NotionSummarizeDto, 
  NotionAITaskDto, 
  NotionResponseDto,
  NotionAction 
} from '../../common/dto/notion.dto';
import { ChatCompletionDto, AIProvider } from '../../common/dto/ai.dto';

@Injectable()
export class NotionService {
  private notion: Client;

  constructor(
    private configService: ConfigService,
    private aiService: AiService,
    private authService: AuthService,
  ) {
    const apiKey = this.configService.get<string>('NOTION_API_KEY');
    if (!apiKey) {
      throw new Error('Notion API key not configured');
    }
    this.notion = new Client({ auth: apiKey });
  }

  async queryNotion(queryDto: NotionQueryDto, userApiKey?: string): Promise<NotionResponseDto> {
    try {
      const client = userApiKey ? new Client({ auth: userApiKey }) : this.notion;

      switch (queryDto.action) {
        case NotionAction.READ:
          return await this.readPage(client, queryDto.id);
        
        case NotionAction.WRITE:
          return await this.writePage(client, queryDto.id, queryDto.title, queryDto.content);
        
        case NotionAction.UPDATE:
          return await this.updatePage(client, queryDto.id, queryDto.title, queryDto.content);
        
        case NotionAction.DELETE:
          return await this.deletePage(client, queryDto.id);
        
        default:
          throw new BadRequestException(`Unsupported action: ${queryDto.action}`);
      }
    } catch (error) {
      throw new BadRequestException(`Notion API error: ${error.message}`);
    }
  }

  async summarizePage(summarizeDto: NotionSummarizeDto, userId: string): Promise<NotionResponseDto> {
    try {
      // Get user's Notion API key
      const userNotionKey = await this.authService.getApiKey(userId, 'notion');
      const notionClient = userNotionKey ? new Client({ auth: userNotionKey }) : this.notion;

      // Read the page content
      const pageData = await this.readPage(notionClient, summarizeDto.pageId);
      const pageContent = this.extractTextFromNotionPage(pageData.data);

      // Create AI prompt for summarization
      const lengthInstruction = this.getLengthInstruction(summarizeDto.length);
      const prompt = `Please summarize the following Notion page content in ${lengthInstruction}:

${pageContent}

Summary:`;

      // Get user's AI provider API key
      const userAiKey = await this.authService.getApiKey(userId, summarizeDto.provider);
      const aiApiKey = summarizeDto.userApiKey || userAiKey;

      // Create chat completion request
      const chatDto: ChatCompletionDto = {
        provider: summarizeDto.provider as AIProvider,
        model: summarizeDto.model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        maxTokens: summarizeDto.length === 'long' ? 1000 : 500,
        temperature: 0.3,
        userApiKey: aiApiKey,
      };

      // Get AI summary
      const aiResponse = await this.aiService.createChatCompletion(chatDto, userId);

      return {
        success: true,
        message: 'Page summarized successfully',
        data: {
          originalContent: pageContent,
          summary: aiResponse.response,
          model: aiResponse.model,
          provider: aiResponse.provider,
        },
      };
    } catch (error) {
      throw new BadRequestException(`Summarization error: ${error.message}`);
    }
  }

  async performAITask(taskDto: NotionAITaskDto, userId: string): Promise<NotionResponseDto> {
    try {
      // Get user's Notion API key
      const userNotionKey = await this.authService.getApiKey(userId, 'notion');
      const notionClient = userNotionKey ? new Client({ auth: userNotionKey }) : this.notion;

      // Read the page content
      const pageData = await this.readPage(notionClient, taskDto.pageId);
      const pageContent = this.extractTextFromNotionPage(pageData.data);

      // Create AI prompt for the task
      const prompt = `Based on the following Notion page content, please ${taskDto.task}:

${pageContent}

Result:`;

      // Get user's AI provider API key
      const userAiKey = await this.authService.getApiKey(userId, taskDto.provider);
      const aiApiKey = taskDto.userApiKey || userAiKey;

      // Create chat completion request
      const chatDto: ChatCompletionDto = {
        provider: taskDto.provider as AIProvider,
        model: taskDto.model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        maxTokens: 1000,
        temperature: 0.7,
        userApiKey: aiApiKey,
      };

      // Get AI response
      const aiResponse = await this.aiService.createChatCompletion(chatDto, userId);

      return {
        success: true,
        message: 'AI task completed successfully',
        data: {
          originalContent: pageContent,
          task: taskDto.task,
          result: aiResponse.response,
          model: aiResponse.model,
          provider: aiResponse.provider,
        },
      };
    } catch (error) {
      throw new BadRequestException(`AI task error: ${error.message}`);
    }
  }

  private async readPage(client: Client, pageId: string): Promise<NotionResponseDto> {
    try {
      const response = await client.pages.retrieve({ page_id: pageId });
      return {
        success: true,
        message: 'Page retrieved successfully',
        data: response,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to read page: ${error.message}`);
    }
  }

  private async writePage(client: Client, pageId: string, title?: string, content?: string): Promise<NotionResponseDto> {
    try {
      const response = await client.pages.create({
        parent: { page_id: pageId },
        properties: {
          title: {
            title: [
              {
                text: {
                  content: title || 'New Page',
                },
              },
            ],
          },
        },
        children: content ? [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [
                {
                  type: 'text',
                  text: {
                    content: content,
                  },
                },
              ],
            },
          },
        ] : [],
      });

      return {
        success: true,
        message: 'Page created successfully',
        data: response,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to write page: ${error.message}`);
    }
  }

  private async updatePage(client: Client, pageId: string, title?: string, content?: string): Promise<NotionResponseDto> {
    try {
      const updateData: any = {};

      if (title) {
        updateData.properties = {
          title: {
            title: [
              {
                text: {
                  content: title,
                },
              },
            ],
          },
        };
      }

      const response = await client.pages.update({
        page_id: pageId,
        ...updateData,
      });

      return {
        success: true,
        message: 'Page updated successfully',
        data: response,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to update page: ${error.message}`);
    }
  }

  private async deletePage(client: Client, pageId: string): Promise<NotionResponseDto> {
    try {
      const response = await client.pages.update({
        page_id: pageId,
        archived: true,
      });

      return {
        success: true,
        message: 'Page deleted successfully',
        data: response,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to delete page: ${error.message}`);
    }
  }

  private extractTextFromNotionPage(pageData: any): string {
    // This is a simplified text extraction
    // In a real implementation, you'd need to handle all Notion block types
    let text = '';
    
    if (pageData.properties) {
      Object.values(pageData.properties).forEach((prop: any) => {
        if (prop.title && Array.isArray(prop.title)) {
          text += prop.title.map((t: any) => t.plain_text).join(' ') + '\n';
        }
      });
    }

    return text.trim();
  }

  private getLengthInstruction(length?: string): string {
    switch (length) {
      case 'short':
        return '2-3 sentences';
      case 'long':
        return 'a detailed paragraph';
      default:
        return 'a concise paragraph';
    }
  }
}
