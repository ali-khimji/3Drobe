import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { UsersService } from '../users/services/users.service';
import { EmailService } from '../config/email.service';
import { UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Get all pending tailor registrations
   */
  async getPendingTailors(): Promise<any[]> {
    const pendingTailors = await this.usersService.findMany({
      role: 'tailor',
      tailorStatus: 'pending',
    });

    return pendingTailors.map((tailor) => this.formatTailorResponse(tailor));
  }

  /**
   * Get all approved tailors
   */
  async getApprovedTailors(): Promise<any[]> {
    const approvedTailors = await this.usersService.findMany({
      role: 'tailor',
      tailorStatus: 'approved',
    });

    return approvedTailors.map((tailor) => this.formatTailorResponse(tailor));
  }

  /**
   * Get all rejected tailors
   */
  async getRejectedTailors(): Promise<any[]> {
    const rejectedTailors = await this.usersService.findMany({
      role: 'tailor',
      tailorStatus: 'rejected',
    });

    return rejectedTailors.map((tailor) => this.formatTailorResponse(tailor));
  }

  /**
   * Get a single tailor by ID
   */
  async getTailorById(tailorId: string): Promise<any> {
    const tailor = await this.usersService.findById(tailorId);

    if (!tailor) {
      throw new NotFoundException(`Tailor with ID ${tailorId} not found`);
    }

    if (tailor.role !== 'tailor') {
      throw new BadRequestException(`User ${tailorId} is not a tailor`);
    }

    return this.formatTailorResponse(tailor);
  }

  /**
   * Approve a tailor registration
   */
  async approveTailor(tailorId: string, adminId: string, adminName: string): Promise<any> {
    const tailor = await this.usersService.findById(tailorId);

    if (!tailor) {
      throw new NotFoundException(`Tailor with ID ${tailorId} not found`);
    }

    if (tailor.role !== 'tailor') {
      throw new BadRequestException(`User ${tailorId} is not a tailor`);
    }

    if (tailor.tailorStatus !== 'pending') {
      throw new BadRequestException(
        `Cannot approve tailor with status "${tailor.tailorStatus}". Only "pending" tailors can be approved.`,
      );
    }

    // Update tailor status
    tailor.tailorStatus = 'approved';
    tailor.tailorApprovedBy = adminId;
    tailor.tailorApprovedDate = new Date();
    await tailor.save();

    this.logger.log(`Tailor ${tailor.email} approved by admin ${adminName}`);

    // Send approval email to tailor
    await this.emailService.sendTailorApprovalEmail(tailor.email, tailor.name);

    // Notify admin
    await this.emailService.sendAdminTailorApprovalConfirmation(
      tailor.name,
      tailor.email,
      tailor.tailorDetails?.businessName || 'N/A',
    );

    return {
      message: 'Tailor approved successfully',
      tailor: this.formatTailorResponse(tailor),
    };
  }

  /**
   * Reject a tailor registration
   */
  async rejectTailor(
    tailorId: string,
    adminId: string,
    adminName: string,
    rejectionReason: string,
  ): Promise<any> {
    const tailor = await this.usersService.findById(tailorId);

    if (!tailor) {
      throw new NotFoundException(`Tailor with ID ${tailorId} not found`);
    }

    if (tailor.role !== 'tailor') {
      throw new BadRequestException(`User ${tailorId} is not a tailor`);
    }

    if (tailor.tailorStatus !== 'pending') {
      throw new BadRequestException(
        `Cannot reject tailor with status "${tailor.tailorStatus}". Only "pending" tailors can be rejected.`,
      );
    }

    // Update tailor status
    tailor.tailorStatus = 'rejected';
    tailor.tailorRejectionReason = rejectionReason;
    tailor.tailorRejectedDate = new Date();
    await tailor.save();

    this.logger.log(`Tailor ${tailor.email} rejected by admin ${adminName}: ${rejectionReason}`);

    // Send rejection email to tailor
    await this.emailService.sendTailorRejectionEmail(
      tailor.email,
      tailor.name,
      rejectionReason,
    );

    // Notify admin
    await this.emailService.sendAdminTailorRejectionConfirmation(
      tailor.name,
      tailor.email,
      tailor.tailorDetails?.businessName || 'N/A',
      rejectionReason,
    );

    return {
      message: 'Tailor rejected successfully',
      tailor: this.formatTailorResponse(tailor),
    };
  }

  /**
   * Delete a tailor account (only pending tailors)
   */
  async deleteTailorAccount(tailorId: string, adminName: string): Promise<any> {
    const tailor = await this.usersService.findById(tailorId);

    if (!tailor) {
      throw new NotFoundException(`Tailor with ID ${tailorId} not found`);
    }

    if (tailor.role !== 'tailor') {
      throw new BadRequestException(`User ${tailorId} is not a tailor`);
    }

    if (tailor.tailorStatus !== 'pending' && tailor.tailorStatus !== 'rejected') {
      throw new BadRequestException(
        `Cannot delete tailor with status "${tailor.tailorStatus}". Only "pending" or "rejected" tailors can be deleted.`,
      );
    }

    // Soft delete account
    tailor.accountStatus = 'deleted';
    await tailor.save();

    this.logger.log(`Tailor account ${tailor.email} deleted by admin ${adminName}`);

    return {
      message: 'Tailor account deleted successfully',
      tailorId: tailorId,
    };
  }

  /**
   * Restore a deleted tailor account (pending only)
   */
  async restoreTailorAccount(tailorId: string): Promise<any> {
    const tailor = await this.usersService.findById(tailorId);

    if (!tailor) {
      throw new NotFoundException(`Tailor with ID ${tailorId} not found`);
    }

    if (tailor.role !== 'tailor') {
      throw new BadRequestException(`User ${tailorId} is not a tailor`);
    }

    if (tailor.accountStatus !== 'deleted') {
      throw new BadRequestException(`Tailor account is not in deleted state`);
    }

    // Restore account
    tailor.accountStatus = 'active';
    await tailor.save();

    this.logger.log(`Tailor account ${tailor.email} restored`);

    return {
      message: 'Tailor account restored successfully',
      tailor: this.formatTailorResponse(tailor),
    };
  }

  /**
   * Get tailor statistics
   */
  async getTailorStatistics(): Promise<any> {
    const total = await this.usersService.count({ role: 'tailor' });
    const pending = await this.usersService.count({
      role: 'tailor',
      tailorStatus: 'pending',
    });
    const approved = await this.usersService.count({
      role: 'tailor',
      tailorStatus: 'approved',
    });
    const rejected = await this.usersService.count({
      role: 'tailor',
      tailorStatus: 'rejected',
    });

    return {
      total,
      pending,
      approved,
      rejected,
    };
  }

  /**
   * Format tailor response object
   */
  private formatTailorResponse(tailor: UserDocument): any {
    return {
      id: tailor._id?.toString?.() ?? tailor._id,
      name: tailor.name,
      email: tailor.email,
      tailorStatus: tailor.tailorStatus,
      tailorDetails: tailor.tailorDetails,
      tailorRegistrationDate: tailor.tailorRegistrationDate,
      tailorApprovedDate: tailor.tailorApprovedDate,
      tailorApprovedBy: tailor.tailorApprovedBy,
      tailorRejectionReason: tailor.tailorRejectionReason,
      tailorRejectedDate: tailor.tailorRejectedDate,
      accountStatus: tailor.accountStatus,
      isEmailVerified: tailor.isEmailVerified,
      lastLogin: tailor.lastLogin,
    };
  }
}
