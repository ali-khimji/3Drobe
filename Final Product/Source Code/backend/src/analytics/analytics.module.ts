import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SuitInteraction, SuitInteractionSchema } from './schemas/suit-interaction.schema';
import { Suit, SuitSchema } from '../suits/schemas/suit.schema';
import { AnalyticsService } from './services/analytics.service';
import { AnalyticsController } from './controllers/analytics.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SuitInteraction.name, schema: SuitInteractionSchema },
      { name: Suit.name, schema: SuitSchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
