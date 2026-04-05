import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Scan, ScanSchema } from './schemas/scan.schema';
import { ScansController } from './controllers/scans.controller';
import { ScansService } from './services/scans.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Scan.name, schema: ScanSchema }]),
  ],
  controllers: [ScansController],
  providers: [ScansService],
  exports: [ScansService],
})
export class ScansModule {}
