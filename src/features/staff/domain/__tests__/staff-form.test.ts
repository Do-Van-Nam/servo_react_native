import { appError, ok, type Role } from '@/core/types';

import {
  canDeleteStaff,
  createStaffUseCases,
  emptyStaffForm,
  formatPhone,
  formToDraft,
  SELF_DELETE,
  staffFormSchema,
  type StaffDraft,
  type StaffRepository,
} from '..';

const valid = {
  name: 'Trần Văn Bình',
  email: ' Binh@Servo.vn ',
  phone: '0912 345 678',
  role: 'chef' as Role,
  shift: 'evening' as const,
};

const issues = (mode: 'create' | 'edit', values: object) => {
  const res = staffFormSchema(mode).safeParse({ ...emptyStaffForm(), ...values });
  return res.success ? {} : Object.fromEntries(res.error.issues.map((i) => [i.path[0], i.message]));
};

describe('staff form validation', () => {
  it('accepts a valid new staff member with a PIN', () => {
    expect(issues('create', { ...valid, pin: '4321' })).toEqual({});
  });

  it('requires a name and a 10-digit phone starting with 0', () => {
    expect(issues('edit', { ...valid, name: '  ' })).toEqual({ name: 'required' });
    expect(issues('edit', { ...valid, phone: '912345678' })).toEqual({ phone: 'phone' });
    expect(issues('edit', { ...valid, phone: '09123456789' })).toEqual({ phone: 'phone' });
    expect(issues('edit', { ...valid, phone: '' })).toEqual({ phone: 'required' });
  });

  it('requires a valid email', () => {
    expect(issues('edit', { ...valid, email: '' })).toEqual({ email: 'required' });
    expect(issues('edit', { ...valid, email: 'binh@' })).toEqual({ email: 'email' });
  });

  it('asks for a 4-digit PIN only when creating', () => {
    expect(issues('create', { ...valid, pin: '12' })).toEqual({ pin: 'pin' });
    expect(issues('edit', { ...valid, pin: '' })).toEqual({});
  });

  it('normalizes the email and phone and sends the PIN only on create', () => {
    const values = { ...valid, pin: '4321' };
    expect(formToDraft(values, 'create')).toEqual({
      name: 'Trần Văn Bình',
      email: 'binh@servo.vn',
      phone: '0912345678',
      role: 'chef',
      shift: 'evening',
      pin: '4321',
    });
    expect(formToDraft(values, 'edit')).not.toHaveProperty('pin');
  });

  it('formats a phone number in groups', () => {
    expect(formatPhone('0903118274')).toBe('0903 118 274');
  });
});

describe('staff use cases', () => {
  const draft: StaffDraft = {
    name: 'A',
    email: 'a@servo.vn',
    phone: '0900000000',
    role: 'waiter',
    shift: 'morning',
  };
  const repository: jest.Mocked<StaffRepository> = {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(async (d: StaffDraft) => ok({ id: 'new', ...d })),
    update: jest.fn(async (id: string, d: StaffDraft) => ok({ id, ...d })),
    remove: jest.fn(async (_id: string) => ok(undefined)),
  };
  const staff = createStaffUseCases(repository);

  beforeEach(() => jest.clearAllMocks());

  it('creates without an id and updates with one', async () => {
    await staff.save(undefined, draft);
    await staff.save('s2', draft);
    expect(repository.create).toHaveBeenCalledWith(draft);
    expect(repository.update).toHaveBeenCalledWith('s2', draft);
  });

  it('refuses to delete the signed-in account', async () => {
    expect(canDeleteStaff('s3', 's3')).toBe(false);
    await expect(staff.remove('s3', 's3')).resolves.toEqual({
      ok: false,
      error: appError('conflict', 'Cannot delete yourself', { code: SELF_DELETE }),
    });
    expect(repository.remove).not.toHaveBeenCalled();
  });
});
