import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { S3Service } from './s3.service';

// Mock AWS SDK
jest.mock('aws-sdk', () => {
  const mockS3Instance = {
    getSignedUrlPromise: jest.fn().mockResolvedValue('https://s3.example.com/signed-url'),
    deleteObject: jest.fn().mockReturnValue({ promise: jest.fn().mockResolvedValue({}) }),
    deleteObjects: jest.fn().mockReturnValue({ promise: jest.fn().mockResolvedValue({}) }),
    headObject: jest.fn().mockReturnValue({ promise: jest.fn().mockResolvedValue({}) }),
    listObjectsV2: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({ Contents: [{ Key: 'test-key' }] }),
    }),
  };

  return {
    S3: jest.fn().mockImplementation(() => mockS3Instance),
    __mockS3Instance: mockS3Instance,
  };
});

const AWS = require('aws-sdk');

describe('S3Service', () => {
  let service: S3Service;
  let mockConfigService: any;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn((key: string) => {
        const config: Record<string, any> = {
          'aws.accessKeyId': 'test-access-key',
          'aws.secretAccessKey': 'test-secret-key',
          'aws.region': 'us-east-1',
          'aws.s3.bucket': 'test-bucket',
          'aws.s3.uploadUrlExpiration': 3600,
          'aws.s3.downloadUrlExpiration': 86400,
        };
        return config[key];
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        S3Service,
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<S3Service>(S3Service);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSignedUploadUrl', () => {
    it('should generate a signed upload URL', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.getSignedUrlPromise.mockResolvedValue('https://s3.example.com/upload');

      const result = await service.getSignedUploadUrl({
        key: 'test/key.jpg',
        contentType: 'image/jpeg',
      });

      expect(result).toBe('https://s3.example.com/upload');
      expect(mockS3.getSignedUrlPromise).toHaveBeenCalledWith('putObject', expect.objectContaining({
        Key: 'test/key.jpg',
        ContentType: 'image/jpeg',
      }));
    });

    it('should use default content type', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.getSignedUrlPromise.mockResolvedValue('https://s3.example.com/upload');

      await service.getSignedUploadUrl({ key: 'test/key' });

      expect(mockS3.getSignedUrlPromise).toHaveBeenCalledWith('putObject', expect.objectContaining({
        ContentType: 'application/octet-stream',
      }));
    });

    it('should throw error on S3 failure', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.getSignedUrlPromise.mockRejectedValue(new Error('S3 error'));

      await expect(
        service.getSignedUploadUrl({ key: 'test/key.jpg' }),
      ).rejects.toThrow('S3 error');
    });
  });

  describe('getSignedDownloadUrl', () => {
    it('should generate a signed download URL', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.getSignedUrlPromise.mockResolvedValue('https://s3.example.com/download');

      const result = await service.getSignedDownloadUrl({ key: 'test/key.jpg' });

      expect(result).toBe('https://s3.example.com/download');
      expect(mockS3.getSignedUrlPromise).toHaveBeenCalledWith('getObject', expect.objectContaining({
        Key: 'test/key.jpg',
      }));
    });
  });

  describe('getBatchSignedUploadUrls', () => {
    it('should generate multiple upload URLs', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.getSignedUrlPromise.mockResolvedValue('https://s3.example.com/upload');

      const result = await service.getBatchSignedUploadUrls(
        ['key1', 'key2', 'key3'],
        'image/jpeg',
      );

      expect(result).toHaveLength(3);
      expect(result[0]).toHaveProperty('key', 'key1');
      expect(result[0]).toHaveProperty('uploadUrl');
    });
  });

  describe('deleteObject', () => {
    it('should delete an object from S3', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.deleteObject.mockReturnValue({ promise: jest.fn().mockResolvedValue({}) });

      await service.deleteObject('test-key');

      expect(mockS3.deleteObject).toHaveBeenCalledWith(expect.objectContaining({
        Key: 'test-key',
      }));
    });

    it('should throw error on S3 failure', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.deleteObject.mockReturnValue({ promise: jest.fn().mockRejectedValue(new Error('Delete failed')) });

      await expect(service.deleteObject('key')).rejects.toThrow('Delete failed');
    });
  });

  describe('deleteObjects', () => {
    it('should delete multiple objects', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.deleteObjects.mockReturnValue({ promise: jest.fn().mockResolvedValue({}) });

      await service.deleteObjects(['key1', 'key2']);

      expect(mockS3.deleteObjects).toHaveBeenCalled();
    });

    it('should do nothing for empty array', async () => {
      const mockS3 = AWS.__mockS3Instance;

      await service.deleteObjects([]);

      expect(mockS3.deleteObjects).not.toHaveBeenCalled();
    });
  });

  describe('objectExists', () => {
    it('should return true when object exists', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.headObject.mockReturnValue({ promise: jest.fn().mockResolvedValue({}) });

      const result = await service.objectExists('test-key');

      expect(result).toBe(true);
    });

    it('should return false when object not found', async () => {
      const mockS3 = AWS.__mockS3Instance;
      const notFoundError: any = new Error('Not Found');
      notFoundError.code = 'NotFound';
      mockS3.headObject.mockReturnValue({ promise: jest.fn().mockRejectedValue(notFoundError) });

      const result = await service.objectExists('missing-key');

      expect(result).toBe(false);
    });

    it('should throw for other S3 errors', async () => {
      const mockS3 = AWS.__mockS3Instance;
      const otherError: any = new Error('Access Denied');
      otherError.code = 'AccessDenied';
      mockS3.headObject.mockReturnValue({ promise: jest.fn().mockRejectedValue(otherError) });

      await expect(service.objectExists('key')).rejects.toThrow('Access Denied');
    });
  });

  describe('listObjects', () => {
    it('should list objects with prefix', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.listObjectsV2.mockReturnValue({
        promise: jest.fn().mockResolvedValue({
          Contents: [{ Key: 'prefix/file1.jpg' }, { Key: 'prefix/file2.jpg' }],
        }),
      });

      const result = await service.listObjects('prefix/');

      expect(result).toEqual(['prefix/file1.jpg', 'prefix/file2.jpg']);
    });

    it('should return empty array when no objects found', async () => {
      const mockS3 = AWS.__mockS3Instance;
      mockS3.listObjectsV2.mockReturnValue({
        promise: jest.fn().mockResolvedValue({ Contents: [] }),
      });

      const result = await service.listObjects('empty-prefix/');

      expect(result).toEqual([]);
    });
  });

  describe('getPublicUrl', () => {
    it('should return public URL for a key', () => {
      const result = service.getPublicUrl('test/key.jpg');

      expect(result).toContain('test/key.jpg');
      expect(result).toContain('s3');
    });
  });

  describe('key generators', () => {
    it('should generate scan image key', () => {
      const result = service.generateScanImageKey('user1', 'scan1', 5);
      expect(result).toBe('scans/user1/scan1/0005.jpg');
    });

    it('should generate suit asset key', () => {
      const result = service.generateSuitAssetKey('suit1', 'front.jpg');
      expect(result).toBe('assets/suits/suit1/front.jpg');
    });

    it('should generate avatar key', () => {
      const result = service.generateAvatarKey('user1');
      expect(result).toBe('assets/avatars/user1.jpg');
    });
  });
});
