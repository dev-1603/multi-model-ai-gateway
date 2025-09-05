import { Controller, Post, Body, UseGuards, Get, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, AuthResponseDto, ApiKeyDto } from '../../common/dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { BaseResponseDto } from '../../common/dto/base.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered successfully', type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(loginDto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Request() req): Promise<BaseResponseDto> {
    const user = await this.authService.findUserById(req.user.sub);
    return {
      success: true,
      message: 'Profile retrieved successfully',
      data: user,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('api-keys')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add API key for a provider' })
  @ApiResponse({ status: 201, description: 'API key added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async addApiKey(@Request() req, @Body() apiKeyDto: ApiKeyDto): Promise<BaseResponseDto> {
    await this.authService.addApiKey(req.user.sub, apiKeyDto);
    return {
      success: true,
      message: 'API key added successfully',
      timestamp: new Date().toISOString(),
    };
  }
}
