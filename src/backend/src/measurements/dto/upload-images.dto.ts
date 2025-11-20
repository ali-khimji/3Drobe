import { IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class UploadImagesDto {
  @IsNumber()
  @Type(() => Number)
  height_cm: number;
}
