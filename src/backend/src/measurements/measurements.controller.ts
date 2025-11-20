import { Controller, Post, UploadedFiles, UseInterceptors, Body } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { MeasurementsService } from './measurements.service';
import { UploadImagesDto } from './dto/upload-images.dto';
import type { File as MulterFile } from 'multer';

@Controller('measurements')
export class MeasurementsController {
  constructor(private readonly measurementsService: MeasurementsService) {}

  @Post('upload')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'front', maxCount: 1 },
      { name: 'left_side', maxCount: 1 },
    ])
  )
  async uploadImages(
    @UploadedFiles() files: { front?: MulterFile[]; left_side?: MulterFile[] },
    @Body() body: UploadImagesDto
  ) {
    const front = files.front?.[0];
    const left = files.left_side?.[0];

    if (!front || !left) throw new Error('Both front and left_side images are required');

    const userHeight = parseFloat(body.height_cm?.toString() ?? '170');

    return this.measurementsService.processImages([front, left], userHeight);
  }
}
