import { Controller, Get, Post, Body, Patch, Param, Delete, Version, HttpCode, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id/parse-id.pipe';
import { AuthGuard } from '../../common/guard/auth/auth.guard';
import { CurrentUser } from '../../common/decorator/users/current-user.decorator';
import type { JwtUserPayload } from '../../common/types/jwt-user-payload';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Version('1')
  createV1(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Version('1')
  @HttpCode(200)
  findAllV1() {
    return this.usersService.findAll();
  }

  @Get('me')
  @Version('1')
  @UseGuards(AuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(200)
  getProfileV1(@CurrentUser() user: JwtUserPayload) {
    return user;
  }

  @Get(':id')
  @Version('1')
  findOneV1(@Param('id', ParseIdPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Version('1')
  updateV1(@Param('id', ParseIdPipe) id: number, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Version('1')
  removeV1(@Param('id', ParseIdPipe) id: number) {
    return this.usersService.remove(id);
  }
}
