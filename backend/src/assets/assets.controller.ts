import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser, CurrentUser } from '../auth/decorators/current-user.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AssignAssetDto } from './dto/assign-asset.dto';
import { UpdateAssetStatusDto } from './dto/update-asset-status.dto';
import { AssetsService } from './assets.service';
const ASSET_ROLES=['Super Admin','HR Admin','HR Executive','Accounts'];
@Controller('assets')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
@Roles(...ASSET_ROLES)
export class AssetsController {
  constructor(private readonly assets:AssetsService) {}
  @Get() @Permissions('asset.read') list(){return this.assets.list();}
  @Get(':id/history') @Permissions('asset.read') history(@Param('id',ParseUUIDPipe) id:string){return this.assets.history(id);}
  @Post() @Permissions('asset.create') create(@Body() dto:CreateAssetDto,@CurrentUser() user:AuthenticatedUser){return this.assets.create(dto,user);}
  @Patch(':id/assign') @Permissions('asset.assign') assign(@Param('id',ParseUUIDPipe) id:string,@Body() dto:AssignAssetDto,@CurrentUser() user:AuthenticatedUser){return this.assets.assign(id,dto,user);}
  @Patch(':id/status') @Permissions('asset.update') status(@Param('id',ParseUUIDPipe) id:string,@Body() dto:UpdateAssetStatusDto,@CurrentUser() user:AuthenticatedUser){return this.assets.updateStatus(id,dto,user);}
}