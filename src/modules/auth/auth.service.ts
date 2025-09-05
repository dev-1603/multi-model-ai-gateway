import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { RegisterDto, LoginDto, AuthResponseDto, ApiKeyDto } from '../../common/dto/auth.dto';

// In-memory storage for demo purposes
// In production, use a proper database
interface User {
  id: string;
  email: string;
  password: string;
  name?: string;
  apiKeys: ApiKeyDto[];
  createdAt: Date;
}

@Injectable()
export class AuthService {
  private users: Map<string, User> = new Map();
  private userByEmail: Map<string, string> = new Map();

  constructor(private jwtService: JwtService) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, name } = registerDto;

    // Check if user already exists
    if (this.userByEmail.has(email)) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = this.generateUserId();
    const user: User = {
      id: userId,
      email,
      password: hashedPassword,
      name,
      apiKeys: [],
      createdAt: new Date(),
    };

    this.users.set(userId, user);
    this.userByEmail.set(email, userId);

    // Generate JWT token
    const payload = { sub: userId, email };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const userId = this.userByEmail.get(email);
    if (!userId) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = this.users.get(userId);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async validateUser(email: string, password: string): Promise<any> {
    const userId = this.userByEmail.get(email);
    if (!userId) {
      return null;
    }

    const user = this.users.get(userId);
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }

  async findUserById(id: string): Promise<any> {
    const user = this.users.get(id);
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      apiKeys: user.apiKeys,
    };
  }

  async addApiKey(userId: string, apiKeyDto: ApiKeyDto): Promise<void> {
    const user = this.users.get(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    user.apiKeys.push(apiKeyDto);
    this.users.set(userId, user);
  }

  async getApiKey(userId: string, provider: string): Promise<string | null> {
    const user = this.users.get(userId);
    if (!user) {
      return null;
    }

    const apiKey = user.apiKeys.find(key => key.provider === provider);
    return apiKey ? apiKey.key : null;
  }

  private generateUserId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
