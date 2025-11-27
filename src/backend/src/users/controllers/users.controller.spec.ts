import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from '../services/users.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { UpdateUserDto } from '../dto/update-user.dto';
import { NotFoundException } from '@nestjs/common';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: any;

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getMe', () => {
    it('should return user if found', async () => {
      usersService.findById.mockResolvedValue({ _id: '1', name: 'Jane' });
      const req = { user: { _id: '1' } };
      expect(await controller.getMe(req)).toEqual({ _id: '1', name: 'Jane' });
    });
    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      const req = { user: { _id: '1' } };
      await expect(controller.getMe(req)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserById', () => {
    it('should return user if found', async () => {
      usersService.findById.mockResolvedValue({ _id: '2', name: 'Jane' });
      expect(await controller.getUserById('2')).toEqual({ _id: '2', name: 'Jane' });
    });
    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      await expect(controller.getUserById('2')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateMe', () => {
    it('should return updated user if found', async () => {
      usersService.update.mockResolvedValue({ _id: '1', name: 'Updated' });
      const req = { user: { _id: '1' } };
      const dto: UpdateUserDto = { name: 'Updated' };
      expect(await controller.updateMe(req, dto)).toEqual({ _id: '1', name: 'Updated' });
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
      await expect(controller.deleteMe(req)).resolves.toBeUndefined();
    });
    it('should throw NotFoundException if not found', async () => {
      usersService.findById.mockResolvedValue(null);
      const req = { user: { _id: '1' } };
      await expect(controller.deleteMe(req)).rejects.toThrow(NotFoundException);
    });
  });
});
