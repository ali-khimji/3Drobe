import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class SuitBasicInfo {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'Classic Navy Suit' })
  name: string;

  @ApiProperty({ example: 'two-piece' })
  category: string;

  @ApiProperty({ example: 599.99 })
  basePrice: number;

  @ApiPropertyOptional({ example: ['wedding', 'business'] })
  occasions?: string[];
}

export class BestFitResultDto {
  @ApiProperty({ type: SuitBasicInfo })
  suit: SuitBasicInfo;

  @ApiProperty({ example: 35, description: 'Score out of 100' })
  score: number;

  @ApiProperty({ example: ['Matches your style preference', 'Within your price range'] })
  reasons: string[];
}

export class RecommendedSuitsResponseDto {
  @ApiProperty({ type: [SuitBasicInfo] })
  suits: SuitBasicInfo[];

  @ApiPropertyOptional({ example: 'Sorted by popularity' })
  sortedBy?: string;
}

export class BestFitResponseDto {
  @ApiProperty({ type: [BestFitResultDto] })
  recommendations: BestFitResultDto[];

  @ApiProperty({ example: 'Based on your preferences and measurements' })
  basis: string;
}
