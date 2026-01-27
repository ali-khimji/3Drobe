import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Req,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { RecommendationsService } from '../services/recommendations.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { BestFitResponseDto, RecommendedSuitsResponseDto, BestFitResultDto } from '../dto/recommendation-response.dto';
import { Types } from 'mongoose';

@ApiTags('Recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  @Get('occasion/:occasion')
  @ApiOperation({ summary: 'Get suits by occasion' })
  @ApiParam({ name: 'occasion', enum: ['wedding', 'business', 'casual', 'formal', 'evening', 'interview'] })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 10)' })
  @ApiResponse({ status: 200, description: 'List of suits for occasion', type: RecommendedSuitsResponseDto })
  async getSuitsByOccasion(
    @Param('occasion') occasion: string,
    @Query('limit') limit?: string,
  ): Promise<RecommendedSuitsResponseDto> {
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const validOccasions = ['wedding', 'business', 'casual', 'formal', 'evening', 'interview'];
    if (!validOccasions.includes(occasion.toLowerCase())) {
      throw new BadRequestException('Invalid occasion. Must be one of: wedding, business, casual, formal, evening, interview');
    }

    const suits = await this.recommendationsService.getByOccasion(occasion, limitNum);

    return {
      suits: suits.map((suit: any) => ({
        _id: suit._id,
        name: suit.name,
        category: suit.category,
        basePrice: suit.basePrice,
        occasions: suit.occasions,
      })),
      sortedBy: 'Popularity & Order Count',
    };
  }

  @Get('popular')
  @ApiOperation({ summary: 'Get most popular suits' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 10)' })
  @ApiResponse({ status: 200, description: 'List of popular suits', type: RecommendedSuitsResponseDto })
  async getPopularSuits(
    @Query('limit') limit?: string,
  ): Promise<RecommendedSuitsResponseDto> {
    const limitNum = limit ? parseInt(limit, 10) : 10;
    const suits = await this.recommendationsService.getPopular(limitNum);

    return {
      suits: suits.map((suit: any) => ({
        _id: suit._id,
        name: suit.name,
        category: suit.category,
        basePrice: suit.basePrice,
        occasions: suit.occasions,
      })),
      sortedBy: 'Order Count & Popularity',
    };
  }

  @Get('similar/:suitId')
  @ApiOperation({ summary: 'Get similar suits based on a reference suit' })
  @ApiParam({ name: 'suitId', description: 'Reference suit ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 5)' })
  @ApiResponse({ status: 200, description: 'List of similar suits', type: RecommendedSuitsResponseDto })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async getSimilarSuits(
    @Param('suitId') suitId: string,
    @Query('limit') limit?: string,
  ): Promise<RecommendedSuitsResponseDto> {
    this.validateObjectId(suitId);
    const limitNum = limit ? parseInt(limit, 10) : 5;

    const suits = await this.recommendationsService.getSimilar(suitId, limitNum);

    return {
      suits: suits.map((suit: any) => ({
        _id: suit._id,
        name: suit.name,
        category: suit.category,
        basePrice: suit.basePrice,
        occasions: suit.occasions,
      })),
      sortedBy: 'Similar Category & Price Range',
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('best-fit')
  @ApiOperation({ summary: 'Get personalized best-fit recommendations based on user preferences and measurements' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 10)' })
  @ApiResponse({ status: 200, description: 'Personalized recommendations with scores', type: BestFitResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getBestFitRecommendations(
    @Req() req: any,
    @Query('limit') limit?: string,
  ): Promise<BestFitResponseDto> {
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const results = await this.recommendationsService.getBestFit(req.user._id, limitNum);

    return {
      recommendations: results.map((result) => ({
        suit: {
          _id: (result.suit as any)._id?.toString() || (result.suit as any)._id,
          name: result.suit.name,
          category: result.suit.category,
          basePrice: result.suit.basePrice,
          occasions: result.suit.occasions,
        },
        score: result.score,
        reasons: result.reasons,
      })) as BestFitResultDto[],
      basis: 'Personalized based on your preferences, measurements, and price range',
    };
  }
}
