import {
  createContact,
  deleteContact,
  getContactById,
  listContacts,
  updateContact,
} from '../services/contact.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listContactsController = asyncHandler(async (req, res) => {
  const result = await listContacts({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, { contacts: result.contacts }, 200, result.meta);
});

export const getContactByIdController = asyncHandler(async (req, res) => {
  const result = await getContactById({
    actor: req.user,
    contactId: req.params.id,
  });
  sendSuccess(res, result, 200);
});

export const createContactController = asyncHandler(async (req, res) => {
  const result = await createContact({
    actor: req.user,
    payload: req.body,
  });
  sendSuccess(res, result, 201);
});

export const updateContactController = asyncHandler(async (req, res) => {
  const result = await updateContact({
    actor: req.user,
    contactId: req.params.id,
    payload: req.body,
  });
  sendSuccess(res, result, 200);
});

export const deleteContactController = asyncHandler(async (req, res) => {
  const result = await deleteContact({
    actor: req.user,
    contactId: req.params.id,
  });
  sendSuccess(res, result, 200);
});
