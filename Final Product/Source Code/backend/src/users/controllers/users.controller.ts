import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  Delete,
  UseGuards,
  Req,
  NotFoundException,
  Put,
  BadRequestException,
  Post,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { UsersService } from '../services/users.service';
import { EmailService } from '../../config/email.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { CreateTailorDto } from '../dto/create-tailor.dto';
import { AdminUpdateUserDto } from '../dto/admin-update-user.dto';
import { UsersListResponseDto } from '../dto/users-list-response.dto';
import { UpdateUserPreferencesDto, UserPreferencesResponseDto } from '../../recommendations/dto/user-preferences.dto';
import { Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID format');
    }
  }

  // Helper to format user response
  private formatUserResponse(user: any): UserResponseDto {
    const userObj = user.toObject ? user.toObject() : user;
    return {
      _id: userObj._id,
      name: userObj.name,
      email: userObj.email,
      role: userObj.role,
      avatarUrl: userObj.avatarUrl || null,
      isEmailVerified: userObj.isEmailVerified,
      accountStatus: userObj.accountStatus,
      profile: {
        phone: userObj.profile?.phone || null,
        address: {
          street: userObj.profile?.address?.street || null,
          city: userObj.profile?.address?.city || null,
          state: userObj.profile?.address?.state || null,
          postalCode: userObj.profile?.address?.postalCode || null,
          country: userObj.profile?.address?.country || null,
        },
        stylePreferences: {
          preferredColors: userObj.profile?.stylePreferences?.preferredColors || null,
          preferredStyles: userObj.profile?.stylePreferences?.preferredStyles || null,
          formalVsCasual: userObj.profile?.stylePreferences?.formalVsCasual || null,
        },
      },
      lastLogin: userObj.lastLogin,
      createdAt: userObj.createdAt,
      updatedAt: userObj.updatedAt,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user with profile' })
  @ApiResponse({ status: 200, description: 'Current user object with profile', type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getMe(@Req() req: any): Promise<UserResponseDto> {
    const user = await this.usersService.findById(req.user._id);
    if (!user) throw new NotFoundException('User not found');
    return this.formatUserResponse(user);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Get('admin/all')
  @ApiOperation({ summary: 'Get all users (Admin only)' })
  @ApiQuery({ name: 'role', required: false, enum: ['admin', 'customer', 'tailor'], description: 'Filter by user role' })
  @ApiQuery({ name: 'accountStatus', required: false, enum: ['active', 'suspended', 'deleted', 'pending'], description: 'Filter by account status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Results per page (default: 20)' })
  @ApiResponse({ status: 200, description: 'List of users with pagination', type: UsersListResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getAllUsers(
    @Query('role') role?: string,
    @Query('accountStatus') accountStatus?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = {};
    if (role) filter.role = role;
    if (accountStatus) filter.accountStatus = accountStatus;

    const users = await this.usersService.findAll(filter, skip, limitNum);
    const total = await this.usersService.count(filter);

    return {
      users: users.map(user => this.formatUserResponse(user)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Post('admin/tailor')
  @ApiOperation({ summary: 'Create a tailor account (Admin only)' })
  @ApiBody({ type: CreateTailorDto })
  @ApiResponse({ status: 201, description: 'Tailor account created', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Email already exists or invalid input' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async createTailor(
    @Body() createTailorDto: CreateTailorDto,
    @Req() req: any,
  ): Promise<UserResponseDto> {
    const existingUser = await this.usersService.findByEmail(createTailorDto.email);
    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(createTailorDto.password, 10);

    const tailor = await this.usersService.create({
      name: createTailorDto.name,
      email: createTailorDto.email,
      password: hashedPassword,
      role: 'tailor',
      isEmailVerified: true,
      accountStatus: 'active',
      profile: createTailorDto.phone ? { phone: createTailorDto.phone } : {},
    });

    // Send email notification to the new tailor with their credentials
    try {
      await this.emailService.sendTailorAccountEmail(
        createTailorDto.email,
        createTailorDto.password, // Send plain password in email
        req.user.name, // Admin who created the account
      );
    } catch (error) {
      // Log error but don't fail the account creation
      this.logger.error('Failed to send tailor account email:', error);
    }

    return this.formatUserResponse(tailor);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User object', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid user ID format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id') id: string): Promise<UserResponseDto> {
    this.validateObjectId(id);
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return this.formatUserResponse(user);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Patch('admin/:id')
  @ApiOperation({ summary: 'Update any user including role and status (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiBody({ type: AdminUpdateUserDto })
  @ApiResponse({ status: 200, description: 'Updated user object', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid user ID format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUserById(
    @Param('id') id: string,
    @Body() updateDto: AdminUpdateUserDto,
  ): Promise<UserResponseDto> {
    this.validateObjectId(id);
    const updated = await this.usersService.update(id, updateDto);
    if (!updated) throw new NotFoundException('User not found');
    return this.formatUserResponse(updated);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Patch('admin/:id/suspend')
  @ApiOperation({ summary: 'Suspend a user account (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User account suspended', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid user ID format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async suspendUser(@Param('id') id: string): Promise<UserResponseDto> {
    this.validateObjectId(id);
    const updated = await this.usersService.update(id, { accountStatus: 'suspended' });
    if (!updated) throw new NotFoundException('User not found');
    return this.formatUserResponse(updated);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Patch('admin/:id/activate')
  @ApiOperation({ summary: 'Activate a suspended user account (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User account activated', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid user ID format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async activateUser(@Param('id') id: string): Promise<UserResponseDto> {
    this.validateObjectId(id);
    const updated = await this.usersService.update(id, { accountStatus: 'active' });
    if (!updated) throw new NotFoundException('User not found');
    return this.formatUserResponse(updated);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Patch('admin/:id/approve')
  @ApiOperation({ summary: 'Approve a pending tailor account (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Tailor account approved', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'User is not a pending tailor' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async approveTailor(@Param('id') id: string): Promise<UserResponseDto> {
    this.validateObjectId(id);
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== 'tailor' || user.accountStatus !== 'pending') {
      throw new BadRequestException('User is not a pending tailor');
    }

    const updated = await this.usersService.update(id, { accountStatus: 'active' });
    if (!updated) throw new NotFoundException('User not found');

    try {
      await this.emailService.sendTailorApprovalEmail(user.email, user.name);
    } catch (error) {
      this.logger.error('Failed to send tailor approval email:', error);
    }

    return this.formatUserResponse(updated);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Patch('admin/:id/reject')
  @ApiOperation({ summary: 'Reject a pending tailor account (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Tailor account rejected and deleted' })
  @ApiResponse({ status: 400, description: 'User is not a pending tailor' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async rejectTailor(@Param('id') id: string) {
    this.validateObjectId(id);
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== 'tailor' || user.accountStatus !== 'pending') {
      throw new BadRequestException('User is not a pending tailor');
    }

    try {
      await this.emailService.sendTailorRejectionEmail(user.email, user.name);
    } catch (error) {
      this.logger.error('Failed to send tailor rejection email:', error);
    }

    await this.usersService.delete(id);
    return { message: 'Tailor account rejected and removed' };
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Delete('admin/:id')
  @ApiOperation({ summary: 'Delete any user account (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User account deleted' })
  @ApiResponse({ status: 400, description: 'Invalid user ID format' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUserById(@Param('id') id: string) {
    this.validateObjectId(id);
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    await this.usersService.delete(id);
    return { message: 'User deleted successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch('me')
  @ApiOperation({ summary: 'Update current authenticated user (name, email, avatar, or profile data)' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'Updated user object with profile', type: UserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateMe(
    @Req() req: any,
    @Body() updateDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const updated = await this.usersService.update(req.user._id, updateDto);
    if (!updated) throw new NotFoundException('User not found');
    return this.formatUserResponse(updated);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('me')
  @ApiOperation({ summary: 'Delete current authenticated user' })
  @ApiResponse({ status: 200, description: 'User deleted' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteMe(@Req() req: any) {
    const user = await this.usersService.findById(req.user._id);
    if (!user) throw new NotFoundException('User not found');
    await this.usersService.delete(req.user._id);
    return { message: 'User deleted successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('me/preferences')
  @ApiOperation({ summary: 'Get current user preferences' })
  @ApiResponse({ status: 200, description: 'User preferences' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyPreferences(@Req() req: any) {
    const preferences = await this.usersService.getPreferences(req.user._id);
    if (!preferences) {
      return {
        preferredStyles: [],
        preferredColors: [],
        preferredFabrics: [],
        priceRange: { min: 0, max: 0 },
        occasions: [],
      };
    }
    return preferences;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Put('me/preferences')
  @ApiOperation({ summary: 'Update current user preferences' })
  @ApiResponse({ status: 200, description: 'Updated preferences' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateMyPreferences(@Req() req: any, @Body() preferences: any) {
    const updated = await this.usersService.updatePreferences(req.user._id, preferences);
    return updated;
  }
}

