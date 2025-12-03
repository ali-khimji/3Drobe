import { ApiProperty } from '@nestjs/swagger';

export class RefreshTokenResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  user_access_token: string;

  @ApiProperty({ example: 'a1b2c3d4e5f6...' })
  refresh_token: string;
}
