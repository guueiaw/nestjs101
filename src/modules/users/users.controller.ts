import { Controller, Get, Post, Body, Patch, Param, Delete, Version, HttpCode } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ParseIdPipe } from 'src/common/pipes/parse-id/parse-id.pipe';
import { UserId } from 'src/common/decorator/users/users.decorator';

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

  @Get(':id')
  @Version('1')
  findOneV1(@Param('id', ParseIdPipe) id: number, @UserId() userId: string) {
    console.log(`UserID from header: ${userId}`);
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
