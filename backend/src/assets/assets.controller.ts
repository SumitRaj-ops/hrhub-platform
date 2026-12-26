import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AssignAssetDto } from './dto/assign-asset.dto';
import { UpdateAssetStatusDto } from './dto/update-asset-status.dto';
import { AssetsService } from './assets.service';
const ASSET_ROLES=['Super Admin','HR Admin','HR Executive','Accounts'];
@Controller('assets')
@UseGuards(JwtAuthGuard,RolesGuard)
@Roles(...ASSET_ROLES)
export class AssetsController {
  constructor(private readonly assets:AssetsService) {}
  @Get() list(){return this.assets.list();}
  @Post() create(@Body() dto:CreateAssetDto,@CurrentUser() user:AuthenticatedUser){return this.assets.create(dto,user);}
  @Patch(':id/assign') assign(@Param('id',ParseUUIDPipe) id:string,@Body() dto:AssignAssetDto,@CurrentUser() user:AuthenticatedUser){return this.assets.assign(id,dto,user);}
  @Patch(':id/status') status(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateAssetStatusDto,@CurrentUser() user:AuthenticatedUser){return this.assets.updateStatus(id,dto,user);}
}