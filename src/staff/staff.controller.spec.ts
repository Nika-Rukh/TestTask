import { Test, TestingModule } from '@nestjs/testing';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';

describe('StaffController', () => {
  let controller: StaffController;

  const mockStaffService = {
    create: jest.fn((dto: any) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return { id: Date.now(), ...dto };
    }),
    findAll: jest.fn(() => {
      return [];
    }),
    calculateSalary: jest.fn(() => 1000),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffController],
      providers: [
        {
          provide: StaffService,
          useValue: mockStaffService,
        },
      ],
    }).compile();

    controller = module.get<StaffController>(StaffController);
  });

  it('must be determined', () => {
    expect(controller).toBeDefined();
  });

  it('the create method must call the service', async () => {
    const dto: any = { surname: 'Test' };
    await controller.create(dto);
    expect(mockStaffService.create).toHaveBeenCalledWith(dto);
  });

  it('the getSalary method must call the service', async () => {
    await controller.getSalary('1', '2025-01-01');
    expect(mockStaffService.calculateSalary).toHaveBeenCalled();
  });
});
