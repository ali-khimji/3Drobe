import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { SuitsService } from '../services/suits.service';
import { TailorGuard } from '../../auth/guards/tailor.guard';
import { CreateSuitDto } from '../dto/create-suit.dto';
import { UpdateSuitDto } from '../dto/update-suit.dto';
import { SuitResponseDto } from '../dto/suit-response.dto';
import { SuitsListResponseDto } from '../dto/suits-list-response.dto';
import {
  InitiateSuitImageUploadDto,
  InitiateSuitImageUploadResponseDto,
} from '../dto/suit-image-upload.dto';
import { Types } from 'mongoose';

@ApiTags('Suits')
@Controller('suits')
export class SuitsController {
  constructor(private readonly suitsService: SuitsService) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid suit ID format');
    }
  }

  private formatSuitResponse(suit: any): SuitResponseDto {
    const suitObj = suit.toObject ? suit.toObject() : suit;
    return {
      _id: suitObj._id,
      tailorId: suitObj.tailorId?._id || suitObj.tailorId,
      tailor: suitObj.tailorId?.name ? {
        _id: suitObj.tailorId._id,
        name: suitObj.tailorId.name,
        email: suitObj.tailorId.email || undefined,
        avatarUrl: suitObj.tailorId.avatarUrl || undefined,
        phone: suitObj.tailorId.profile?.phone || undefined,
        address: suitObj.tailorId.profile?.address ? {
          street: suitObj.tailorId.profile.address.street || undefined,
          city: suitObj.tailorId.profile.address.city || undefined,
          state: suitObj.tailorId.profile.address.state || undefined,
          postalCode: suitObj.tailorId.profile.address.postalCode || undefined,
          country: suitObj.tailorId.profile.address.country || undefined,
        } : undefined,
      } : undefined,
      name: suitObj.name,
      description: suitObj.description,
      basePrice: suitObj.basePrice,
      category: suitObj.category,
      images: suitObj.images || [],
      availableFabrics: suitObj.availableFabrics || [],
      availableStyles: suitObj.availableStyles || [],
      availableColors: suitObj.availableColors || [],
      customizationOptions: suitObj.customizationOptions || {
        lapelTypes: [],
        buttonStyles: [],
        pocketStyles: [],
        ventTypes: [],
        liningOptions: [],
      },
      isActive: suitObj.isActive,
      orderCount: suitObj.orderCount || 0,
      occasions: suitObj.occasions || [],
      createdAt: suitObj.createdAt,
      updatedAt: suitObj.updatedAt,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get all active suits (public - browsing)' })
  @ApiQuery({ name: 'category', required: false, enum: ['two-piece', 'three-piece', 'tuxedo', 'blazer', 'custom'] })
  @ApiQuery({ name: 'tailorId', required: false, description: 'Filter by tailor ID' })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Results per page (default: 20)' })
  @ApiResponse({ status: 200, description: 'List of active suits', type: SuitsListResponseDto })
  async getAllSuits(
    @Query('category') category?: string,
    @Query('tailorId') tailorId?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = { isActive: true };
    if (category) filter.category = category;
    if (tailorId) filter.tailorId = new Types.ObjectId(tailorId);
    if (minPrice || maxPrice) {
      filter.basePrice = {};
      if (minPrice) filter.basePrice.$gte = parseFloat(minPrice);
      if (maxPrice) filter.basePrice.$lte = parseFloat(maxPrice);
    }

    const suits = await this.suitsService.findAll(filter, skip, limitNum);
    const total = await this.suitsService.count(filter);

    return {
      suits: suits.map(suit => this.formatSuitResponse(suit)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single suit details (public)' })
  @ApiParam({ name: 'id', description: 'Suit ID' })
  @ApiResponse({ status: 200, description: 'Suit details', type: SuitResponseDto })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async getSuitById(@Param('id') id: string): Promise<SuitResponseDto> {
    this.validateObjectId(id);
    const suit = await this.suitsService.findById(id);
    if (!suit) throw new NotFoundException('Suit not found');
    return this.formatSuitResponse(suit);
  }

  @Get('tailor/:tailorId')
  @ApiOperation({ summary: 'Get all suits by specific tailor (public)' })
  @ApiParam({ name: 'tailorId', description: 'Tailor ID' })
  @ApiResponse({ status: 200, description: 'Tailor suits', type: [SuitResponseDto] })
  async getSuitsByTailor(@Param('tailorId') tailorId: string) {
    this.validateObjectId(tailorId);
    const suits = await this.suitsService.findByTailor(tailorId);
    return suits.map(suit => this.formatSuitResponse(suit));
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create new suit template (Tailor only)' })
  @ApiBody({ type: CreateSuitDto })
  @ApiResponse({ status: 201, description: 'Suit created', type: SuitResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async createSuit(
    @Req() req: any,
    @Body() createSuitDto: CreateSuitDto,
  ): Promise<SuitResponseDto> {
    const suit = await this.suitsService.create(req.user._id, createSuitDto);
    return this.formatSuitResponse(suit);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Post(':id/images/upload-urls')
  @ApiOperation({ summary: 'Generate signed upload URLs for suit images (Owner tailor only)' })
  @ApiParam({ name: 'id', description: 'Suit ID' })
  @ApiBody({ type: InitiateSuitImageUploadDto })
  @ApiResponse({ status: 201, description: 'Upload URLs generated', type: InitiateSuitImageUploadResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied or not owner' })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async createSuitImageUploadUrls(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: InitiateSuitImageUploadDto,
  ): Promise<InitiateSuitImageUploadResponseDto> {
    this.validateObjectId(id);
    return this.suitsService.createImageUploadUrls(id, req.user._id, dto.files);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Get('my-suits/all')
  @ApiOperation({ summary: 'Get all suits created by authenticated tailor' })
  @ApiResponse({ status: 200, description: 'My suits', type: [SuitResponseDto] })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getMySuits(@Req() req: any) {
    const suits = await this.suitsService.findByTailor(req.user._id);
    return suits.map(suit => this.formatSuitResponse(suit));
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Update suit template (Owner tailor only)' })
  @ApiParam({ name: 'id', description: 'Suit ID' })
  @ApiBody({ type: UpdateSuitDto })
  @ApiResponse({ status: 200, description: 'Suit updated', type: SuitResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied or not owner' })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async updateSuit(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateSuitDto: UpdateSuitDto,
  ): Promise<SuitResponseDto> {
    this.validateObjectId(id);
    const suit = await this.suitsService.update(id, req.user._id, updateSuitDto);
    if (!suit) throw new NotFoundException('Suit not found');
    return this.formatSuitResponse(suit);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Activate/deactivate suit (Owner tailor only)' })
  @ApiParam({ name: 'id', description: 'Suit ID' })
  @ApiResponse({ status: 200, description: 'Suit toggled', type: SuitResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied or not owner' })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async toggleSuit(@Req() req: any, @Param('id') id: string): Promise<SuitResponseDto> {
    this.validateObjectId(id);
    const suit = await this.suitsService.toggleActive(id, req.user._id);
    if (!suit) throw new NotFoundException('Suit not found');
    return this.formatSuitResponse(suit);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Delete suit template (Owner tailor only)' })
  @ApiParam({ name: 'id', description: 'Suit ID' })
  @ApiResponse({ status: 200, description: 'Suit deleted' })
  @ApiResponse({ status: 403, description: 'Access denied or not owner' })
  @ApiResponse({ status: 404, description: 'Suit not found' })
  async deleteSuit(@Req() req: any, @Param('id') id: string) {
    this.validateObjectId(id);
    await this.suitsService.delete(id, req.user._id);
    return { message: 'Suit deleted successfully' };
  }
}
