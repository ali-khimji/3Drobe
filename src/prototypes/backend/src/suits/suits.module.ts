import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Suit, SuitSchema } from './schemas/suit.schema';
import { SuitsService } from './services/suits.service';
import { SuitsController } from './controllers/suits.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Suit.name, schema: SuitSchema }]),
  ],
  controllers: [SuitsController],
  providers: [SuitsService],
  exports: [SuitsService],
})
export class SuitsModule {}
