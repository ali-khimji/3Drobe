import { ApiProperty } from '@nestjs/swagger';

export class OrderStatsDto {
  @ApiProperty({ example: 5 })
  pending: number;

  @ApiProperty({ example: 3 })
  confirmed: number;

  @ApiProperty({ example: 8 })
  inProgress: number;

  @ApiProperty({ example: 2 })
  ready: number;

  @ApiProperty({ example: 12 })
  completed: number;

  @ApiProperty({ example: 1 })
  cancelled: number;

  @ApiProperty({ example: 31, description: 'Total orders for tailor' })
  total: number;
}
