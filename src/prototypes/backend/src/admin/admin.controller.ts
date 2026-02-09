import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  Logger,
  Req,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiTags,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ApproveTailorDto } from './dto/approve-tailor.dto';
import { RejectTailorDto } from './dto/reject-tailor.dto';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(private readonly adminService: AdminService) {}

  /**
   * GET /admin/tailors/pending
   * Get all pending tailor registrations
   */
  @Get('tailors/pending')
  @ApiOperation({
    summary: 'Get all pending tailor registrations',
    description: 'Retrieves a list of all tailors pending admin approval',
  })
  @ApiResponse({
    status: 200,
    description: 'List of pending tailors',
    schema: {
      example: [
        {
          id: '507f1f77bcf86cd799439011',
          name: 'John Tailor',
          email: 'john@example.com',
          tailorStatus: 'pending',
          tailorDetails: {
            businessName: 'Premium Tailors',
            yearsOfExperience: 10,
          },
          tailorRegistrationDate: '2026-02-09T10:00:00Z',
        },
      ],
    },
  })
  async getPendingTailors() {
    this.logger.log('Admin requested pending tailors list');
    return await this.adminService.getPendingTailors();
  }

  /**
   * GET /admin/tailors/approved
   * Get all approved tailors
   */
  @Get('tailors/approved')
  @ApiOperation({
    summary: 'Get all approved tailors',
    description: 'Retrieves a list of all approved tailors',
  })
  @ApiResponse({ status: 200, description: 'List of approved tailors' })
  async getApprovedTailors() {
    this.logger.log('Admin requested approved tailors list');
    return await this.adminService.getApprovedTailors();
  }

  /**
   * GET /admin/tailors/rejected
   * Get all rejected tailors
   */
  @Get('tailors/rejected')
  @ApiOperation({
    summary: 'Get all rejected tailors',
    description: 'Retrieves a list of all rejected tailors',
  })
  @ApiResponse({ status: 200, description: 'List of rejected tailors' })
  async getRejectedTailors() {
    this.logger.log('Admin requested rejected tailors list');
    return await this.adminService.getRejectedTailors();
  }

  /**
   * GET /admin/tailors/:id
   * Get a single tailor by ID
   */
  @Get('tailors/:id')
  @ApiOperation({
    summary: 'Get tailor details',
    description: 'Retrieve full details of a specific tailor',
  })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'Tailor details',
  })
  @ApiResponse({ status: 404, description: 'Tailor not found' })
  async getTailorById(@Param('id') tailorId: string) {
    this.logger.log(`Admin requested details for tailor ${tailorId}`);
    return await this.adminService.getTailorById(tailorId);
  }

  /**
   * POST /admin/tailors/:id/approve
   * Approve a tailor registration
   */
  @Post('tailors/:id/approve')
  @ApiOperation({
    summary: 'Approve tailor registration',
    description: 'Approve a pending tailor registration. Tailor will receive approval email.',
  })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'Tailor approved successfully',
    schema: {
      example: {
        message: 'Tailor approved successfully',
        tailor: {
          id: '507f1f77bcf86cd799439011',
          name: 'John Tailor',
          email: 'john@example.com',
          tailorStatus: 'approved',
          tailorApprovedDate: '2026-02-09T11:00:00Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid tailor status' })
  @ApiResponse({ status: 404, description: 'Tailor not found' })
  async approveTailor(@Param('id') tailorId: string, @Req() request: any) {
    const adminId = request.user.sub;
    const adminName = request.user.name || 'Admin';

    this.logger.log(`Admin ${adminName} approved tailor ${tailorId}`);
    return await this.adminService.approveTailor(tailorId, adminId, adminName);
  }

  /**
   * POST /admin/tailors/:id/reject
   * Reject a tailor registration
   */
  @Post('tailors/:id/reject')
  @ApiOperation({
    summary: 'Reject tailor registration',
    description: 'Reject a pending tailor registration. Tailor will receive rejection email with reason.',
  })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiBody({ type: RejectTailorDto })
  @ApiResponse({
    status: 200,
    description: 'Tailor rejected successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid tailor status' })
  @ApiResponse({ status: 404, description: 'Tailor not found' })
  async rejectTailor(
    @Param('id') tailorId: string,
    @Body() body: RejectTailorDto,
    @Req() request: any,
  ) {
    const adminId = request.user.sub;
    const adminName = request.user.name || 'Admin';

    this.logger.log(`Admin ${adminName} rejected tailor ${tailorId}`);
    return await this.adminService.rejectTailor(
      tailorId,
      adminId,
      adminName,
      body.rejectionReason,
    );
  }

  /**
   * DELETE /admin/tailors/:id
   * Delete a tailor account
   */
  @Delete('tailors/:id')
  @ApiOperation({
    summary: 'Delete tailor account',
    description: 'Soft delete a pending or rejected tailor account',
  })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'Tailor account deleted successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid tailor status' })
  @ApiResponse({ status: 404, description: 'Tailor not found' })
  async deleteTailorAccount(@Param('id') tailorId: string, @Req() request: any) {
    const adminName = request.user.name || 'Admin';

    this.logger.log(`Admin ${adminName} deleted tailor account ${tailorId}`);
    return await this.adminService.deleteTailorAccount(tailorId, adminName);
  }

  /**
   * PATCH /admin/tailors/:id/restore
   * Restore a deleted tailor account
   */
  @Patch('tailors/:id/restore')
  @ApiOperation({
    summary: 'Restore tailor account',
    description: 'Restore a previously deleted tailor account',
  })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'Tailor account restored successfully',
  })
  @ApiResponse({ status: 404, description: 'Tailor not found' })
  async restoreTailorAccount(@Param('id') tailorId: string) {
    this.logger.log(`Restoring tailor account ${tailorId}`);
    return await this.adminService.restoreTailorAccount(tailorId);
  }

  /**
   * GET /admin/tailors/statistics
   * Get tailor registration statistics
   */
  @Get('statistics/tailors')
  @ApiOperation({
    summary: 'Get tailor statistics',
    description: 'Retrieve statistics on tailor registrations (total, pending, approved, rejected)',
  })
  @ApiResponse({
    status: 200,
    description: 'Tailor statistics',
    schema: {
      example: {
        total: 15,
        pending: 3,
        approved: 10,
        rejected: 2,
      },
    },
  })
  async getTailorStatistics() {
    this.logger.log('Admin requested tailor statistics');
    return await this.adminService.getTailorStatistics();
  }
}
