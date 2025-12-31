import { StaffRole } from '../entities/staff.entity';

export class CreateStaffDto {
  surname: string;
  firstname: string;
  patronymic?: string;
  joinDate: string;
  baseSalary: number;
  role: StaffRole;
  supervisorId?: number;
  dismissalDate?: string;
}
