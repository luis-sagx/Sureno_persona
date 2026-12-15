import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { RolesService } from './roles.service';

@Controller('roles')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMINISTRADOR')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post() create(@Body() dto: CreateRolDto) { return this.rolesService.create(dto); }
  @Get() findAll() { return this.rolesService.findAll(); }
  @Get(':id') findOne(@Param('id', new ParseUUIDPipe()) id: string) { return this.rolesService.findOne(id); }
  @Patch(':id') update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateRolDto) { return this.rolesService.update(id, dto); }
  @Delete(':id') remove(@Param('id', new ParseUUIDPipe()) id: string) { return this.rolesService.remove(id); }
}
