import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { RegisterDto } from './dto/register.dto';
import type { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return null;
    const valid = await this.usersService.validatePassword(user, password);
    return valid ? user : null;
  }

  async register(dto: RegisterDto) {
    const user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      name: dto.name,
    });
    return this.issueTokens(user);
  }

  async login(user: { id: string; email: string; role: string; accountType: string }) {
    return this.issueTokens(user);
  }

  async refreshTokens(user: { id: string; email: string; role: string; accountType: string }) {
    return this.issueTokens(user);
  }

  async googleAuth(googleProfile: { googleId: string; email: string; name: string; avatarUrl?: string }) {
    let user = await this.usersService.findByGoogleId(googleProfile.googleId);

    if (!user) {
      user = await this.usersService.findByEmail(googleProfile.email);
      if (user) {
        // Link Google account to existing email account
        user = await this.usersService.updateProfile(user.id, { avatarUrl: googleProfile.avatarUrl });
      } else {
        user = await this.usersService.create(googleProfile);
      }
    }

    if (!user.isActive) throw new UnauthorizedException('Account deactivated');
    return this.issueTokens(user);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException();

    const valid = await this.usersService.validatePassword(user, currentPassword);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    await this.usersService.updatePassword(userId, newPassword);
    return { message: 'Password changed successfully' };
  }

  me(user: any) {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private issueTokens(user: { id: string; email: string; role: string; accountType: string }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      accountType: user.accountType,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.accessSecret'),
      expiresIn: this.configService.get<string>('jwt.accessExpiresIn', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiresIn', '7d'),
    });

    return { access_token: accessToken, refresh_token: refreshToken };
  }
}
