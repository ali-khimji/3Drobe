import { IsString, IsEnum, IsOptional, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateOrderStatusDto {
  @ApiPropertyOptional({ 
    example: 'confirmed', 
    enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'] 
  })
  @IsOptional()
  @IsEnum(['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'])
  status?: 'pending' | 'confirmed' | 'in-progress' | 'ready' | 'completed' | 'cancelled';

  @ApiPropertyOptional({ example: 'Working on your order now' })
  @IsOptional()
  @IsString()
  tailorNotes?: string;

  @ApiPropertyOptional({ example: '2025-12-25T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  estimatedDelivery?: string;
}

export class CancelOrderDto {
  @ApiPropertyOptional({ example: 'Customer changed their mind' })
  @IsOptional()
  @IsString()
  cancellationReason?: string;
}
