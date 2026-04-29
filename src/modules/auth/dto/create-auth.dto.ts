import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAuthDto {
	@ApiProperty({ example: 'John' })
	@IsString()
	firstName!: string;

	@ApiProperty({ example: 'Doe' })
	@IsString()
	lastName!: string;

	@ApiProperty({ example: 'john.doe@gmail.com' })
	@IsEmail()
	email!: string;

	@ApiProperty({ example: '0899999999' })
	@IsString()
	telephone!: string;

	@ApiProperty({ example: 'admin' })
	@IsString()
	role!: string;

	@ApiProperty({ example: 'secret123' })
	@IsString()
	@MinLength(6)
	password!: string;
}
