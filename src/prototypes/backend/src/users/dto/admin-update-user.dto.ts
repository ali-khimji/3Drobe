import { IsString, IsOptional, IsEmail, IsEnum, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { UpdateUserDto } from './update-user.dto';

export class AdminUpdateUserDto extends UpdateUserDto {
  @ApiPropertyOptional({ 
    example: 'customer', 
    enum: ['admin', 'customer', 'tailor'],
    description: 'Admin can change user roles'
  })
  @IsOptional()
  @IsEnum(['admin', 'customer', 'tailor'])
  role?: 'admin' | 'customer' | 'tailor';

  @ApiPropertyOptional({ 
    example: 'active', 
    enum: ['active', 'suspended', 'deleted'],
    description: 'Admin can change account status'
  })
  @IsOptional()
  @IsEnum(['active', 'suspended', 'deleted'])
  accountStatus?: 'active' | 'suspended' | 'deleted';

  @ApiPropertyOptional({ 
    example: true,
    description: 'Admin can manually verify emails'
  })
  @IsOptional()
  isEmailVerified?: boolean;
}
