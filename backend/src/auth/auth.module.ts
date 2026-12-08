import {
  AuthenticationModule,
  AuthenticationRegistry,
  CurrentUser,
  JwtBearerProvider,
  PasswordHasher,
  Public,
  TokenService,
} from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { z } from 'zod';
import { Database, DatabaseModule } from '../database/database.module.js';
import type { Role } from '../generated/prisma/client.js';
import { loginSchema } from './credentials.js';

export interface Actor {
  id: string;
  email: string;
  role: Role;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: Actor;
    refreshTokens: false;
  }
}

@Injectable()
class JwtAuth extends JwtBearerProvider<Actor> {
  constructor(
    private readonly db: Database,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims) {
    if (!sub) return null;
    return this.db.user.findUnique({
      where: { id: sub },
      select: { id: true, email: true, role: true },
    });
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ user?: Actor }>();
    return request.user?.role === 'ADMIN';
  }
}

@Injectable()
class AuthService {
  constructor(
    private readonly db: Database,
    private readonly passwords: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: z.infer<typeof loginSchema>) {
    const user = await this.db.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
    const valid = await this.passwords.verify(password, user?.passwordHash);
    if (!valid || !user)
      throw new UnauthorizedException('Invalid email or password');
    const { accessToken } = await this.tokens.issue(user.id, {
      method: 'password',
    });
    return { accessToken };
  }
}

@Controller('auth')
class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  me(@CurrentUser() user: Actor) {
    return { id: user.id, email: user.email, role: user.role };
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>) {
    return this.auth.login(body);
  }
}

@Module({
  imports: [
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || Buffer.byteLength(secret) < 32) {
          throw new Error('JWT_SECRET must contain at least 32 bytes');
        }
        return {
          accessToken: {
            key: secret,
            ttl: '15m',
            issuer: 'reserva-hub',
            audience: 'reserva-hub',
          },
          refreshToken: false,
        };
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 15 }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth, AdminGuard],
  exports: [AdminGuard],
})
export class AuthModule {}
