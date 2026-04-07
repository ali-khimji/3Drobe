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
MockUserModel.find = jest.fn();
MockUserModel.countDocuments = jest.fn();

function MockUserPreferencesModel(this: any, data: any) {
  Object.assign(this, data);
  this.save = jest.fn().mockResolvedValue(this);
}
MockUserPreferencesModel.findOne = jest.fn();
MockUserPreferencesModel.findOneAndUpdate = jest.fn();

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken('User'), useValue: MockUserModel },
        { provide: getModelToken('UserPreferences'), useValue: MockUserPreferencesModel },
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

  it('findByAppleId() should return user', async () => {
    (MockUserModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findByAppleId('apple-id')).toBe('user');
  });

  it('findOne() should return user', async () => {
    (MockUserModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue('user'),
    });
    expect(await service.findOne({ email: 'a@b.com' })).toBe('user');
  });

  it('findMany() should return users', async () => {
    (MockUserModel.find as jest.Mock).mockReturnValue({
      sort: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(['user1', 'user2']),
      }),
    });
    const result = await service.findMany({});
    expect(result).toEqual(['user1', 'user2']);
  });

  it('findAll() should return paginated users', async () => {
    (MockUserModel.find as jest.Mock).mockReturnValue({
      skip: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(['user1']),
          }),
        }),
      }),
    });
    const result = await service.findAll({}, 0, 20);
    expect(result).toEqual(['user1']);
  });

  it('count() should return count', async () => {
    (MockUserModel.countDocuments as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue(5),
    });
    expect(await service.count({})).toBe(5);
  });

  it('update() with profile should merge existing data', async () => {
    const existingUser = {
      profile: {
        phone: '555-1234',
        address: { street: '123 Main St', city: 'NYC', state: 'NY', postalCode: '10001', country: 'USA' },
        stylePreferences: { preferredColors: ['blue'], preferredStyles: ['slim'], formalVsCasual: 'formal' },
      },
    };
    (MockUserModel.findById as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue(existingUser),
    });
    (MockUserModel.findByIdAndUpdate as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue({ ...existingUser, profile: { ...existingUser.profile, phone: '555-9999' } }),
    });

    const result = await service.update('id', { profile: { phone: '555-9999' } });
    expect(result).toBeDefined();
  });

  it('getPreferences() should return user preferences', async () => {
    (MockUserPreferencesModel.findOne as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue({ preferredStyles: ['slim'] }),
    });
    const result = await service.getPreferences('507f1f77bcf86cd799439011');
    expect(result).toBeDefined();
  });

  it('updatePreferences() should upsert preferences', async () => {
    const updatedPrefs = { preferredStyles: ['classic'], userId: '507f1f77bcf86cd799439011' };
    (MockUserPreferencesModel.findOneAndUpdate as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue(updatedPrefs),
    });
    const result = await service.updatePreferences('507f1f77bcf86cd799439011', { preferredStyles: ['classic'] });
    expect(result).toBeDefined();
  });

  it('updatePreferences() should throw NotFoundException when update fails', async () => {
    (MockUserPreferencesModel.findOneAndUpdate as jest.Mock).mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await expect(service.updatePreferences('507f1f77bcf86cd799439011', {})).rejects.toThrow();
  });
});