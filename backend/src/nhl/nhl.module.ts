import { Module } from '@nestjs/common';
import { NhlController } from './nhl.controller';
import { NhlService } from './nhl.service';

@Module({
  controllers: [NhlController],
  providers: [NhlService],
})
export class NhlModule {}
