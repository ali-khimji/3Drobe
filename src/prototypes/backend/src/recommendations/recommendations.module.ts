import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Suit, SuitSchema } from '../suits/schemas/suit.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { UserPreferences, UserPreferencesSchema } from './schemas/user-preferences.schema';
import { Measurement, MeasurementSchema } from '../measurements/schemas/measurement.schema';
import { RecommendationsService } from './services/recommendations.service';
import { RecommendationsController } from './controllers/recommendations.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Suit.name, schema: SuitSchema },
      { name: User.name, schema: UserSchema },
      { name: UserPreferences.name, schema: UserPreferencesSchema },
      { name: Measurement.name, schema: MeasurementSchema },
    ]),
  ],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
  exports: [RecommendationsService],
})
export class RecommendationsModule {}
