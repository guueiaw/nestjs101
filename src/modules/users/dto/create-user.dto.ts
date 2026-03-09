import { IsEmail, IsString } from 'class-validator';

export class CreateUserDto {

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsString()
  telephone: string;

  @IsString()
  role: string;
}