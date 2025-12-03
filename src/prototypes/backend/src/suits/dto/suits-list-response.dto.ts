import { ApiProperty } from '@nestjs/swagger';
import { SuitResponseDto } from './suit-response.dto';

export class PaginationDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 150 })
  total: number;

  @ApiProperty({ example: 8 })
  totalPages: number;
}

export class SuitsListResponseDto {
  @ApiProperty({ type: [SuitResponseDto] })
  suits: SuitResponseDto[];

  @ApiProperty({ type: PaginationDto })
  pagination: PaginationDto;
}
