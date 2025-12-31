import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';

@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post()
  create(@Body() createStaffDto: CreateStaffDto) {
    return this.staffService.create(createStaffDto);
  }

  @Get()
  findAll() {
    return this.staffService.findAll();
  }
  @Get(':id/salary')
  getSalary(@Param('id') id: string, @Query('date') date: string) {
    return this.staffService.calculateSalary(+id, date);
  }
}
