import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  BadRequestException,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AnalyticsService } from '../services/analytics.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import { Types } from 'mongoose';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @Post('track')
  @ApiOperation({ summary: 'Track suit interaction (view, try-on, add to cart, order)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        suitId: { type: 'string', example: '692cfddc5f483f3df76c0ceb' },
        action: { type: 'string', enum: ['view', 'try_on', 'add_to_cart', 'order'], example: 'view' },
        sessionId: { type: 'string', example: 'session-123', description: 'For anonymous tracking' },
        userAgent: { type: 'string', description: 'Optional browser user agent' },
        ipAddress: { type: 'string', description: 'Optional IP address' },
      },
      required: ['suitId', 'action'],
    },
  })
  @ApiResponse({ status: 201, description: 'Interaction tracked successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async trackInteraction(
    @Body() body: {
      suitId: string;
      action: 'view' | 'try_on' | 'add_to_cart' | 'order';
      sessionId?: string;
      userAgent?: string;
      ipAddress?: string;
    },
    @Req() req?: any,
  ) {
    this.validateObjectId(body.suitId);

    const validActions = ['view', 'try_on', 'add_to_cart', 'order'];
    if (!validActions.includes(body.action)) {
      throw new BadRequestException('Invalid action. Must be one of: view, try_on, add_to_cart, order');
    }

    const interaction = await this.analyticsService.trackInteraction(
      body.suitId,
      body.action,
      req?.user?._id,
      body.sessionId,
      body.userAgent,
      body.ipAddress,
    );

    return {
      message: 'Interaction tracked',
      interactionId: interaction._id,
    };
  }

  @Get('trending')
  @ApiOperation({ summary: 'Get trending suits by recent interactions' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Time period in days (default: 7)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 10)' })
  @ApiResponse({
    status: 200,
    description: 'List of trending suits',
    schema: {
      type: 'object',
      properties: {
        trending: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              suitId: { type: 'string' },
              interactions: { type: 'number' },
              lastInteractionDate: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  async getTrendingSuits(
    @Query('days') days?: string,
    @Query('limit') limit?: string,
  ) {
    const daysNum = days ? parseInt(days, 10) : 7;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const trending = await this.analyticsService.getTrendingSuits(daysNum, limitNum);

    return {
      timeframe: `${daysNum} days`,
      trending,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('my-interactions')
  @ApiOperation({ summary: 'Get authenticated user interaction history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results (default: 50)' })
  @ApiResponse({ status: 200, description: 'User interaction history' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyInteractions(
    @Req() req: any,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;

    const interactions = await this.analyticsService.getUserInteractionHistory(
      req.user._id,
      limitNum,
    );

    return {
      totalInteractions: interactions.length,
      interactions: interactions.map((i: any) => ({
        _id: i._id,
        suitId: i.suitId?._id || i.suitId,
        suit: i.suitId?.name ? {
          name: i.suitId.name,
          category: i.suitId.category,
          basePrice: i.suitId.basePrice,
        } : undefined,
        action: i.action,
        timestamp: i.createdAt,
      })),
    };
  }
}
