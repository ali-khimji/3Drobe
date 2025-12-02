import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { MeasurementsService } from '../services/measurements.service';
import { CreateMeasurementDto } from '../dto/create-measurement.dto';
import { UpdateMeasurementDto } from '../dto/update-measurement.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Measurements')
@Controller('measurements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MeasurementsController {
  constructor(private readonly measurementsService: MeasurementsService) {}

  @Post()
  @ApiOperation({ summary: 'Create new measurements (archives existing active measurements)' })
  @ApiResponse({ status: 201, description: 'Measurement created successfully' })
  async create(@Req() req: any, @Body() createDto: CreateMeasurementDto) {
    return this.measurementsService.create(req.user._id, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all measurements for current user' })
  @ApiQuery({ name: 'includeArchived', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'List of measurements' })
  async findAll(@Req() req: any, @Query('includeArchived') includeArchived?: string) {
    const includeArchivedBool = includeArchived === 'true';
    return this.measurementsService.findAllByUser(req.user._id, includeArchivedBool);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active measurements for current user' })
  @ApiResponse({ status: 200, description: 'Active measurements or null' })
  async findActive(@Req() req: any) {
    return this.measurementsService.findActive(req.user._id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific measurement by ID' })
  @ApiParam({ name: 'id', description: 'Measurement ID' })
  @ApiResponse({ status: 200, description: 'Measurement found' })
  @ApiResponse({ status: 404, description: 'Measurement not found' })
  async findOne(@Req() req: any, @Param('id') id: string) {
    const measurement = await this.measurementsService.findById(id, req.user._id);
    if (!measurement) {
      throw new NotFoundException('Measurement not found');
    }
    return measurement;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a measurement' })
  @ApiParam({ name: 'id', description: 'Measurement ID' })
  @ApiResponse({ status: 200, description: 'Measurement updated' })
  @ApiResponse({ status: 404, description: 'Measurement not found' })
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateDto: UpdateMeasurementDto
  ) {
    const measurement = await this.measurementsService.update(id, req.user._id, updateDto);
    if (!measurement) {
      throw new NotFoundException('Measurement not found');
    }
    return measurement;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a measurement' })
  @ApiParam({ name: 'id', description: 'Measurement ID' })
  @ApiResponse({ status: 200, description: 'Measurement deleted' })
  @ApiResponse({ status: 404, description: 'Measurement not found' })
  async delete(@Req() req: any, @Param('id') id: string) {
    const measurement = await this.measurementsService.findById(id, req.user._id);
    if (!measurement) {
      throw new NotFoundException('Measurement not found');
    }
    await this.measurementsService.delete(id, req.user._id);
    return { message: 'Measurement deleted successfully' };
  }

  @Post('archive-all')
  @ApiOperation({ summary: 'Archive all active measurements for current user' })
  @ApiResponse({ status: 200, description: 'All measurements archived' })
  async archiveAll(@Req() req: any) {
    await this.measurementsService.archiveAll(req.user._id);
    return { message: 'All measurements archived' };
  }
}
