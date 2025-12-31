import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Staff, StaffRole } from './entities/staff.entity';
import { CreateStaffDto } from './dto/create-staff.dto';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(Staff)
    private staffRepo: Repository<Staff>,
    private configService: ConfigService,
  ) {}

  async create(createStaffDto: CreateStaffDto) {
    const existingStaff = await this.staffRepo.findOne({
      where: {
        surname: createStaffDto.surname,
        firstname: createStaffDto.firstname,
      },
      order: { createdAt: 'DESC' },
    });

    if (existingStaff) {
      const now = new Date();
      const timeDiff = now.getTime() - existingStaff.createdAt.getTime();
      const minutesPassed = timeDiff / (1000 * 60);

      if (minutesPassed < 5) {
        throw new ConflictException(
          `Looks like a duplicate! Employee ${createStaffDto.surname} ${createStaffDto.firstname} was added less than 5 minutes ago.`,
        );
      }
    }
    let supervisor: Staff | null = null;
    if (createStaffDto.supervisorId) {
      supervisor = await this.staffRepo.findOne({
        where: { id: createStaffDto.supervisorId },
      });
    }

    const newStaff = this.staffRepo.create({
      surname: createStaffDto.surname,
      firstname: createStaffDto.firstname,
      patronymic: createStaffDto.patronymic,
      baseSalary: createStaffDto.baseSalary,
      role: createStaffDto.role,
      joinDate: new Date(createStaffDto.joinDate),
      supervisor: supervisor ? supervisor : undefined,
      dismissalDate: createStaffDto.dismissalDate
        ? new Date(createStaffDto.dismissalDate)
        : undefined,
    });

    return this.staffRepo.save(newStaff);
  }

  async calculateSalary(id: number, dateStr?: string): Promise<number> {
    const date = dateStr ? new Date(dateStr) : new Date();

    const staff = await this.staffRepo.findOne({
      where: { id },
      relations: ['subordinates'],
    });

    if (!staff) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    if (staff.dismissalDate && staff.dismissalDate < date) {
      return 0;
    }

    const years = this.getYearsWorked(staff.joinDate, date);
    let totalSalary = this.getBaseSalaryWithYearsBonus(staff, years);

    const managerSubPercent = Number(
      this.configService.get('MANAGER_SUBORDINATE_PERCENT'),
    );
    const salesSubPercent = Number(
      this.configService.get('SALES_SUBORDINATE_PERCENT'),
    );

    if (staff.role === StaffRole.MANAGER) {
      const subordinatesSalarySum = await this.getSumOfSubordinatesSalaries(
        staff.subordinates,
        date,
      );
      totalSalary = totalSalary + subordinatesSalarySum * managerSubPercent;
    } else if (staff.role === StaffRole.SALES) {
      const allSubordinates = await this.getAllSubordinatesRecursive(staff);
      const allSubordinatesSalarySum = await this.getSumOfSubordinatesSalaries(
        allSubordinates,
        date,
      );
      totalSalary = totalSalary + allSubordinatesSalarySum * salesSubPercent;
    }

    return parseFloat(totalSalary.toFixed(2));
  }

  private getYearsWorked(joinDate: Date, checkDate: Date): number {
    if (checkDate < joinDate) return 0;
    const diff = checkDate.getTime() - joinDate.getTime();
    const years = diff / (1000 * 60 * 60 * 24 * 365);
    return Math.floor(years);
  }

  private getBaseSalaryWithYearsBonus(staff: Staff, years: number): number {
    let bonusPercent = 0;
    let maxPercent = 0;

    switch (staff.role) {
      case StaffRole.EMPLOYEE:
        bonusPercent =
          Number(this.configService.get('EMPLOYEE_YEAR_PERCENT')) * years;
        maxPercent = Number(this.configService.get('EMPLOYEE_MAX_PERCENT'));
        break;
      case StaffRole.MANAGER:
        bonusPercent =
          Number(this.configService.get('MANAGER_YEAR_PERCENT')) * years;
        maxPercent = Number(this.configService.get('MANAGER_MAX_PERCENT'));
        break;
      case StaffRole.SALES:
        bonusPercent =
          Number(this.configService.get('SALES_YEAR_PERCENT')) * years;
        maxPercent = Number(this.configService.get('SALES_MAX_PERCENT'));
        break;
    }

    if (bonusPercent > maxPercent) {
      bonusPercent = maxPercent;
    }

    return staff.baseSalary + staff.baseSalary * bonusPercent;
  }

  private async getSumOfSubordinatesSalaries(
    subordinates: Staff[],
    date: Date,
  ): Promise<number> {
    if (!subordinates || subordinates.length === 0) return 0;
    let sum = 0;
    for (const sub of subordinates) {
      const subSalary = await this.calculateSalary(sub.id, date.toISOString());
      sum = sum + subSalary;
    }
    return sum;
  }

  private async getAllSubordinatesRecursive(staff: Staff): Promise<Staff[]> {
    let allSubs: Staff[] = [];
    const staffWithSubs = await this.staffRepo.findOne({
      where: { id: staff.id },
      relations: ['subordinates'],
    });

    if (!staffWithSubs || !staffWithSubs.subordinates) return [];

    for (const sub of staffWithSubs.subordinates) {
      allSubs.push(sub);
      const deeperSubs = await this.getAllSubordinatesRecursive(sub);
      allSubs = [...allSubs, ...deeperSubs];
    }
    return allSubs;
  }

  findAll() {
    return this.staffRepo.find({ relations: ['supervisor'] });
  }
}
