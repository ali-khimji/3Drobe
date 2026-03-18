import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Scan, ScanSchema } from './schemas/scan.schema';
import { ScansController } from './controllers/scans.controller';
import { ScansService } from './services/scans.service';
import { ScannerClientService } from './services/scanner-client.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { MeasurementsModule } from '../measurements/measurements.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Scan.name, schema: ScanSchema }]),
    NotificationsModule,
    MeasurementsModule,
  ],
  controllers: [ScansController],
  providers: [ScansService, ScannerClientService],
  exports: [ScansService],
})
export class ScansModule {}
