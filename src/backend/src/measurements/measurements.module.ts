import { Module } from '@nestjs/common';
import { MeasurementsController } from './measurements.controller';
import { MeasurementsService } from './measurements.service';
import { ConfigModule } from '@nestjs/config';
import AWSConfig from '../config/aws.config';
import { MulterModule } from '@nestjs/platform-express';
import * as multer from 'multer';

@Module({
  imports: [
    ConfigModule.forFeature(AWSConfig),
    MulterModule.register({
      storage: multer.memoryStorage(),
    }),
  ],
  controllers: [MeasurementsController],
  providers: [MeasurementsService],
})
export class MeasurementsModule {}
