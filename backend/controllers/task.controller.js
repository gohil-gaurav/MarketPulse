import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from '../services/task.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listTasksController = asyncHandler(async (req, res) => {
  const { tasks, meta } = await listTasks({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  return sendSuccess(res, { tasks }, 200, meta);
});

export const createTaskController = asyncHandler(async (req, res) => {
  const task = await createTask({
    actor: req.user,
    payload: req.body,
  });
  return sendSuccess(res, { task }, 201);
});

export const getTaskByIdController = asyncHandler(async (req, res) => {
  const task = await getTaskById({
    actor: req.user,
    taskId: req.params.id,
  });
  return sendSuccess(res, { task }, 200);
});

export const updateTaskController = asyncHandler(async (req, res) => {
  const task = await updateTask({
    actor: req.user,
    taskId: req.params.id,
    payload: req.body,
  });
  return sendSuccess(res, { task }, 200);
});

export const deleteTaskController = asyncHandler(async (req, res) => {
  const result = await deleteTask({
    actor: req.user,
    taskId: req.params.id,
  });
  return sendSuccess(res, result, 200);
});
