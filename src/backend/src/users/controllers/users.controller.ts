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
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { UsersService } from '../services/users.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { UpdateUserDto } from '../dto/update-user.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, description: 'Current user object', schema: { example: { _id: '...', name: 'John Doe', email: 'john@example.com', avatarUrl: '...', googleId: '...', createdAt: '...', updatedAt: '...' } } })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getMe(@Req() req: any) {
    const user = await this.usersService.findById(req.user._id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User object', schema: { example: { _id: '...', name: 'John Doe', email: 'john@example.com', avatarUrl: '...', googleId: '...', createdAt: '...', updatedAt: '...' } } })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch('me')
  @ApiOperation({ summary: 'Update current authenticated user' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'Updated user object', schema: { example: { _id: '...', name: 'Jane Doe', email: 'jane@example.com', avatarUrl: '...', googleId: '...', createdAt: '...', updatedAt: '...' } } })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateMe(
    @Req() req: any,
    @Body() updateDto: UpdateUserDto,
  ) {
    const updated = await this.usersService.update(req.user._id, updateDto);
    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('me')
  @ApiOperation({ summary: 'Delete current authenticated user' })
  @ApiResponse({ status: 200, description: 'User deleted', schema: { example: { message: 'User deleted' } } })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteMe(@Req() req: any) {
    const user = await this.usersService.findById(req.user._id);
    if (!user) throw new NotFoundException('User not found');
    await this.usersService.delete(req.user._id);
    return { message: 'User deleted' };
  }
}
