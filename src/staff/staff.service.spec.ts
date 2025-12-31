import { Test, TestingModule } from '@nestjs/testing';
import { StaffService } from './staff.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Staff, StaffRole } from './entities/staff.entity';
import { ConfigService } from '@nestjs/config';
import { ConflictException } from '@nestjs/common';

const mockStaffRepo = {
  create: jest.fn().mockImplementation((dto: unknown) => dto),

  save: jest.fn().mockImplementation((user: Partial<Staff>) =>
    Promise.resolve({
      id: Date.now(),
      ...user,
      joinDate: user.joinDate || new Date(),
      baseSalary: user.baseSalary || 0,
      role: user.role || StaffRole.EMPLOYEE,
      createdAt: new Date(),
      surname: user.surname || 'Test',
      firstname: user.firstname || 'User',
    } as unknown as Staff),
  ),

  findOne: jest.fn(),
  find: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string) => {
    const config: Record<string, number> = {
      EMPLOYEE_YEAR_PERCENT: 0.03,
      EMPLOYEE_MAX_PERCENT: 0.3,
      MANAGER_YEAR_PERCENT: 0.05,
      MANAGER_MAX_PERCENT: 0.4,
      MANAGER_SUBORDINATE_PERCENT: 0.005,
      SALES_YEAR_PERCENT: 0.01,
      SALES_MAX_PERCENT: 0.35,
      SALES_SUBORDINATE_PERCENT: 0.003,
    };
    return config[key];
  }),
};

describe('StaffService Tests', () => {
  let service: StaffService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        { provide: getRepositoryToken(Staff), useValue: mockStaffRepo },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<StaffService>(StaffService);
    jest.clearAllMocks();
  });

  it("should calculate Employee's salary: Base + (3% * Years)", async () => {
    const employee = {
      id: 1,
      surname: 'Ivanov',
      firstname: 'Ivan',
      baseSalary: 1000,
      joinDate: new Date('2020-01-01'),
      role: StaffRole.EMPLOYEE,
      subordinates: [],
      createdAt: new Date(),
    } as unknown as Staff;

    mockStaffRepo.findOne.mockResolvedValue(employee);

    const result = await service.calculateSalary(1, '2021-01-02');
    expect(result).toBe(1030);
  });

  it('should return 0 if the employee is fired', async () => {
    const firedEmployee = {
      id: 2,
      surname: 'Fired',
      firstname: 'Man',
      joinDate: new Date('2020-01-01'),
      dismissalDate: new Date('2023-01-01'),
      role: StaffRole.EMPLOYEE,
      baseSalary: 1000,
      subordinates: [],
    } as unknown as Staff;

    mockStaffRepo.findOne.mockResolvedValue(firedEmployee);

    const result = await service.calculateSalary(2, '2025-01-01');
    expect(result).toBe(0);
  });

  it('should throw a ConflictException on double click', async () => {
    mockStaffRepo.findOne.mockResolvedValue({
      id: 5,
      surname: 'Ivanov',
      firstname: 'Ivan',
      createdAt: new Date(),
    } as unknown as Staff);

    const newDto = {
      surname: 'Ivanov',
      firstname: 'Ivan',
      joinDate: '2025-01-01',
      baseSalary: 1000,
      role: StaffRole.EMPLOYEE,
    };

    await expect(service.create(newDto as any)).rejects.toThrow(
      ConflictException,
    );
  });

  it('must create an employee if the duplicate was created a long time ago', async () => {
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);

    mockStaffRepo.findOne.mockResolvedValue({
      id: 5,
      surname: 'Ivanov',
      firstname: 'Ivan',
      createdAt: oneHourAgo,
    } as unknown as Staff);

    const newDto = {
      surname: 'Ivanov',
      firstname: 'Ivan',
      joinDate: '2025-01-01',
      baseSalary: 1000,
      role: StaffRole.EMPLOYEE,
    };

    await service.create(newDto as any);
    expect(mockStaffRepo.save).toHaveBeenCalled();
  });
});
