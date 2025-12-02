import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AddressResponseDto {
  @ApiPropertyOptional({ example: '123 Fashion Street' })
  street: string | null;

  @ApiPropertyOptional({ example: 'Toronto' })
  city: string | null;

  @ApiPropertyOptional({ example: 'Ontario' })
  state: string | null;

  @ApiPropertyOptional({ example: 'M5V 3A8' })
  postalCode: string | null;

  @ApiPropertyOptional({ example: 'Canada' })
  country: string | null;
}

class StylePreferencesResponseDto {
  @ApiPropertyOptional({ example: ['navy', 'charcoal', 'black'] })
  preferredColors: string[] | null;

  @ApiPropertyOptional({ example: ['slim-fit', 'classic', 'modern'] })
  preferredStyles: string[] | null;

  @ApiPropertyOptional({ example: 'formal', enum: ['formal', 'casual', 'mixed'] })
  formalVsCasual: 'formal' | 'casual' | 'mixed' | null;
}

class ProfileResponseDto {
  @ApiPropertyOptional({ example: '+1-555-123-4567' })
  phone: string | null;

  @ApiProperty({ type: AddressResponseDto })
  address: AddressResponseDto;

  @ApiProperty({ type: StylePreferencesResponseDto })
  stylePreferences: StylePreferencesResponseDto;
}

export class UserResponseDto {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiProperty({ example: 'customer', enum: ['admin', 'customer', 'tailor'] })
  role: 'admin' | 'customer' | 'tailor';

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  avatarUrl: string | null;

  @ApiProperty({ example: true })
  isEmailVerified: boolean;

  @ApiProperty({ example: 'active', enum: ['active', 'suspended', 'deleted'] })
  accountStatus: string;

  @ApiProperty({ type: ProfileResponseDto })
  profile: ProfileResponseDto;

  @ApiProperty({ example: '2025-12-01T02:43:31.102Z' })
  lastLogin: Date;

  @ApiProperty({ example: '2025-12-01T02:30:52.205Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-12-01T02:43:53.435Z' })
  updatedAt: Date;
}
