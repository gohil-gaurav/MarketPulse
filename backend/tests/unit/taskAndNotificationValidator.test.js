import { describe, expect, it } from 'vitest';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '../../validators/task.validator.js';
import { listNotificationsQuerySchema } from '../../validators/notification.validator.js';

const VALID_ID_1 = '65f1a2b3c4d5e6f7a8b9c0d1';
const VALID_ID_2 = '65f1a2b3c4d5e6f7a8b9c0d2';

describe('MP-053 Task & Notification Validator Unit Tests', () => {
  it('validates createTaskSchema associations, rejects Overdue persistence, and blocks protected fields', () => {
    const valid = createTaskSchema.safeParse({
      title: 'Follow up with Aurum Jewels',
      companyId: VALID_ID_1,
      dueDate: '2026-12-20T10:00:00.000Z',
    });
    expect(valid.success).toBe(true);
    expect(valid.data.status).toBe('Pending');

    const missingAssoc = createTaskSchema.safeParse({
      title: 'Orphan task',
      dueDate: '2026-12-20T10:00:00.000Z',
    });
    expect(missingAssoc.success).toBe(false);

    const overdueStatus = createTaskSchema.safeParse({
      title: 'Overdue task',
      companyId: VALID_ID_1,
      dueDate: '2026-12-20T10:00:00.000Z',
      status: 'Overdue',
    });
    expect(overdueStatus.success).toBe(false);

    const injected = createTaskSchema.safeParse({
      title: 'Injected task',
      companyId: VALID_ID_1,
      dueDate: '2026-12-20T10:00:00.000Z',
      createdBy: VALID_ID_2,
    });
    expect(injected.success).toBe(false);
  });

  it('validates updateTaskSchema, listTasksQuerySchema, and listNotificationsQuerySchema', () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ status: 'Completed' }).success).toBe(true);

    const listOk = listTasksQuerySchema.safeParse({
      status: 'Overdue',
      sort: '-dueDate',
      limit: '25',
    });
    expect(listOk.success).toBe(true);
    expect(listOk.data.limit).toBe(25);

    expect(
      listTasksQuerySchema.safeParse({
        dueFrom: '2026-12-20T00:00:00.000Z',
        dueTo: '2026-12-10T00:00:00.000Z',
      }).success,
    ).toBe(false);

    expect(listTasksQuerySchema.safeParse({ unknownParam: '1' }).success).toBe(false);
    expect(listNotificationsQuerySchema.safeParse({ unreadOnly: 'true', limit: '20' }).success).toBe(true);
    expect(listNotificationsQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
