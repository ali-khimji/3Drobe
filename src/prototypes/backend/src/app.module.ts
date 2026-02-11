import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import databaseConfig from './config/database.config';
import awsConfig from './config/aws.config';
import { CommonModule } from './common/common.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { UsersModule } from './users/users.module';
import { MeasurementsModule } from './measurements/measurements.module';
import { SuitsModule } from './suits/suits.module';
import { OrdersModule } from './orders/orders.module';
import { ScansModule } from './scans/scans.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, awsConfig],
      envFilePath: ['.env'],
    }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('database.uri'),
      }),
    }),
    CommonModule,
    UsersModule,
    AuthModule,
    AdminModule,
    MeasurementsModule,
    SuitsModule,
    OrdersModule,
    ScansModule,
    RecommendationsModule,
    AnalyticsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
