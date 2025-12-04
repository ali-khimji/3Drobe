import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterResponseDto {
  @ApiProperty({ example: 'Registration successful! Please verify your email.' })
  message: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  user_access_token: string;

  @ApiPropertyOptional({ example: 'a1b2c3d4e5f6...' })
  refresh_token?: string;

  @ApiProperty({ example: '655f1c2e8b3e2a001f8e4a12' })
  id: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 'customer', enum: ['admin', 'customer', 'tailor'] })
  role: string;
}
