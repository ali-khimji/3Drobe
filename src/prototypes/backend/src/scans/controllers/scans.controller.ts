import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Headers,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ScansService } from '../services/scans.service';
import {
  InitiateScanDto,
  InitiateScanResponseDto,
} from '../dto/create-scan.dto';
import {
  ScanResponseDto,
  ScanListResponseDto,
  CompleteScanUploadDto,
  CompleteScanUploadResponseDto,
} from '../dto/scan-response.dto';
import { ScannerWebhookDto } from '../dto/scanner-webhook.dto';

@ApiTags('Scans')
@Controller('scans')
export class ScansController {
  private readonly logger = new Logger(ScansController.name);

  constructor(
    private readonly scansService: ScansService,
    private readonly configService: ConfigService,
  ) {}

  @Post('initiate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Initiate a new body scan',
    description:
      'Creates a new scan record and returns pre-signed URLs for uploading images directly to S3',
  })
  @ApiResponse({
    status: 201,
    description: 'Scan initiated successfully',
    type: InitiateScanResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async initiateScan(
    @Request() req,
    @Body() dto: InitiateScanDto,
  ): Promise<InitiateScanResponseDto> {
    this.logger.log(`POST /scans/initiate - User: ${req.user?._id}, Height: ${dto.userHeightCm}cm, Images: ${dto.expectedImageCount}`);
    return this.scansService.initiateScan(req.user._id, dto);
  }

  @Post('webhook/results')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Scanner webhook callback (internal)',
    description:
      'Called by the scanner service when processing completes. Authenticated via shared secret.',
  })
  @ApiResponse({ status: 200, description: 'Webhook received' })
  @ApiResponse({ status: 403, description: 'Invalid webhook secret' })
  async handleScannerWebhook(
    @Body() dto: ScannerWebhookDto,
    @Headers('x-webhook-secret') secret: string,
  ): Promise<{ received: boolean }> {
    const expectedSecret = this.configService.get<string>(
      'scanner.webhookSecret',
    );
    if (secret !== expectedSecret) {
      throw new ForbiddenException('Invalid webhook secret');
    }

    this.logger.log(
      `Webhook received for scan ${dto.scan_id} with status: ${dto.status}`,
    );
    await this.scansService.handleScannerCallback(dto);
    return { received: true };
  }

  @Post(':id/complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark scan upload as complete',
    description:
      'Called after all images have been uploaded to S3. Triggers the processing pipeline.',
  })
  @ApiParam({ name: 'id', description: 'Scan ID' })
  @ApiResponse({
    status: 200,
    description: 'Upload marked as complete',
    type: CompleteScanUploadResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Scan not found' })
  async completeScanUpload(
    @Request() req,
    @Param('id') scanId: string,
    @Body() dto: CompleteScanUploadDto,
  ): Promise<CompleteScanUploadResponseDto> {
    return this.scansService.completeScanUpload(
      req.user._id,
      scanId,
      dto.uploadedCount,
    );
  }

  @Get('my-scans')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all scans for the current user',
    description: 'Returns a list of all scans created by the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'List of scans',
    type: ScanListResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyScans(@Request() req): Promise<ScanListResponseDto> {
    const scans = await this.scansService.getUserScans(req.user._id);
    return {
      scans,
      total: scans.length,
    };
  }

  @Get('active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the active (most recent completed) scan',
    description:
      'Returns the most recently completed scan for the user, or null if none exists',
  })
  @ApiResponse({
    status: 200,
    description: 'Active scan or null',
    type: ScanResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getActiveScan(@Request() req): Promise<ScanResponseDto | null> {
    return this.scansService.getActiveScan(req.user._id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get scan details by ID',
    description: 'Returns detailed information about a specific scan',
  })
  @ApiParam({ name: 'id', description: 'Scan ID' })
  @ApiResponse({
    status: 200,
    description: 'Scan details',
    type: ScanResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - not your scan' })
  @ApiResponse({ status: 404, description: 'Scan not found' })
  async getScanById(
    @Request() req,
    @Param('id') scanId: string,
  ): Promise<ScanResponseDto> {
    return this.scansService.getScanById(req.user._id, scanId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a scan',
    description: 'Deletes a scan and all associated S3 objects',
  })
  @ApiParam({ name: 'id', description: 'Scan ID' })
  @ApiResponse({ status: 204, description: 'Scan deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - not your scan' })
  @ApiResponse({ status: 404, description: 'Scan not found' })
  async deleteScan(
    @Request() req,
    @Param('id') scanId: string,
  ): Promise<void> {
    await this.scansService.deleteScan(req.user._id, scanId);
  }
}
