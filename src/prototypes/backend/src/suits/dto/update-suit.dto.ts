import { PartialType } from '@nestjs/swagger';
import { CreateSuitDto } from './create-suit.dto';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSuitDto extends PartialType(CreateSuitDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
