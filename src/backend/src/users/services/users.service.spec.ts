import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getModelToken } from '@nestjs/mongoose';

function MockUserModel(this: any, data: any) {
  Object.assign(this, data);
  this.save = jest.fn().mockResolvedValue(this);
}
MockUserModel.findOne = jest.fn();
MockUserModel.findById = jest.fn();
MockUserModel.findByIdAndUpdate = jest.fn();
MockUserModel.findByIdAndDelete = jest.fn();

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken('User'), useValue: MockUserModel },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('create() should save user', async () => {
    const data = { name: 'John' };
    const result = await service.create(data);
    expect(result).toMatchObject(data);
    expect(result.save).toBeDefined();
  });

  it('findByGoogleId() should return user', async () => {
    (MockUserModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findByGoogleId('gid')).toBe('user');
  });

  it('findById() should return user', async () => {
    (MockUserModel.findById as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findById('id')).toBe('user');
  });

  it('findByEmail() should return user', async () => {
    (MockUserModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findByEmail('e@e.com')).toBe('user');
  });

  it('findByVerificationToken() should return user', async () => {
    (MockUserModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findByVerificationToken('token')).toBe('user');
  });

  it('update() should update and return user', async () => {
    (MockUserModel.findByIdAndUpdate as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.update('id', { name: 'Jane' })).toBe('user');
  });

  it('delete() should call findByIdAndDelete', async () => {
    (MockUserModel.findByIdAndDelete as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue(undefined),
    });
    await expect(service.delete('id')).resolves.toBeUndefined();
  });
});
  