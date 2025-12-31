import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Transform } from 'class-transformer';

export enum StaffRole {
  EMPLOYEE = 'Employee',
  MANAGER = 'Manager',
  SALES = 'Sales',
}
const dateFormatter = ({ value }: { value: unknown }): any => {
  if (value && value instanceof Date) {
    return value.toISOString().split('T')[0];
  }
  return value;
};
@Entity()
export class Staff {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  surname: string;

  @Column()
  firstname: string;

  @Column({ nullable: true })
  patronymic: string;
  get fullName(): string {
    return `${this.surname} ${this.firstname} ${this.patronymic || ''}`.trim();
  }
  @Column()
  @Transform(dateFormatter)
  joinDate: Date;

  @Column('decimal')
  baseSalary: number;

  @Column({
    type: 'simple-enum',
    enum: StaffRole,
    default: StaffRole.EMPLOYEE,
  })
  @CreateDateColumn()
  createdAt: Date;
  role: StaffRole;
  @Column({ nullable: true })
  @Transform(dateFormatter)
  dismissalDate: Date;

  @ManyToOne(() => Staff, (staff) => staff.subordinates, { nullable: true })
  supervisor: Staff;

  @OneToMany(() => Staff, (staff) => staff.supervisor)
  subordinates: Staff[];
}
