import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { CreateGoalDto } from './dto/create-goal.dto';
import { PerformanceService } from './performance.service';

@Controller('performance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Super Admin','HR Admin','HR Executive','Department Manager','Employee')
export class PerformanceController {
  constructor(private readonly service: PerformanceService) {}
  @Get() list(@CurrentUser() user: AuthenticatedUser) { return this.service.list(user); }
  @Post('reviews')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  create(@Body() dto: CreateReviewDto, @CurrentUser() user: AuthenticatedUser) { return this.service.create(dto,user); }
  @Patch('reviews/:id')
  update(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateReviewDto,@CurrentUser() user:AuthenticatedUser) { return this.service.update(id,dto,user); }
  @Post('reviews/:id/goals')
  @Roles('Super Admin','HR Admin','HR Executive','Department Manager')
  addGoal(@Param('id',ParseUUIDPipe) id:string,@Body() dto:CreateGoalDto,@CurrentUser() user:AuthenticatedUser) { return this.service.addGoal(id,dto,user); }
}
