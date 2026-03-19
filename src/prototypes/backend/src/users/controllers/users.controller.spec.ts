import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from '../services/users.service';
import { EmailService } from '../../config/email.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { UpdateUserDto } from '../dto/update-user.dto';
import { CreateTailorDto } from '../dto/create-tailor.dto';
import { AdminUpdateUserDto } from '../dto/admin-update-user.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: any;
  let emailService: any;

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      getPreferences: jest.fn(),
      updatePreferences: jest.fn(),
    };

    emailService = {
      sendTailorAccountEmail: jest.fn().mockResolvedValue(true),
      sendVerificationEmail: jest.fn().mockResolvedValue(true),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(true),
      sendTailorApprovalEmail: jest.fn().mockResolvedValue(true),
      sendTailorRejectionEmail: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersService },
        { provide: EmailService, useValue: emailService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(AdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getMe', () => {
    it('should return sanitized user if found', async () => {
      const mockUser = {
        _id: '1',
        name: 'Jane',
        email: 'jane@test.com',
        password: 'hashed',
        role: 'customer',
        toObject: () => ({
          _id: '1',
          name: 'Jane',
          email: 'jane@test.com',
          password: 'hashed',
          role: 'customer',
          __v: 0,
        }),
      };
      usersService.findById.mockResolvedValue(mockUser);
      const req = { user: { _id: '1' } };

      const result = await controller.getMe(req);

      expect(result).not.toHaveProperty('password');
      expect(result).not.toHaveProperty('__v');
      expect(result._id).toBe('1');
      expect(result.name).toBe('Jane');
    });

    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      const req = { user: { _id: '1' } };
      await expect(controller.getMe(req)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserById', () => {
    it('should return sanitized user if found', async () => {
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        name: 'Jane',
        toObject: () => ({
          _id: '674a1b2c3d4e5f6a7b8c9d0e',
          name: 'Jane',
          password: 'hashed',
          __v: 0,
        }),
      };
      usersService.findById.mockResolvedValue(mockUser);

      const result = await controller.getUserById('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result).not.toHaveProperty('password');
      expect(result).not.toHaveProperty('__v');
      expect(result.name).toBe('Jane');
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(controller.getUserById('invalid-id')).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      await expect(controller.getUserById('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateMe', () => {
    it('should return sanitized updated user if found', async () => {
      const mockUser = {
        _id: '1',
        name: 'Updated',
        toObject: () => ({
          _id: '1',
          name: 'Updated',
          password: 'hashed',
        }),
      };
      usersService.update.mockResolvedValue(mockUser);
      const req = { user: { _id: '1' } };
      const dto: UpdateUserDto = { name: 'Updated' };

      const result = await controller.updateMe(req, dto);

      expect(result).not.toHaveProperty('password');
      expect(result.name).toBe('Updated');
    });

    it('should throw NotFoundException if not found', async () => {
      usersService.update.mockResolvedValue(null);
      const req = { user: { _id: '1' } };
      const dto: UpdateUserDto = { name: 'Updated' };
      await expect(controller.updateMe(req, dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteMe', () => {
    it('should delete user if found', async () => {
      usersService.findById.mockResolvedValue({ _id: '1' });
      usersService.delete.mockResolvedValue(undefined);
      const req = { user: { _id: '1' } };

      const result = await controller.deleteMe(req);

      expect(result).toEqual({ message: 'User deleted successfully' });
    });

    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      const req = { user: { _id: '1' } };
      await expect(controller.deleteMe(req)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAllUsers', () => {
    it('should return paginated list of users', async () => {
      const mockUsers = [
        { _id: '1', name: 'User1', toObject: () => ({ _id: '1', name: 'User1' }) },
        { _id: '2', name: 'User2', toObject: () => ({ _id: '2', name: 'User2' }) },
      ];
      usersService.findAll.mockResolvedValue(mockUsers);
      usersService.count.mockResolvedValue(2);

      const result = await controller.getAllUsers();

      expect(result.users).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.page).toBe(1);
    });

    it('should filter by role', async () => {
      const mockUsers = [
        { _id: '1', name: 'Tailor1', role: 'tailor', toObject: () => ({ _id: '1', name: 'Tailor1', role: 'tailor' }) },
      ];
      usersService.findAll.mockResolvedValue(mockUsers);
      usersService.count.mockResolvedValue(1);

      const result = await controller.getAllUsers('tailor');

      expect(usersService.findAll).toHaveBeenCalledWith({ role: 'tailor' }, 0, 20);
      expect(result.users).toHaveLength(1);
    });
  });

  describe('createTailor', () => {
    it('should create a tailor account', async () => {
      const dto: CreateTailorDto = {
        name: 'New Tailor',
        email: 'tailor@test.com',
        password: 'TailorPass123!',
      };
      const mockTailor = {
        _id: '1',
        name: 'New Tailor',
        email: 'tailor@test.com',
        role: 'tailor',
        toObject: () => ({
          _id: '1',
          name: 'New Tailor',
          email: 'tailor@test.com',
          role: 'tailor',
        }),
      };
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(mockTailor);
      const req = { user: { name: 'Admin' } };

      const result = await controller.createTailor(dto, req);

      expect(result.name).toBe('New Tailor');
      expect(result.role).toBe('tailor');
    });

    it('should throw BadRequestException if email exists', async () => {
      const dto: CreateTailorDto = {
        name: 'New Tailor',
        email: 'existing@test.com',
        password: 'TailorPass123!',
      };
      usersService.findByEmail.mockResolvedValue({ _id: '1' });
      const req = { user: { name: 'Admin' } };

      await expect(controller.createTailor(dto, req)).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateUserById', () => {
    it('should update user by id', async () => {
      const dto: AdminUpdateUserDto = { name: 'Updated Name' };
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        name: 'Updated Name',
        toObject: () => ({
          _id: '674a1b2c3d4e5f6a7b8c9d0e',
          name: 'Updated Name',
        }),
      };
      usersService.update.mockResolvedValue(mockUser);

      const result = await controller.updateUserById('674a1b2c3d4e5f6a7b8c9d0e', dto);

      expect(result.name).toBe('Updated Name');
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.update.mockResolvedValue(null);

      await expect(controller.updateUserById('674a1b2c3d4e5f6a7b8c9d0e', { name: 'Test' }))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('suspendUser', () => {
    it('should suspend user account', async () => {
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        accountStatus: 'suspended',
        toObject: () => ({
          _id: '674a1b2c3d4e5f6a7b8c9d0e',
          accountStatus: 'suspended',
        }),
      };
      usersService.update.mockResolvedValue(mockUser);

      const result = await controller.suspendUser('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result.accountStatus).toBe('suspended');
      expect(usersService.update).toHaveBeenCalledWith('674a1b2c3d4e5f6a7b8c9d0e', { accountStatus: 'suspended' });
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.update.mockResolvedValue(null);

      await expect(controller.suspendUser('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });
  });

  describe('activateUser', () => {
    it('should activate user account', async () => {
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        accountStatus: 'active',
        toObject: () => ({
          _id: '674a1b2c3d4e5f6a7b8c9d0e',
          accountStatus: 'active',
        }),
      };
      usersService.update.mockResolvedValue(mockUser);

      const result = await controller.activateUser('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result.accountStatus).toBe('active');
      expect(usersService.update).toHaveBeenCalledWith('674a1b2c3d4e5f6a7b8c9d0e', { accountStatus: 'active' });
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.update.mockResolvedValue(null);

      await expect(controller.activateUser('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteUserById', () => {
    it('should delete user by id', async () => {
      usersService.findById.mockResolvedValue({ _id: '674a1b2c3d4e5f6a7b8c9d0e' });
      usersService.delete.mockResolvedValue(undefined);

      const result = await controller.deleteUserById('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result).toEqual({ message: 'User deleted successfully' });
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(controller.deleteUserById('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });
  });

  describe('approveTailor', () => {
    it('should approve a pending tailor', async () => {
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        name: 'John Tailor',
        email: 'tailor@test.com',
        role: 'tailor',
        accountStatus: 'pending',
        toObject: function() { return this; },
      };
      usersService.findById.mockResolvedValue(mockUser);
      usersService.update.mockResolvedValue({ ...mockUser, accountStatus: 'active', toObject: function() { return this; } });

      const result = await controller.approveTailor('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result.accountStatus).toBe('active');
      expect(emailService.sendTailorApprovalEmail).toHaveBeenCalledWith('tailor@test.com', 'John Tailor');
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(controller.approveTailor('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if not a pending tailor', async () => {
      usersService.findById.mockResolvedValue({ role: 'customer', accountStatus: 'active' });

      await expect(controller.approveTailor('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(BadRequestException);
    });
  });

  describe('rejectTailor', () => {
    it('should reject a pending tailor', async () => {
      const mockUser = {
        _id: '674a1b2c3d4e5f6a7b8c9d0e',
        name: 'John Tailor',
        email: 'tailor@test.com',
        role: 'tailor',
        accountStatus: 'pending',
      };
      usersService.findById.mockResolvedValue(mockUser);
      usersService.delete.mockResolvedValue(undefined);

      const result = await controller.rejectTailor('674a1b2c3d4e5f6a7b8c9d0e');

      expect(result.message).toContain('rejected');
      expect(emailService.sendTailorRejectionEmail).toHaveBeenCalledWith('tailor@test.com', 'John Tailor');
    });

    it('should throw NotFoundException if user not found', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(controller.rejectTailor('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if not a pending tailor', async () => {
      usersService.findById.mockResolvedValue({ role: 'tailor', accountStatus: 'active' });

      await expect(controller.rejectTailor('674a1b2c3d4e5f6a7b8c9d0e')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getMyPreferences', () => {
    it('should return user preferences', async () => {
      const req = { user: { _id: 'user1' } };
      const prefs = { preferredStyles: ['slim'], preferredColors: ['navy'] };
      usersService.getPreferences.mockResolvedValue(prefs);

      const result = await controller.getMyPreferences(req);

      expect(result).toEqual(prefs);
    });

    it('should return default preferences when none exist', async () => {
      const req = { user: { _id: 'user1' } };
      usersService.getPreferences.mockResolvedValue(null);

      const result = await controller.getMyPreferences(req);

      expect(result.preferredStyles).toEqual([]);
      expect(result.preferredColors).toEqual([]);
    });
  });

  describe('updateMyPreferences', () => {
    it('should update user preferences', async () => {
      const req = { user: { _id: 'user1' } };
      const prefs = { preferredStyles: ['classic'] };
      usersService.updatePreferences.mockResolvedValue({ ...prefs, userId: 'user1' });

      const result = await controller.updateMyPreferences(req, prefs);

      expect(result).toBeDefined();
      expect(usersService.updatePreferences).toHaveBeenCalledWith('user1', prefs);
    });
  });
});
